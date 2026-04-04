import { useState, useEffect } from 'react';
import { apiFetch } from '../../api';
import { BookOpen, ChevronDown, CheckCircle, Sparkles } from 'lucide-react';
import LearningPathModal from './LearningPathModal';

export default function CoursesView({ studentId }: { studentId: string }) {
  const [courses, setCourses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState<number | null>(null);
  const [aiModal, setAiModal] = useState<{ moduleId: number; moduleName: string; subjectName: string } | null>(null);

  useEffect(() => {
    setLoading(true);
    apiFetch(`/student/${studentId}/courses`)
      .then(d => { setCourses(d); setLoading(false); })
      .catch(console.error);
  }, [studentId]);

  const refetch = async () => {
    const updatedCourses = await apiFetch(`/student/${studentId}/courses`);
    setCourses(updatedCourses);
  };

  if (loading) return (
    <div className="flex justify-center items-center h-64">
      <div className="animate-spin rounded-full h-10 w-10 border-t-2" style={{ borderColor: '#20ABDC' }}></div>
    </div>
  );

  return (
    <div className="space-y-6">
      <h2 className="text-xl font-bold text-white mb-4">My Courses</h2>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {courses.map(course => (
          <div key={course.id} className="rounded-xl overflow-hidden" style={{ backgroundColor: '#273343', border: '1px solid rgba(255,255,255,0.04)' }}>
            <div className="p-5 cursor-pointer transition-colors hover:bg-[rgba(255,255,255,0.02)]"
              onClick={() => setExpanded(expanded === course.id ? null : course.id)}>
              <div className="flex justify-between items-start mb-4">
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-lg" style={{ backgroundColor: 'rgba(32,171,220,0.1)' }}>
                    <BookOpen size={20} style={{ color: '#20ABDC' }} />
                  </div>
                  <div>
                    <h3 className="text-white font-bold">{course.name}</h3>
                    <p className="text-xs" style={{ color: '#818FA6' }}>Prof. {course.teacher}</p>
                  </div>
                </div>
                <ChevronDown size={18}
                  style={{ color: '#818FA6', transform: expanded === course.id ? 'rotate(180deg)' : 'rotate(0)' }}
                  className="transition-transform" />
              </div>

              {/* Progress bar */}
              <div className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span style={{ color: '#818FA6' }}>Course Progress</span>
                  <span className="font-bold text-white">{course.completion}%</span>
                </div>
                <div className="h-1.5 w-full rounded-full overflow-hidden" style={{ backgroundColor: 'rgba(129,143,166,0.2)' }}>
                  <div className="h-full rounded-full transition-all duration-1000"
                    style={{ width: `${course.completion}%`, background: 'linear-gradient(90deg, #20ABDC, #41D35E)' }} />
                </div>
              </div>
            </div>

            {/* Modules Expansion */}
            {expanded === course.id && (
              <div className="px-5 pb-5 pt-2" style={{ borderTop: '1px solid rgba(129,143,166,0.1)' }}>
                <p className="text-xs font-semibold uppercase tracking-wide mb-3 mt-2" style={{ color: '#818FA6' }}>
                  Modules ({course.modules.length})
                </p>
                <div className="space-y-2">
                  {course.modules.length > 0 ? course.modules.map((m: any, idx: number) => {
                    const isCompleted = m.is_completed;
                    return (
                      <div key={m.id}
                        className="p-3 rounded-lg transition-colors group"
                        style={{ backgroundColor: 'rgba(17,13,17,0.4)', border: '1px solid rgba(255,255,255,0.02)' }}>
                        <div className="flex justify-between items-center">
                          <span className="text-sm text-gray-300 group-hover:text-white transition-colors flex-1 mr-2">
                            {idx + 1}. {m.name}
                          </span>
                          <div className="flex items-center gap-2 shrink-0">
                            {/* AI Learning Path Button */}
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                setAiModal({ moduleId: m.id, moduleName: m.name, subjectName: course.name });
                              }}
                              title="Generate AI Learning Path"
                              className="flex items-center gap-1 text-[10px] font-bold px-2 py-1 rounded-lg border transition-all hover:scale-105"
                              style={{
                                color: '#a78bfa',
                                borderColor: 'rgba(167,139,250,0.3)',
                                backgroundColor: 'rgba(167,139,250,0.08)',
                              }}>
                              <Sparkles size={11} />
                              <span className="hidden group-hover:inline">AI Path</span>
                            </button>

                            {/* Complete / Undo toggle */}
                            <button
                              onClick={async (e) => {
                                e.stopPropagation();
                                try {
                                  if (isCompleted) {
                                    await apiFetch(`/student/${studentId}/courses/modules/${m.id}/complete`, { method: 'DELETE' });
                                  } else {
                                    await apiFetch(`/student/${studentId}/courses/modules/${m.id}/complete`, { method: 'POST' });
                                  }
                                  await refetch();
                                } catch (err) {
                                  console.error('Failed to toggle module', err);
                                }
                              }}>
                              {isCompleted ? (
                                <span className="flex items-center gap-1 text-[10px] font-bold px-2 py-1 rounded-lg"
                                  style={{ color: '#41D35E', backgroundColor: 'rgba(65,211,94,0.1)' }}>
                                  <CheckCircle size={13} />
                                  <span className="hidden group-hover:inline">Undo</span>
                                </span>
                              ) : (
                                <span className="text-[10px] font-bold px-2 py-1 rounded-lg border transition-all hover:border-white hover:text-white"
                                  style={{ color: '#818FA6', borderColor: 'rgba(129,143,166,0.3)' }}>
                                  Mark Done
                                </span>
                              )}
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  }) : <p className="text-xs" style={{ color: '#818FA6' }}>No modules available.</p>}
                </div>
              </div>
            )}
          </div>
        ))}
        {courses.length === 0 && <p style={{ color: '#818FA6' }}>No courses enrolled yet.</p>}
      </div>

      {/* AI Learning Path Modal */}
      {aiModal && (
        <LearningPathModal
          moduleId={aiModal.moduleId}
          moduleName={aiModal.moduleName}
          subjectName={aiModal.subjectName}
          studentId={studentId}
          onClose={() => setAiModal(null)}
        />
      )}
    </div>
  );
}
