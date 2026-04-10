import { useState, useEffect } from 'react';
import { Bell, Trophy, BookOpen, AlertCircle } from 'lucide-react';
import { apiFetch } from '../../api';

export default function NotificationsView({ studentId }: { studentId: string }) {
  const [notifications, setNotifications] = useState<any[]>([]);

  const fetchNotifications = async () => {
    try {
      const data = await apiFetch(`/student/${studentId}/notifications`);
      setNotifications(data);
    } catch (e) {
      console.error("Failed to load notifications:", e);
    }
  };

  useEffect(() => {
    if (studentId) {
      fetchNotifications();
    }
  }, [studentId]);

  const markAllAsRead = async () => {
    try {
      await apiFetch(`/student/${studentId}/notifications/read`, { method: 'PUT' });
      fetchNotifications();
    } catch (e) {
      console.error("Failed to mark notifications as read:", e);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold text-white mb-2">Notifications</h2>
        <button onClick={markAllAsRead} className="text-sm font-medium transition-colors hover:underline" style={{ color: '#20ABDC' }}>
          Mark all as read
        </button>
      </div>

      <div className="space-y-3">
        {notifications.length === 0 ? (
          <div className="text-center p-8 text-gray-500 bg-[#273343] rounded-xl border border-white/5">
            You have no notifications.
          </div>
        ) : notifications.map(n => {
          let Icon = Bell;
          let color = '#w0ABDC';
          let bgColor = 'rgba(32,171,220,0.1)';
          
          if (n.type === 'achievement') { Icon = Trophy; color = '#ffae42'; bgColor = 'rgba(255,174,66,0.1)'; }
          if (n.type === 'course') { Icon = BookOpen; color = '#41D35E'; bgColor = 'rgba(65,211,94,0.1)'; }
          if (n.type === 'alert') { Icon = AlertCircle; color = '#ff4a4a'; bgColor = 'rgba(255,74,74,0.1)'; }

          return (
            <div key={n.id} className="p-4 rounded-xl flex items-start gap-4 transition-colors"
              style={{ 
                backgroundColor: n.read ? '#273343' : '#1e2a38', 
                border: n.read ? '1px solid rgba(255,255,255,0.04)' : `1px solid ${color}`,
                opacity: n.read ? 0.7 : 1
              }}>
              <div className="w-10 h-10 rounded-full flex items-center justify-center shrink-0" style={{ backgroundColor: bgColor }}>
                <Icon size={18} style={{ color }} />
              </div>
              <div className="flex-1">
                <div className="flex justify-between items-start mb-1">
                  <h3 className="text-sm font-bold text-white">{n.title}</h3>
                  <span className="text-[10px]" style={{ color: '#818FA6' }}>
                    {new Date(n.date).toLocaleDateString()}
                  </span>
                </div>
                <p className="text-xs" style={{ color: '#818FA6' }}>{n.message}</p>
              </div>
              {!n.read && <div className="w-2 h-2 rounded-full mt-2" style={{ backgroundColor: '#20ABDC' }}></div>}
            </div>
          );
        })}
      </div>
    </div>
  );
}
