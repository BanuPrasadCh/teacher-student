import { useState, useEffect, useCallback } from 'react';
import { apiFetch } from '../../api';
import { Radio, UserCheck, Clock, PlayCircle, Calendar } from 'lucide-react';
import LiveRoom from '../shared/LiveRoom';

interface Props {
  studentId: string;
}

export default function LiveClassView({ studentId: _studentId }: Props) {
  const [liveClasses, setLiveClasses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [joined, setJoined] = useState<{ meetingId: string; subjectName: string } | null>(null);

  const fetchActive = useCallback(async () => {
    try {
      const data = await apiFetch('/live/active');
      setLiveClasses(data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, []);

  // Poll every 6 seconds for live classes
  useEffect(() => {
    fetchActive();
    const interval = setInterval(fetchActive, 6000);
    return () => clearInterval(interval);
  }, [fetchActive]);

  if (joined) {
    return (
      <LiveRoom
        meetingId={joined.meetingId}
        role="student"
        subjectName={joined.subjectName}
        onEnd={() => { setJoined(null); fetchActive(); }}
      />
    );
  }

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-10 w-10 border-t-2" style={{ borderColor: '#20ABDC' }}></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold text-white">Live Classes</h2>
        <span className="text-xs text-gray-400 flex items-center gap-1">
          <div className="h-2 w-2 rounded-full bg-green-400 animate-pulse" />
          Auto-refreshing every 6s
        </span>
      </div>

      {liveClasses.length === 0 ? (
        <div className="flex flex-col items-center justify-center h-64 rounded-2xl"
          style={{ backgroundColor: '#273343', border: '1px solid rgba(255,255,255,0.04)' }}>
          <Radio size={40} className="mb-4 opacity-30 text-gray-400" />
          <p className="text-gray-400 font-medium">No live classes right now</p>
          <p className="text-gray-500 text-sm mt-1">This page auto-updates when your teacher starts a class</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {liveClasses.map(cls => {
            const started = new Date(cls.started_at);
            const minsAgo = Math.floor((Date.now() - started.getTime()) / 60000);
            return (
              <div key={cls.meeting_id}
                className="p-6 rounded-2xl relative overflow-hidden"
                style={{ backgroundColor: '#273343', border: '1px solid rgba(32,171,220,0.25)' }}>
                {/* Glow background */}
                <div className="absolute inset-0 pointer-events-none opacity-5"
                  style={{ background: 'radial-gradient(circle at top right, #20ABDC, transparent)' }} />

                <div className="flex items-center gap-2 mb-4">
                  <div className="flex items-center gap-2 px-3 py-1 rounded-full" style={{ backgroundColor: '#20ABDC20' }}>
                    <div className="h-2 w-2 rounded-full bg-cyan-400 animate-pulse" />
                    <span className="text-cyan-400 text-xs font-bold uppercase tracking-wider">LIVE NOW</span>
                  </div>
                </div>

                <h3 className="text-xl font-bold text-white mb-1">{cls.subject_name}</h3>
                <div className="flex items-center gap-4 text-sm mb-5" style={{ color: '#818FA6' }}>
                  <div className="flex items-center gap-1.5">
                    <UserCheck size={14} />
                    <span>{cls.teacher_name}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Clock size={14} />
                    <span>Started {minsAgo < 1 ? 'just now' : `${minsAgo}m ago`}</span>
                  </div>
                </div>

                <button
                  onClick={() => setJoined({ meetingId: cls.meeting_id, subjectName: cls.subject_name })}
                  className="w-full py-3 rounded-xl font-bold text-white flex items-center justify-center gap-2 transition-all hover:scale-[1.02]"
                  style={{ background: 'linear-gradient(135deg, #20ABDC, #41D35E)' }}>
                  <Radio size={18} />
                  Join Live Class
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* Previous Classes Section */}
      <div className="pt-8">
        <h2 className="text-xl font-bold text-white mb-4">Previous Classes</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[
            { id: 1, title: 'Introduction to Calculus', subject: 'Mathematics', date: 'Oct 10, 2023', duration: '45m', link: 'https://www.youtube.com/watch?v=WUvTyaaNkzM' }, // 3Blue1Brown Essence of Calculus
            { id: 2, title: 'Laws of Motion', subject: 'Physics', date: 'Oct 8, 2023', duration: '50m', link: 'https://www.youtube.com/watch?v=kKKM8Y-u7ds' },   // CrashCourse Physics
            { id: 3, title: 'Chemical Bonding', subject: 'Chemistry', date: 'Oct 5, 2023', duration: '55m', link: 'https://www.youtube.com/watch?v=QXT4OVM4vXI' }, // CrashCourse Chemistry
          ].map(cls => (
            <div key={cls.id} className="p-5 rounded-2xl flex flex-col transition-all hover:scale-[1.02]"
              style={{ backgroundColor: '#273343', border: '1px solid rgba(255,255,255,0.04)' }}>
              
              <div className="mb-3 flex justify-between items-start">
                <span className="text-xs font-bold px-2.5 py-1 rounded-md" style={{ backgroundColor: 'rgba(32,171,220,0.15)', color: '#20ABDC' }}>
                  {cls.subject}
                </span>
                <div className="flex items-center gap-1 text-xs text-gray-500">
                  <Clock size={12} />
                  {cls.duration}
                </div>
              </div>
              
              <h3 className="text-white font-semibold mb-2 flex-1">{cls.title}</h3>
              
              <div className="flex items-center justify-between mt-auto pt-4 border-t" style={{ borderColor: 'rgba(255,255,255,0.05)' }}>
                <div className="flex items-center gap-1.5 text-xs text-gray-400">
                  <Calendar size={14} />
                  {cls.date}
                </div>
                <a href={cls.link} target="_blank" rel="noreferrer" 
                   className="flex items-center gap-1.5 text-sm font-medium transition-colors hover:text-white"
                   style={{ color: '#41D35E' }}>
                  <PlayCircle size={16} />
                  Watch
                </a>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
