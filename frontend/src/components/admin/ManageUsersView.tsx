import { useState, useEffect } from 'react';
import { apiFetch } from '../../api';
import { Users, UserPlus, UserCog } from 'lucide-react';

type RoleTab = 'teacher' | 'student';

export default function ManageUsersView() {
  const [activeTab, setActiveTab] = useState<RoleTab>('student');
  const [teachers, setTeachers] = useState<any[]>([]);
  const [students, setStudents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const [form, setForm] = useState({ name: '', age: 15, role: 'student', password: '' });

  const fetchData = async () => {
    setLoading(true);
    try {
      const [tchs, stds] = await Promise.all([
        apiFetch('/admin/teachers'),
        apiFetch('/admin/students')
      ]);
      setTeachers(tchs);
      setStudents(stds);
    } catch (e) {
      console.error('Error fetching users:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload = { ...form, role: activeTab };
      const res = await apiFetch('/admin/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      alert(`User Created!\nEmail: ${res.email}\nPassword: ${res.password}`);
      setForm({ ...form, name: '' });
      fetchData();
    } catch (err) {
      console.error(err);
      alert('Failed to add user');
    }
  };

  const currentList = activeTab === 'student' ? students : teachers;

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-xl font-bold text-white flex items-center gap-2">
          <UserCog className="text-red-500" /> Manage Personnel & Students
        </h2>
        
        <div className="flex bg-[#273343] p-1 rounded-lg border border-white/5 shadow-inner">
          <button onClick={() => { setActiveTab('student'); setForm(f => ({...f, role: 'student', age: 15})); }}
            className={`px-4 py-1.5 rounded-md text-sm font-semibold transition-colors ${activeTab === 'student' ? 'bg-red-500 text-white' : 'text-gray-400 hover:text-gray-200'}`}>
            Students ({students.length})
          </button>
          <button onClick={() => { setActiveTab('teacher'); setForm(f => ({...f, role: 'teacher', age: 35})); }}
            className={`px-4 py-1.5 rounded-md text-sm font-semibold transition-colors ${activeTab === 'teacher' ? 'bg-red-500 text-white' : 'text-gray-400 hover:text-gray-200'}`}>
            Teachers ({teachers.length})
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-1 rounded-xl p-5" style={{ backgroundColor: '#273343', border: '1px solid rgba(255,255,255,0.04)' }}>
          <h3 className="text-white font-bold mb-4">Add New {activeTab === 'student' ? 'Student' : 'Teacher'}</h3>
          <form onSubmit={handleAdd} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-gray-400 mb-1">Full Name</label>
              <input required type="text" placeholder="e.g. John Doe"
                value={form.name} onChange={e => setForm({...form, name: e.target.value})}
                className="w-full bg-[#110D11] border border-gray-700 text-white p-2 rounded focus:outline-none focus:ring-1 focus:ring-red-500" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-400 mb-1">Age</label>
              <input required type="number" min="5" max="100"
                value={form.age} onChange={e => setForm({...form, age: parseInt(e.target.value)})}
                className="w-full bg-[#110D11] border border-gray-700 text-white p-2 rounded focus:outline-none focus:ring-1 focus:ring-red-500" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-400 mb-1">Custom Password (Optional)</label>
              <input type="text" placeholder={`Hover to auto-generate or type...`}
                value={form.password} onChange={e => setForm({...form, password: e.target.value})}
                className="w-full bg-[#110D11] border border-gray-700 text-white p-2 rounded focus:outline-none focus:ring-1 focus:ring-red-500" />
            </div>
            <div className="pt-2 text-xs text-gray-500 italic mb-2">
              Note: Email will be auto-generated. Leave password blank to auto-generate.
            </div>
            <button type="submit" className="w-full bg-red-500 text-white font-bold py-2 rounded flex justify-center items-center gap-2 hover:bg-red-600 transition-colors">
              <UserPlus size={16} /> Register {activeTab === 'student' ? 'Student' : 'Teacher'}
            </button>
          </form>
        </div>

        <div className="lg:col-span-2 rounded-xl overflow-hidden" style={{ backgroundColor: '#273343', border: '1px solid rgba(255,255,255,0.04)' }}>
          <table className="w-full text-left text-sm text-gray-300">
            <thead className="bg-[#1e2a38] text-gray-400">
              <tr>
                <th className="px-4 py-3">ID</th>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">System Email</th>
                <th className="px-4 py-3 text-right">Age</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={4} className="text-center py-8">
                  <div className="flex justify-center"><div className="animate-spin rounded-full h-6 w-6 border-t-2" style={{ borderColor: '#ff4a4a' }}></div></div>
                </td></tr>
              ) : currentList.length > 0 ? currentList.map((u: any, i: number) => (
                <tr key={`${activeTab}-${u.id}`} className="border-b border-white/5 hover:bg-black/20">
                  <td className="px-4 py-3">{u.id}</td>
                  <td className="px-4 py-3 font-semibold text-white flex items-center gap-2">
                    <div className="h-7 w-7 rounded-full flex items-center justify-center text-[10px] font-bold"
                      style={{ background: `linear-gradient(135deg, hsl(${i * 30 + (activeTab === 'teacher' ? 200 : 0)}, 70%, 50%), hsl(${i * 30 + 40}, 70%, 50%))`, color: '#fff' }}>
                      {u.name.split(' ').map((w: string) => w[0]).join('').slice(0,2)}
                    </div>
                    {u.name}
                  </td>
                  <td className="px-4 py-3 text-gray-400">{u.email}</td>
                  <td className="px-4 py-3 text-right">{u.age ?? '--'}</td>
                </tr>
              )) : (
                <tr><td colSpan={4} className="text-center py-8 text-gray-500">No {activeTab}s found</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
