import { useState, useEffect } from 'react';
import { apiFetch } from '../../api';
import { BookOpen, FileText, TrendingUp, CheckCircle, Clock } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';

export default function DashboardOverview({ studentId, profile, onTabChange }: { studentId: string, profile: any, onTabChange: (tab: any) => void }) {
  const [stats, setStats] = useState<any>(null);
  const [recommended, setRecommended] = useState<any[]>([]);
  const [recent, setRecent] = useState<any[]>([]);
  const [analytics, setAnalytics] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    Promise.all([
      apiFetch(`/student/${studentId}/dashboard-stats`),
      apiFetch(`/student/${studentId}/recommended-quizzes`),
      apiFetch(`/student/${studentId}/recent-results`),
      apiFetch(`/student/${studentId}/analytics`)
    ]).then(([s, r, rec, a]) => {
      setStats(s); setRecommended(r); setRecent(rec); setAnalytics(a);
      setLoading(false);
    }).catch(console.error);
  }, [studentId]);

  if (loading) return (
    <div className="flex justify-center items-center h-64">
      <div className="animate-spin rounded-full h-10 w-10 border-t-2" style={{ borderColor: '#20ABDC' }}></div>
    </div>
  );

  const statCards = [
    { label: 'Active Courses', value: stats?.active_courses, icon: BookOpen, color: '#20ABDC' },
    { label: 'Quizzes Taken', value: stats?.quizzes_taken, icon: FileText, color: '#ffae42' },
    { label: 'Average Score', value: `${stats?.avg_score || 0}%`, icon: TrendingUp, color: '#41D35E' },
    { label: 'Quizzes Passed', value: stats?.quizzes_passed, icon: CheckCircle, color: '#41D35E' },
  ];

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="p-6 rounded-xl relative overflow-hidden" 
        style={{ background: 'linear-gradient(135deg, rgba(32,171,220,0.1), rgba(65,211,94,0.05))', border: '1px solid rgba(32,171,220,0.2)' }}>
        <div className="absolute -right-10 -top-10 w-48 h-48 rounded-full blur-3xl opacity-20" style={{ backgroundColor: '#20ABDC' }}></div>
        <h2 className="text-2xl font-bold text-white mb-2">Welcome back, {profile.name.split(' ')[0]}! 👋</h2>
        <p className="text-sm" style={{ color: '#818FA6' }}>Ready to conquer your classes today? You have {recommended.length} recommended quizzes waiting for you.</p>
        <button onClick={() => onTabChange('assessments')}
          className="mt-4 px-5 py-2 rounded-lg text-sm font-bold transition-all hover:scale-105"
          style={{ backgroundColor: '#20ABDC', color: '#110D11' }}>
          Take a Quiz
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {statCards.map((c, i) => (
          <div key={i} className="p-4 rounded-xl" style={{ backgroundColor: '#273343', border: '1px solid rgba(255,255,255,0.04)' }}>
            <c.icon size={20} style={{ color: c.color }} className="mb-2" />
            <p className="text-xs font-semibold uppercase tracking-wider mb-1" style={{ color: '#818FA6' }}>{c.label}</p>
            <p className="text-2xl font-bold text-white">{c.value}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Progress Chart */}
        <div className="lg:col-span-2 p-5 rounded-xl" style={{ backgroundColor: '#273343', border: '1px solid rgba(255,255,255,0.04)' }}>
          <h3 className="text-white font-semibold mb-4">Progress Tracking</h3>
          {analytics?.performance_trend?.length > 0 ? (
            <ResponsiveContainer width="100%" height={250}>
              <LineChart data={analytics.performance_trend}>
                <XAxis dataKey="date" tick={{ fill: '#818FA6', fontSize: 11 }} />
                <YAxis domain={[0, 100]} tick={{ fill: '#818FA6', fontSize: 11 }} />
                <Tooltip contentStyle={{ backgroundColor: '#1a2332', border: 'none', borderRadius: 8, color: '#fff' }} />
                <Line type="monotone" dataKey="score" stroke="#41D35E" strokeWidth={3} dot={{ r: 4, fill: '#41D35E' }} />
              </LineChart>
            </ResponsiveContainer>
          ) : <p className="text-center py-10" style={{ color: '#818FA6' }}>Complete a quiz to see your progress!</p>}
        </div>

        {/* Recommended Quizzes */}
        <div className="p-5 rounded-xl flex flex-col" style={{ backgroundColor: '#273343', border: '1px solid rgba(255,255,255,0.04)' }}>
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-white font-semibold">Recommended</h3>
            <button onClick={() => onTabChange('assessments')} className="text-xs" style={{ color: '#20ABDC' }}>View all</button>
          </div>
          
          <div className="flex-1 space-y-3">
            {recommended.length > 0 ? recommended.map(q => (
              <div key={q.id} className="p-3 rounded-lg" style={{ backgroundColor: 'rgba(17,13,17,0.5)' }}>
                <p className="text-sm font-medium text-white mb-1">{q.title}</p>
                <div className="flex items-center justify-between text-xs" style={{ color: '#818FA6' }}>
                  <span>{q.subject}</span>
                  <span className="flex items-center gap-1"><Clock size={12} /> {q.questions_count} Qs</span>
                </div>
              </div>
            )) : <p className="text-xs py-4 text-center" style={{ color: '#818FA6' }}>You're all caught up!</p>}
          </div>
        </div>
      </div>

      {/* Recent Results */}
      <div>
        <h3 className="text-white font-semibold mb-4">Recent Results</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {recent.length > 0 ? recent.map((r, i) => (
            <div key={i} className="p-4 rounded-xl flex items-center justify-between" style={{ backgroundColor: '#273343', border: '1px solid rgba(255,255,255,0.04)' }}>
              <div>
                <p className="text-sm font-bold text-white mb-1 truncate max-w-[150px]">{r.quiz_title}</p>
                <p className="text-xs" style={{ color: '#818FA6' }}>{r.date ? new Date(r.date).toLocaleDateString() : ''}</p>
              </div>
              <div className="text-right">
                <p className="text-lg font-bold" style={{ color: r.passed ? '#41D35E' : '#ff4a4a' }}>{r.percentage}%</p>
                <span className="text-[10px] px-2 py-0.5 rounded-full" 
                  style={{ backgroundColor: r.passed ? 'rgba(65,211,94,0.1)' : 'rgba(255,74,74,0.1)', color: r.passed ? '#41D35E' : '#ff4a4a' }}>
                  {r.passed ? 'Passed' : 'Failed'}
                </span>
              </div>
            </div>
          )) : <p className="text-sm" style={{ color: '#818FA6' }}>No recent quizzes.</p>}
        </div>
      </div>
    </div>
  );
}
