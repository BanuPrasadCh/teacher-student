import { useState, useEffect } from 'react';
import { apiFetch } from '../../api';
import { Users, BookOpen, ClipboardList, TrendingUp, Clock, AlertTriangle, CheckCircle, XCircle } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from 'recharts';

interface Props { teacherId: string; subjectId?: number; teacherName: string; }

export default function DashboardOverview({ teacherId, subjectId, teacherName }: Props) {
  const [stats, setStats] = useState<any>(null);
  const [chartData, setChartData] = useState<any[]>([]);
  const [pieData, setPieData] = useState<any[]>([]);
  const [schedule, setSchedule] = useState<any[]>([]);
  const [attention, setAttention] = useState<any[]>([]);
  const [submissions, setSubmissions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const subjectParam = subjectId ? `?subject_id=${subjectId}` : '';

  useEffect(() => {
    setLoading(true);
    Promise.all([
      apiFetch(`/teacher/${teacherId}/dashboard-stats${subjectParam}`),
      apiFetch(`/teacher/${teacherId}/performance-chart${subjectParam}`),
      apiFetch(`/teacher/${teacherId}/student-distribution${subjectParam}`),
      apiFetch(`/teacher/${teacherId}/schedule${subjectParam}`),
      apiFetch(`/teacher/${teacherId}/attention-students${subjectParam}`),
      apiFetch(`/teacher/${teacherId}/recent-submissions${subjectParam}`),
    ]).then(([s, c, p, sch, att, sub]) => {
      setStats(s); setChartData(c); setPieData(p);
      setSchedule(sch); setAttention(att); setSubmissions(sub);
      setLoading(false);
    }).catch(err => { console.error(err); setLoading(false); });
  }, [teacherId, subjectId]);

  if (loading) return (
    <div className="flex justify-center items-center h-64">
      <div className="animate-spin rounded-full h-10 w-10 border-t-2" style={{ borderColor: '#20ABDC' }}></div>
    </div>
  );

  const statCards = [
    { label: 'Total Students', value: stats?.total_students, icon: Users, color: '#20ABDC' },
    { label: 'Active Courses', value: stats?.active_courses, icon: BookOpen, color: '#41D35E' },
    { label: 'Pending Reviews', value: stats?.pending_reviews, icon: ClipboardList, color: '#ffae42' },
    { label: 'Avg Performance', value: `${stats?.avg_performance}%`, icon: TrendingUp, color: '#41D35E' },
  ];

  const today = new Date().toLocaleDateString('en-US', { weekday: 'long' });
  const todaySchedule = schedule.filter(s => s.day === today);

  return (
    <div className="space-y-6">
      {/* Greeting */}
      <div>
        <h1 className="text-2xl font-bold text-white">Welcome back, {teacherName}! 👋</h1>
        <p className="text-sm mt-1" style={{ color: '#818FA6' }}>
          {new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
          {todaySchedule.length > 0 && ` · ${todaySchedule.length} classes today`}
        </p>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((card, i) => (
          <div key={i} className="p-5 rounded-xl relative overflow-hidden transition-all duration-200 hover:scale-[1.02]"
            style={{ backgroundColor: '#273343', border: '1px solid rgba(255,255,255,0.04)' }}>
            <div className="absolute top-0 right-0 w-20 h-20 rounded-bl-full opacity-10"
              style={{ backgroundColor: card.color }}></div>
            <card.icon size={20} style={{ color: card.color }} className="mb-3" />
            <p className="text-xs font-semibold uppercase tracking-wider mb-1" style={{ color: '#818FA6' }}>{card.label}</p>
            <p className="text-3xl font-bold text-white">{card.value}</p>
          </div>
        ))}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Bar Chart */}
        <div className="lg:col-span-2 p-5 rounded-xl" style={{ backgroundColor: '#273343', border: '1px solid rgba(255,255,255,0.04)' }}>
          <h3 className="text-white font-semibold mb-4">Class Performance</h3>
          {chartData.length > 0 ? (
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={chartData}>
                <XAxis dataKey="quiz_title" tick={{ fill: '#818FA6', fontSize: 11 }} />
                <YAxis tick={{ fill: '#818FA6', fontSize: 11 }} domain={[0, 100]} />
                <Tooltip contentStyle={{ backgroundColor: '#1a2332', border: 'none', borderRadius: 8, color: '#fff' }} />
                <Bar dataKey="average" name="Average" fill="#20ABDC" radius={[4, 4, 0, 0]} />
                <Bar dataKey="highest" name="Highest" fill="#41D35E" radius={[4, 4, 0, 0]} />
                <Bar dataKey="lowest" name="Lowest" fill="#ff4a4a" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : <p className="text-center py-12" style={{ color: '#818FA6' }}>No quiz data yet</p>}
        </div>

        {/* Pie Chart */}
        <div className="p-5 rounded-xl" style={{ backgroundColor: '#273343', border: '1px solid rgba(255,255,255,0.04)' }}>
          <h3 className="text-white font-semibold mb-4">Student Distribution</h3>
          {pieData.some(d => d.value > 0) ? (
            <ResponsiveContainer width="100%" height={280}>
              <PieChart>
                <Pie data={pieData} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={50} outerRadius={90}
                  paddingAngle={3} strokeWidth={0}>
                  {pieData.map((entry: any, i: number) => (
                    <Cell key={i} fill={entry.color} />
                  ))}
                </Pie>
                <Legend wrapperStyle={{ fontSize: 11, color: '#818FA6' }} />
                <Tooltip contentStyle={{ backgroundColor: '#1a2332', border: 'none', borderRadius: 8, color: '#fff' }} />
              </PieChart>
            </ResponsiveContainer>
          ) : <p className="text-center py-12" style={{ color: '#818FA6' }}>No data yet</p>}
        </div>
      </div>

      {/* Bottom Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Today's Classes */}
        <div className="p-5 rounded-xl" style={{ backgroundColor: '#273343', border: '1px solid rgba(255,255,255,0.04)' }}>
          <h3 className="text-white font-semibold mb-4 flex items-center gap-2">
            <Clock size={18} style={{ color: '#20ABDC' }} /> Today's Classes
          </h3>
          {todaySchedule.length > 0 ? todaySchedule.map((s, i) => (
            <div key={i} className="flex items-center justify-between py-3" style={{ borderBottom: i < todaySchedule.length - 1 ? '1px solid rgba(129,143,166,0.1)' : 'none' }}>
              <div>
                <p className="text-white text-sm font-medium">{s.subject}</p>
                <p className="text-xs" style={{ color: '#818FA6' }}>Class {s.class_no} · {s.student_count} students</p>
              </div>
              <span className="text-xs px-3 py-1 rounded-full font-medium" style={{ backgroundColor: 'rgba(32,171,220,0.15)', color: '#20ABDC' }}>
                {s.start_time} - {s.end_time}
              </span>
            </div>
          )) : (
            <p className="text-sm py-4 text-center" style={{ color: '#818FA6' }}>No classes scheduled for today</p>
          )}
          {schedule.length > 0 && todaySchedule.length === 0 && (
            <div className="mt-3">
              <p className="text-xs mb-2" style={{ color: '#818FA6' }}>Upcoming:</p>
              {schedule.slice(0, 3).map((s, i) => (
                <div key={i} className="flex items-center justify-between py-2">
                  <p className="text-white text-sm">{s.subject} <span className="text-xs" style={{ color: '#818FA6' }}>({s.day})</span></p>
                  <span className="text-xs" style={{ color: '#818FA6' }}>{s.start_time}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Students needing attention */}
        <div className="p-5 rounded-xl" style={{ backgroundColor: '#273343', border: '1px solid rgba(255,255,255,0.04)' }}>
          <h3 className="text-white font-semibold mb-4 flex items-center gap-2">
            <AlertTriangle size={18} style={{ color: '#ffae42' }} /> Needs Attention
          </h3>
          {attention.length > 0 ? attention.slice(0, 5).map((s, i) => (
            <div key={i} className="py-3" style={{ borderBottom: i < Math.min(attention.length, 5) - 1 ? '1px solid rgba(129,143,166,0.1)' : 'none' }}>
              <div className="flex justify-between items-start">
                <p className="text-white text-sm font-medium">{s.student_name}</p>
                <span className="text-xs font-bold" style={{ color: s.avg_score < 40 ? '#ff4a4a' : '#ffae42' }}>
                  {s.avg_score}%
                </span>
              </div>
              <div className="flex gap-2 mt-1 flex-wrap">
                {s.issues.map((issue: string, j: number) => (
                  <span key={j} className="text-[10px] px-2 py-0.5 rounded-full"
                    style={{ backgroundColor: 'rgba(255,74,74,0.12)', color: '#ff4a4a' }}>{issue}</span>
                ))}
              </div>
            </div>
          )) : <p className="text-sm py-4 text-center" style={{ color: '#818FA6' }}>All students are on track! 🎉</p>}
        </div>

        {/* Recent Submissions */}
        <div className="p-5 rounded-xl" style={{ backgroundColor: '#273343', border: '1px solid rgba(255,255,255,0.04)' }}>
          <h3 className="text-white font-semibold mb-4">Recent Submissions</h3>
          {submissions.slice(0, 6).map((s, i) => (
            <div key={i} className="flex items-center justify-between py-2.5"
              style={{ borderBottom: i < 5 ? '1px solid rgba(129,143,166,0.1)' : 'none' }}>
              <div className="flex items-center gap-2">
                {s.passed ? <CheckCircle size={14} style={{ color: '#41D35E' }} /> : <XCircle size={14} style={{ color: '#ff4a4a' }} />}
                <div>
                  <p className="text-white text-sm">{s.student_name}</p>
                  <p className="text-[10px]" style={{ color: '#818FA6' }}>{s.quiz_title}</p>
                </div>
              </div>
              <span className="text-xs font-bold" style={{ color: s.passed ? '#41D35E' : '#ff4a4a' }}>
                {s.score}/{s.total}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
