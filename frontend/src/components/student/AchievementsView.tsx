import { useState, useEffect } from 'react';
import { apiFetch } from '../../api';
import { Trophy, CalendarCheck, BrainCircuit, Clock, Users, Star } from 'lucide-react';

const iconMap: Record<string, any> = {
  'Trophy': Trophy,
  'CalendarCheck': CalendarCheck,
  'BrainCircuit': BrainCircuit,
  'Clock': Clock,
  'Users': Users,
};

export default function AchievementsView({ studentId }: { studentId: string }) {
  const [badges, setBadges] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    apiFetch(`/student/${studentId}/badges`)
      .then(d => { setBadges(d); setLoading(false); })
      .catch(console.error);
  }, [studentId]);

  if (loading) return (
    <div className="flex justify-center items-center h-64">
      <div className="animate-spin rounded-full h-10 w-10 border-t-2" style={{ borderColor: '#20ABDC' }}></div>
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold text-white mb-2">My Achievements</h2>
        <span className="px-4 py-1.5 rounded-full text-sm font-bold" 
          style={{ backgroundColor: 'rgba(255,174,66,0.15)', color: '#ffae42' }}>
          {badges.length} Badges Earned
        </span>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
        {badges.map(b => {
          const Icon = iconMap[b.icon_name] || Star;
          return (
            <div key={b.id} className="p-6 rounded-xl flex flex-col items-center text-center transition-all hover:scale-105"
              style={{ backgroundColor: '#273343', border: '1px solid rgba(255,255,255,0.04)' }}>
              <div className="w-16 h-16 rounded-full flex items-center justify-center mb-4" 
                style={{ background: 'linear-gradient(135deg, rgba(255,174,66,0.2), rgba(255,174,66,0.05))', border: '1px solid rgba(255,174,66,0.3)' }}>
                <Icon size={32} style={{ color: '#ffae42' }} />
              </div>
              <h3 className="text-white font-bold mb-1">{b.name}</h3>
              <p className="text-xs mb-3" style={{ color: '#818FA6' }}>{b.description}</p>
              <div className="mt-auto">
                <p className="text-[10px] uppercase tracking-wider" style={{ color: '#41D35E' }}>Earned On</p>
                <p className="text-xs text-white">{new Date(b.earned_at).toLocaleDateString()}</p>
              </div>
            </div>
          );
        })}
        {badges.length === 0 && (
          <div className="col-span-full py-16 text-center rounded-xl" style={{ backgroundColor: '#273343', border: '1px solid rgba(255,255,255,0.04)' }}>
            <Trophy size={48} style={{ color: '#818FA6', opacity: 0.2 }} className="mx-auto mb-4" />
            <p style={{ color: '#818FA6' }}>Keep learning to earn your first badge!</p>
          </div>
        )}
      </div>

      {/* Locked Badges preview (Static preview of what's possible) */}
      <div className="mt-10">
        <h3 className="text-sm font-semibold uppercase tracking-wider mb-4" style={{ color: '#818FA6' }}>Locked Badges</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 opacity-50 grayscale">
          <div className="p-4 rounded-xl flex items-center gap-3" style={{ backgroundColor: '#273343', border: '1px dashed rgba(255,255,255,0.2)' }}>
            <Star size={24} style={{ color: '#818FA6' }} />
            <div>
              <p className="text-sm font-bold text-white">Straight A's</p>
              <p className="text-[10px]" style={{ color: '#818FA6' }}>Score &gt;90% in 5 quizzes</p>
            </div>
          </div>
          <div className="p-4 rounded-xl flex items-center gap-3" style={{ backgroundColor: '#273343', border: '1px dashed rgba(255,255,255,0.2)' }}>
            <Trophy size={24} style={{ color: '#818FA6' }} />
            <div>
              <p className="text-sm font-bold text-white">Class Topper</p>
              <p className="text-[10px]" style={{ color: '#818FA6' }}>Rank 1st in subject</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
