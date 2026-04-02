import { useState, useEffect, useRef } from 'react';
import { apiFetch } from '../../api';
import { Send } from 'lucide-react';

interface Props { teacherId: string; subjectId?: number; subjects: any[]; }

export default function MessagesView({ teacherId, subjectId, subjects }: Props) {
  const [selectedSubject, setSelectedSubject] = useState<number | null>(subjectId || null);
  const [messages, setMessages] = useState<any[]>([]);
  const [newMsg, setNewMsg] = useState('');
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (subjectId) setSelectedSubject(subjectId);
  }, [subjectId]);

  useEffect(() => {
    if (!selectedSubject) return;
    setLoading(true);
    apiFetch(`/teacher/${teacherId}/messages?subject_id=${selectedSubject}`)
      .then(d => { setMessages(d); setLoading(false); })
      .catch(e => { console.error(e); setLoading(false); });
  }, [selectedSubject, teacherId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = async () => {
    if (!newMsg.trim() || !selectedSubject) return;
    setSending(true);
    try {
      await apiFetch(`/teacher/${teacherId}/messages`, {
        method: 'POST',
        body: JSON.stringify({ subject_id: selectedSubject, content: newMsg.trim() })
      });
      setNewMsg('');
      // Refresh messages
      const fresh = await apiFetch(`/teacher/${teacherId}/messages?subject_id=${selectedSubject}`);
      setMessages(fresh);
    } catch (e) { console.error(e); }
    setSending(false);
  };

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-bold text-white">Messages</h2>

      {/* Subject tabs */}
      <div className="flex gap-2 flex-wrap">
        {subjects.map(s => (
          <button key={s.id} onClick={() => setSelectedSubject(s.id)}
            className="px-4 py-2 rounded-lg text-sm font-medium transition-all"
            style={{
              backgroundColor: selectedSubject === s.id ? 'rgba(32,171,220,0.2)' : '#273343',
              color: selectedSubject === s.id ? '#20ABDC' : '#818FA6',
              border: selectedSubject === s.id ? '1px solid rgba(32,171,220,0.3)' : '1px solid rgba(255,255,255,0.04)'
            }}>
            {s.name}
          </button>
        ))}
      </div>

      {!selectedSubject ? (
        <div className="flex items-center justify-center h-64 rounded-xl"
          style={{ backgroundColor: '#273343', border: '1px solid rgba(255,255,255,0.04)' }}>
          <p style={{ color: '#818FA6' }}>Select a subject to view messages</p>
        </div>
      ) : (
        <div className="rounded-xl flex flex-col" style={{ backgroundColor: '#273343', border: '1px solid rgba(255,255,255,0.04)', height: 'calc(100vh - 280px)' }}>
          {/* Messages area */}
          <div className="flex-1 overflow-y-auto p-5 space-y-4">
            {loading ? (
              <div className="flex justify-center items-center h-32">
                <div className="animate-spin rounded-full h-8 w-8 border-t-2" style={{ borderColor: '#20ABDC' }}></div>
              </div>
            ) : messages.length === 0 ? (
              <p className="text-center py-8" style={{ color: '#818FA6' }}>No messages yet. Start the conversation!</p>
            ) : messages.map(m => {
              const isTeacher = m.role === 'teacher';
              return (
                <div key={m.id} className={`flex ${isTeacher ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[70%] ${isTeacher ? 'order-2' : ''}`}>
                    <div className="flex items-center gap-2 mb-1">
                      {!isTeacher && (
                        <div className="h-6 w-6 rounded-full flex items-center justify-center text-[10px] font-bold"
                          style={{ backgroundColor: 'rgba(65,211,94,0.2)', color: '#41D35E' }}>
                          {m.sender_name[0]}
                        </div>
                      )}
                      <span className="text-[10px] font-medium" style={{ color: '#818FA6' }}>
                        {m.sender_name}
                      </span>
                      <span className="text-[9px]" style={{ color: '#818FA6', opacity: 0.6 }}>
                        {new Date(m.timestamp).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                    <div className="px-4 py-2.5 rounded-xl text-sm"
                      style={{
                        backgroundColor: isTeacher ? 'rgba(32,171,220,0.15)' : 'rgba(17,13,17,0.6)',
                        color: '#e5e7eb',
                        borderBottomRightRadius: isTeacher ? 4 : 16,
                        borderBottomLeftRadius: isTeacher ? 16 : 4,
                      }}>
                      {m.content}
                    </div>
                  </div>
                </div>
              );
            })}
            <div ref={bottomRef} />
          </div>

          {/* Input area */}
          <div className="p-4" style={{ borderTop: '1px solid rgba(129,143,166,0.1)' }}>
            <div className="flex gap-3">
              <input
                type="text"
                value={newMsg}
                onChange={e => setNewMsg(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && handleSend()}
                placeholder="Type a message..."
                className="flex-1 text-sm py-2.5 px-4 rounded-lg focus:outline-none"
                style={{ backgroundColor: 'rgba(17,13,17,0.6)', border: '1px solid rgba(129,143,166,0.15)', color: '#e5e7eb' }}
              />
              <button
                onClick={handleSend}
                disabled={sending || !newMsg.trim()}
                className="px-4 py-2.5 rounded-lg transition-all flex items-center gap-2"
                style={{
                  backgroundColor: newMsg.trim() ? '#20ABDC' : 'rgba(129,143,166,0.2)',
                  color: newMsg.trim() ? '#110D11' : '#818FA6',
                  cursor: newMsg.trim() ? 'pointer' : 'not-allowed'
                }}>
                <Send size={16} />
                <span className="text-sm font-medium">Send</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
