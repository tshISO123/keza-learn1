
import React, { useState, useMemo, useEffect, useRef } from 'react';
import { useAuthStore, useStudentStore, useContentStore, useUiStore, useStore } from '../../services/store';
import { Icons } from '../common/Icons';
import { AppLayout } from '../layout/AppLayout';
import { Card, Typography, Badge, Button } from '../common/DesignSystem';
import { Student, Course } from '../../types';
import { motion, AnimatePresence } from 'framer-motion';
import { Heatmap } from './Heatmap';
import { CourseBuilder } from './CourseBuilder';
import { StudentDetailModal } from './StudentDetailModal';
import { toast } from '../../services/toast';
import { TeacherMasteryOverview } from './TeacherMasteryOverview';
import { TeacherSchedule } from './TeacherSchedule';
import { PastPaperManager } from './PastPaperManager'; // Import
import { EnrollmentRequests } from './EnrollmentRequests'; // Import
import { TeacherQuizManager } from './TeacherQuizManager'; // Import
import { TeacherToolInventoryManager } from './TeacherToolInventoryManager';
import { getEnabledSubjectToolIds } from '../../registry';

export const TeacherDashboard = () => {
  const { currentUser, logout } = useAuthStore();
    const { students } = useStudentStore();
    const { courses, navigateTo, addCourse, uiTrigger, deleteCourse } = useStore();
    const { theme, setTheme, liteMode, toggleLiteMode } = useUiStore();

    const safeCourses = courses || [];
    const safeStudents = students || [];

  // Navigation State
    const [viewMode, setViewMode] = useState<'grid' | 'mastery' | 'schedule' | 'papers' | 'quizzes' | 'tools'>('grid');
  
  const [editingCourseId, setEditingCourseId] = useState<string | null>(null);
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const [showEnrollmentRequests, setShowEnrollmentRequests] = useState(false);
  const [selectedCourseForQuiz, setSelectedCourseForQuiz] = useState<Course | null>(null);
    const [selectedCourseForTools, setSelectedCourseForTools] = useState<Course | null>(null);

  // Menu State
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  // Close menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Listen for Sidebar Triggers
  useEffect(() => {
    if (uiTrigger) {
        if (uiTrigger.target === 'dashboard') {
            setViewMode('grid');
            setEditingCourseId(null);
        } else if (uiTrigger.target === 'heatmap') {
            setViewMode('mastery');
            setEditingCourseId(null);
        } else if (uiTrigger.target === 'calendar') {
            setViewMode('schedule');
            setEditingCourseId(null);
        }
    }
  }, [uiTrigger]);

    const myCourses = useMemo(() => safeCourses.filter(c => c.teacherName === currentUser?.name), [safeCourses, currentUser]);

  const pendingRequestsCount = useMemo(() => {
    return myCourses.reduce((count, course) => {
      const pendingEnrollments = course.enrollments?.filter(e => e.status === 'pending') || [];
      return count + pendingEnrollments.length;
    }, 0);
  }, [myCourses]);

    const [courseQuery, setCourseQuery] = useState('');

    const filteredCourses = useMemo(() => {
            if (!courseQuery.trim()) return myCourses;
            const query = courseQuery.toLowerCase();
            return myCourses.filter(course => {
                    const subject = course.subject?.toLowerCase() || '';
                    const grade = course.grade?.toLowerCase() || '';
                    return (
                            course.title.toLowerCase().includes(query) ||
                            subject.includes(query) ||
                            grade.includes(query) ||
                            course.curriculumStandard?.toLowerCase().includes(query)
                    );
            });
    }, [courseQuery, myCourses]);

    const teacherSections = [
            { id: 'grid', label: 'Streams', icon: <Icons.Books />, badge: myCourses.length },
            { id: 'mastery', label: 'Mastery', icon: <Icons.ChartBar /> },
            { id: 'schedule', label: 'Schedule', icon: <Icons.Calendar /> },
            { id: 'papers', label: 'Exam Bank', icon: <Icons.FileText /> },
            { id: 'quizzes', label: 'Quizzes', icon: <Icons.Exam /> }
    ] as const;

    const handleCreateCourse = () => {
      // Do not add to store yet. Just switch view to builder with 'new' ID.
      setEditingCourseId('new');
  };

  const handleDeleteCourse = (courseId: string, courseTitle: string) => {
      if (confirm(`Are you sure you want to delete "${courseTitle}"? This action cannot be undone.`)) {
          deleteCourse(courseId);
          toast.success("Stream Deleted", `The course "${courseTitle}" has been removed.`);
      }
  };

    const ProfileMenu = () => (
      <div className="relative" ref={menuRef}>
          <button 
              onClick={() => setMenuOpen(!menuOpen)}
              className="flex items-center gap-3 p-1 pl-3 rounded-full bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-white/10 hover:border-indigo-300 dark:hover:border-indigo-500/50 transition-all shadow-sm group"
          >
              <div className="text-right hidden sm:block">
                  <p className="text-sm font-bold text-slate-900 dark:text-white leading-none">{currentUser?.name}</p>
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-0.5 group-hover:text-indigo-500 transition-colors">Teacher</p>
              </div>
              <div className="w-10 h-10 rounded-full bg-indigo-100 text-indigo-600 flex items-center justify-center font-bold text-lg border-2 border-white dark:border-slate-600 shadow-sm">
                  {currentUser?.name.charAt(0)}
              </div>
          </button>

          <AnimatePresence>
              {menuOpen && (
                  <motion.div 
                      initial={{ opacity: 0, y: 10, scale: 0.95 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 10, scale: 0.95 }}
                      className="absolute right-0 top-full mt-3 w-64 bg-white dark:bg-[#1E293B] rounded-3xl shadow-2xl border border-slate-100 dark:border-white/10 overflow-hidden z-50 origin-top-right"
                  >
                      <div className="p-5 border-b border-slate-100 dark:border-white/5 bg-slate-50/50 dark:bg-black/20">
                          <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mb-1">Signed in as</p>
                          <p className="font-bold text-slate-900 dark:text-white truncate">{currentUser?.username}</p>
                      </div>
                      
                      <div className="p-3 space-y-1">
                          <button 
                              onClick={() => { setViewMode('quizzes'); setMenuOpen(false); }}
                              className="w-full flex items-center gap-3 p-3 rounded-2xl hover:bg-slate-50 dark:hover:bg-white/5 transition-colors text-slate-600 dark:text-slate-300"
                          >
                              <Icons.Exam className="text-lg" />
                              <span className="text-sm font-bold">Generate Quizzes</span>
                          </button>
                          <button 
                              onClick={() => { setViewMode('tools'); setMenuOpen(false); }}
                              className="w-full flex items-center gap-3 p-3 rounded-2xl hover:bg-slate-50 dark:hover:bg-white/5 transition-colors text-slate-600 dark:text-slate-300"
                          >
                              <Icons.Gear className="text-lg" />
                              <span className="text-sm font-bold">Tool Access</span>
                          </button>
                          <button 
                              onClick={() => { setViewMode('papers'); setMenuOpen(false); }}
                              className="w-full flex items-center gap-3 p-3 rounded-2xl hover:bg-slate-50 dark:hover:bg-white/5 transition-colors text-slate-600 dark:text-slate-300"
                          >
                              <Icons.FileText className="text-lg" />
                              <span className="text-sm font-bold">Exam Bank</span>
                          </button>
                          <button 
                              onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
                              className="w-full flex items-center justify-between p-3 rounded-2xl hover:bg-slate-50 dark:hover:bg-white/5 transition-colors text-slate-600 dark:text-slate-300"
                          >
                              <div className="flex items-center gap-3">
                                  {theme === 'dark' ? <Icons.Moon className="text-lg" /> : <Icons.Sun className="text-lg" />}
                                  <span className="text-sm font-bold">Dark Mode</span>
                              </div>
                              <div className={`w-8 h-4 rounded-full relative transition-colors ${theme === 'dark' ? 'bg-indigo-500' : 'bg-slate-200'}`}>
                                  <div className={`absolute top-0.5 w-3 h-3 bg-white rounded-full shadow-sm transition-all ${theme === 'dark' ? 'left-4.5' : 'left-0.5'}`}></div>
                              </div>
                          </button>
                      </div>

                      <div className="p-3 border-t border-slate-100 dark:border-white/5">
                          <button 
                              onClick={logout}
                              className="w-full flex items-center gap-3 p-3 rounded-2xl hover:bg-red-50 dark:hover:bg-red-900/10 text-red-600 dark:text-red-400 transition-colors"
                          >
                              <Icons.SignOut className="text-lg" />
                              <span className="text-sm font-bold">Sign Out</span>
                          </button>
                      </div>
                  </motion.div>
              )}
          </AnimatePresence>
      </div>
  );

  if (editingCourseId) {
      return (
          <div className="bg-slate-50 min-h-screen dark:bg-[#020617]">
             <CourseBuilder 
                courseId={editingCourseId} 
                onBack={() => setEditingCourseId(null)}
                onCourseCreated={(id) => setEditingCourseId(id)} 
             />
          </div>
      );
  }

  // Render Schedule View
  if (viewMode === 'schedule') {
      return (
          <AppLayout
            title="Academic Calendar"
            description="Your weekly timetable and school events."
            actions={<ProfileMenu />}
          >
              <TeacherSchedule />
          </AppLayout>
      );
  }

  // Render Mastery Overview
  if (viewMode === 'mastery') {
      return (
          <AppLayout
            title="Competency Analytics"
            description="Detailed breakdown of student performance per subject."
            actions={<ProfileMenu />}
          >
              <TeacherMasteryOverview />
          </AppLayout>
      );
  }

  // Render Exam Bank
  if (viewMode === 'papers') {
      return (
          <AppLayout
            title="Exam Resource Bank"
            description="Manage past papers, memorandums, and study guides."
            actions={<ProfileMenu />}
          >
              <PastPaperManager onClose={() => setViewMode('grid')} />
          </AppLayout>
      );
  }

  // Render Quiz Manager
  if (viewMode === 'quizzes') {
      return (
          <AppLayout
            title="Quiz Generator"
            description="Generate and manage AI-powered quizzes for your courses."
            actions={
                <div className="flex items-center gap-3">
                    <select
                        value={selectedCourseForQuiz?.id || ''}
                        onChange={(e) => {
                            const course = myCourses.find(c => c.id === e.target.value);
                            setSelectedCourseForQuiz(course || null);
                        }}
                        className="px-4 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 rounded-lg text-sm font-bold text-slate-900 dark:text-white"
                    >
                        <option value="">Select a course...</option>
                        {myCourses.map(course => (
                            <option key={course.id} value={course.id}>{course.title}</option>
                        ))}
                    </select>
                    <button 
                        onClick={() => setViewMode('grid')}
                        className="px-4 py-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/5 rounded-lg transition-colors"
                    >
                        ← Back
                    </button>
                    <ProfileMenu />
                </div>
            }
          >
              {selectedCourseForQuiz ? (
                  <TeacherQuizManager 
                      courseId={selectedCourseForQuiz.id}
                      grade={selectedCourseForQuiz.grade}
                      onClose={() => setViewMode('grid')}
                  />
              ) : (
                  <div className="flex flex-col items-center justify-center py-12 text-center">
                      <Icons.Exam className="text-6xl text-slate-300 dark:text-slate-600 mb-4" />
                      <p className="text-slate-600 dark:text-slate-400 font-bold mb-2">Select a course to manage quizzes</p>
                      <p className="text-sm text-slate-500 dark:text-slate-500">Choose a course from the dropdown above to generate and manage quizzes.</p>
                  </div>
              )}
          </AppLayout>
      );
  }

  if (viewMode === 'tools') {
      return (
          <AppLayout
            title="Subject Tool Access"
            description="Control which AI tools are available per course subject."
            actions={
                <div className="flex items-center gap-3">
                    <select
                        value={selectedCourseForTools?.id || ''}
                        onChange={(e) => {
                            const course = myCourses.find(c => c.id === e.target.value);
                            setSelectedCourseForTools(course || null);
                        }}
                        className="px-4 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 rounded-lg text-sm font-bold text-slate-900 dark:text-white"
                    >
                        <option value="">Select a course...</option>
                        {myCourses.map(course => (
                            <option key={course.id} value={course.id}>{course.title}</option>
                        ))}
                    </select>
                    <button 
                        onClick={() => setViewMode('grid')}
                        className="px-4 py-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/5 rounded-lg transition-colors"
                    >
                        ← Back
                    </button>
                    <ProfileMenu />
                </div>
            }
          >
              {selectedCourseForTools ? (
                  <TeacherToolInventoryManager
                    courseId={selectedCourseForTools.id}
                    subject={selectedCourseForTools.subject}
                    onClose={() => setViewMode('grid')}
                  />
              ) : (
                  <div className="flex flex-col items-center justify-center py-12 text-center">
                      <Icons.Gear className="text-6xl text-slate-300 dark:text-slate-600 mb-4" />
                      <p className="text-slate-600 dark:text-slate-400 font-bold mb-2">Select a course to manage tool access</p>
                      <p className="text-sm text-slate-500 dark:text-slate-500">Tool permissions are scoped to the selected course subject.</p>
                  </div>
              )}
          </AppLayout>
      );
  }
  return (
      <>
          <AppLayout 
            title="Classroom Hub"
            description="Overview of your active teaching streams."
            actions={
                <ProfileMenu />
            }
          >
          <div className="space-y-8 pb-20">
                  <div className="rounded-[22px] border border-slate-200/70 dark:border-white/10 bg-white dark:bg-[#0F172A] p-4 shadow-sm">
                      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                          <div className="flex-1">
                              <div className="flex items-center gap-3">
                                  <span className="text-xs font-bold uppercase tracking-[0.2em] text-slate-400">Command Bar</span>
                                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-black ${liteMode ? 'bg-amber-100 text-amber-700' : 'bg-slate-100 text-slate-600'}`}>
                                      {liteMode ? 'Work Mode' : 'Studio Mode'}
                                  </span>
                              </div>
                              <div className="mt-3 flex items-center gap-3 rounded-2xl border border-slate-200/70 dark:border-white/10 bg-slate-50/80 dark:bg-white/5 px-4 py-3">
                                  <Icons.MagnifyingGlass className="text-slate-400" />
                                  <input
                                      value={courseQuery}
                                      onChange={(e) => setCourseQuery(e.target.value)}
                                      placeholder="Search streams, grades, subjects"
                                      className="w-full bg-transparent text-sm font-semibold text-slate-700 dark:text-slate-200 placeholder:text-slate-400 focus:outline-none"
                                  />
                              </div>
                          </div>
                          <div className="flex flex-wrap items-center gap-3">
                              {pendingRequestsCount > 0 && (
                                  <div className="relative">
                                      <Button 
                                          onClick={() => setShowEnrollmentRequests(true)}
                                          icon={<Icons.UserPlus />}
                                          className="shadow-lg relative"
                                      >
                                          Enrollment Requests
                                      </Button>
                                      <span className="absolute -top-2 -right-2 bg-red-500 text-white text-xs font-bold rounded-full w-6 h-6 flex items-center justify-center">
                                          {pendingRequestsCount}
                                      </span>
                                  </div>
                              )}
                              <Button onClick={handleCreateCourse} icon={<Icons.Plus />} className="shadow-lg">
                                  New Stream
                              </Button>
                              <button
                                  onClick={toggleLiteMode}
                                  className={`px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-widest border transition-colors ${liteMode ? 'border-amber-200 bg-amber-50 text-amber-700' : 'border-slate-200 text-slate-600 hover:bg-slate-50'}`}
                              >
                                  {liteMode ? 'Work Mode On' : 'Work Mode Off'}
                              </button>
                          </div>
                      </div>
                  </div>

                  {filteredCourses.length === 0 ? (
                      <div className="text-center py-16 bg-white/50 border-2 border-dashed border-gray-200 rounded-3xl">
                          <Icons.Books className="text-5xl text-gray-300 mx-auto mb-4" />
                          <p className="text-gray-500 font-bold mb-6">No active courses found.</p>
                          <Button onClick={handleCreateCourse} variant="outline">Create Your First Course</Button>
                      </div>
                  ) : (
                      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 animate-in fade-in slide-in-from-bottom-4 duration-500">
                          {filteredCourses.map(course => {
                              const enrolled = safeStudents.filter(s => (course.enrollments || []).some(e => e.studentId === s.id));
                              const atRisk = enrolled.filter(s => s.masteryScore < 50).length;
                              const pendingEnrollments = (course.enrollments || []).filter(e => e.status === 'pending').length;
                              const moduleCount = (course.modules || []).length;
                              const publishedCount = (course.modules || []).filter(m => m.status === 'published').length;
                              const normalizedSubjectId = (course.subject || '').toLowerCase().trim().replace(/\s+/g, '-');
                              const enabledToolCount = getEnabledSubjectToolIds(normalizedSubjectId, course.id).length;
                              const hasToolWarning = enabledToolCount === 0;

                              return (
                                  <div 
                                    key={course.id} 
                                    onClick={() => setEditingCourseId(course.id)}
                                                                        className="group bg-white dark:bg-[#0F172A] rounded-2xl p-5 border border-slate-200/70 dark:border-white/10 shadow-sm hover:shadow-lg transition-all cursor-pointer relative overflow-hidden"
                                  >
                                      <div className="flex items-start justify-between gap-5">
                                          <div className="min-w-0">
                                              <div className="flex items-center gap-3">
                                                  <div className="w-10 h-10 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center text-sm font-black">
                                                      {course.title.charAt(0)}
                                                  </div>
                                                  <div className="min-w-0">
                                                      <h3 className="text-base font-bold text-slate-900 dark:text-white truncate">{course.title}</h3>
                                                      <p className="text-[10px] text-slate-500 uppercase tracking-widest">
                                                          Grade {course.grade} • {course.subject} • {course.curriculumStandard}
                                                      </p>
                                                  </div>
                                              </div>
                                          </div>
                                          <div className="flex items-center gap-2 shrink-0">
                                              {hasToolWarning && (
                                                  <span className="px-2 py-1 rounded-full text-[9px] font-bold uppercase tracking-widest bg-rose-100 text-rose-700">
                                                      No Tools
                                                  </span>
                                              )}
                                              {pendingEnrollments > 0 && (
                                                  <span className="px-2 py-1 rounded-full text-[9px] font-bold uppercase tracking-widest bg-amber-100 text-amber-700">
                                                      {pendingEnrollments} Pending
                                                  </span>
                                              )}
                                              <button 
                                                  onClick={(e) => { e.stopPropagation(); handleDeleteCourse(course.id, course.title); }}
                                                  className="p-2 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                                                  title="Delete Stream"
                                              >
                                                  <Icons.Trash className="text-sm" />
                                              </button>
                                          </div>
                                      </div>

                                      <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5 mt-4">
                                          <div className="rounded-xl border border-slate-200/70 dark:border-white/10 bg-slate-50/80 dark:bg-white/5 p-2.5">
                                              <p className="text-[9px] font-bold uppercase tracking-widest text-slate-400">Students</p>
                                              <p className="text-lg font-black text-slate-900 dark:text-white">{enrolled.length}</p>
                                          </div>
                                          <div className="rounded-xl border border-slate-200/70 dark:border-white/10 bg-slate-50/80 dark:bg-white/5 p-2.5">
                                              <p className="text-[9px] font-bold uppercase tracking-widest text-slate-400">Modules</p>
                                              <p className="text-lg font-black text-slate-900 dark:text-white">{moduleCount}</p>
                                          </div>
                                          <div className="rounded-xl border border-slate-200/70 dark:border-white/10 bg-slate-50/80 dark:bg-white/5 p-2.5">
                                              <p className="text-[9px] font-bold uppercase tracking-widest text-slate-400">Published</p>
                                              <p className="text-lg font-black text-slate-900 dark:text-white">{publishedCount}</p>
                                          </div>
                                          <div className={`rounded-xl border ${atRisk > 0 ? 'border-rose-200 bg-rose-50 text-rose-700' : 'border-emerald-200 bg-emerald-50 text-emerald-700'} p-2.5`}>
                                              <p className="text-[9px] font-bold uppercase tracking-widest opacity-70">At Risk</p>
                                              <p className="text-lg font-black">{atRisk}</p>
                                          </div>
                                      </div>

                                      <div className="flex items-center justify-between mt-5 pt-3.5 border-t border-slate-200/70 dark:border-white/10">
                                          <div className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
                                              Updated today
                                          </div>
                                          <div className="flex items-center gap-2">
                                              <button
                                                  onClick={(e) => { e.stopPropagation(); setEditingCourseId(course.id); }}
                                                  className="px-3 py-2 rounded-lg text-xs font-bold uppercase tracking-widest bg-slate-900 text-white hover:bg-slate-800"
                                              >
                                                  Open
                                              </button>
                                              <button
                                                  onClick={(e) => { e.stopPropagation(); setViewMode('quizzes'); setSelectedCourseForQuiz(course); }}
                                                  className="px-3 py-2 rounded-lg text-xs font-bold uppercase tracking-widest border border-slate-200 text-slate-700 hover:bg-slate-50"
                                              >
                                                  Assign
                                              </button>
                                              <button
                                                  onClick={(e) => { e.stopPropagation(); setViewMode('tools'); setSelectedCourseForTools(course); }}
                                                  className="px-3 py-2 rounded-lg text-xs font-bold uppercase tracking-widest border border-slate-200 text-slate-700 hover:bg-slate-50"
                                              >
                                                  Tools
                                              </button>
                                          </div>
                                      </div>
                                  </div>
                              );
                          })}
                      </div>
                  )}
          </div>
      </AppLayout>

      {/* ENROLLMENT REQUESTS MODAL */}
      <AnimatePresence>
          {showEnrollmentRequests && (
              <EnrollmentRequests 
                  courses={myCourses} 
                  onClose={() => setShowEnrollmentRequests(false)} 
              />
          )}
      </AnimatePresence>
      </>
  );
};
