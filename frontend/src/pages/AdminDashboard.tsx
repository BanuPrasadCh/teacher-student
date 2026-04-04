import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiFetch } from '../api';
import { 
  LogOut, LayoutDashboard, Users, BookOpen, 
  Building, Menu, X, ShieldAlert, User
} from 'lucide-react';

// Admin Components
import AdminOverviewView from '../components/admin/AdminOverviewView';
import ManageClassesView from '../components/admin/ManageClassesView';
import ManageSubjectsView from '../components/admin/ManageSubjectsView';
import ManageUsersView from '../components/admin/ManageUsersView';
import ProfileView from '../components/shared/ProfileView';

type Tab = 'overview' | 'classes' | 'subjects' | 'users' | 'profile';

export default function AdminDashboard() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<Tab>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const role = localStorage.getItem('role');
    if (role !== 'admin') {
      navigate('/login');
    }
  }, [navigate]);

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('role');
    localStorage.removeItem('role_id');
    localStorage.removeItem('user_id');
    navigate('/login');
  };

  const tabs = [
    { id: 'overview', label: 'Global Overview', icon: LayoutDashboard },
    { id: 'classes', label: 'Manage Classes', icon: Building },
    { id: 'subjects', label: 'Manage Subjects', icon: BookOpen },
    { id: 'users', label: 'Manage Users', icon: Users },
    { id: 'profile', label: 'My Profile', icon: User },
  ];

  return (
    <div className="min-h-screen flex" style={{ backgroundColor: '#110D11' }}>
      {/* Mobile menu overlay */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-40 bg-black/50 lg:hidden" onClick={() => setMobileMenuOpen(false)} />
      )}

      {/* Sidebar */}
      <aside className={`fixed lg:static inset-y-0 left-0 z-50 w-64 transform ${mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'} lg:translate-x-0 transition-transform duration-300 ease-in-out`}
        style={{ backgroundColor: '#1a2332', borderRight: '1px solid rgba(255,255,255,0.04)' }}>
        
        <div className="h-full flex flex-col pt-5">
          <div className="px-6 flex items-center justify-between mb-8">
            <h1 className="text-xl font-bold text-white tracking-wide flex items-center gap-2">
              <ShieldAlert className="text-red-500" size={24} />
              Scholy<span style={{ color: '#ff4a4a' }}>Admin</span>
            </h1>
            <button className="lg:hidden text-gray-400" onClick={() => setMobileMenuOpen(false)}>
              <X size={20} />
            </button>
          </div>

          <div className="px-4 mb-6">
            <div className="p-3 rounded-lg flex items-center gap-3" style={{ backgroundColor: 'rgba(255,74,74,0.1)' }}>
              <div className="h-10 w-10 rounded-full flex items-center justify-center text-sm font-bold"
                style={{ background: 'linear-gradient(135deg, #ff4a4a, #ff1a1a)', color: '#fff' }}>
                SA
              </div>
              <div>
                <p className="text-white text-sm font-bold truncate max-w-[120px]">Super Admin</p>
                <p className="text-[10px] font-medium" style={{ color: '#818FA6' }}>Global Access</p>
              </div>
            </div>
          </div>

          <nav className="flex-1 px-4 space-y-1 overflow-y-auto">
            {tabs.map(tab => (
              <button key={tab.id} onClick={() => { setActiveTab(tab.id as Tab); setMobileMenuOpen(false); }}
                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200"
                style={{
                  backgroundColor: activeTab === tab.id ? 'rgba(255,74,74,0.15)' : 'transparent',
                  color: activeTab === tab.id ? '#ff4a4a' : '#818FA6',
                }}>
                <tab.icon size={18} />
                {tab.label}
              </button>
            ))}
          </nav>

          <div className="p-4 mt-auto">
            <button onClick={handleLogout}
              className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors"
              style={{ color: '#818FA6', hover: { color: 'white' } }}>
              <LogOut size={18} />
              Logout
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col overflow-hidden">
        {/* Top Header */}
        <header className="h-16 flex items-center justify-between px-6 z-10"
          style={{ backgroundColor: 'rgba(17,13,17,0.8)', backdropFilter: 'blur(10px)', borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
          <div className="flex items-center gap-4">
            <button className="lg:hidden" onClick={() => setMobileMenuOpen(true)}>
              <Menu size={20} style={{ color: '#818FA6' }} />
            </button>
            <h2 className="text-white font-semibold flex items-center gap-2">
               Admin Console
            </h2>
          </div>
        </header>

        {/* Tab Content */}
        <div className="flex-1 overflow-y-auto p-6 scroll-smooth">
          <div className="max-w-6xl mx-auto pb-10">
            {activeTab === 'overview' && <AdminOverviewView />}
            {activeTab === 'classes' && <ManageClassesView />}
            {activeTab === 'subjects' && <ManageSubjectsView />}
            {activeTab === 'users' && <ManageUsersView />}
            {activeTab === 'profile' && <ProfileView />}
          </div>
        </div>
      </main>
    </div>
  );
}
