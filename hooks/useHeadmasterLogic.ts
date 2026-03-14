
import { useState } from 'react';
import { useStore } from '../services/store';
import { UserRole, Announcement, SchoolEvent, Student } from '../types';

export const useHeadmasterLogic = () => {
  const store = useStore();
  const { 
    currentUser, users, students, courses, 
    addSchoolAnnouncement, addSchoolEvent, 
    assignIntervention, uiTrigger, deleteSchoolEvent,
    approveUser, rejectUser, logout, isOffline,
    schoolEvents
  } = store;

  const safeUsers = Array.isArray(users) ? users : [];
  const safeStudents = Array.isArray(students) ? students : [];
  const safeCourses = Array.isArray(courses) ? courses : [];

  // State
  const [annTitle, setAnnTitle] = useState('');
  const [annContent, setAnnContent] = useState('');
  const [targetRoles, setTargetRoles] = useState<UserRole[]>([]);
  const [targetGrades, setTargetGrades] = useState<string[]>([]);
  const [aiReport, setAiReport] = useState<string | null>(null);
  const [isGeneratingReport, setIsGeneratingReport] = useState(false);
  const [staffSearch, setStaffSearch] = useState('');
  const [riskSearch, setRiskSearch] = useState('');
  const [eventTitle, setEventTitle] = useState('');
  const [eventDate, setEventDate] = useState('');
  const [eventType, setEventType] = useState<SchoolEvent['type']>('meeting');
  const [interventionLoading, setInterventionLoading] = useState<string | null>(null);
  const [generatedInterventions, setGeneratedInterventions] = useState<Record<string, string>>({});
  const [selectedTeacherForIntervention, setSelectedTeacherForIntervention] = useState<Record<string, string>>({});

  // Computed Data
  const pendingTeachers = safeUsers.filter(u => u.role === UserRole.TEACHER && !u.isApproved);
  const activeTeachers = safeUsers.filter(u => u.role === UserRole.TEACHER && u.isApproved);
  const filteredTeachers = activeTeachers.filter(t => 
    t.name.toLowerCase().includes(staffSearch.toLowerCase()) || 
    (t.subject && t.subject.toLowerCase().includes(staffSearch.toLowerCase()))
  );
  const totalStudents = safeUsers.filter(u => u.role === UserRole.STUDENT).length;
  const atRiskStudents = safeStudents.filter(s => s.masteryScore < 40 || s.engagementScore < 30);
  const filteredAtRiskStudents = atRiskStudents.filter(s => 
    s.name.toLowerCase().includes(riskSearch.toLowerCase())
  );

  // Actions
  const handlePostAnnouncement = () => {
      if(!annTitle || !annContent) return;
      const newAnn: Announcement = {
          id: `sa-${Date.now()}`,
          title: annTitle,
          content: annContent,
          author: currentUser?.name || 'Headmaster',
          date: new Date().toLocaleDateString('en-ZA', { day: 'numeric', month: 'long', year: 'numeric' }),
          targetRoles: targetRoles.length > 0 ? targetRoles : undefined,
          targetGrades: targetGrades.length > 0 ? targetGrades : undefined
      };
      addSchoolAnnouncement(newAnn);
      setAnnTitle('');
      setAnnContent('');
      setTargetRoles([]);
      setTargetGrades([]);
      alert('Announcement sent successfully.');
  };

  const handleGenerateReport = async () => {
      setIsGeneratingReport(true);
      // Basic chart data calculation for report context
      const grades = ['7', '8', '9', '10', '11', '12'];
      const chartData = grades.map(grade => {
        const gradeStudents = safeStudents.filter(s => s.grade === grade);
        const avgMastery = gradeStudents.length > 0 
            ? Math.round(gradeStudents.reduce((acc, s) => acc + s.masteryScore, 0) / gradeStudents.length)
            : 0;
        return { name: `Grade ${grade}`, mastery: avgMastery };
      });

      const summaryData = {
            totalStudents,
          teacherCount: activeTeachers.length,
          gradePerformance: chartData,
          atRiskCount: atRiskStudents.length
      };
        try {
          const { geminiService } = await import('../services/gemini');
          const report = await geminiService.getSchoolSummary(summaryData);
          setAiReport(report);
        } catch (error) {
          alert('Unable to reach the AI service.');
        } finally {
          setIsGeneratingReport(false);
        }
  };

  const handleGenerateIntervention = async (student: Student) => {
      setInterventionLoading(student.id);
      try {
        const { geminiService } = await import('../services/gemini');
        const report = await geminiService.getStudentInterventionReport(
          student.name, 
          student.grade, 
          { mastery: student.masteryScore, engagement: student.engagementScore }
        );
        setGeneratedInterventions(prev => ({ ...prev, [student.id]: report }));
      } catch (error) {
        alert('Unable to reach the AI service.');
      } finally {
        setInterventionLoading(null);
      }
  };

  const handleAssignTeacher = (studentId: string) => {
      const teacherId = selectedTeacherForIntervention[studentId];
      const plan = generatedInterventions[studentId];
      if (!teacherId) { alert("Please select a teacher first."); return; }
      
      const teacher = activeTeachers.find(t => t.id === teacherId);
      const teacherName = teacher ? teacher.name : 'Unknown Teacher';
      
      assignIntervention(studentId, teacherId, teacherName, plan);
      const newSelection = { ...selectedTeacherForIntervention };
      delete newSelection[studentId];
      setSelectedTeacherForIntervention(newSelection);
      alert("Student assigned to teacher for intervention.");
  };

  const handleAddEvent = () => {
      if(!eventTitle || !eventDate) return;
      addSchoolEvent({
          id: `evt-${Date.now()}`,
          title: eventTitle,
          date: eventDate,
          type: eventType,
          description: ''
      });
      setEventTitle('');
      setEventDate('');
  };

  return {
    currentUser, logout, isOffline, uiTrigger,
    students: safeStudents,
    courses: safeCourses,
    schoolEvents, deleteSchoolEvent,
    approveUser, rejectUser,
    annTitle, setAnnTitle,
    annContent, setAnnContent,
    targetRoles, setTargetRoles,
    targetGrades, setTargetGrades,
    aiReport, isGeneratingReport,
    staffSearch, setStaffSearch,
    riskSearch, setRiskSearch,
    eventTitle, setEventTitle,
    eventDate, setEventDate,
    eventType, setEventType,
    interventionLoading, generatedInterventions, selectedTeacherForIntervention, setSelectedTeacherForIntervention,
    pendingTeachers, activeTeachers, filteredTeachers, totalStudents, atRiskStudents, filteredAtRiskStudents,
    handlePostAnnouncement, handleGenerateReport, handleGenerateIntervention, handleAssignTeacher, handleAddEvent
  };
};
