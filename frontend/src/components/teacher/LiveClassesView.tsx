import { useState, useEffect } from 'react';
import { apiFetch } from '../../api';
import { Video, Calendar, Clock, Users, Play, CheckCircle, Radio, ChevronDown } from 'lucide-react';
import LiveRoom from '../shared/LiveRoom';

interface Props {
  teacherId: string;
  subjectId?: number;
  subjects?: { id: number; name: string; classroom_id: number; class_no: string }[];
}

export default function LiveClassesView({ teacherId, subjectId, subjects = [] }: Props) {
  const [classes, setClasses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [liveSession, setLiveSession] = useState<{ meetingId: string; subjectName: string } | null>(null);
  const [starting, setStarting] = useState(false);

  // For subject picker when no subjectId is pre-selected
  const [pickedSubjectId, setPickedSubjectId] = useState<number>(subjectId ?? (subjects[0]?.id ?? 0));

  const subjectParam = subjectId ? `?subject_id=${subjectId}` : '';

  useEffect(() => {
    setLoading(true);
    apiFetch(`/teacher/${teacherId}/online-classes${subjectParam}`)
      .then(d => { setClasses(d); setLoading(false); })
      .catch(e => { console.error(e); setLoading(false); });
  }, [teacherId, subjectId]);

  useEffect(() => {
    if (subjectId) setPickedSubjectId(subjectId);
    else if (subjects.length > 0 && !pickedSubjectId) setPickedSubjectId(subjects[0].id);
  }, [subjectId, subjects]);

  const handleStart = async () => {
    if (!pickedSubjectId) {
      alert('Please select a subject first using the filter at the top.');
      return;
    }
    setStarting(true);
    try {
      const res = await apiFetch('/live/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ subject_id: pickedSubjectId }),
      });
      const subName = subjects.find(s => s.id === pickedSubjectId)?.name ?? 'Live Class';
      setLiveSession({ meetingId: res.meeting_id, subjectName: subName });
    } catch (err: any) {
      alert(err.message ?? 'Failed to start class');
    } finally {
      setStarting(false);
    }
  };

  if (liveSession) {
    return (
      <LiveRoom
        meetingId={liveSession.meetingId}
        role="teacher"
        subjectName={liveSession.subjectName}
        onEnd={() => setLiveSession(null)}
      />
    );
  }

  if (loading) return (
    <div className="flex justify-center items-center h-64">
      <div className="animate-spin rounded-full h-10 w-10 border-t-2" style={{ borderColor: '#20ABDC' }}></div>
    </div>
  );

  const upcoming = classes.filter(c => c.is_upcoming);
  const past = classes.filter(c => !c.is_upcoming);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <h2 className="text-xl font-bold text-white">Live Classes</h2>

        <div className="flex items-center gap-3">
          {/* Subject picker — shown if no subject is pre-selected from top filter */}
          {!subjectId && subjects.length > 0 && (
            <div className="relative">
              <select
                value={pickedSubjectId}
                onChange={e => setPickedSubjectId(Number(e.target.value))}
                className="appearance-none pr-8 pl-3 py-2 rounded-lg text-sm font-medium text-white focus:outline-none"
                style={{ backgroundColor: '#273343', border: '1px solid rgba(255,255,255,0.1)' }}>
                {subjects.map(s => (
                  <option key={s.id} value={s.id}>{s.name} ({s.class_no})</option>
                ))}
              </select>
              <ChevronDown size={14} className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
            </div>
          )}

          <button
            onClick={handleStart}
            disabled={starting || !pickedSubjectId}
            className="flex items-center gap-2 px-5 py-2 rounded-lg text-sm font-bold transition-all hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed"
            style={{ backgroundColor: '#20ABDC', color: '#0d1117' }}>
            {starting ? (
              <><div className="h-4 w-4 rounded-full border-2 border-[#0d1117] border-t-transparent animate-spin" /> Starting…</>
            ) : (
              <><Radio size={16} /> Start Live Class</>
            )}
          </button>
        </div>
      </div>

      {/* Upcoming Classes */}
      {upcoming.length > 0 && (
        <div>
          <h3 className="text-sm font-semibold uppercase tracking-wider mb-3" style={{ color: '#41D35E' }}>
            Upcoming ({upcoming.length})
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {upcoming.map(c => {
              const date = new Date(c.scheduled_time);
              return (
                <div key={c.id} className="p-5 rounded-xl relative overflow-hidden transition-all duration-200 hover:scale-[1.01]"
                  style={{ backgroundColor: '#273343', border: '1px solid rgba(65,211,94,0.2)' }}>
                  <div className="absolute top-0 right-0 w-24 h-24 rounded-bl-full opacity-5" style={{ backgroundColor: '#41D35E' }} />
                  <div className="flex items-center gap-2 mb-3">
                    <Video size={18} style={{ color: '#41D35E' }} />
                    <span className="text-xs font-medium px-2 py-0.5 rounded-full"
                      style={{ backgroundColor: 'rgba(65,211,94,0.15)', color: '#41D35E' }}>Upcoming</span>
                  </div>
                  <h4 className="text-white font-semibold mb-3">{c.subject}</h4>
                  <div className="space-y-2 text-sm">
                    <div className="flex items-center gap-2" style={{ color: '#818FA6' }}>
                      <Calendar size={14} />
                      <span>{date.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}</span>
                    </div>
                    <div className="flex items-center gap-2" style={{ color: '#818FA6' }}>
                      <Clock size={14} />
                      <span>{date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} · {c.duration_minutes} min</span>
                    </div>
                  </div>
                  <button className="w-full mt-4 py-2 rounded-lg text-sm font-medium transition-all flex items-center justify-center gap-2"
                    style={{ backgroundColor: 'rgba(65,211,94,0.15)', color: '#41D35E', border: '1px solid rgba(65,211,94,0.3)' }}>
                    <Play size={14} /> Join Class
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Past Classes */}
      {past.length > 0 && (
        <div>
          <h3 className="text-sm font-semibold uppercase tracking-wider mb-3" style={{ color: '#818FA6' }}>
            Past Classes ({past.length})
          </h3>
          <div className="rounded-xl overflow-hidden" style={{ backgroundColor: '#273343', border: '1px solid rgba(255,255,255,0.04)' }}>
            {past.map((c, i) => {
              const date = new Date(c.scheduled_time);
              return (
                <div key={c.id} className="flex items-center justify-between px-5 py-4 transition-colors"
                  style={{ borderBottom: i < past.length - 1 ? '1px solid rgba(129,143,166,0.08)' : 'none' }}
                  onMouseEnter={e => (e.currentTarget.style.backgroundColor = '#1e2a38')}
                  onMouseLeave={e => (e.currentTarget.style.backgroundColor = 'transparent')}>
                  <div className="flex items-center gap-4">
                    <div className="h-10 w-10 rounded-lg flex items-center justify-center" style={{ backgroundColor: 'rgba(129,143,166,0.1)' }}>
                      <CheckCircle size={18} style={{ color: '#818FA6' }} />
                    </div>
                    <div>
                      <p className="text-white font-medium text-sm">{c.subject}</p>
                      <p className="text-xs" style={{ color: '#818FA6' }}>
                        {date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} · {c.duration_minutes} min
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Users size={14} style={{ color: '#818FA6' }} />
                    <span className="text-sm font-medium" style={{ color: '#20ABDC' }}>{c.attendees}</span>
                    <span className="text-xs" style={{ color: '#818FA6' }}>attended</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {classes.length === 0 && (
        <div className="flex flex-col items-center justify-center h-48 rounded-xl"
          style={{ backgroundColor: '#273343', border: '1px solid rgba(255,255,255,0.04)' }}>
          <Video size={40} style={{ color: '#818FA6', opacity: 0.3 }} className="mb-3" />
          <p style={{ color: '#818FA6' }}>No classes scheduled yet</p>
        </div>
      )}
    </div>
  );
}
