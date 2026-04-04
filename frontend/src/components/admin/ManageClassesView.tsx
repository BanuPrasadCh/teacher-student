import { useState, useEffect } from 'react';
import { apiFetch } from '../../api';
import { Building, Plus, Trash2 } from 'lucide-react';

export default function ManageClassesView() {
  const [classes, setClasses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({ name: '', grade: 10, academic_year_id: 1 });

  const fetchClasses = () => {
    setLoading(true);
    apiFetch('/admin/classes').then(data => {
      setClasses(data);
      setLoading(false);
    }).catch(console.error);
  };

  useEffect(() => {
    fetchClasses();
  }, []);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/admin/classes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form)
      });
      setForm({ name: '', grade: 10, academic_year_id: 1 });
      fetchClasses();
    } catch (err) {
      console.error(err);
      alert('Failed to add class');
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Are you sure you want to delete this class? This may cascade delete subjects and enrollments!')) return;
    try {
      await apiFetch(`/admin/classes/${id}`, { method: 'DELETE' });
      fetchClasses();
    } catch (err) {
      console.error(err);
      alert('Failed to delete class');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-xl font-bold text-white flex items-center gap-2">
          <Building className="text-red-500" /> Manage Classrooms
        </h2>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-1 rounded-xl p-5" style={{ backgroundColor: '#273343', border: '1px solid rgba(255,255,255,0.04)' }}>
          <h3 className="text-white font-bold mb-4">Add New Class</h3>
          <form onSubmit={handleAdd} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-gray-400 mb-1">Class Name</label>
              <input required type="text" placeholder="e.g. 10B"
                value={form.name} onChange={e => setForm({...form, name: e.target.value})}
                className="w-full bg-[#110D11] border border-gray-700 text-white p-2 rounded focus:outline-none focus:ring-1 focus:ring-red-500" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-400 mb-1">Grade Level</label>
              <input required type="number" min="1" max="12"
                value={form.grade} onChange={e => setForm({...form, grade: parseInt(e.target.value)})}
                className="w-full bg-[#110D11] border border-gray-700 text-white p-2 rounded focus:outline-none focus:ring-1 focus:ring-red-500" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-400 mb-1">Academic Year ID</label>
              <input required type="number"
                value={form.academic_year_id} onChange={e => setForm({...form, academic_year_id: parseInt(e.target.value)})}
                className="w-full bg-[#110D11] border border-gray-700 text-white p-2 rounded focus:outline-none focus:ring-1 focus:ring-red-500" />
            </div>
            <button type="submit" className="w-full bg-red-500 text-white font-bold py-2 rounded flex justify-center items-center gap-2 hover:bg-red-600 transition-colors">
              <Plus size={16} /> Create Class
            </button>
          </form>
        </div>

        <div className="lg:col-span-2 rounded-xl overflow-hidden" style={{ backgroundColor: '#273343', border: '1px solid rgba(255,255,255,0.04)' }}>
          <table className="w-full text-left text-sm text-gray-300">
            <thead className="bg-[#1e2a38] text-gray-400">
              <tr>
                <th className="px-4 py-3">ID</th>
                <th className="px-4 py-3">Class Name</th>
                <th className="px-4 py-3">Grade</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={4} className="text-center py-8">Loading...</td></tr>
              ) : classes.map(c => (
                <tr key={c.id} className="border-b border-white/5 hover:bg-black/20">
                  <td className="px-4 py-3">{c.id}</td>
                  <td className="px-4 py-3 font-semibold text-white">{c.name}</td>
                  <td className="px-4 py-3 text-red-400">Grade {c.grade}</td>
                  <td className="px-4 py-3 text-right">
                    <button onClick={() => handleDelete(c.id)} className="text-red-500 hover:text-red-400 p-1">
                      <Trash2 size={16} />
                    </button>
                  </td>
                </tr>
              ))}
              {classes.length === 0 && !loading && (
                <tr><td colSpan={4} className="text-center py-8 text-gray-500">No classes found</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
