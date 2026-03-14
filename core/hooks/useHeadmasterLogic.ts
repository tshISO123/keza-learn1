
import { useState } from 'react';
import { useStore } from '../services/store';
import { geminiService } from '../services/gemini';
import { UserRole, Announcement, SchoolEvent, Student, TopicMastery } from '../types';

export const useHeadmasterLogic = () => {
  const store = useStore();
  const { 
    currentUser, users, students, courses, 
    addSchoolAnnouncement, addSchoolEvent, 
    assignIntervention, uiTrigger, deleteSchoolEvent,
    approveUser, rejectUser, logout, isOffline,
    schoolEvents, tutorState
  } = store;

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

  // Helper: Calculate Trend Slope (Simple Linear Regression approximation)
  // Positive slope = Improving, Negative slope = Declining
  const calculateRiskTrend = (history: {score: number}[] | undefined): number => {
      if (!history || history.length < 3) return 0;
      
      const n = history.length;
      // Use index as x, score as y
      let sumX = 0, sumY = 0, sumXY = 0, sumXX = 0;
      history.forEach((point, i) => {
          sumX += i;
          sumY += point.score;
          sumXY += i * point.score;
          sumXX += i * i;
      });
      
      const slope = (n * sumXY - sumX * sumY) / (n * sumXX - sumX * sumX);
      return slope;
  };

  // Computed Data
  const pendingTeachers = users.filter(u => u.role === UserRole.TEACHER && !u.isApproved);
  const activeTeachers = users.filter(u => u.role === UserRole.TEACHER && u.isApproved);
  const filteredTeachers = activeTeachers.filter(t => 
    t.name.toLowerCase().includes(staffSearch.toLowerCase()) || 
    (t.subject && t.subject.toLowerCase().includes(staffSearch.toLowerCase()))
  );
  const totalStudents = users.filter(u => u.role === UserRole.STUDENT).length;
  
  // Predictive Risk Analysis
  // Flag students if:
  // 1. Current Mastery < 40 (Reactive)
  // 2. Engagement < 30 (Reactive)
  // 3. Performance Trend is sharply negative (Predictive)
  const atRiskStudents = students.filter(s => {
      // Find history in tutorState for this student (Mock logic as tutorState usually holds current user)
      // In real app, we'd query student history relation. 
      // For MVP, we check the global tutorState if it matches student, otherwise rely on static score.
      let trend = 0;
      if (s.id === tutorState.studentId) {
          const histories = Object.values(tutorState.mastery).map((m: any) => (m as TopicMastery).history).filter(h => h && h.length > 2);
          if (histories.length > 0) {
             // Average slope across active topics
             const avgSlope = histories.reduce((acc, h) => acc + calculateRiskTrend(h), 0) / histories.length;
             trend = avgSlope;
          }
      }

      const isFailing = s.masteryScore < 40;
      const isDisengaged = s.engagementScore < 30;
      const isDeclining = trend < -0.05; // Significant negative slope

      return isFailing || isDisengaged || isDeclining;
  });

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
        const gradeStudents = students.filter(s => s.grade === grade);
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
      const report = await geminiService.getSchoolSummary(summaryData);
      setAiReport(report);
      setIsGeneratingReport(false);
  };

  const handleGenerateIntervention = async (student: Student) => {
      setInterventionLoading(student.id);
      const report = await geminiService.getStudentInterventionReport(
          student.name, 
          student.grade, 
          { mastery: student.masteryScore, engagement: student.engagementScore }
      );
      setGeneratedInterventions(prev => ({ ...prev, [student.id]: report }));
      setInterventionLoading(null);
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
    students, courses, schoolEvents, deleteSchoolEvent,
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
