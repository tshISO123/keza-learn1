
import React, { useEffect, useState, useRef } from 'react';
import { useHeadmasterLogic } from '../../hooks/useHeadmasterLogic';
import { Icons } from '../common/Icons';
import { KPICards } from './dashboard/KPICards';
import { RiskMonitor } from './dashboard/RiskMonitor';
import { BroadcastCenter } from './dashboard/BroadcastCenter';
import { SchoolCalendar } from './dashboard/SchoolCalendar';
import { CurriculumOverview } from './dashboard/CurriculumOverview';
import { Section } from '../common/DesignSystem';
import { AppLayout } from '../layout/AppLayout';
import { motion, AnimatePresence } from 'framer-motion';
import { useUiStore } from '../../services/store';

export const HeadmasterDashboard = () => {
  const {
      currentUser, logout, students, courses, uiTrigger,
      activeTeachers, pendingTeachers, totalStudents, atRiskStudents, filteredAtRiskStudents, schoolEvents, deleteSchoolEvent,
      annTitle, setAnnTitle, annContent, setAnnContent, targetRoles, setTargetRoles, targetGrades, setTargetGrades,
      riskSearch, setRiskSearch,
      eventTitle, setEventTitle, eventDate, setEventDate, eventType, setEventType,
      interventionLoading, generatedInterventions, selectedTeacherForIntervention, setSelectedTeacherForIntervention,
      handlePostAnnouncement, handleGenerateIntervention, handleAssignTeacher, handleAddEvent
  } = useHeadmasterLogic();

  const { theme, setTheme } = useUiStore();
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

  const toggleRole = (role: any) => {
    if (targetRoles.includes(role)) setTargetRoles(targetRoles.filter(r => r !== role));
    else setTargetRoles([...targetRoles, role]);
  };

  const toggleGrade = (grade: string) => {
    if (targetGrades.includes(grade)) setTargetGrades(targetGrades.filter(g => g !== grade));
    else setTargetGrades([...targetGrades, grade]);
  };

  const ProfileMenu = () => (
      <div className="relative" ref={menuRef}>
          <button 
              onClick={() => setMenuOpen(!menuOpen)}
              className="flex items-center gap-3 p-1 pl-3 rounded-full bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-white/10 hover:border-indigo-300 dark:hover:border-indigo-500/50 transition-all shadow-sm group"
          >
              <div className="text-right hidden sm:block">
                  <p className="text-sm font-bold text-slate-900 dark:text-white leading-none">{currentUser?.name}</p>
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-0.5 group-hover:text-indigo-500 transition-colors">Headmaster</p>
              </div>
              <div className="w-10 h-10 rounded-full bg-red-100 text-red-600 flex items-center justify-center font-bold text-lg border-2 border-white dark:border-slate-600 shadow-sm">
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
                              <Icons.Gear className="text-lg" />
                              <span className="text-sm font-bold">School Settings</span>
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
        title="School Administration"
        description="Monitor school performance, manage staff, and address student needs."
        actions={<ProfileMenu />}
      >
          <Section>
            <KPICards 
                activeTeachersCount={activeTeachers.length}
                totalStudents={totalStudents}
                atRiskCount={atRiskStudents.length}
                pendingTeachersCount={pendingTeachers.length}
            />
          </Section>

          <Section>
            <CurriculumOverview />
          </Section>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 animate-enter" style={{animationDelay: '200ms'}}>
              {/* Left Column */}
              <div className="space-y-8">
                   <Section>
                       <RiskMonitor 
                         atRiskStudents={atRiskStudents}
                         filteredStudents={filteredAtRiskStudents}
                         search={riskSearch}
                         onSearchChange={setRiskSearch}
                         generatedInterventions={generatedInterventions}
                         interventionLoading={interventionLoading}
                         selectedTeacher={selectedTeacherForIntervention}
                         onTeacherSelect={(sid, tid) => setSelectedTeacherForIntervention({...selectedTeacherForIntervention, [sid]: tid})}
                         activeTeachers={activeTeachers}
                         onGenerateIntervention={handleGenerateIntervention}
                         onAssignTeacher={handleAssignTeacher}
                       />
                   </Section>
              </div>

              {/* Right Column */}
              <div className="space-y-8">
                   <Section>
                       <SchoolCalendar 
                          events={schoolEvents}
                          title={eventTitle} setTitle={setEventTitle}
                          date={eventDate} setDate={setEventDate}
                          type={eventType} setType={setEventType}
                          onAdd={handleAddEvent}
                          onDelete={deleteSchoolEvent}
                       />
                   </Section>

                   <Section>
                       <BroadcastCenter 
                          title={annTitle} setTitle={setAnnTitle}
                          content={annContent} setContent={setAnnContent}
                          targetRoles={targetRoles} toggleRole={toggleRole}
                          targetGrades={targetGrades} toggleGrade={toggleGrade}
                          onPost={handlePostAnnouncement}
                       />
                   </Section>
              </div>
          </div>
      </AppLayout>
  );
};
