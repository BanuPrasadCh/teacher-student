import { useState, useEffect } from 'react';
import { apiFetch } from '../../api';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar, PieChart, Pie, Cell } from 'recharts';

export default function AnalyticsView({ studentId }: { studentId: string }) {
  const [analytics, setAnalytics] = useState<any>(null);
  const [skills, setSkills] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    Promise.all([
      apiFetch(`/student/${studentId}/analytics`),
      apiFetch(`/student/${studentId}/skills`)
    ])
    .then(([a, s]) => { setAnalytics(a); setSkills(s); setLoading(false); })
    .catch(console.error);
  }, [studentId]);

  if (loading) return (
    <div className="flex justify-center items-center h-64">
      <div className="animate-spin rounded-full h-10 w-10 border-t-2" style={{ borderColor: '#20ABDC' }}></div>
    </div>
  );

  const tooltipStyle = { backgroundColor: '#1a2332', border: 'none', borderRadius: 8, color: '#fff' };
  const COLORS = ['#20ABDC', '#41D35E', '#ffae42', '#ff4a4a'];

  return (
    <div className="space-y-6">
      <h2 className="text-xl font-bold text-white mb-2">Analytics</h2>
      
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Performance Trend */}
        <div className="p-5 rounded-xl" style={{ backgroundColor: '#273343', border: '1px solid rgba(255,255,255,0.04)' }}>
          <h3 className="text-white font-semibold mb-4">Performance Trend</h3>
          {analytics.performance_trend.length > 0 ? (
            <ResponsiveContainer width="100%" height={280}>
              <LineChart data={analytics.performance_trend}>
                <XAxis dataKey="date" tick={{ fill: '#818FA6', fontSize: 11 }} />
                <YAxis domain={[0, 100]} tick={{ fill: '#818FA6', fontSize: 11 }} />
                <Tooltip contentStyle={tooltipStyle} />
                <Line type="monotone" dataKey="score" name="Score %" stroke="#20ABDC" strokeWidth={3} dot={{ r: 4 }} />
              </LineChart>
            </ResponsiveContainer>
          ) : <p className="text-center py-10" style={{ color: '#818FA6' }}>No performance data yet.</p>}
        </div>

        {/* Skill Radar */}
        <div className="p-5 rounded-xl" style={{ backgroundColor: '#273343', border: '1px solid rgba(255,255,255,0.04)' }}>
          <h3 className="text-white font-semibold mb-4">Skill Analysis</h3>
          {skills.length > 0 ? (
            <ResponsiveContainer width="100%" height={280}>
              <RadarChart cx="50%" cy="50%" outerRadius="70%" data={skills}>
                <PolarGrid stroke="rgba(129,143,166,0.2)" />
                <PolarAngleAxis dataKey="subject" tick={{ fill: '#818FA6', fontSize: 11 }} />
                <PolarRadiusAxis angle={30} domain={[0, 100]} tick={false} axisLine={false} />
                <Radar name="Student" dataKey="A" stroke="#41D35E" fill="#41D35E" fillOpacity={0.4} />
                <Tooltip contentStyle={tooltipStyle} />
              </RadarChart>
            </ResponsiveContainer>
          ) : <p className="text-center py-10" style={{ color: '#818FA6' }}>No skill data yet.</p>}
        </div>

        {/* Time Spent Distribution */}
        <div className="p-5 rounded-xl" style={{ backgroundColor: '#273343', border: '1px solid rgba(255,255,255,0.04)' }}>
          <h3 className="text-white font-semibold mb-4">Time Spent per Subject (Hours)</h3>
          {analytics.time_spent.length > 0 ? (
            <div className="flex items-center">
              <ResponsiveContainer width="50%" height={200}>
                <PieChart>
                  <Pie data={analytics.time_spent} dataKey="hours" nameKey="subject" cx="50%" cy="50%" innerRadius={40} outerRadius={80} stroke="none">
                    {analytics.time_spent.map((_: any, index: number) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={tooltipStyle} />
                </PieChart>
              </ResponsiveContainer>
              <div className="w-1/2 pl-4 space-y-2">
                {analytics.time_spent.map((entry: any, index: number) => (
                  <div key={index} className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 rounded-full" style={{ backgroundColor: COLORS[index % COLORS.length] }}></div>
                      <span className="text-white">{entry.subject}</span>
                    </div>
                    <span style={{ color: '#818FA6' }}>{entry.hours}h</span>
                  </div>
                ))}
              </div>
            </div>
          ) : <p className="text-center py-10" style={{ color: '#818FA6' }}>No time tracking data.</p>}
        </div>
      </div>
    </div>
  );
}
