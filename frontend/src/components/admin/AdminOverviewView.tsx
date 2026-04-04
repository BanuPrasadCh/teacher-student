import { useState, useEffect } from 'react';
import { apiFetch } from '../../api';
import { Users, BookOpen, Clock, Activity, Target, UserCheck, Trophy, Layers } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';

export default function AdminOverviewView() {
  const [classes, setClasses] = useState<any[]>([]);
  
  const [selectedClassId, setSelectedClassId] = useState<string>('all');
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>('all');

  const [classSubjects, setClassSubjects] = useState<any[]>([]);
  const [classStudents, setClassStudents] = useState<any[]>([]);

  const [metrics, setMetrics] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  // Fetch class list once
  useEffect(() => {
    apiFetch('/admin/classes').then(setClasses).catch(console.error);
  }, []);

  // When class changes, fetch subjects for that class AND students enrolled
  useEffect(() => {
    if (selectedClassId !== 'all') {
      apiFetch(`/admin/subjects?class_id=${selectedClassId}`).then(setClassSubjects).catch(console.error);
      apiFetch(`/admin/students?class_id=${selectedClassId}`).then(setClassStudents).catch(console.error);
    } else {
      setClassSubjects([]);
      setClassStudents([]);
    }
    setSelectedSubjectId('all');
  }, [selectedClassId]);

  // Fetch Metrics when filters change
  useEffect(() => {
    setLoading(true);
    let url = '/admin/metrics?';
    if (selectedClassId !== 'all') url += `class_id=${selectedClassId}&`;
    if (selectedSubjectId !== 'all') url += `subject_id=${selectedSubjectId}&`;

    apiFetch(url).then(data => {
      setMetrics(data);
      setLoading(false);
    }).catch(err => {
      console.error(err);
      setLoading(false);
    });
  }, [selectedClassId, selectedSubjectId]);

  if (loading && !metrics) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-10 w-10 border-t-2" style={{ borderColor: '#ff4a4a' }}></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Top Filters */}
      <div className="flex flex-col sm:flex-row gap-4 mb-6" style={{ backgroundColor: '#1e2a38', padding: '1rem', borderRadius: '1rem', border: '1px solid rgba(255,255,255,0.05)' }}>
        <div className="flex-1">
          <label className="block text-xs font-bold text-gray-400 mb-1 uppercase tracking-wider">Filter by Class</label>
          <select 
            value={selectedClassId} 
            onChange={(e) => {
              setSelectedClassId(e.target.value);
            }}
            className="w-full bg-[#110D11] border border-gray-700 text-white p-2 rounded focus:outline-none focus:ring-1 focus:ring-red-500"
          >
            <option value="all">All Classes (Platform-wide)</option>
            {classes.map(c => (
              <option key={c.id} value={c.id}>{c.name} — {c.academic_year}</option>
            ))}
          </select>
        </div>
        
        <div className="flex-1">
          <label className="block text-xs font-bold text-gray-400 mb-1 uppercase tracking-wider">Filter by Subject</label>
          <select 
            value={selectedSubjectId} 
            onChange={(e) => setSelectedSubjectId(e.target.value)}
            disabled={selectedClassId === 'all'}
            className="w-full bg-[#110D11] border border-gray-700 text-white p-2 rounded focus:outline-none focus:ring-1 focus:ring-red-500 disabled:opacity-50"
          >
            <option value="all">{selectedClassId === 'all' ? 'Select a class first' : `All Subjects in Class`}</option>
            {classSubjects.map(s => (
              <option key={s.id} value={s.id}>{s.name} — {s.teacher_name}</option>
            ))}
          </select>
        </div>
      </div>

      {metrics && (
        <>
          {/* Main Key Metrics */}
          <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
            <MetricCard icon={<Users />} title="Total Enrolled" value={metrics.total_students} color="#20ABDC" />
            <MetricCard icon={<BookOpen />} title="Active Personnel" value={metrics.total_teachers} color="#9b51e0" />
            <MetricCard icon={<Target />} title="Average Score" value={`${metrics.avg_score}%`} color={metrics.avg_score >= 60 ? '#41D35E' : '#ffae42'} />
            <MetricCard icon={<Clock />} title="Avg Attendance" value={`${metrics.attendance}%`} color={metrics.attendance >= 75 ? '#41D35E' : '#ff4a4a'} />
            <MetricCard icon={<Layers />} title="Mods Completed" value={metrics.modules_completed} color="#fca5a5" />
            <MetricCard icon={<Trophy />} title="Badges Awarded" value={metrics.badges_awarded} color="#fef08a" />
          </div>

          {/* Charts Row */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 rounded-xl p-5" style={{ backgroundColor: '#273343', border: '1px solid rgba(255,255,255,0.04)' }}>
              <h3 className="text-white font-bold mb-6 flex items-center gap-2"><Activity size={18} style={{ color: '#ff4a4a' }}/> Performance Trend Overview</h3>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={metrics.trend_data}>
                    <XAxis dataKey="name" stroke="#818FA6" fontSize={12} tickLine={false} axisLine={false} />
                    <YAxis stroke="#818FA6" fontSize={12} tickLine={false} axisLine={false} domain={[0, 100]} />
                    <Tooltip contentStyle={{ backgroundColor: '#110D11', borderColor: 'rgba(255,255,255,0.1)', borderRadius: '8px' }} />
                    <Line type="monotone" dataKey="score" stroke="#ff4a4a" strokeWidth={3} dot={{ r: 4, fill: '#ff4a4a' }} activeDot={{ r: 6 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="rounded-xl p-5" style={{ backgroundColor: '#273343', border: '1px solid rgba(255,255,255,0.04)' }}>
              <h3 className="text-white font-bold mb-4">Quick Insights</h3>
              <div className="space-y-4">
                <div className="p-4 rounded-lg bg-black/20 border border-white/5">
                  <p className="text-sm text-gray-400">Total Quiz Attempts</p>
                  <p className="text-2xl font-bold text-white mt-1">{metrics.active_quizzes}</p>
                </div>
                <div className="p-4 rounded-lg bg-black/20 border border-white/5">
                  <p className="text-sm text-gray-400">Platform Health</p>
                  <p className="text-lg font-bold text-green-400 mt-1">Operational</p>
                </div>
                <div className="p-4 rounded-lg bg-black/20 border border-white/5">
                  <p className="text-sm text-gray-400">Active Warning Flags</p>
                  <p className="text-lg font-bold text-red-500 mt-1">{metrics.attendance < 70 ? 'Low Global Attendance' : 'None'}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Enrolled Students (only when a class is selected) */}
          {selectedClassId !== 'all' && classStudents.length > 0 && (
            <div className="rounded-xl overflow-hidden" style={{ backgroundColor: '#273343', border: '1px solid rgba(255,255,255,0.04)' }}>
              <div className="px-5 pt-5 pb-3 flex justify-between items-center">
                <h3 className="text-white font-bold flex items-center gap-2"><UserCheck size={18} className="text-cyan-400" /> Students in this Class</h3>
                <span className="text-xs px-2 py-1 rounded-full bg-cyan-500/10 text-cyan-400 font-bold">{classStudents.length} enrolled</span>
              </div>
              <table className="w-full text-left text-sm text-gray-300">
                <thead className="bg-[#1e2a38] text-gray-400">
                  <tr>
                    <th className="px-4 py-2">Student Name</th>
                    <th className="px-4 py-2">Email</th>
                    <th className="px-4 py-2 text-right">Age</th>
                  </tr>
                </thead>
                <tbody>
                  {classStudents.map((s: any) => (
                    <tr key={s.id} className="border-b border-white/5 hover:bg-black/20">
                      <td className="px-4 py-3 font-semibold text-white">{s.name}</td>
                      <td className="px-4 py-3 text-gray-400">{s.email}</td>
                      <td className="px-4 py-3 text-right">{s.age}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </div>
  );
}

function MetricCard({ icon, title, value, subtitle, color }: any) {
  return (
    <div className="rounded-xl p-4 flex items-start gap-3 transition-transform hover:-translate-y-1" style={{ backgroundColor: '#273343', border: '1px solid rgba(255,255,255,0.04)' }}>
      <div className="p-2.5 rounded-lg" style={{ backgroundColor: `${color}15`, color }}>
        {icon}
      </div>
      <div>
        <h3 className="text-[11px] font-semibold text-gray-400 mb-1 leading-tight uppercase tracking-wide">{title}</h3>
        <p className="text-xl font-bold text-white leading-none">{value}</p>
        {subtitle && <p className="text-xs text-gray-500 mt-1">{subtitle}</p>}
      </div>
    </div>
  );
}
