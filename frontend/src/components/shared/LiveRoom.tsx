import { useRef, useEffect, useState, useCallback } from 'react';
import { Mic, MicOff, Video, VideoOff, PhoneOff, Users, Wifi, WifiOff } from 'lucide-react';
import { API_BASE, apiFetch } from '../../api';

interface LiveRoomProps {
  meetingId: string;
  role: 'teacher' | 'student';
  subjectName?: string;
  onEnd: () => void;
}

interface RemotePeer {
  stream: MediaStream;
  role: string;
  name: string;
  mic: boolean;
  camera: boolean;
}

const ICE_SERVERS = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
  ],
};

function RemoteVideoTile({ peer }: { peerId: string; peer: RemotePeer }) {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (videoRef.current && peer.stream) {
      videoRef.current.srcObject = peer.stream;
    }
  }, [peer.stream]);

  return (
    <div className="relative rounded-2xl overflow-hidden bg-[#1a2535] flex items-center justify-center aspect-video">
      {peer.camera ? (
        <video ref={videoRef} autoPlay playsInline className="w-full h-full object-cover" />
      ) : (
        <div className="flex flex-col items-center gap-2">
          <div className="h-16 w-16 rounded-full bg-gradient-to-br from-purple-500 to-blue-500 flex items-center justify-center text-2xl font-bold text-white">
            {peer.name?.charAt(0)?.toUpperCase() ?? '?'}
          </div>
          <span className="text-gray-400 text-sm">Camera off</span>
        </div>
      )}
      {/* Name + media status overlay */}
      <div className="absolute bottom-2 left-2 right-2 flex items-center justify-between">
        <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-black/60 text-white backdrop-blur-sm">
          {peer.name} {peer.role === 'teacher' ? '(Teacher)' : ''}
        </span>
        {!peer.mic && (
          <span className="p-1 rounded-full bg-red-500/80">
            <MicOff size={12} className="text-white" />
          </span>
        )}
      </div>
    </div>
  );
}

export default function LiveRoom({ meetingId, role, subjectName, onEnd }: LiveRoomProps) {
  const localVideoRef = useRef<HTMLVideoElement>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const wsRef = useRef<WebSocket | null>(null);
  const pcsRef = useRef<Map<string, RTCPeerConnection>>(new Map());
  const myPeerIdRef = useRef<string>('');

  const [remoteStreams, setRemoteStreams] = useState<Map<string, RemotePeer>>(new Map());
  const [micEnabled, setMicEnabled] = useState(true);
  const [cameraEnabled, setCameraEnabled] = useState(true);
  const [connected, setConnected] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [participantCount, setParticipantCount] = useState(0);

  // ── Create a peer connection for a given remote peer ─────────────────────
  const createPC = useCallback((peerId: string) => {
    if (pcsRef.current.has(peerId)) return pcsRef.current.get(peerId)!;

    const pc = new RTCPeerConnection(ICE_SERVERS);
    pcsRef.current.set(peerId, pc);

    // Add our local tracks
    localStreamRef.current?.getTracks().forEach(track => {
      pc.addTrack(track, localStreamRef.current!);
    });

    // Remote track received
    pc.ontrack = (e) => {
      const [stream] = e.streams;
      setRemoteStreams(prev => {
        const m = new Map(prev);
        const existing = m.get(peerId) ?? { stream, role: 'unknown', name: '...', mic: true, camera: true };
        m.set(peerId, { ...existing, stream });
        return m;
      });
    };

    // ICE candidate ready — forward via WS
    pc.onicecandidate = (e) => {
      if (e.candidate && wsRef.current?.readyState === WebSocket.OPEN) {
        wsRef.current.send(JSON.stringify({
          type: 'ice',
          candidate: e.candidate,
          target_peer_id: peerId,
        }));
      }
    };

    pc.onconnectionstatechange = () => {
      if (pc.connectionState === 'failed' || pc.connectionState === 'closed') {
        pc.close();
        pcsRef.current.delete(peerId);
        setRemoteStreams(prev => { const m = new Map(prev); m.delete(peerId); return m; });
      }
    };

    return pc;
  }, []);

  // ── Signaling handlers ────────────────────────────────────────────────────
  const sendOffer = useCallback(async (toPeerId: string) => {
    const pc = createPC(toPeerId);
    const offer = await pc.createOffer();
    await pc.setLocalDescription(offer);
    wsRef.current?.send(JSON.stringify({ type: 'offer', sdp: offer, target_peer_id: toPeerId }));
  }, [createPC]);

  const handleOffer = useCallback(async (fromPeerId: string, sdp: RTCSessionDescriptionInit) => {
    const pc = createPC(fromPeerId);
    await pc.setRemoteDescription(new RTCSessionDescription(sdp));
    const answer = await pc.createAnswer();
    await pc.setLocalDescription(answer);
    wsRef.current?.send(JSON.stringify({ type: 'answer', sdp: answer, target_peer_id: fromPeerId }));
  }, [createPC]);

  const handleAnswer = useCallback(async (fromPeerId: string, sdp: RTCSessionDescriptionInit) => {
    const pc = pcsRef.current.get(fromPeerId);
    if (pc && pc.signalingState !== 'stable') {
      await pc.setRemoteDescription(new RTCSessionDescription(sdp));
    }
  }, []);

  const handleIce = useCallback(async (fromPeerId: string, candidate: RTCIceCandidateInit) => {
    const pc = pcsRef.current.get(fromPeerId);
    if (pc) {
      try { await pc.addIceCandidate(new RTCIceCandidate(candidate)); } catch (_) {}
    }
  }, []);

  // ── Initialise media + WebSocket ──────────────────────────────────────────
  useEffect(() => {
    let mounted = true;

    const init = async () => {
      // Request camera + mic
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
        localStreamRef.current = stream;
        if (localVideoRef.current) {
          localVideoRef.current.srcObject = stream;
        }
      } catch (err) {
        console.error('Media access error:', err);
        alert('Could not access camera/microphone. Please grant permission and retry.');
        onEnd();
        return;
      }

      // Open signaling WebSocket
      const token = localStorage.getItem('token') || '';
      
      // Convert http(s) API_BASE to ws(s) root URL
      const wsProtocol = API_BASE.startsWith('https') ? 'wss://' : 'ws://';
      const wsHost = API_BASE.split('://')[1].split('/')[0];
      const wsUrl = `${wsProtocol}${wsHost}/ws/room/${meetingId}?token=${encodeURIComponent(token)}`;
      
      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      ws.onopen = () => { if (mounted) setConnected(true); };

      ws.onmessage = async (ev) => {
        if (!mounted) return;
        const msg = JSON.parse(ev.data);

        switch (msg.type) {
          case 'room_joined': {
            myPeerIdRef.current = msg.peer_id;
            setParticipantCount(msg.peers.length + 1);
            // Seed remote peer placeholders
            for (const p of msg.peers) {
              setRemoteStreams(prev => {
                const m = new Map(prev);
                if (!m.has(p.peer_id)) {
                  m.set(p.peer_id, { stream: new MediaStream(), role: p.role, name: p.name, mic: p.mic, camera: p.camera });
                }
                return m;
              });
            }
            // Teacher sends offers to all existing students
            if (role === 'teacher') {
              for (const p of msg.peers) {
                if (p.role === 'student') await sendOffer(p.peer_id);
              }
            }
            break;
          }
          case 'peer_joined': {
            setParticipantCount(prev => prev + 1);
            setRemoteStreams(prev => {
              const m = new Map(prev);
              if (!m.has(msg.peer_id)) {
                m.set(msg.peer_id, { stream: new MediaStream(), role: msg.role, name: msg.name, mic: true, camera: true });
              }
              return m;
            });
            // Teacher sends offer to every new student
            if (role === 'teacher' && msg.role === 'student') {
              await sendOffer(msg.peer_id);
            }
            break;
          }
          case 'peer_left': {
            setParticipantCount(prev => Math.max(1, prev - 1));
            pcsRef.current.get(msg.peer_id)?.close();
            pcsRef.current.delete(msg.peer_id);
            setRemoteStreams(prev => { const m = new Map(prev); m.delete(msg.peer_id); return m; });
            break;
          }
          case 'offer':
            await handleOffer(msg.from_peer_id, msg.sdp);
            break;
          case 'answer':
            await handleAnswer(msg.from_peer_id, msg.sdp);
            break;
          case 'ice':
            await handleIce(msg.from_peer_id, msg.candidate);
            break;
          case 'peer_media':
            setRemoteStreams(prev => {
              const m = new Map(prev);
              const existing = m.get(msg.peer_id);
              if (existing) m.set(msg.peer_id, { ...existing, mic: msg.mic, camera: msg.camera });
              return m;
            });
            break;
          case 'class_ended':
            cleanup();
            onEnd();
            break;
          case 'error':
            alert(msg.message);
            cleanup();
            onEnd();
            break;
        }
      };

      ws.onclose = () => { if (mounted) setConnected(false); };
    };

    init();

    // Timer
    const timer = setInterval(() => setElapsed(s => s + 1), 1000);

    return () => {
      mounted = false;
      clearInterval(timer);
      cleanup();
    };
  }, [meetingId]);

  const cleanup = () => {
    localStreamRef.current?.getTracks().forEach(t => t.stop());
    pcsRef.current.forEach(pc => pc.close());
    pcsRef.current.clear();
    wsRef.current?.close();
  };

  // ── Controls ──────────────────────────────────────────────────────────────
  const toggleMic = () => {
    const next = !micEnabled;
    localStreamRef.current?.getAudioTracks().forEach(t => { t.enabled = next; });
    setMicEnabled(next);
    wsRef.current?.send(JSON.stringify({ type: 'toggle_media', mic: next, camera: cameraEnabled }));
  };

  const toggleCamera = () => {
    const next = !cameraEnabled;
    localStreamRef.current?.getVideoTracks().forEach(t => { t.enabled = next; });
    setCameraEnabled(next);
    wsRef.current?.send(JSON.stringify({ type: 'toggle_media', mic: micEnabled, camera: next }));
  };

  const handleLeave = async () => {
    if (role === 'teacher') {
      wsRef.current?.send(JSON.stringify({ type: 'end_class' }));
      try {
        await apiFetch(`/live/end/${meetingId}`, { method: 'PATCH' });
      } catch (e) {
        console.error('Failed to mark class as ended:', e);
      }
    } else {
      wsRef.current?.send(JSON.stringify({ type: 'leave' }));
    }
    cleanup();
    onEnd();
  };

  // Duration formatting
  const fmt = (s: number) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

  const allPeers = Array.from(remoteStreams.entries());

  return (
    <div className="fixed inset-0 z-50 flex flex-col" style={{ backgroundColor: '#0d1117' }}>
      {/* ── Header ── */}
      <div className="flex items-center justify-between px-6 py-3 border-b border-white/5" style={{ backgroundColor: '#161b22' }}>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 px-3 py-1 rounded-full" style={{ backgroundColor: '#21c55d20' }}>
            <div className="h-2 w-2 rounded-full bg-green-500 animate-pulse" />
            <span className="text-green-400 text-xs font-bold uppercase tracking-wider">LIVE</span>
          </div>
          <h2 className="text-white font-bold">{subjectName ?? 'Live Class'}</h2>
        </div>
        <div className="flex items-center gap-4 text-gray-400 text-sm">
          <div className="flex items-center gap-1.5">
            {connected ? <Wifi size={14} className="text-green-400" /> : <WifiOff size={14} className="text-red-400" />}
            <span className={connected ? 'text-green-400' : 'text-red-400'}>{connected ? 'Connected' : 'Reconnecting…'}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Users size={14} />
            <span>{participantCount} participant{participantCount !== 1 ? 's' : ''}</span>
          </div>
          <span className="font-mono">{fmt(elapsed)}</span>
        </div>
      </div>

      {/* ── Video Grid ── */}
      <div className="flex-1 overflow-auto p-4">
        <div className={`grid gap-4 h-full ${
          allPeers.length === 0 ? 'grid-cols-1' :
          allPeers.length === 1 ? 'grid-cols-2' :
          allPeers.length <= 3 ? 'grid-cols-2' :
          'grid-cols-3'
        }`}>
          {/* Local (self) tile */}
          <div className="relative rounded-2xl overflow-hidden bg-[#1a2535] flex items-center justify-center aspect-video">
            {cameraEnabled ? (
              <video ref={localVideoRef} autoPlay playsInline muted className="w-full h-full object-cover scale-x-[-1]" />
            ) : (
              <div className="flex flex-col items-center gap-2">
                <div className="h-16 w-16 rounded-full flex items-center justify-center text-2xl font-bold text-white"
                  style={{ background: role === 'teacher' ? 'linear-gradient(135deg,#9b51e0,#e040fb)' : 'linear-gradient(135deg,#20ABDC,#41D35E)' }}>
                  {role === 'teacher' ? 'T' : 'S'}
                </div>
                <span className="text-gray-400 text-sm">Camera off</span>
              </div>
            )}
            <div className="absolute bottom-2 left-2 right-2 flex items-center justify-between">
              <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-black/60 text-white backdrop-blur-sm">
                You ({role})
              </span>
              {!micEnabled && <span className="p-1 rounded-full bg-red-500/80"><MicOff size={12} className="text-white" /></span>}
            </div>
          </div>

          {/* Remote peer tiles */}
          {allPeers.map(([peerId, peer]) => (
            <RemoteVideoTile key={peerId} peerId={peerId} peer={peer} />
          ))}

          {/* Empty states */}
          {allPeers.length === 0 && (
            <div className="rounded-2xl border-2 border-dashed border-white/10 flex flex-col items-center justify-center aspect-video text-gray-500">
              <Users size={32} className="mb-3 opacity-40" />
              <p className="text-sm">
                {role === 'teacher' ? 'Waiting for students to join…' : 'Connecting to class…'}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* ── Controls Bar ── */}
      <div className="flex items-center justify-center gap-4 py-5 border-t border-white/5" style={{ backgroundColor: '#161b22' }}>
        {/* Mic */}
        <button
          onClick={toggleMic}
          title={micEnabled ? 'Mute microphone' : 'Unmute microphone'}
          className="h-12 w-12 rounded-full flex items-center justify-center transition-all duration-200 hover:scale-110"
          style={{ backgroundColor: micEnabled ? '#273343' : '#ef4444', color: 'white' }}>
          {micEnabled ? <Mic size={20} /> : <MicOff size={20} />}
        </button>

        {/* Camera */}
        <button
          onClick={toggleCamera}
          title={cameraEnabled ? 'Turn off camera' : 'Turn on camera'}
          className="h-12 w-12 rounded-full flex items-center justify-center transition-all duration-200 hover:scale-110"
          style={{ backgroundColor: cameraEnabled ? '#273343' : '#ef4444', color: 'white' }}>
          {cameraEnabled ? <Video size={20} /> : <VideoOff size={20} />}
        </button>

        {/* Leave / End */}
        <button
          onClick={handleLeave}
          title={role === 'teacher' ? 'End class for everyone' : 'Leave class'}
          className="h-12 px-6 rounded-full flex items-center gap-2 font-bold text-white transition-all duration-200 hover:scale-105"
          style={{ backgroundColor: '#ef4444' }}>
          <PhoneOff size={18} />
          {role === 'teacher' ? 'End Class' : 'Leave'}
        </button>
      </div>
    </div>
  );
}
