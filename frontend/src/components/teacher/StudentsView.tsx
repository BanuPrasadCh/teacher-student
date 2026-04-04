import { useState, useEffect } from 'react';
import { apiFetch } from '../../api';
import { Search, ArrowUpDown, Award, X } from 'lucide-react';

interface Props { teacherId: string; subjectId?: number; }

export default function StudentsView({ teacherId, subjectId }: Props) {
  const [students, setStudents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [sortKey, setSortKey] = useState<string>('name');
  const [sortAsc, setSortAsc] = useState(true);
  
  // Badge Modal State
  const [badgeModalOpen, setBadgeModalOpen] = useState(false);
  const [selectedEnrollment, setSelectedEnrollment] = useState<{id: number, name: string} | null>(null);
  const [badgeForm, setBadgeForm] = useState({ name: '', description: '', icon_name: 'Award' });
  const [badgeLoading, setBadgeLoading] = useState(false);

  const handleAwardBadge = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEnrollment) return;
    
    setBadgeLoading(true);
    try {
      await apiFetch(`/teacher/${teacherId}/badges`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          enrollment_id: selectedEnrollment.id,
          ...badgeForm
        })
      });
      setBadgeModalOpen(false);
      setBadgeForm({ name: '', description: '', icon_name: 'Award' });
      // Optionally trigger a notification toast here
    } catch (err) {
      console.error(err);
      alert('Failed to award badge.');
    } finally {
      setBadgeLoading(false);
    }
  };

  const subjectParam = subjectId ? `?subject_id=${subjectId}` : '';

  useEffect(() => {
    setLoading(true);
    apiFetch(`/teacher/${teacherId}/students${subjectParam}`)
      .then(d => { setStudents(d); setLoading(false); })
      .catch(e => { console.error(e); setLoading(false); });
  }, [teacherId, subjectId]);

  const handleSort = (key: string) => {
    if (sortKey === key) setSortAsc(!sortAsc);
    else { setSortKey(key); setSortAsc(true); }
  };

  const filtered = students
    .filter(s => s.name.toLowerCase().includes(search.toLowerCase()) || s.email.toLowerCase().includes(search.toLowerCase()))
    .sort((a, b) => {
      const av = a[sortKey], bv = b[sortKey];
      const cmp = typeof av === 'string' ? av.localeCompare(bv) : av - bv;
      return sortAsc ? cmp : -cmp;
    });

  if (loading) return (
    <div className="flex justify-center items-center h-64">
      <div className="animate-spin rounded-full h-10 w-10 border-t-2" style={{ borderColor: '#20ABDC' }}></div>
    </div>
  );

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold text-white">Student Management</h2>
        <span className="text-sm px-3 py-1 rounded-full" style={{ backgroundColor: 'rgba(32,171,220,0.15)', color: '#20ABDC' }}>
          {students.length} students
        </span>
      </div>

      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2" size={16} style={{ color: '#818FA6' }} />
        <input type="text" value={search} onChange={e => setSearch(e.target.value)}
          placeholder="Search by name or email..."
          className="w-full text-sm py-2 pl-9 pr-4 rounded-lg focus:outline-none"
          style={{ backgroundColor: '#273343', border: '1px solid rgba(129,143,166,0.2)', color: '#e5e7eb' }} />
      </div>

      <div className="rounded-xl overflow-hidden" style={{ backgroundColor: '#273343', border: '1px solid rgba(255,255,255,0.04)' }}>
        <table className="w-full text-left text-sm">
          <thead>
            <tr style={{ backgroundColor: '#1e2a38' }}>
              {[
                { key: 'name', label: 'Student' },
                { key: 'email', label: 'Email' },
                { key: 'age', label: 'Age' },
                { key: 'avg_score', label: 'Avg Score' },
                { key: 'attendance', label: 'Attendance' },
                { key: 'quizzes_taken', label: 'Quizzes' },
              ].map(col => (
                <th key={col.key} className="px-4 py-3 cursor-pointer select-none" style={{ color: '#818FA6' }}
                  onClick={() => handleSort(col.key)}>
                  <span className="flex items-center gap-1">
                    {col.label}
                    <ArrowUpDown size={12} className={sortKey === col.key ? 'opacity-100' : 'opacity-30'} />
                  </span>
                </th>
              ))}
              <th className="px-4 py-3" style={{ color: '#818FA6' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((s, i) => (
              <tr key={s.id} className="transition-colors" style={{ borderBottom: '1px solid rgba(129,143,166,0.08)' }}
                onMouseEnter={e => (e.currentTarget.style.backgroundColor = '#1e2a38')}
                onMouseLeave={e => (e.currentTarget.style.backgroundColor = 'transparent')}>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    <div className="h-8 w-8 rounded-full flex items-center justify-center text-xs font-bold"
                      style={{ background: `linear-gradient(135deg, hsl(${i * 25}, 70%, 50%), hsl(${i * 25 + 40}, 70%, 50%))`, color: '#fff' }}>
                      {s.name.split(' ').map((w: string) => w[0]).join('')}
                    </div>
                    <span className="text-white font-medium">{s.name}</span>
                  </div>
                </td>
                <td className="px-4 py-3" style={{ color: '#818FA6' }}>{s.email}</td>
                <td className="px-4 py-3 text-white">{s.age}</td>
                <td className="px-4 py-3">
                  <span className="font-bold" style={{ color: s.avg_score >= 60 ? '#41D35E' : s.avg_score >= 40 ? '#ffae42' : '#ff4a4a' }}>
                    {s.avg_score}%
                  </span>
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    <div className="w-16 h-1.5 rounded-full overflow-hidden" style={{ backgroundColor: 'rgba(129,143,166,0.2)' }}>
                      <div className="h-full rounded-full" style={{
                        width: `${s.attendance}%`,
                        backgroundColor: s.attendance >= 75 ? '#41D35E' : s.attendance >= 50 ? '#ffae42' : '#ff4a4a'
                      }}></div>
                    </div>
                    <span className="text-xs" style={{ color: '#818FA6' }}>{s.attendance}%</span>
                  </div>
                </td>
                <td className="px-4 py-3 text-white">{s.quizzes_taken}</td>
                <td className="px-4 py-3">
                  <button 
                    onClick={() => { setSelectedEnrollment({ id: s.enrollment_id, name: s.name }); setBadgeModalOpen(true); }}
                    className="flex items-center gap-1 px-3 py-1.5 rounded text-xs font-semibold hover:bg-opacity-80 transition-opacity"
                    style={{ backgroundColor: 'rgba(32,171,220,0.1)', color: '#20ABDC' }}>
                    <Award size={14} /> Award
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {badgeModalOpen && selectedEnrollment && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl p-6" style={{ backgroundColor: '#1e2a38', border: '1px solid rgba(255,255,255,0.1)' }}>
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-xl font-bold text-white flex items-center gap-2"><Award className="text-yellow-400" /> Award Badge</h3>
              <button onClick={() => setBadgeModalOpen(false)} className="text-gray-400 hover:text-white"><X size={20} /></button>
            </div>
            <p className="text-sm mb-4" style={{ color: '#818FA6' }}>Awarding to: <strong className="text-white">{selectedEnrollment.name}</strong></p>
            
            <form onSubmit={handleAwardBadge} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold mb-1 uppercase tracking-wider" style={{ color: '#818FA6' }}>Badge Name</label>
                <input required type="text" placeholder="e.g. Star Student"
                  value={badgeForm.name} onChange={e => setBadgeForm({...badgeForm, name: e.target.value})}
                  className="w-full bg-[#110D11] border border-gray-700 text-white py-2 px-3 rounded-lg focus:outline-none focus:ring-1 focus:ring-cyan-500" />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1 uppercase tracking-wider" style={{ color: '#818FA6' }}>Description</label>
                <input required type="text" placeholder="e.g. For submitting all assignments on time."
                  value={badgeForm.description} onChange={e => setBadgeForm({...badgeForm, description: e.target.value})}
                  className="w-full bg-[#110D11] border border-gray-700 text-white py-2 px-3 rounded-lg focus:outline-none focus:ring-1 focus:ring-cyan-500" />
              </div>
              <button disabled={badgeLoading} type="submit" 
                className="w-full py-2.5 mt-2 rounded-lg font-bold text-[#110D11] flex justify-center items-center gap-2 transition-all hover:bg-opacity-90"
                style={{ backgroundColor: '#41D35E' }}>
                {badgeLoading ? <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-[#110D11]"></div> : "Give Badge"}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
