import { useState, useEffect } from 'react';
import { apiFetch } from '../../api';
import { BookOpen, GripVertical } from 'lucide-react';

interface Props { teacherId: string; subjectId?: number; }

export default function CoursesView({ teacherId, subjectId }: Props) {
  const [courses, setCourses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const subjectParam = subjectId ? `?subject_id=${subjectId}` : '';

  useEffect(() => {
    setLoading(true);
    apiFetch(`/teacher/${teacherId}/courses${subjectParam}`)
      .then(d => { setCourses(d); setLoading(false); })
      .catch(e => { console.error(e); setLoading(false); });
  }, [teacherId, subjectId]);

  if (loading) return (
    <div className="flex justify-center items-center h-64">
      <div className="animate-spin rounded-full h-10 w-10 border-t-2" style={{ borderColor: '#20ABDC' }}></div>
    </div>
  );

  return (
    <div className="space-y-6">
      <h2 className="text-xl font-bold text-white">Course Management</h2>

      {courses.length === 0 ? (
        <p style={{ color: '#818FA6' }}>No courses found. Select a subject to view course modules.</p>
      ) : courses.map(course => (
        <div key={course.subject_id} className="rounded-xl overflow-hidden"
          style={{ backgroundColor: '#273343', border: '1px solid rgba(255,255,255,0.04)' }}>
          <div className="px-5 py-4 flex items-center justify-between" style={{ borderBottom: '1px solid rgba(129,143,166,0.1)' }}>
            <div className="flex items-center gap-3">
              <BookOpen size={20} style={{ color: '#20ABDC' }} />
              <div>
                <h3 className="text-white font-semibold">{course.subject_name}</h3>
                <p className="text-xs" style={{ color: '#818FA6' }}>Class {course.class_no} · {course.modules.length} modules</p>
              </div>
            </div>
            <div className="h-2 w-32 rounded-full overflow-hidden" style={{ backgroundColor: 'rgba(129,143,166,0.15)' }}>
              <div className="h-full rounded-full" style={{
                width: `${Math.min(100, (course.modules.length / 5) * 100)}%`,
                background: 'linear-gradient(90deg, #20ABDC, #41D35E)'
              }}></div>
            </div>
          </div>

          <div className="divide-y" style={{ borderColor: 'rgba(129,143,166,0.08)' }}>
            {course.modules.map((mod: any, _idx: number) => (
              <div key={mod.id} className="px-5 py-3 flex items-center gap-3 transition-colors"
                onMouseEnter={e => (e.currentTarget.style.backgroundColor = '#1e2a38')}
                onMouseLeave={e => (e.currentTarget.style.backgroundColor = 'transparent')}>
                <GripVertical size={14} style={{ color: '#818FA6', opacity: 0.4 }} />
                <span className="w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold"
                  style={{ backgroundColor: 'rgba(32,171,220,0.15)', color: '#20ABDC' }}>
                  {mod.order}
                </span>
                <span className="text-white text-sm">{mod.name}</span>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
