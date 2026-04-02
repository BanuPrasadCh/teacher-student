import { useState, useEffect } from 'react';
import { apiFetch } from '../../api';
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, AreaChart, Area } from 'recharts';

interface Props { teacherId: string; subjectId?: number; }

export default function AnalyticsView({ teacherId, subjectId }: Props) {
  const [analytics, setAnalytics] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const subjectParam = subjectId ? `?subject_id=${subjectId}` : '';

  useEffect(() => {
    setLoading(true);
    apiFetch(`/teacher/${teacherId}/analytics${subjectParam}`)
      .then(d => { setAnalytics(d); setLoading(false); })
      .catch(e => { console.error(e); setLoading(false); });
  }, [teacherId, subjectId]);

  if (loading) return (
    <div className="flex justify-center items-center h-64">
      <div className="animate-spin rounded-full h-10 w-10 border-t-2" style={{ borderColor: '#20ABDC' }}></div>
    </div>
  );

  const tooltipStyle = { backgroundColor: '#1a2332', border: 'none', borderRadius: 8, color: '#fff' };

  return (
    <div className="space-y-6">
      <h2 className="text-xl font-bold text-white">Analytics Dashboard</h2>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Performance Trend */}
        <div className="p-5 rounded-xl" style={{ backgroundColor: '#273343', border: '1px solid rgba(255,255,255,0.04)' }}>
          <h3 className="text-white font-semibold mb-4">Performance Trend</h3>
          {analytics?.performance_trend?.length > 0 ? (
            <ResponsiveContainer width="100%" height={280}>
              <AreaChart data={analytics.performance_trend}>
                <defs>
                  <linearGradient id="avgGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#20ABDC" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#20ABDC" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <XAxis dataKey="date" tick={{ fill: '#818FA6', fontSize: 11 }} />
                <YAxis tick={{ fill: '#818FA6', fontSize: 11 }} domain={[0, 100]} />
                <Tooltip contentStyle={tooltipStyle} />
                <Area type="monotone" dataKey="avg_score" name="Avg Score %" stroke="#20ABDC" fill="url(#avgGrad)" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          ) : <p className="text-center py-12" style={{ color: '#818FA6' }}>No trend data yet</p>}
        </div>

        {/* Pass Rate Trend */}
        <div className="p-5 rounded-xl" style={{ backgroundColor: '#273343', border: '1px solid rgba(255,255,255,0.04)' }}>
          <h3 className="text-white font-semibold mb-4">Pass Rate Trend</h3>
          {analytics?.performance_trend?.length > 0 ? (
            <ResponsiveContainer width="100%" height={280}>
              <LineChart data={analytics.performance_trend}>
                <XAxis dataKey="date" tick={{ fill: '#818FA6', fontSize: 11 }} />
                <YAxis tick={{ fill: '#818FA6', fontSize: 11 }} domain={[0, 100]} />
                <Tooltip contentStyle={tooltipStyle} />
                <Line type="monotone" dataKey="pass_rate" name="Pass Rate %" stroke="#41D35E" strokeWidth={2.5} dot={{ fill: '#41D35E', r: 4 }} />
              </LineChart>
            </ResponsiveContainer>
          ) : <p className="text-center py-12" style={{ color: '#818FA6' }}>No data yet</p>}
        </div>

        {/* Attendance Trend */}
        <div className="p-5 rounded-xl" style={{ backgroundColor: '#273343', border: '1px solid rgba(255,255,255,0.04)' }}>
          <h3 className="text-white font-semibold mb-4">Attendance Trend</h3>
          {analytics?.attendance_trend?.length > 0 ? (
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={analytics.attendance_trend}>
                <XAxis dataKey="date" tick={{ fill: '#818FA6', fontSize: 11 }} />
                <YAxis tick={{ fill: '#818FA6', fontSize: 11 }} domain={[0, 100]} />
                <Tooltip contentStyle={tooltipStyle}
                  formatter={(value: any, name: string) => {
                    if (name === 'rate') return [`${value}%`, 'Attendance Rate'];
                    return [value, name];
                  }} />
                <Bar dataKey="rate" name="rate" fill="#20ABDC" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : <p className="text-center py-12" style={{ color: '#818FA6' }}>No attendance data yet</p>}
        </div>

        {/* Subject Quiz Distribution */}
        <div className="p-5 rounded-xl" style={{ backgroundColor: '#273343', border: '1px solid rgba(255,255,255,0.04)' }}>
          <h3 className="text-white font-semibold mb-4">Quiz Distribution by Subject</h3>
          {analytics?.subject_quiz_distribution?.length > 0 ? (
            <div className="space-y-4 pt-4">
              {analytics.subject_quiz_distribution.map((item: any, i: number) => {
                const maxCount = Math.max(...analytics.subject_quiz_distribution.map((d: any) => d.count));
                const pct = maxCount > 0 ? (item.count / maxCount) * 100 : 0;
                const colors = ['#20ABDC', '#41D35E', '#ffae42', '#ff4a4a'];
                return (
                  <div key={i}>
                    <div className="flex justify-between mb-1">
                      <span className="text-sm text-white">{item.subject}</span>
                      <span className="text-sm font-bold" style={{ color: colors[i % colors.length] }}>{item.count} quizzes</span>
                    </div>
                    <div className="h-3 rounded-full overflow-hidden" style={{ backgroundColor: 'rgba(129,143,166,0.15)' }}>
                      <div className="h-full rounded-full transition-all duration-500"
                        style={{ width: `${pct}%`, backgroundColor: colors[i % colors.length] }}></div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : <p className="text-center py-12" style={{ color: '#818FA6' }}>No quiz data yet</p>}

          {/* Summary stats */}
          {analytics?.performance_trend?.length > 0 && (
            <div className="mt-6 grid grid-cols-3 gap-3">
              <div className="text-center p-3 rounded-lg" style={{ backgroundColor: 'rgba(17,13,17,0.5)' }}>
                <p className="text-white font-bold text-lg">
                  {analytics.performance_trend.reduce((s: number, d: any) => s + d.submissions, 0)}
                </p>
                <p className="text-[10px]" style={{ color: '#818FA6' }}>Total Submissions</p>
              </div>
              <div className="text-center p-3 rounded-lg" style={{ backgroundColor: 'rgba(17,13,17,0.5)' }}>
                <p className="font-bold text-lg" style={{ color: '#20ABDC' }}>
                  {(analytics.performance_trend.reduce((s: number, d: any) => s + d.avg_score, 0) / analytics.performance_trend.length).toFixed(1)}%
                </p>
                <p className="text-[10px]" style={{ color: '#818FA6' }}>Overall Avg</p>
              </div>
              <div className="text-center p-3 rounded-lg" style={{ backgroundColor: 'rgba(17,13,17,0.5)' }}>
                <p className="font-bold text-lg" style={{ color: '#41D35E' }}>
                  {(analytics.performance_trend.reduce((s: number, d: any) => s + d.pass_rate, 0) / analytics.performance_trend.length).toFixed(1)}%
                </p>
                <p className="text-[10px]" style={{ color: '#818FA6' }}>Avg Pass Rate</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
