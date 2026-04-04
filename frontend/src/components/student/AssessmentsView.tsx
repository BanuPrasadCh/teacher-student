import { useState, useEffect } from 'react';
import { apiFetch } from '../../api';
import { FileText, Clock, PlayCircle } from 'lucide-react';
import TakeQuizView from './TakeQuizView';

export default function AssessmentsView({ studentId }: { studentId: string }) {
  const [quizzes, setQuizzes] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'pending' | 'completed' | 'missed'>('pending');
  const [takingQuiz, setTakingQuiz] = useState<number | null>(null);

  const fetchQuizzes = () => {
    setLoading(true);
    apiFetch(`/student/${studentId}/quizzes`)
      .then(d => { setQuizzes(d); setLoading(false); })
      .catch(console.error);
  };

  useEffect(() => { fetchQuizzes(); }, [studentId]);

  if (takingQuiz !== null) {
    return <TakeQuizView studentId={studentId} quizId={takingQuiz} onBack={() => { setTakingQuiz(null); fetchQuizzes(); }} />;
  }

  if (loading) return (
    <div className="flex justify-center items-center h-64">
      <div className="animate-spin rounded-full h-10 w-10 border-t-2" style={{ borderColor: '#20ABDC' }}></div>
    </div>
  );

  const filtered = quizzes.filter(q => q.status === filter);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold text-white mb-2">Assessments</h2>
        <div className="flex gap-2">
          {(['pending', 'completed', 'missed'] as const).map(f => (
            <button key={f} onClick={() => setFilter(f)}
              className="px-4 py-1.5 rounded-full text-xs font-medium transition-all capitalize"
              style={{
                backgroundColor: filter === f ? 'rgba(32,171,220,0.2)' : 'rgba(129,143,166,0.1)',
                color: filter === f ? '#20ABDC' : '#818FA6',
                border: filter === f ? '1px solid rgba(32,171,220,0.3)' : '1px solid transparent'
              }}>
              {f} ({quizzes.filter(q => q.status === f).length})
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filtered.map(q => (
          <div key={q.id} className="p-5 rounded-xl space-y-4 transition-transform hover:scale-[1.02]" 
            style={{ backgroundColor: '#273343', border: '1px solid rgba(255,255,255,0.04)' }}>
            <div className="flex justify-between items-start">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-lg" style={{ backgroundColor: 'rgba(32,171,220,0.1)' }}>
                  <FileText size={16} style={{ color: '#20ABDC' }} />
                </div>
                <h3 className="text-white font-semibold">{q.title}</h3>
              </div>
            </div>

            <p className="text-xs" style={{ color: '#818FA6' }}>{q.subject}</p>

            <div className="flex items-center justify-between text-xs" style={{ color: '#818FA6' }}>
              <span className="flex items-center gap-1"><FileText size={12}/> {q.questions} Questions</span>
              <span className="flex items-center gap-1"><Clock size={12}/> {q.deadline ? new Date(q.deadline).toLocaleDateString() : 'No deadline'}</span>
            </div>

            {filter === 'pending' && (
              <button onClick={() => setTakingQuiz(q.id)}
                className="w-full mt-2 py-2 rounded-lg text-sm font-bold flex items-center justify-center gap-2 transition-all"
                style={{ backgroundColor: 'rgba(32,171,220,0.1)', color: '#20ABDC', border: '1px solid rgba(32,171,220,0.3)' }}>
                <PlayCircle size={16} /> Take Quiz
              </button>
            )}

            {filter === 'completed' && (
              <div className="mt-2 text-center p-3 rounded-lg" style={{ backgroundColor: 'rgba(17,13,17,0.5)' }}>
                <p className="text-[10px] uppercase tracking-wider mb-1" style={{ color: '#818FA6' }}>Score</p>
                <p className="text-xl font-bold" style={{ color: q.score_pct >= q.passing_pct ? '#41D35E' : '#ff4a4a' }}>
                  {q.score_pct}%
                </p>
              </div>
            )}
            
            {filter === 'missed' && (
              <div className="mt-2 text-center p-2 rounded-lg opacity-50" style={{ backgroundColor: 'rgba(255,74,74,0.1)' }}>
                <p className="text-sm font-bold text-red-400">Missed Deadline</p>
              </div>
            )}
          </div>
        ))}
      </div>

      {filtered.length === 0 && (
        <div className="flex flex-col items-center justify-center h-48 rounded-xl" style={{ backgroundColor: '#273343', border: '1px solid rgba(255,255,255,0.04)' }}>
          <p style={{ color: '#818FA6' }}>No {filter} quizzes found.</p>
        </div>
      )}
    </div>
  );
}
