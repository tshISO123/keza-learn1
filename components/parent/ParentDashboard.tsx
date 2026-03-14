
import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useStore, useUiStore, useAuthStore } from '../../services/store';
import { Icons } from '../common/Icons';
import { Heatmap } from '../teacher/Heatmap';
import { CourseBuilder } from '../teacher/CourseBuilder';
import { Course, Student, MasteryLevel } from '../../types';
import { Section, Card, Typography, Badge, Button, EmptyState } from '../common/DesignSystem';
import { AppLayout } from '../layout/AppLayout';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from '../../services/toast';

export const ParentDashboard = () => {
    const { students, courses, addCourse, getRelevantAnnouncements, schoolEvents, uiTrigger } = useStore();
  const { currentUser, logout, updateCurrentUser } = useAuthStore();
  const { theme, setTheme } = useUiStore();
  const [selectedCourseId, setSelectedCourseId] = useState<string | null>(null);

  // Menu State
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  // Link Child State
  const [showLinkModal, setShowLinkModal] = useState(false);
  const [linkInput, setLinkInput] = useState('');

  // Report State
  const [childReports, setChildReports] = useState<Record<string, any>>({});
  const [reportLoading, setReportLoading] = useState<string | null>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (uiTrigger && (uiTrigger.action === 'navigate' || uiTrigger.action === 'scroll')) {
         const targetId = uiTrigger.target === 'children' ? 'children-section'
                        : uiTrigger.target === 'calendar' ? 'calendar-section'
                        : uiTrigger.target === 'heatmap' ? 'heatmap-section'
                        : null;
         if (targetId) {
             const el = document.getElementById(targetId);
             if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
         }
    }
  }, [uiTrigger]);

  // --- LOGIC: LINKING CHILDREN ---
  // This ensures the parent only sees kids they have rights to see.
  const handleLinkChild = () => {
      if (!linkInput.trim()) return;

      // In a real app, this would be a secure unique code. 
      // For this demo, we match by username or ID.
      const targetStudent = students.find(s => 
          s.username.toLowerCase() === linkInput.toLowerCase() || 
          s.id === linkInput
      );

      if (!targetStudent) {
          toast.error("Student Not Found", "Could not find a student with that ID/Username.");
          return;
      }

      const currentChildren = currentUser?.childrenIds || [];
      if (currentChildren.includes(targetStudent.id)) {
          toast.warning("Already Linked", "This student is already in your family dashboard.");
          return;
      }

      // Update the Parent's profile with the new child ID
      updateCurrentUser({ 
          childrenIds: [...currentChildren, targetStudent.id] 
      });

      toast.success("Child Linked", `${targetStudent.name} has been added to your dashboard.`);
      setLinkInput('');
      setShowLinkModal(false);
  };

  const handleGenerateReport = async (child: Student) => {
      setReportLoading(child.id);
      try {
          const { geminiService } = await import('../../services/gemini');
          const report = await geminiService.getDetailedParentReport(
              child.name, 
              child.grade, 
              { 
                  masteryScore: child.masteryScore, 
                  engagementScore: child.engagementScore,
                  skills: child.skills 
              }
          );
          setChildReports(prev => ({...prev, [child.id]: report}));
      } catch (error) {
          toast.error("Report Failed", "Unable to reach the AI service.");
      } finally {
          setReportLoading(null);
      }
  };

  const schoolAnnouncements = getRelevantAnnouncements(currentUser);

  // --- LOGIC: FILTERING ---
  // We strictly filter the global students list by the IDs in the parent's profile
    const safeStudents = students || [];
    const safeCourses = courses || [];

    const myChildren = safeStudents.filter(s => currentUser?.childrenIds?.includes(s.id));
    const homeCourses = safeCourses.filter(c => c.teacherName === currentUser?.name);
  
  // --- AGGREGATION LOGIC FOR FAMILY HEATMAP ---
  // Scenario: Siblings often take different subjects. 
  // We need a Union of all subjects taken by ANY child, then map each child's status against that union.
  
  const { subjectOverviewCourse, childrenWithSubjectSkills } = useMemo(() => {
      // 1. Identify unique subjects across all children
      const allSubjects = new Set<string>();
      
      myChildren.forEach(child => {
          // Find courses THIS specific child is enrolled in
          const childCourses = safeCourses.filter(c => (c.enrollments || []).some(e => e.studentId === child.id));
          childCourses.forEach(c => allSubjects.add(c.subject));
      });
      
      const uniqueSubjects = Array.from(allSubjects).sort();

      // 2. Create a virtual "Course" where modules = subjects (for Heatmap compatibility)
      const virtualCourse: Course = {
          id: 'parent-overview-virtual',
          title: 'Family Subject Overview',
          subject: 'General',
          grade: 'Multi',
          teacherName: 'School',
          imageUrl: '',
          curriculumStandard: 'CAPS',
          enrollments: [],
          announcements: [],
          modules: uniqueSubjects.map((subject, i) => ({
              id: `subj-${i}`,
              title: subject, // Column Header
              description: 'Subject Aggregate',
              completedCount: 0,
              totalCount: 0,
              items: [],
              status: 'published',
              learningObjectives: []
          }))
      };

      // 3. Map children to have "skills" that correspond to these Subjects
      const mappedChildren = myChildren.map(child => {
          const subjectSkills: Record<string, string> = {};

          uniqueSubjects.forEach(subject => {
              // Find ALL courses this child takes for this subject
              const childCoursesForSubject = safeCourses.filter(c => 
                  c.subject === subject && 
                  (c.enrollments || []).some(e => e.studentId === child.id)
              );
              
              if (childCoursesForSubject.length === 0) {
                  subjectSkills[subject] = MasteryLevel.NOT_STARTED;
                  return;
              }

              // Aggregate Mastery from ALL topics across ALL relevant courses for this subject
              const allTopics = childCoursesForSubject.flatMap(c => c.modules || []);
              
              if (allTopics.length === 0) {
                  subjectSkills[subject] = MasteryLevel.NOT_STARTED;
                  return;
              }

              let greenCount = 0;
              let yellowCount = 0;
              let redCount = 0;
              let validTopicsCount = 0;

              allTopics.forEach(t => {
                  const level = child.skills[t.title];
                  if (level) {
                      validTopicsCount++;
                      if (level === MasteryLevel.GREEN) greenCount++;
                      else if (level === MasteryLevel.YELLOW) yellowCount++;
                      else if (level === MasteryLevel.RED) redCount++;
                  }
              });

              if (validTopicsCount === 0) {
                  subjectSkills[subject] = MasteryLevel.NOT_STARTED;
              } else {
                  const totalPossibleTopics = allTopics.length;
                  const score = ((greenCount * 100) + (yellowCount * 60) + (redCount * 20)) / Math.max(1, totalPossibleTopics);
                  
                  if (score >= 75) subjectSkills[subject] = MasteryLevel.GREEN;
                  else if (score >= 40) subjectSkills[subject] = MasteryLevel.YELLOW;
                  else subjectSkills[subject] = MasteryLevel.RED;
              }
          });

          return { ...child, skills: subjectSkills };
      });

      return { subjectOverviewCourse: virtualCourse, childrenWithSubjectSkills: mappedChildren };
    }, [myChildren, safeCourses]);


  const handleCreateHomePlan = () => {
    const newCourse: Course = {
        id: `c_home_${Date.now()}`,
        title: 'New Home Study Plan',
        subject: 'Home',
        grade: myChildren[0]?.grade || '10',
        imageUrl: 'https://images.unsplash.com/photo-1503676260728-1c00da094a0b?w=800&auto=format&fit=crop',
        teacherName: currentUser?.name || 'Parent',
        curriculumStandard: 'Custom',
        modules: [],
        announcements: [],
        enrollments: []
    };
    addCourse(newCourse);
    setSelectedCourseId(newCourse.id);
  };

  const isSchoolLinked = currentUser?.isSchoolLinked;

  const ProfileMenu = () => (
      <div className="relative" ref={menuRef}>
          <button 
              onClick={() => setMenuOpen(!menuOpen)}
              className="flex items-center gap-3 p-1 pl-3 rounded-full bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-white/10 hover:border-indigo-300 dark:hover:border-indigo-500/50 transition-all shadow-sm group"
          >
              <div className="text-right hidden sm:block">
                  <p className="text-sm font-bold text-slate-900 dark:text-white leading-none">{currentUser?.name}</p>
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-0.5 group-hover:text-indigo-500 transition-colors">Parent / Guardian</p>
              </div>
              <div className="w-10 h-10 rounded-full bg-orange-100 text-orange-600 flex items-center justify-center font-bold text-lg border-2 border-white dark:border-slate-600 shadow-sm">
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
                              className="w-full flex items-center gap-3 p-3 rounded-2xl hover:bg-slate-50 dark:hover:bg-white/5 transition-colors text-slate-600 dark:text-slate-300"
                          >
                              <Icons.Bank className="text-lg" />
                              <span className="text-sm font-bold">Billing & Subscription</span>
                          </button>
                          
                          <button 
                              onClick={() => { setShowLinkModal(true); setMenuOpen(false); }}
                              className="w-full flex items-center gap-3 p-3 rounded-2xl hover:bg-slate-50 dark:hover:bg-white/5 transition-colors text-slate-600 dark:text-slate-300"
                          >
                              <Icons.UserPlus className="text-lg" />
                              <span className="text-sm font-bold">Link Another Child</span>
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

  return (
      <AppLayout 
        title={selectedCourseId ? "Home Learning" : (isSchoolLinked ? 'Student Progress Monitor' : 'Family Overview')}
        description={selectedCourseId 
            ? 'Manage home learning resources.' 
            : isSchoolLinked 
                ? `Viewing official school data for ${myChildren.length} student(s). Content creation is disabled.`
                : `Welcome, ${currentUser?.name.split(' ')[0]}. Monitoring ${myChildren.length} child${myChildren.length !== 1 ? 'ren' : ''}.`
        }
        actions={<ProfileMenu />}
      >
          {!selectedCourseId ? (
              <div className="space-y-8 animate-enter" style={{animationDelay: '100ms'}}>
                  
                  {/* Children Cards */}
                  <Section id="children-section">
                    {myChildren.length > 0 ? (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                            {myChildren.map(child => (
                                <div key={child.id} className="bg-white dark:bg-[#1E293B] rounded-3xl border border-keza-neutral-100 dark:border-white/5 shadow-soft hover:shadow-elevation-3 transition-all duration-300 p-5 relative overflow-hidden flex flex-col group h-full">
                                    <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-keza-primary-50 to-transparent dark:from-white/5 rounded-bl-full -mr-10 -mt-10 opacity-50 transition-opacity group-hover:opacity-70"></div>
                                    
                                    <div className="flex items-start justify-between mb-5 relative z-10">
                                        <div className="flex items-center gap-4">
                                            <div className="w-14 h-14 rounded-xl bg-gray-50 dark:bg-white/5 border-2 border-white dark:border-white/5 shadow-md flex items-center justify-center text-xl font-bold text-gray-400 overflow-hidden group-hover:scale-105 transition-transform">
                                                {/* Use avatar or initial */}
                                                {child.name.charAt(0)}
                                            </div>
                                            <div>
                                                <h3 className="text-lg font-extrabold text-gray-900 dark:text-white leading-tight">{child.name}</h3>
                                                <div className="flex items-center gap-2 mt-1">
                                                    <span className="text-[10px] font-bold bg-gray-100 dark:bg-white/10 text-gray-600 dark:text-gray-300 px-2 py-0.5 rounded-md uppercase tracking-wide">Grade {child.grade}</span>
                                                    {isSchoolLinked && <span className="text-[10px] font-bold bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 px-2 py-0.5 rounded-md border border-blue-100 dark:border-blue-500/20 uppercase tracking-wide">Linked</span>}
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                    
                                    {/* Metrics Grid */}
                                    <div className="grid grid-cols-2 gap-3 mb-5 relative z-10">
                                        <div className="bg-gray-50 dark:bg-white/5 rounded-xl p-3.5 border border-gray-100 dark:border-white/5 text-center group-hover:border-keza-primary-100 transition-colors">
                                            <div className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1">Mastery</div>
                                            <div className={`text-xl font-extrabold ${child.masteryScore > 70 ? 'text-green-600' : 'text-yellow-600'}`}>{child.masteryScore}%</div>
                                        </div>
                                        <div className="bg-gray-50 dark:bg-white/5 rounded-xl p-3.5 border border-gray-100 dark:border-white/5 text-center group-hover:border-blue-100 transition-colors">
                                            <div className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1">Engagement</div>
                                            <div className="text-xl font-extrabold text-blue-600">{child.engagementScore}</div>
                                        </div>
                                    </div>

                                    <div className="mt-auto relative z-10 space-y-3 pt-3 border-t border-gray-50 dark:border-white/5">
                                        {/* Reports Section */}
                                        {childReports[child.id] ? (
                                            <div className="bg-gradient-to-br from-keza-primary-50/50 to-white dark:from-indigo-900/10 dark:to-transparent rounded-xl p-3.5 border border-keza-primary-100 dark:border-white/5 animate-in slide-in-from-bottom-2 shadow-sm">
                                                <div className="flex items-center gap-2 mb-2 text-keza-primary-600 dark:text-keza-primary-400">
                                                    <Icons.Sparkle className="text-sm" /> <span className="text-[10px] font-bold uppercase tracking-wider">AI Insight</span>
                                                </div>
                                                <p className="text-xs text-gray-700 dark:text-gray-300 italic mb-3 leading-relaxed">"{childReports[child.id].summary}"</p>
                                                
                                                <div className="space-y-2">
                                                    <div className="flex gap-2 items-center text-green-700 dark:text-green-400 bg-green-50/50 dark:bg-green-900/20 p-1.5 rounded-lg">
                                                        <Icons.CheckCircle className="text-xs" />
                                                        <span className="text-[10px] font-bold line-clamp-1">{childReports[child.id].strengths?.[0] || 'Good progress'}</span>
                                                    </div>
                                                    <div className="flex gap-2 items-center text-orange-700 dark:text-orange-400 bg-orange-50/50 dark:bg-orange-900/20 p-1.5 rounded-lg">
                                                        <Icons.Target className="text-xs" />
                                                        <span className="text-[10px] font-bold line-clamp-1">{childReports[child.id].areasForImprovement?.[0] || 'Review basics'}</span>
                                                    </div>
                                                </div>
                                            </div>
                                        ) : (
                                            <Button 
                                                variant="outline" 
                                                size="sm" 
                                                className="w-full border-gray-200 dark:border-white/10 text-gray-600 dark:text-gray-300 hover:border-gray-300 hover:bg-gray-50 dark:hover:bg-white/5 rounded-xl"
                                                onClick={() => handleGenerateReport(child)}
                                                isLoading={reportLoading === child.id}
                                                icon={<Icons.MagicWand />}
                                            >
                                                Generate AI Report
                                            </Button>
                                        )}
                                    </div>
                                </div>
                            ))}
                            {/* Quick Add Child Button */}
                            <button 
                                onClick={() => setShowLinkModal(true)}
                                className="bg-gray-50 dark:bg-white/5 rounded-3xl border-2 border-dashed border-gray-200 dark:border-white/10 flex flex-col items-center justify-center p-5 hover:bg-gray-100 dark:hover:bg-white/10 transition-all group min-h-[260px]"
                            >
                                <div className="w-14 h-14 rounded-full bg-white dark:bg-white/5 shadow-sm flex items-center justify-center text-gray-400 group-hover:text-indigo-500 mb-4 transition-colors">
                                    <Icons.Plus className="text-2xl" />
                                </div>
                                <span className="text-sm font-bold text-gray-500 dark:text-gray-400 group-hover:text-indigo-500">Link Another Child</span>
                            </button>
                        </div>
                    ) : (
                        <div className="h-64">
                            <EmptyState
                                icon={<Icons.Warning />}
                                title="No students linked"
                                description={isSchoolLinked 
                                    ? "Please contact the school administrator to link your account to your child's profile."
                                    : "You haven't added any children to your home school roster yet."
                                }
                                action={
                                    <Button onClick={() => setShowLinkModal(true)} icon={<Icons.UserPlus />}>
                                        Link Student Account
                                    </Button>
                                }
                            />
                        </div>
                    )}
                  </Section>

                  {/* Daily Questions Card */}
                  {myChildren.length > 0 && (
                      <Section title="Conversation Starters">
                          <Card className="bg-gradient-to-r from-orange-50 to-orange-100/50 dark:from-orange-900/10 dark:to-orange-900/5 border-orange-100 dark:border-orange-500/20 p-5 relative overflow-hidden">
                              <div className="absolute top-0 right-0 w-40 h-40 bg-orange-200/50 dark:bg-orange-500/10 rounded-full blur-3xl -mr-10 -mt-10"></div>
                              <div className="relative z-10 flex flex-col md:flex-row justify-between items-start md:items-center gap-5">
                                  <div>
                                      <h3 className="font-bold text-orange-800 dark:text-orange-400 text-lg mb-2">Dinner Table Topics</h3>
                                      <p className="text-orange-700/80 dark:text-orange-300/80 text-sm max-w-lg mb-4">
                                          Engage with {myChildren[0].name}'s learning. Ask these specific questions to reinforce what they learned today.
                                      </p>
                                      <ul className="space-y-3">
                                          <li className="flex gap-3 text-sm text-gray-800 dark:text-gray-200 font-medium bg-white/60 dark:bg-black/20 p-3 rounded-xl border border-orange-100 dark:border-white/5 shadow-sm">
                                              <span className="text-orange-500 font-bold">1.</span>
                                              "Can you explain how a parabola turns?" (Answer: Check the 'a' value sign)
                                          </li>
                                          <li className="flex gap-3 text-sm text-gray-800 dark:text-gray-200 font-medium bg-white/60 dark:bg-black/20 p-3 rounded-xl border border-orange-100 dark:border-white/5 shadow-sm">
                                              <span className="text-orange-500 font-bold">2.</span>
                                              "What happens to the graph when 'q' changes?" (Answer: Vertical shift)
                                          </li>
                                      </ul>
                                  </div>
                                  <div className="flex flex-col gap-2">
                                      <button className="bg-white dark:bg-white/10 text-orange-600 dark:text-orange-400 px-6 py-3 rounded-xl font-bold shadow-md hover:bg-orange-50 dark:hover:bg-white/20 flex items-center gap-2 border border-orange-100 dark:border-white/5 transition-colors">
                                          <Icons.PlayFilled className="text-orange-500" /> Play Audio Summary
                                      </button>
                                      <p className="text-[10px] text-orange-400 text-center font-bold uppercase tracking-wider">Listening time: 45s</p>
                                  </div>
                              </div>
                          </Card>
                      </Section>
                  )}

                  {/* School Announcements for Parents */}
                  {isSchoolLinked && schoolAnnouncements.length > 0 && (
                    <Section title="School Broadcasts">
                        <div className="bg-red-50 dark:bg-red-900/10 border border-red-100 dark:border-red-900/30 rounded-[32px] p-6">
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                {schoolAnnouncements.map(ann => (
                                    <div key={ann.id} className="bg-white dark:bg-black/20 p-4 rounded-xl border border-red-100 dark:border-red-900/20 shadow-sm hover:shadow-md transition-shadow">
                                        <div className="flex items-center gap-2 mb-2">
                                            <span className="w-1.5 h-1.5 bg-red-500 rounded-full"></span>
                                            <h4 className="font-bold text-gray-900 dark:text-white text-sm">{ann.title}</h4>
                                        </div>
                                        <p className="text-xs text-gray-600 dark:text-gray-300 leading-relaxed mb-2 font-medium">{ann.content}</p>
                                        <div className="text-[10px] text-gray-400 font-bold uppercase tracking-wide text-right">{ann.date}</div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </Section>
                  )}

                  {/* Content Area Grid */}
                  <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
                      
                      {/* Left Column: Heatmap */}
                      <div id="heatmap-section" className={`${isSchoolLinked ? 'xl:col-span-3' : 'xl:col-span-2'} flex flex-col gap-6 transition-all duration-300`}>
                          <Section title="Subject Mastery">
                            {myChildren.length > 0 ? (
                                <Heatmap 
                                    course={subjectOverviewCourse}
                                    students={childrenWithSubjectSkills} 
                                    onSelectStudent={(s) => console.log(s)}
                                />
                            ) : (
                                <EmptyState icon={<Icons.ChartBar />} title="No Data" description="Link children to see mastery data." />
                            )}
                          </Section>
                      </div>

                      {/* Right Column: Home Plans */}
                      {!isSchoolLinked && (
                          <div className="xl:col-span-1 space-y-8">
                              <Section title="Upcoming Events" id="calendar-section">
                                  <Card className="p-6">
                                      <div className="space-y-4">
                                          {schoolEvents.length === 0 ? (
                                              <p className="text-xs text-gray-400 text-center py-4 font-medium">No upcoming events.</p>
                                          ) : (
                                              schoolEvents.slice(0, 3).map(evt => (
                                                  <div key={evt.id} className="flex gap-3 items-start border-l-2 border-purple-200 dark:border-purple-500/30 pl-3">
                                                      <div className="flex flex-col items-center bg-stone-50 dark:bg-white/5 p-2 rounded-lg text-xs font-bold w-12 text-center text-stone-600 dark:text-stone-300">
                                                          <span className="text-purple-600 dark:text-purple-400 uppercase">{new Date(evt.date).toLocaleDateString('en-US', {month: 'short'})}</span>
                                                          <span className="text-lg">{new Date(evt.date).getDate()}</span>
                                                      </div>
                                                      <div>
                                                          <h4 className="text-sm font-bold text-gray-900 dark:text-white">{evt.title}</h4>
                                                          <p className="text-xs text-gray-500 dark:text-gray-400 capitalize">{evt.type}</p>
                                                      </div>
                                                  </div>
                                              ))
                                          )}
                                      </div>
                                  </Card>
                              </Section>

                              <Section 
                                title="Home Support Plans" 
                                action={<Badge color="success">Parent Mode</Badge>}
                              >
                                  <div className="bg-white dark:bg-[#1E293B] rounded-[32px] border border-gray-100 dark:border-white/5 shadow-soft p-6 sticky top-28">
                                      <div className="space-y-4">
                                          {homeCourses.map(course => (
                                              <div 
                                                key={course.id} 
                                                className="group bg-white dark:bg-white/5 hover:bg-gray-50 dark:hover:bg-white/10 border border-gray-100 dark:border-white/5 hover:border-gray-200 dark:hover:border-white/20 p-3 rounded-2xl transition-all cursor-pointer shadow-sm hover:shadow-md flex items-center gap-4"
                                                onClick={() => setSelectedCourseId(course.id)}
                                              >
                                                  <div className="w-16 h-16 rounded-xl bg-gray-200 dark:bg-white/10 relative overflow-hidden flex-shrink-0 shadow-inner">
                                                      <img src={course.imageUrl} alt="" className="w-full h-full object-cover" />
                                                  </div>
                                                  <div className="flex-1 min-w-0">
                                                      <h4 className="font-bold text-gray-900 dark:text-white truncate group-hover:text-keza-secondary-600 transition-colors">{course.title}</h4>
                                                      <p className="text-xs text-gray-500 dark:text-gray-400 mb-2 truncate font-medium">{course.modules.length} Resources</p>
                                                      <div className="flex items-center gap-1 text-[10px] font-bold text-gray-400 uppercase tracking-wider group-hover:text-gray-600 dark:group-hover:text-gray-300">
                                                          <Icons.Pencil /> <span>Manage Content</span>
                                                      </div>
                                                  </div>
                                                  <div className="text-gray-300 group-hover:text-keza-secondary-600 transition-colors pr-2">
                                                      <Icons.CaretRight />
                                                  </div>
                                              </div>
                                          ))}
                                          
                                          <Button 
                                            variant="outline" 
                                            className="w-full border-dashed border-2 py-4 text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-white"
                                            onClick={handleCreateHomePlan}
                                            icon={<Icons.Plus />}
                                          >
                                              Create Extra Lessons
                                          </Button>
                                      </div>
                                  </div>
                              </Section>
                          </div>
                      )}
                  </div>
              </div>
          ) : (
              <div className="space-y-6 animate-enter">
                  <CourseBuilder 
                    courseId={selectedCourseId} 
                    onBack={() => setSelectedCourseId(null)} 
                  />
              </div>
          )}

        {/* Link Child Modal */}
        <AnimatePresence>
            {showLinkModal && (
                <motion.div 
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4"
                >
                    <motion.div 
                        initial={{ scale: 0.95 }}
                        animate={{ scale: 1 }}
                        exit={{ scale: 0.95 }}
                        className="bg-white dark:bg-[#1E293B] rounded-3xl shadow-2xl p-8 max-w-sm w-full"
                    >
                        <div className="flex justify-between items-center mb-6">
                            <h3 className="font-bold text-lg text-slate-900 dark:text-white">Link Student</h3>
                            <button onClick={() => setShowLinkModal(false)} className="text-slate-400 hover:text-slate-600"><Icons.X /></button>
                        </div>
                        
                        <div className="space-y-4">
                            <div>
                                <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2 block">Student Code or Username</label>
                                <input 
                                    value={linkInput}
                                    onChange={(e) => setLinkInput(e.target.value)}
                                    placeholder="e.g. lethabo"
                                    className="w-full bg-slate-50 dark:bg-black/20 border border-slate-200 dark:border-white/10 rounded-xl p-3 outline-none focus:ring-2 focus:ring-indigo-500 dark:text-white font-medium"
                                    onKeyDown={(e) => e.key === 'Enter' && handleLinkChild()}
                                />
                                <p className="text-[10px] text-slate-400 mt-2">Enter the exact username provided by the school.</p>
                            </div>
                            
                            <Button 
                                onClick={handleLinkChild}
                                disabled={!linkInput.trim()}
                                className="w-full py-3 shadow-lg"
                            >
                                Verify & Link
                            </Button>
                        </div>
                    </motion.div>
                </motion.div>
            )}
        </AnimatePresence>
      </AppLayout>
  );
};
