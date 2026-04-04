import { useState, useEffect } from 'react';
import { apiFetch } from '../../api';
import { User, Mail, ShieldAlert, CheckCircle, Save } from 'lucide-react';

export default function ProfileView() {
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const [form, setForm] = useState({ name: '', age: '', email: '' });
  const [pswdForm, setPswdForm] = useState({ current_password: '', new_password: '' });

  const [message, setMessage] = useState('');
  const [pswdMessage, setPswdMessage] = useState('');

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    setLoading(true);
    try {
      const data = await apiFetch('/profile/me');
      setProfile(data);
      setForm({ name: data.name, age: data.age || '', email: data.email });
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage('');
    try {
      await apiFetch('/profile/me', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: form.name,
          age: form.age === '' ? null : parseInt(form.age as string),
          email: form.email
        })
      });
      setMessage('Profile updated successfully!');
      fetchProfile();
    } catch (err: any) {
      alert(err.message || 'Failed to update profile');
    }
  };

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPswdMessage('');
    try {
      await apiFetch('/profile/password', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(pswdForm)
      });
      setPswdMessage('Password updated successfully!');
      setPswdForm({ current_password: '', new_password: '' });
    } catch (err: any) {
      alert(err.message || 'Failed to update password');
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-white"></div>
      </div>
    );
  }

  // Determine accent color by role
  const accentColor = profile?.role === 'admin' ? '#ff4a4a' : profile?.role === 'teacher' ? '#9b51e0' : '#20ABDC';

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex items-center gap-4 mb-8">
        <div className="h-16 w-16 rounded-full flex items-center justify-center text-xl font-bold shadow-lg"
          style={{ backgroundColor: `${accentColor}20`, color: accentColor, border: `1px solid ${accentColor}50` }}>
          {profile?.name?.charAt(0) || 'U'}
        </div>
        <div>
          <h2 className="text-2xl font-bold text-white">{profile?.name}</h2>
          <span className="text-sm font-semibold px-3 py-1 rounded-full uppercase tracking-wider mt-1 inline-block"
            style={{ backgroundColor: `${accentColor}15`, color: accentColor }}>
            {profile?.role} Account
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* Profile Info Form */}
        <div className="rounded-xl p-6" style={{ backgroundColor: '#273343', border: '1px solid rgba(255,255,255,0.04)' }}>
          <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2"><User size={20} style={{ color: accentColor }}/> Personal Information</h3>
          {message && <div className="mb-4 p-3 rounded bg-green-500/10 text-green-400 text-sm flex items-center gap-2"><CheckCircle size={16}/> {message}</div>}
          
          <form onSubmit={handleUpdateProfile} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-gray-400 mb-1">Full Name</label>
              <input required type="text" value={form.name} onChange={e => setForm({...form, name: e.target.value})}
                className="w-full bg-[#110D11] border border-gray-700 text-white p-2.5 rounded-lg focus:outline-none focus:ring-1 focus:ring-cyan-500" />
            </div>
            
            {profile?.role !== 'admin' && (
              <div>
                <label className="block text-xs font-semibold text-gray-400 mb-1">Age</label>
                <input required type="number" value={form.age} onChange={e => setForm({...form, age: e.target.value})}
                  className="w-full bg-[#110D11] border border-gray-700 text-white p-2.5 rounded-lg focus:outline-none focus:ring-1" />
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-gray-400 mb-1">Email Address</label>
              <input required type="email" value={form.email} onChange={e => setForm({...form, email: e.target.value})}
                className="w-full bg-[#110D11] border border-gray-700 text-white p-2.5 rounded-lg focus:outline-none focus:ring-1" />
            </div>

            <button type="submit" className="w-full text-white font-bold py-2.5 rounded-lg flex justify-center items-center gap-2 transition-opacity hover:opacity-90"
              style={{ backgroundColor: accentColor }}>
              <Save size={18} /> Save Changes
            </button>
          </form>
        </div>

        {/* Security Form */}
        <div className="rounded-xl p-6" style={{ backgroundColor: '#273343', border: '1px solid rgba(255,255,255,0.04)' }}>
          <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2"><ShieldAlert size={20} className="text-yellow-500"/> Security Settings</h3>
          {pswdMessage && <div className="mb-4 p-3 rounded bg-green-500/10 text-green-400 text-sm flex items-center gap-2"><CheckCircle size={16}/> {pswdMessage}</div>}
          
          <form onSubmit={handleUpdatePassword} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-gray-400 mb-1">Current Password</label>
              <input required type="password" value={pswdForm.current_password} onChange={e => setPswdForm({...pswdForm, current_password: e.target.value})}
                className="w-full bg-[#110D11] border border-gray-700 text-white p-2.5 rounded-lg focus:outline-none focus:ring-1 focus:ring-yellow-500" />
            </div>
            
            <div>
              <label className="block text-xs font-semibold text-gray-400 mb-1">New Password</label>
              <input required type="password" value={pswdForm.new_password} onChange={e => setPswdForm({...pswdForm, new_password: e.target.value})}
                className="w-full bg-[#110D11] border border-gray-700 text-white p-2.5 rounded-lg focus:outline-none focus:ring-1 focus:ring-yellow-500" />
            </div>

            <button type="submit" className="w-full text-black font-bold py-2.5 rounded-lg flex justify-center items-center gap-2 transition-opacity hover:opacity-90"
              style={{ backgroundColor: '#eab308' }}>
              Update Password
            </button>
          </form>
          <p className="text-xs text-gray-500 mt-4 italic">
            Note: Changing your password will not immediately log you out. The change takes effect on your next sign-in.
          </p>
        </div>
      </div>
    </div>
  );
}
