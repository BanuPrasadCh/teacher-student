import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiFetch } from '../api';
import { 
  LogOut, LayoutDashboard, BookOpen, FileText, 
  BarChart2, Trophy, Navigation, Bell, Search, Menu, X, User, Radio, MessageSquare
} from 'lucide-react';

// Components we will build
import DashboardOverview from '../components/student/DashboardOverview';
import CoursesView from '../components/student/CoursesView';
import AssessmentsView from '../components/student/AssessmentsView';
import AnalyticsView from '../components/student/AnalyticsView';
import AchievementsView from '../components/student/AchievementsView';
import LearningJourneyView from '../components/student/LearningJourneyView';
import NotificationsView from '../components/student/NotificationsView';
import LiveClassView from '../components/student/LiveClassView';
import MessagesView from '../components/student/MessagesView';
import ProfileView from '../components/shared/ProfileView';

type Tab = 'dashboard' | 'courses' | 'assessments' | 'analytics' | 'achievements' | 'journey' | 'notifications' | 'live' | 'messages' | 'profile';

export default function StudentDashboard() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<Tab>('dashboard');
  const [studentId, setStudentId] = useState<string>('');
  const [profile, setProfile] = useState<any>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const role = localStorage.getItem('role');
    const roleId = localStorage.getItem('role_id');
    
    if (role !== 'student' || !roleId) {
      navigate('/login');
      return;
    }
    
    setStudentId(roleId);
    
    apiFetch(`/student/${roleId}/profile`)
      .then(setProfile)
      .catch(console.error);
  }, [navigate]);

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('role');
    localStorage.removeItem('role_id');
    localStorage.removeItem('user_id');
    navigate('/login');
  };

  const tabs = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'courses', label: 'My Courses', icon: BookOpen },
    { id: 'assessments', label: 'Assessments', icon: FileText },
    { id: 'analytics', label: 'Analytics', icon: BarChart2 },
    { id: 'achievements', label: 'Achievements', icon: Trophy },
    { id: 'journey', label: 'Learning Journey', icon: Navigation },
    { id: 'notifications', label: 'Notifications', icon: Bell },
    { id: 'live', label: 'Live Classes', icon: Radio },
    { id: 'messages', label: 'Messages', icon: MessageSquare },
    { id: 'profile', label: 'My Profile', icon: User },
  ];

  if (!studentId || !profile) return (
    <div className="h-screen flex items-center justify-center" style={{ backgroundColor: '#110D11' }}>
      <div className="animate-spin rounded-full h-12 w-12 border-t-2" style={{ borderColor: '#20ABDC' }}></div>
    </div>
  );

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
            <h1 className="text-xl font-bold text-white tracking-wide">
              Scholy<span style={{ color: '#20ABDC' }}>Sphere</span>
            </h1>
            <button className="lg:hidden text-gray-400" onClick={() => setMobileMenuOpen(false)}>
              <X size={20} />
            </button>
          </div>

          <div className="px-4 mb-6">
            <div className="p-3 rounded-lg flex items-center gap-3" style={{ backgroundColor: 'rgba(32,171,220,0.1)' }}>
              <div className="h-10 w-10 rounded-full flex items-center justify-center text-sm font-bold"
                style={{ background: 'linear-gradient(135deg, #20ABDC, #41D35E)', color: '#fff' }}>
                {profile.name.split(' ').map((n: string) => n[0]).join('')}
              </div>
              <div>
                <p className="text-white text-sm font-bold truncate max-w-[120px]">{profile.name}</p>
                <p className="text-[10px] font-medium" style={{ color: '#818FA6' }}>{profile.class_info}</p>
              </div>
            </div>
          </div>

          <nav className="flex-1 px-4 space-y-1 overflow-y-auto">
            {tabs.map(tab => (
              <button key={tab.id} onClick={() => { setActiveTab(tab.id as Tab); setMobileMenuOpen(false); }}
                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200"
                style={{
                  backgroundColor: activeTab === tab.id ? 'rgba(32,171,220,0.15)' : 'transparent',
                  color: activeTab === tab.id ? '#20ABDC' : '#818FA6',
                }}>
                <tab.icon size={18} />
                {tab.label}
              </button>
            ))}
          </nav>

          <div className="p-4 mt-auto">
            <button onClick={handleLogout}
              className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors"
              style={{ color: '#ff4a4a' }}>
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
            <div className="hidden sm:flex items-center relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2" size={14} style={{ color: '#818FA6' }} />
              <input type="text" placeholder="Global search..." 
                className="w-64 pl-9 pr-4 py-1.5 rounded-full text-xs font-medium focus:outline-none transition-all focus:w-72"
                style={{ backgroundColor: '#273343', border: '1px solid rgba(129,143,166,0.2)', color: '#fff' }} />
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button className="h-8 w-8 rounded-full flex items-center justify-center transition-colors"
              style={{ backgroundColor: '#273343', color: '#fff' }}>
              <Bell size={14} />
            </button>
          </div>
        </header>

        {/* Tab Content */}
        <div className="flex-1 overflow-y-auto p-6 scroll-smooth">
          <div className="max-w-6xl mx-auto pb-10">
            {activeTab === 'dashboard' && <DashboardOverview studentId={studentId} profile={profile} onTabChange={setActiveTab} />}
            {activeTab === 'courses' && <CoursesView studentId={studentId} />}
            {activeTab === 'assessments' && <AssessmentsView studentId={studentId} />}
            {activeTab === 'analytics' && <AnalyticsView studentId={studentId} />}
            {activeTab === 'achievements' && <AchievementsView studentId={studentId} />}
            {activeTab === 'journey' && <LearningJourneyView studentId={studentId} />}
            { activeTab === 'notifications' && <NotificationsView studentId={studentId} /> }
            { activeTab === 'live' && <LiveClassView studentId={studentId} /> }
            { activeTab === 'messages' && <MessagesView studentId={studentId} profile={profile} /> }
            { activeTab === 'profile' && <ProfileView /> }
          </div>
        </div>
      </main>
    </div>
  );
}
