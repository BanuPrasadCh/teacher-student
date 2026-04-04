import { useState, useEffect } from 'react';
import { apiFetch } from '../../api';
import { BookOpen, Plus } from 'lucide-react';

export default function ManageSubjectsView() {
  const [subjects, setSubjects] = useState<any[]>([]);
  const [classes, setClasses] = useState<any[]>([]);
  const [teachers, setTeachers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const [form, setForm] = useState({ name: '', teacher_id: 0, classroom_id: 0 });

  const fetchData = async () => {
    setLoading(true);
    try {
      const [subs, cls, tchs] = await Promise.all([
        apiFetch('/admin/subjects'),
        apiFetch('/admin/classes'),
        apiFetch('/admin/teachers')
      ]);
      setSubjects(subs);
      setClasses(cls);
      setTeachers(tchs);
      
      // Default form values to first available items
      setForm(prev => ({
        ...prev,
        teacher_id: tchs.length > 0 ? tchs[0].id : 0,
        classroom_id: cls.length > 0 ? cls[0].id : 0
      }));
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.teacher_id || !form.classroom_id) {
      alert('Please ensure teachers and classes exist first.');
      return;
    }
    try {
      await apiFetch('/admin/subjects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form)
      });
      setForm(prev => ({ ...prev, name: '' }));
      fetchData();
    } catch (err) {
      console.error(err);
      alert('Failed to add subject');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-xl font-bold text-white flex items-center gap-2">
          <BookOpen className="text-red-500" /> Manage Subjects
        </h2>
        <span className="text-sm px-3 py-1 rounded-full" style={{ backgroundColor: 'rgba(255,74,74,0.15)', color: '#ff4a4a' }}>
          {subjects.length} subjects
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-1 rounded-xl p-5" style={{ backgroundColor: '#273343', border: '1px solid rgba(255,255,255,0.04)' }}>
          <h3 className="text-white font-bold mb-4">Assign New Subject</h3>
          <form onSubmit={handleAdd} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-gray-400 mb-1">Subject Name</label>
              <input required type="text" placeholder="e.g. Adv Physics"
                value={form.name} onChange={e => setForm({...form, name: e.target.value})}
                className="w-full bg-[#110D11] border border-gray-700 text-white p-2 rounded focus:outline-none focus:ring-1 focus:ring-red-500" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-400 mb-1">Assign Teacher</label>
              {teachers.length > 0 ? (
                <select 
                  value={form.teacher_id} onChange={e => setForm({...form, teacher_id: parseInt(e.target.value)})}
                  className="w-full bg-[#110D11] border border-gray-700 text-white p-2 rounded focus:outline-none focus:ring-1 focus:ring-red-500"
                >
                  {teachers.map(t => <option key={t.id} value={t.id}>{t.name} ({t.email})</option>)}
                </select>
              ) : (
                <p className="text-xs text-red-400 italic py-2">No teachers found. Create a teacher first in Manage Users.</p>
              )}
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-400 mb-1">Select Class</label>
              {classes.length > 0 ? (
                <select 
                  value={form.classroom_id} onChange={e => setForm({...form, classroom_id: parseInt(e.target.value)})}
                  className="w-full bg-[#110D11] border border-gray-700 text-white p-2 rounded focus:outline-none focus:ring-1 focus:ring-red-500"
                >
                  {classes.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              ) : (
                <p className="text-xs text-red-400 italic py-2">No classes found. Create a class first in Manage Classes.</p>
              )}
            </div>
            <button type="submit" disabled={!teachers.length || !classes.length}
              className="w-full bg-red-500 text-white font-bold py-2 rounded flex justify-center items-center gap-2 hover:bg-red-600 transition-colors disabled:opacity-40 disabled:cursor-not-allowed">
              <Plus size={16} /> Link Subject
            </button>
          </form>
        </div>

        <div className="lg:col-span-2 rounded-xl overflow-hidden" style={{ backgroundColor: '#273343', border: '1px solid rgba(255,255,255,0.04)' }}>
          <table className="w-full text-left text-sm text-gray-300">
            <thead className="bg-[#1e2a38] text-gray-400">
              <tr>
                <th className="px-4 py-3">Subject Name</th>
                <th className="px-4 py-3">Assigned Teacher</th>
                <th className="px-4 py-3">Classroom</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={3} className="text-center py-8">
                  <div className="flex justify-center"><div className="animate-spin rounded-full h-6 w-6 border-t-2" style={{ borderColor: '#ff4a4a' }}></div></div>
                </td></tr>
              ) : subjects.length > 0 ? subjects.map(s => (
                <tr key={s.id} className="border-b border-white/5 hover:bg-black/20">
                  <td className="px-4 py-3 font-semibold text-white flex items-center gap-2">
                    <BookOpen size={14} className="text-red-400"/> {s.name}
                  </td>
                  <td className="px-4 py-3">{s.teacher_name}</td>
                  <td className="px-4 py-3 text-cyan-400">{s.class_name}</td>
                </tr>
              )) : (
                <tr><td colSpan={3} className="text-center py-8 text-gray-500">No subjects found</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
