import { useState, useEffect } from 'react';
import { apiFetch } from '../../api';
import { Clock, CheckCircle, AlertCircle, FileText, Plus, X, ChevronLeft, XCircle, UserX } from 'lucide-react';

interface Props { teacherId: string; subjectId?: number; }

export default function AssessmentsView({ teacherId, subjectId }: Props) {
  const [quizzes, setQuizzes] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'active' | 'past'>('all');
  const [showCreate, setShowCreate] = useState(false);
  const [quizDetail, setQuizDetail] = useState<any>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [subjects, setSubjects] = useState<any[]>([]);

  const subjectParam = subjectId ? `?subject_id=${subjectId}` : '';

  const fetchQuizzes = () => {
    setLoading(true);
    apiFetch(`/teacher/${teacherId}/quizzes${subjectParam}`)
      .then(d => { setQuizzes(d); setLoading(false); })
      .catch(e => { console.error(e); setLoading(false); });
  };

  useEffect(() => { fetchQuizzes(); }, [teacherId, subjectId]);

  useEffect(() => {
    apiFetch(`/teacher/${teacherId}/subjects`).then(setSubjects).catch(console.error);
  }, [teacherId]);

  const openDetail = (quizId: number) => {
    setDetailLoading(true);
    apiFetch(`/teacher/${teacherId}/quizzes/${quizId}/detail`)
      .then(d => { setQuizDetail(d); setDetailLoading(false); })
      .catch(e => { console.error(e); setDetailLoading(false); });
  };

  const filtered = quizzes.filter(q => {
    if (filter === 'active') return q.is_active;
    if (filter === 'past') return !q.is_active;
    return true;
  });

  if (loading) return (
    <div className="flex justify-center items-center h-64">
      <div className="animate-spin rounded-full h-10 w-10 border-t-2" style={{ borderColor: '#20ABDC' }}></div>
    </div>
  );

  // ─── Quiz Detail View ───
  if (quizDetail) return (
    <QuizDetailView detail={quizDetail} onBack={() => setQuizDetail(null)} detailLoading={detailLoading} />
  );

  // ─── Create Quiz Form ───
  if (showCreate) return (
    <CreateQuizForm
      teacherId={teacherId}
      subjectId={subjectId}
      subjects={subjects}
      onClose={() => setShowCreate(false)}
      onCreated={() => { setShowCreate(false); fetchQuizzes(); }}
    />
  );

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <h2 className="text-xl font-bold text-white">Assessment Management</h2>
        <div className="flex gap-3 items-center">
          <div className="flex gap-2">
            {(['all', 'active', 'past'] as const).map(f => (
              <button key={f} onClick={() => setFilter(f)}
                className="px-4 py-1.5 rounded-full text-xs font-medium transition-all capitalize"
                style={{
                  backgroundColor: filter === f ? 'rgba(32,171,220,0.2)' : 'rgba(129,143,166,0.1)',
                  color: filter === f ? '#20ABDC' : '#818FA6',
                  border: filter === f ? '1px solid rgba(32,171,220,0.3)' : '1px solid transparent'
                }}>
                {f}
              </button>
            ))}
          </div>
          <button onClick={() => setShowCreate(true)}
            className="flex items-center gap-2 px-4 py-1.5 rounded-lg text-sm font-medium transition-all"
            style={{ backgroundColor: '#20ABDC', color: '#110D11' }}>
            <Plus size={16} /> Create Quiz
          </button>
        </div>
      </div>

      {filtered.length === 0 ? (
        <p className="text-center py-8" style={{ color: '#818FA6' }}>No quizzes found.</p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map(q => (
            <div key={q.id} className="p-5 rounded-xl transition-all duration-200 hover:scale-[1.01] cursor-pointer"
              style={{ backgroundColor: '#273343', border: '1px solid rgba(255,255,255,0.04)' }}
              onClick={() => openDetail(q.id)}>
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center gap-2">
                  <FileText size={18} style={{ color: '#20ABDC' }} />
                  <h3 className="text-white font-semibold text-sm">{q.title}</h3>
                </div>
                <span className="text-[10px] px-2 py-0.5 rounded-full font-medium"
                  style={{
                    backgroundColor: q.is_active ? 'rgba(65,211,94,0.15)' : 'rgba(129,143,166,0.15)',
                    color: q.is_active ? '#41D35E' : '#818FA6'
                  }}>
                  {q.is_active ? 'Active' : 'Closed'}
                </span>
              </div>
              <p className="text-xs mb-4" style={{ color: '#818FA6' }}>{q.subject}</p>
              <div className="grid grid-cols-3 gap-3 mb-4">
                <div className="text-center p-2 rounded-lg" style={{ backgroundColor: 'rgba(17,13,17,0.5)' }}>
                  <p className="text-white font-bold text-lg">{q.questions}</p>
                  <p className="text-[10px]" style={{ color: '#818FA6' }}>Questions</p>
                </div>
                <div className="text-center p-2 rounded-lg" style={{ backgroundColor: 'rgba(17,13,17,0.5)' }}>
                  <p className="text-white font-bold text-lg">{q.submissions}</p>
                  <p className="text-[10px]" style={{ color: '#818FA6' }}>Submissions</p>
                </div>
                <div className="text-center p-2 rounded-lg" style={{ backgroundColor: 'rgba(17,13,17,0.5)' }}>
                  <p className="font-bold text-lg" style={{ color: q.avg_score !== null ? '#41D35E' : '#818FA6' }}>
                    {q.avg_score !== null ? `${((q.avg_score / q.total_questions) * 100).toFixed(0)}%` : '—'}
                  </p>
                  <p className="text-[10px]" style={{ color: '#818FA6' }}>Avg Score</p>
                </div>
              </div>
              <div className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-1.5" style={{ color: '#818FA6' }}>
                  <CheckCircle size={12} />
                  <span>Pass: {q.passing_pct}%</span>
                </div>
                <div className="flex items-center gap-1.5" style={{ color: '#818FA6' }}>
                  <Clock size={12} />
                  <span>{q.deadline ? new Date(q.deadline).toLocaleDateString() : 'No deadline'}</span>
                </div>
              </div>
              <p className="text-[10px] mt-3 text-right" style={{ color: '#20ABDC' }}>Click to view details →</p>
            </div>
          ))}
        </div>
      )}

      {/* Subject-wise distribution */}
      {!subjectId && quizzes.length > 0 && (
        <div className="p-5 rounded-xl" style={{ backgroundColor: '#273343', border: '1px solid rgba(255,255,255,0.04)' }}>
          <h3 className="text-white font-semibold mb-3">Subject-wise Distribution</h3>
          <div className="flex gap-4 flex-wrap">
            {Object.entries(
              quizzes.reduce((acc: any, q: any) => { acc[q.subject] = (acc[q.subject] || 0) + 1; return acc; }, {})
            ).map(([subject, count]) => (
              <div key={subject} className="flex items-center gap-2 px-3 py-2 rounded-lg"
                style={{ backgroundColor: 'rgba(17,13,17,0.5)' }}>
                <AlertCircle size={14} style={{ color: '#20ABDC' }} />
                <span className="text-sm text-white">{subject}</span>
                <span className="text-xs font-bold" style={{ color: '#20ABDC' }}>{count as number}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ═══════════════════════════════════════════════
// Quiz Detail View
// ═══════════════════════════════════════════════
function QuizDetailView({ detail, onBack, detailLoading }: { detail: any; onBack: () => void; detailLoading: boolean }) {
  const [tab, setTab] = useState<'submitted' | 'not_submitted'>('submitted');

  if (detailLoading) return (
    <div className="flex justify-center items-center h-64">
      <div className="animate-spin rounded-full h-10 w-10 border-t-2" style={{ borderColor: '#20ABDC' }}></div>
    </div>
  );

  return (
    <div className="space-y-5">
      <button onClick={onBack} className="flex items-center gap-1 text-sm transition-colors"
        style={{ color: '#20ABDC' }}>
        <ChevronLeft size={16} /> Back to Quizzes
      </button>

      <div className="p-5 rounded-xl" style={{ backgroundColor: '#273343', border: '1px solid rgba(255,255,255,0.04)' }}>
        <div className="flex items-start justify-between mb-4">
          <div>
            <h2 className="text-xl font-bold text-white">{detail.title}</h2>
            <p className="text-sm" style={{ color: '#818FA6' }}>{detail.subject} · {detail.total_questions} questions · Pass: {detail.passing_pct}%</p>
          </div>
          <div className="text-right">
            <p className="text-2xl font-bold" style={{ color: '#20ABDC' }}>{detail.submission_count}/{detail.total_students}</p>
            <p className="text-xs" style={{ color: '#818FA6' }}>submitted</p>
          </div>
        </div>

        {/* Summary cards */}
        <div className="grid grid-cols-4 gap-3">
          <div className="text-center p-3 rounded-lg" style={{ backgroundColor: 'rgba(17,13,17,0.5)' }}>
            <p className="text-white font-bold text-lg">{detail.total_students}</p>
            <p className="text-[10px]" style={{ color: '#818FA6' }}>Total Students</p>
          </div>
          <div className="text-center p-3 rounded-lg" style={{ backgroundColor: 'rgba(17,13,17,0.5)' }}>
            <p className="font-bold text-lg" style={{ color: '#41D35E' }}>{detail.submission_count}</p>
            <p className="text-[10px]" style={{ color: '#818FA6' }}>Submitted</p>
          </div>
          <div className="text-center p-3 rounded-lg" style={{ backgroundColor: 'rgba(17,13,17,0.5)' }}>
            <p className="font-bold text-lg" style={{ color: '#ff4a4a' }}>{detail.not_submitted.length}</p>
            <p className="text-[10px]" style={{ color: '#818FA6' }}>Not Submitted</p>
          </div>
          <div className="text-center p-3 rounded-lg" style={{ backgroundColor: 'rgba(17,13,17,0.5)' }}>
            <p className="font-bold text-lg" style={{ color: '#41D35E' }}>
              {detail.submitted.length > 0
                ? `${(detail.submitted.filter((s: any) => s.passed).length / detail.submitted.length * 100).toFixed(0)}%`
                : '—'}
            </p>
            <p className="text-[10px]" style={{ color: '#818FA6' }}>Pass Rate</p>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2">
        <button onClick={() => setTab('submitted')}
          className="px-4 py-2 rounded-lg text-sm font-medium transition-all"
          style={{
            backgroundColor: tab === 'submitted' ? 'rgba(32,171,220,0.2)' : '#273343',
            color: tab === 'submitted' ? '#20ABDC' : '#818FA6',
            border: tab === 'submitted' ? '1px solid rgba(32,171,220,0.3)' : '1px solid rgba(255,255,255,0.04)'
          }}>
          ✅ Submitted ({detail.submission_count})
        </button>
        <button onClick={() => setTab('not_submitted')}
          className="px-4 py-2 rounded-lg text-sm font-medium transition-all"
          style={{
            backgroundColor: tab === 'not_submitted' ? 'rgba(255,74,74,0.15)' : '#273343',
            color: tab === 'not_submitted' ? '#ff4a4a' : '#818FA6',
            border: tab === 'not_submitted' ? '1px solid rgba(255,74,74,0.3)' : '1px solid rgba(255,255,255,0.04)'
          }}>
          ❌ Not Submitted ({detail.not_submitted.length})
        </button>
      </div>

      {/* Student Scores Table */}
      {tab === 'submitted' && (
        <div className="rounded-xl overflow-hidden" style={{ backgroundColor: '#273343', border: '1px solid rgba(255,255,255,0.04)' }}>
          <table className="w-full text-left text-sm">
            <thead>
              <tr style={{ backgroundColor: '#1e2a38' }}>
                <th className="px-4 py-3" style={{ color: '#818FA6' }}>#</th>
                <th className="px-4 py-3" style={{ color: '#818FA6' }}>Student</th>
                <th className="px-4 py-3" style={{ color: '#818FA6' }}>Score</th>
                <th className="px-4 py-3" style={{ color: '#818FA6' }}>Percentage</th>
                <th className="px-4 py-3" style={{ color: '#818FA6' }}>Status</th>
                <th className="px-4 py-3" style={{ color: '#818FA6' }}>Submitted</th>
              </tr>
            </thead>
            <tbody>
              {detail.submitted.map((s: any, i: number) => (
                <tr key={s.student_id} style={{ borderBottom: '1px solid rgba(129,143,166,0.08)' }}
                  onMouseEnter={e => (e.currentTarget.style.backgroundColor = '#1e2a38')}
                  onMouseLeave={e => (e.currentTarget.style.backgroundColor = 'transparent')}>
                  <td className="px-4 py-3" style={{ color: '#818FA6' }}>{i + 1}</td>
                  <td className="px-4 py-3 text-white font-medium">{s.student_name}</td>
                  <td className="px-4 py-3 text-white">{s.score}/{s.total}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <div className="w-20 h-1.5 rounded-full overflow-hidden" style={{ backgroundColor: 'rgba(129,143,166,0.2)' }}>
                        <div className="h-full rounded-full" style={{
                          width: `${s.percentage}%`,
                          backgroundColor: s.passed ? '#41D35E' : '#ff4a4a'
                        }}></div>
                      </div>
                      <span className="text-xs font-bold" style={{ color: s.passed ? '#41D35E' : '#ff4a4a' }}>
                        {s.percentage}%
                      </span>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    {s.passed
                      ? <span className="text-[10px] px-2 py-0.5 rounded-full" style={{ backgroundColor: 'rgba(65,211,94,0.15)', color: '#41D35E' }}>Passed</span>
                      : <span className="text-[10px] px-2 py-0.5 rounded-full" style={{ backgroundColor: 'rgba(255,74,74,0.12)', color: '#ff4a4a' }}>Failed</span>
                    }
                  </td>
                  <td className="px-4 py-3 text-xs" style={{ color: '#818FA6' }}>
                    {s.submitted_at ? new Date(s.submitted_at).toLocaleDateString() : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Not Submitted List */}
      {tab === 'not_submitted' && (
        <div className="rounded-xl overflow-hidden" style={{ backgroundColor: '#273343', border: '1px solid rgba(255,255,255,0.04)' }}>
          {detail.not_submitted.length === 0 ? (
            <p className="text-center py-8" style={{ color: '#818FA6' }}>All students have submitted! 🎉</p>
          ) : (
            <div className="divide-y" style={{ borderColor: 'rgba(129,143,166,0.08)' }}>
              {detail.not_submitted.map((s: any, i: number) => (
                <div key={s.student_id} className="flex items-center gap-3 px-5 py-3 transition-colors"
                  onMouseEnter={e => (e.currentTarget.style.backgroundColor = '#1e2a38')}
                  onMouseLeave={e => (e.currentTarget.style.backgroundColor = 'transparent')}>
                  <UserX size={16} style={{ color: '#ff4a4a' }} />
                  <span className="text-white text-sm">{s.student_name}</span>
                  <span className="ml-auto text-[10px] px-2 py-0.5 rounded-full"
                    style={{ backgroundColor: 'rgba(255,174,66,0.12)', color: '#ffae42' }}>Pending</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ═══════════════════════════════════════════════
// Create Quiz Form
// ═══════════════════════════════════════════════
function CreateQuizForm({ teacherId, subjectId, subjects, onClose, onCreated }: {
  teacherId: string; subjectId?: number; subjects: any[]; onClose: () => void; onCreated: () => void;
}) {
  const [title, setTitle] = useState('');
  const [selectedSubject, setSelectedSubject] = useState<number>(subjectId || subjects[0]?.id || 0);
  const [passingPct, setPassingPct] = useState(50);
  const [deadlineDays, setDeadlineDays] = useState(7);
  const [questions, setQuestions] = useState([
    { question_string: '', option_1: '', option_2: '', option_3: '', option_4: '', correct_option: 1 }
  ]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const addQuestion = () => {
    setQuestions([...questions, { question_string: '', option_1: '', option_2: '', option_3: '', option_4: '', correct_option: 1 }]);
  };

  const removeQuestion = (idx: number) => {
    if (questions.length <= 1) return;
    setQuestions(questions.filter((_, i) => i !== idx));
  };

  const updateQuestion = (idx: number, field: string, value: any) => {
    const updated = [...questions];
    (updated[idx] as any)[field] = value;
    setQuestions(updated);
  };

  const handleSubmit = async () => {
    if (!title.trim()) { setError('Title is required'); return; }
    if (questions.some(q => !q.question_string.trim() || !q.option_1.trim() || !q.option_2.trim())) {
      setError('All questions must have text and at least 2 options'); return;
    }
    setSubmitting(true); setError('');
    try {
      await apiFetch(`/teacher/${teacherId}/quizzes`, {
        method: 'POST',
        body: JSON.stringify({
          subject_id: selectedSubject, title: title.trim(),
          passing_percentage: passingPct, deadline_days: deadlineDays,
          questions
        })
      });
      onCreated();
    } catch (e: any) { setError(e.message); }
    setSubmitting(false);
  };

  const inputStyle = { backgroundColor: 'rgba(17,13,17,0.6)', border: '1px solid rgba(129,143,166,0.15)', color: '#e5e7eb' };

  return (
    <div className="space-y-5 max-w-3xl">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold text-white">Create New Quiz</h2>
        <button onClick={onClose} style={{ color: '#818FA6' }}><X size={20} /></button>
      </div>

      {error && (
        <div className="p-3 rounded-lg text-sm" style={{ backgroundColor: 'rgba(255,74,74,0.1)', border: '1px solid rgba(255,74,74,0.3)', color: '#ff4a4a' }}>
          {error}
        </div>
      )}

      <div className="p-5 rounded-xl space-y-4" style={{ backgroundColor: '#273343', border: '1px solid rgba(255,255,255,0.04)' }}>
        <div>
          <label className="text-xs font-semibold uppercase tracking-wider mb-1 block" style={{ color: '#818FA6' }}>Quiz Title</label>
          <input value={title} onChange={e => setTitle(e.target.value)}
            className="w-full text-sm py-2.5 px-4 rounded-lg focus:outline-none" style={inputStyle}
            placeholder="e.g. Chapter 5 - Algebra Test" />
        </div>
        <div className="grid grid-cols-3 gap-4">
          <div>
            <label className="text-xs font-semibold uppercase tracking-wider mb-1 block" style={{ color: '#818FA6' }}>Subject</label>
            <select value={selectedSubject} onChange={e => setSelectedSubject(Number(e.target.value))}
              className="w-full text-sm py-2.5 px-4 rounded-lg focus:outline-none" style={inputStyle}>
              {subjects.map((s: any) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </div>
          <div>
            <label className="text-xs font-semibold uppercase tracking-wider mb-1 block" style={{ color: '#818FA6' }}>Pass %</label>
            <input type="number" value={passingPct} onChange={e => setPassingPct(Number(e.target.value))}
              className="w-full text-sm py-2.5 px-4 rounded-lg focus:outline-none" style={inputStyle} min={0} max={100} />
          </div>
          <div>
            <label className="text-xs font-semibold uppercase tracking-wider mb-1 block" style={{ color: '#818FA6' }}>Deadline (days)</label>
            <input type="number" value={deadlineDays} onChange={e => setDeadlineDays(Number(e.target.value))}
              className="w-full text-sm py-2.5 px-4 rounded-lg focus:outline-none" style={inputStyle} min={1} />
          </div>
        </div>
      </div>

      {/* Questions */}
      <div className="space-y-4">
        <h3 className="text-white font-semibold">Questions ({questions.length})</h3>
        {questions.map((q, idx) => (
          <div key={idx} className="p-4 rounded-xl space-y-3" style={{ backgroundColor: '#273343', border: '1px solid rgba(255,255,255,0.04)' }}>
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium" style={{ color: '#20ABDC' }}>Q{idx + 1}</span>
              {questions.length > 1 && (
                <button onClick={() => removeQuestion(idx)} style={{ color: '#ff4a4a' }}><X size={16} /></button>
              )}
            </div>
            <input value={q.question_string} onChange={e => updateQuestion(idx, 'question_string', e.target.value)}
              className="w-full text-sm py-2 px-3 rounded-lg focus:outline-none" style={inputStyle}
              placeholder="Enter question..." />
            <div className="grid grid-cols-2 gap-2">
              {[1, 2, 3, 4].map(n => (
                <div key={n} className="flex items-center gap-2">
                  <input type="radio" name={`correct_${idx}`} checked={q.correct_option === n}
                    onChange={() => updateQuestion(idx, 'correct_option', n)}
                    className="accent-green-500" />
                  <input value={(q as any)[`option_${n}`]}
                    onChange={e => updateQuestion(idx, `option_${n}`, e.target.value)}
                    className="flex-1 text-sm py-1.5 px-3 rounded-lg focus:outline-none" style={inputStyle}
                    placeholder={`Option ${n}`} />
                </div>
              ))}
            </div>
            <p className="text-[10px]" style={{ color: '#818FA6' }}>Select the radio button next to the correct answer</p>
          </div>
        ))}
        <button onClick={addQuestion} className="w-full py-2.5 rounded-lg text-sm font-medium transition-all flex items-center justify-center gap-2"
          style={{ backgroundColor: 'rgba(32,171,220,0.1)', color: '#20ABDC', border: '1px dashed rgba(32,171,220,0.3)' }}>
          <Plus size={16} /> Add Question
        </button>
      </div>

      <button onClick={handleSubmit} disabled={submitting}
        className="w-full py-3 rounded-lg text-sm font-bold transition-all flex items-center justify-center"
        style={{ backgroundColor: '#20ABDC', color: '#110D11' }}>
        {submitting ? 'Creating...' : `Create Quiz (${questions.length} questions)`}
      </button>
    </div>
  );
}
