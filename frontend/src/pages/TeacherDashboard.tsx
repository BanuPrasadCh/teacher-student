import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  BookOpen, Users, Video, BarChart2, MessageSquare, LogOut,
  Bell, Search, Menu, Book, ClipboardList, TrendingUp, User
} from 'lucide-react';

import DashboardOverview from '../components/teacher/DashboardOverview';
import StudentsView from '../components/teacher/StudentsView';
import CoursesView from '../components/teacher/CoursesView';
import AssessmentsView from '../components/teacher/AssessmentsView';
import MessagesView from '../components/teacher/MessagesView';
import AnalyticsView from '../components/teacher/AnalyticsView';
import LiveClassesView from '../components/teacher/LiveClassesView';
import ProfileView from '../components/shared/ProfileView';
import { apiFetch } from '../api';

type TabKey = 'dashboard' | 'students' | 'courses' | 'assessments' | 'messages' | 'analytics' | 'live' | 'profile';

export default function TeacherDashboard() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<TabKey>('dashboard');
  const [activeSubject, setActiveSubject] = useState<string>('all');
  const [isSidebarOpen, setSidebarOpen] = useState(true);
  const [subjects, setSubjects] = useState<any[]>([]);
  const [profile, setProfile] = useState<any>(null);

  const TEACHER_ID = localStorage.getItem('role_id');

  useEffect(() => {
    apiFetch(`/teacher/${TEACHER_ID}/subjects`).then(setSubjects).catch(console.error);
    apiFetch(`/teacher/${TEACHER_ID}/profile`).then(setProfile).catch(console.error);
  }, []);

  const navigation: { name: string; key: TabKey; icon: any }[] = [
    { name: 'Dashboard', key: 'dashboard', icon: BarChart2 },
    { name: 'Students', key: 'students', icon: Users },
    { name: 'Courses', key: 'courses', icon: BookOpen },
    { name: 'Assessments', key: 'assessments', icon: ClipboardList },
    { name: 'Live Classes', key: 'live', icon: Video },
    { name: 'Messages', key: 'messages', icon: MessageSquare },
    { name: 'Analytics', key: 'analytics', icon: TrendingUp },
    { name: 'Profile', key: 'profile', icon: User },
  ];

  const subjectIdParam = activeSubject === 'all' ? undefined : parseInt(activeSubject);
  const teacherName = profile?.name || 'Teacher';
  const initials = teacherName.split(' ').map((w: string) => w[0]).join('').slice(0, 2);

  const renderContent = () => {
    switch (activeTab) {
      case 'dashboard':
        return <DashboardOverview teacherId={TEACHER_ID!} subjectId={subjectIdParam} teacherName={teacherName} />;
      case 'students':
        return <StudentsView teacherId={TEACHER_ID!} subjectId={subjectIdParam} />;
      case 'courses':
        return <CoursesView teacherId={TEACHER_ID!} subjectId={subjectIdParam} />;
      case 'assessments':
        return <AssessmentsView teacherId={TEACHER_ID!} subjectId={subjectIdParam} />;
      case 'messages':
        return <MessagesView teacherId={TEACHER_ID!} subjectId={subjectIdParam} subjects={subjects} />;
      case 'analytics':
        return <AnalyticsView teacherId={TEACHER_ID!} subjectId={subjectIdParam} />;
      case 'live':
        return <LiveClassesView teacherId={TEACHER_ID!} subjectId={subjectIdParam} subjects={subjects} />;
      case 'profile':
        return <ProfileView />;
    }
  };

  return (
    <div className="flex h-screen w-full bg-[#110D11] text-gray-100 overflow-hidden" style={{ fontFamily: "'Inter', system-ui, sans-serif" }}>
      {/* Sidebar */}
      <aside className={`${isSidebarOpen ? 'w-64' : 'w-20'} transition-all duration-300 flex flex-col justify-between relative z-20`}
        style={{ backgroundColor: '#294C6D', borderRight: '1px solid rgba(129,143,166,0.15)' }}>
        <div>
          <div className="h-16 flex items-center px-4" style={{ borderBottom: '1px solid rgba(129,143,166,0.15)' }}>
            <Book style={{ color: '#20ABDC' }} size={28} />
            {isSidebarOpen && <span className="ml-3 font-semibold text-lg tracking-wide text-white">EduDash</span>}
          </div>
          <nav className="p-3 space-y-1">
            {navigation.map((item) => (
              <button
                key={item.key}
                onClick={() => setActiveTab(item.key)}
                className={`w-full flex items-center px-3 py-2.5 rounded-lg transition-all duration-200 ${
                  activeTab === item.key
                    ? 'shadow-md text-white'
                    : 'hover:text-white'
                }`}
                style={{
                  backgroundColor: activeTab === item.key ? '#273343' : 'transparent',
                  color: activeTab === item.key ? '#20ABDC' : '#818FA6',
                }}
              >
                <item.icon size={20} style={{ minWidth: 20 }} />
                {isSidebarOpen && <span className="ml-3 font-medium text-sm">{item.name}</span>}
              </button>
            ))}
          </nav>
        </div>

        <div className="p-3" style={{ borderTop: '1px solid rgba(129,143,166,0.15)' }}>
          {isSidebarOpen && profile && (
            <div className="flex items-center gap-3 px-3 py-2 mb-2">
              <div className="h-9 w-9 rounded-full flex items-center justify-center text-sm font-bold"
                style={{ background: 'linear-gradient(135deg, #20ABDC, #41D35E)', color: '#110D11' }}>
                {initials}
              </div>
              <div>
                <p className="text-white text-sm font-medium">{profile.name}</p>
                <p className="text-xs" style={{ color: '#818FA6' }}>{profile.email}</p>
              </div>
            </div>
          )}
          <button
            onClick={() => { localStorage.clear(); navigate('/login'); }}
            className="w-full flex items-center px-3 py-2.5 rounded-lg transition-colors"
            style={{ color: '#818FA6' }}
            onMouseEnter={e => { (e.target as HTMLElement).style.color = '#ff4a4a'; }}
            onMouseLeave={e => { (e.target as HTMLElement).style.color = '#818FA6'; }}
          >
            <LogOut size={20} style={{ minWidth: 20 }} />
            {isSidebarOpen && <span className="ml-3 font-medium text-sm">Logout</span>}
          </button>
        </div>
      </aside>

      {/* Main */}
      <main className="flex-1 flex flex-col min-w-0" style={{ backgroundColor: '#0f0c10' }}>
        {/* Header */}
        <header className="h-14 flex items-center justify-between px-6 shadow-sm z-10"
          style={{ backgroundColor: '#273343', borderBottom: '1px solid rgba(129,143,166,0.1)' }}>
          <div className="flex items-center gap-4">
            <button onClick={() => setSidebarOpen(!isSidebarOpen)} style={{ color: '#818FA6' }}>
              <Menu size={22} />
            </button>
            <select
              value={activeSubject}
              onChange={(e) => setActiveSubject(e.target.value)}
              className="text-sm py-1.5 pl-4 pr-8 rounded-full focus:outline-none cursor-pointer"
              style={{ backgroundColor: '#110D11', border: '1px solid rgba(129,143,166,0.3)', color: '#e5e7eb' }}
            >
              <option value="all">🌐 All Subjects</option>
              {subjects.map((s: any) => (
                <option key={s.id} value={s.id}>{s.name} — {s.class_no}</option>
              ))}
            </select>
          </div>
          <div className="flex items-center gap-4">
            <div className="relative hidden md:block">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2" size={16} style={{ color: '#818FA6' }} />
              <input type="text" placeholder="Search..."
                className="text-sm py-1.5 pl-9 pr-4 rounded-full w-52 focus:outline-none"
                style={{ backgroundColor: '#110D11', border: 'none', color: '#e5e7eb' }} />
            </div>
            <button className="relative" style={{ color: '#818FA6' }}>
              <Bell size={20} />
              <span className="absolute -top-0.5 -right-0.5 h-2 w-2 rounded-full" style={{ backgroundColor: '#ff4a4a' }}></span>
            </button>
          </div>
        </header>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6 lg:p-8">
          {renderContent()}
        </div>
      </main>
    </div>
  );
}
