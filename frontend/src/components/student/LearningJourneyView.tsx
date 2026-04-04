import { useState, useEffect } from 'react';
import { apiFetch } from '../../api';
import { Map, CheckCircle, Circle, Lock } from 'lucide-react';

export default function LearningJourneyView({ studentId }: { studentId: string }) {
  const [journey, setJourney] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    apiFetch(`/student/${studentId}/learning-journey`)
      .then(d => { setJourney(d); setLoading(false); })
      .catch(console.error);
  }, [studentId]);

  if (loading) return (
    <div className="flex justify-center items-center h-64">
      <div className="animate-spin rounded-full h-10 w-10 border-t-2" style={{ borderColor: '#20ABDC' }}></div>
    </div>
  );

  return (
    <div className="space-y-8">
      <div className="flex items-center gap-3 mb-6">
        <Map size={24} style={{ color: '#20ABDC' }} />
        <h2 className="text-xl font-bold text-white">Learning Journey</h2>
      </div>

      <div className="space-y-10">
        {journey.map((sub, i) => (
          <div key={i} className="p-6 rounded-xl" style={{ backgroundColor: '#273343', border: '1px solid rgba(255,255,255,0.04)' }}>
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-lg font-bold text-white">{sub.subject} Pathway</h3>
              <span className="text-sm font-bold px-3 py-1 rounded-full" 
                style={{ backgroundColor: 'rgba(65,211,94,0.15)', color: '#41D35E' }}>
                {sub.progress}% Mastery
              </span>
            </div>

            <div className="relative">
              {/* Connection Line */}
              <div className="absolute top-5 left-0 right-0 h-1" 
                style={{ backgroundColor: 'rgba(129,143,166,0.1)', zIndex: 0 }}></div>
              <div className="absolute top-5 left-0 h-1 transition-all duration-1000" 
                style={{ backgroundColor: '#41D35E', width: `${sub.progress}%`, zIndex: 0 }}></div>

              <div className="relative z-10 flex justify-between items-start">
                {sub.milestones.map((m: any) => {
                  let Icon = Lock;
                  let color = '#818FA6';
                  let bgColor = '#1e2a38';

                  if (m.status === 'completed') {
                    Icon = CheckCircle;
                    color = '#41D35E';
                    bgColor = 'rgba(65,211,94,0.1)';
                  } else if (m.status === 'in-progress') {
                    Icon = Circle;
                    color = '#20ABDC';
                    bgColor = 'rgba(32,171,220,0.1)';
                  }

                  return (
                    <div key={m.id} className="flex flex-col items-center w-24 text-center group">
                      <div className="w-10 h-10 rounded-full flex items-center justify-center mb-3 transition-transform group-hover:scale-110"
                        style={{ backgroundColor: bgColor, border: `2px solid ${color}` }}>
                        <Icon size={18} style={{ color }} />
                      </div>
                      <p className="text-xs font-semibold" style={{ color: m.status === 'locked' ? '#818FA6' : '#fff' }}>
                        {m.title}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
