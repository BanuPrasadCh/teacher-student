import { useState, useEffect } from 'react';
import { apiFetch } from '../../api';
import { ChevronLeft, CheckCircle, XCircle } from 'lucide-react';

export default function TakeQuizView({ studentId, quizId, onBack }: { studentId: string, quizId: number, onBack: () => void }) {
  const [quiz, setQuiz] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    apiFetch(`/student/${studentId}/quizzes/${quizId}`)
      .then(d => { setQuiz(d); setLoading(false); })
      .catch(e => { setError(e.message); setLoading(false); });
  }, [studentId, quizId]);

  const handleSubmit = async () => {
    // Check if all answered
    if (Object.keys(answers).length < quiz.questions.length && !window.confirm("You have unanswered questions. Submit anyway?")) {
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiFetch(`/student/${studentId}/quizzes/${quizId}/submit`, {
        method: 'POST',
        body: JSON.stringify({ answers })
      });
      setResult(res);
    } catch (e: any) {
      setError(e.message);
    }
    setSubmitting(false);
  };

  if (loading) return (
    <div className="flex justify-center items-center h-64">
      <div className="animate-spin rounded-full h-10 w-10 border-t-2" style={{ borderColor: '#20ABDC' }}></div>
    </div>
  );

  if (error) return (
    <div className="space-y-4 text-center py-10">
      <p style={{ color: '#ff4a4a' }}>{error}</p>
      <button onClick={onBack} className="text-sm px-4 py-2 bg-gray-800 rounded-lg text-white">Go Back</button>
    </div>
  );

  if (result) return (
    <div className="max-w-2xl mx-auto p-8 rounded-xl text-center space-y-6" style={{ backgroundColor: '#273343', border: '1px solid rgba(255,255,255,0.04)' }}>
      <div className="flex justify-center mb-4">
        {result.passed ? <CheckCircle size={64} style={{ color: '#41D35E' }} /> : <XCircle size={64} style={{ color: '#ff4a4a' }} />}
      </div>
      <h2 className="text-3xl font-bold text-white">{result.passed ? 'Quiz Passed! 🎉' : 'Quiz Failed'}</h2>
      <div className="flex justify-center gap-8">
        <div>
          <p className="text-[10px] uppercase tracking-wider" style={{ color: '#818FA6' }}>Your Score</p>
          <p className="text-2xl font-bold" style={{ color: result.passed ? '#41D35E' : '#ff4a4a' }}>{result.score} / {result.total}</p>
        </div>
        <div>
          <p className="text-[10px] uppercase tracking-wider" style={{ color: '#818FA6' }}>Percentage</p>
          <p className="text-2xl font-bold text-white">{result.percentage.toFixed(1)}%</p>
        </div>
      </div>
      <button onClick={onBack} className="mt-6 px-6 py-3 rounded-lg text-sm font-bold w-full transition-all"
        style={{ backgroundColor: '#20ABDC', color: '#110D11' }}>
        Back to Assessments
      </button>
    </div>
  );

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex items-center justify-between pb-4" style={{ borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
        <button onClick={onBack} className="flex items-center gap-1 text-sm font-medium transition-colors" style={{ color: '#818FA6' }}>
          <ChevronLeft size={16} /> Cancel
        </button>
        <div className="text-center">
          <h2 className="text-xl font-bold text-white mb-1">{quiz.title}</h2>
          <p className="text-xs" style={{ color: '#20ABDC' }}>{quiz.subject} · {quiz.questions.length} Questions</p>
        </div>
        <div className="w-16"></div> {/* spacer */}
      </div>

      <div className="space-y-6">
        {quiz.questions.map((q: any, i: number) => (
          <div key={q.id} className="p-6 rounded-xl space-y-4" style={{ backgroundColor: '#273343', border: '1px solid rgba(255,255,255,0.04)' }}>
            <p className="font-semibold text-white"><span style={{ color: '#20ABDC' }}>{i + 1}.</span> {q.question}</p>
            <div className="space-y-2">
              {q.options.map((opt: string, optIdx: number) => {
                const optVal = optIdx + 1;
                const isSelected = answers[q.id] === optVal;
                return (
                  <div key={optIdx} 
                    onClick={() => setAnswers({ ...answers, [q.id]: optVal })}
                    className="p-3 rounded-lg flex items-center gap-3 cursor-pointer transition-colors"
                    style={{ 
                      backgroundColor: isSelected ? 'rgba(32,171,220,0.1)' : 'rgba(17,13,17,0.5)',
                      border: isSelected ? '1px solid rgba(32,171,220,0.5)' : '1px solid transparent'
                    }}>
                    <div className="w-4 h-4 rounded-full border flex items-center justify-center" 
                      style={{ borderColor: isSelected ? '#20ABDC' : '#818FA6' }}>
                      {isSelected && <div className="w-2 h-2 rounded-full" style={{ backgroundColor: '#20ABDC' }}></div>}
                    </div>
                    <span className="text-sm" style={{ color: isSelected ? '#fff' : '#e5e7eb' }}>{opt}</span>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      <div className="sticky bottom-6 flex justify-end">
        <button onClick={handleSubmit} disabled={submitting}
          className="px-8 py-3 rounded-xl shadow-xl text-sm font-bold transition-all hover:-translate-y-1"
          style={{ backgroundColor: '#41D35E', color: '#110D11' }}>
          {submitting ? 'Submitting...' : 'Submit Quiz'}
        </button>
      </div>
    </div>
  );
}
