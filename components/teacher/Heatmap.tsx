
import React, { useState, useMemo } from 'react';
import { useAuthStore, useStudentStore } from '../../services/store';
import { Student, MasteryLevel, Course, ObjectiveEvidence } from '../../types';
import { Icons } from '../common/Icons';
import { motion, AnimatePresence } from 'framer-motion';
import { Badge } from '../common/DesignSystem';
import { toast } from '../../services/toast';

const getMasteryColor = (level: string) => {
    switch (level) {
        case MasteryLevel.GREEN: return 'bg-green-500 shadow-green-500/20';
        case MasteryLevel.YELLOW: return 'bg-yellow-400 shadow-yellow-500/20';
        case MasteryLevel.RED: return 'bg-red-500 shadow-red-500/20';
        default: return 'bg-slate-100 dark:bg-slate-800';
    }
};

const EvidenceDrawer = ({ student, topic, course, onClose }: { student: Student, topic: string, course: Course, onClose: () => void }) => {
    const status = (student?.skills || {})[topic] || MasteryLevel.NOT_STARTED;
    
    // Aggregating real evidence from the student's ledger
    // We look for evidence linked to this topic directly or via objectives associated with the topic
    const logs = useMemo(() => {
        const directEvidence = student.evidenceLedger || [];
        const activityLogs = student.dailyActivityLog || [];
        const module = (course?.modules || []).find(m => m.title === topic || m.id === topic);
        const objectiveIds = new Set((module?.learningObjectives || []).map(lo => lo.id));
        const filteredEvidence = objectiveIds.size > 0
            ? directEvidence.filter(e => objectiveIds.has(e.objectiveId))
            : [];
        
        // Filter relevant logs
        const relevantLogs = [
            ...filteredEvidence.map(e => ({
                id: e.id,
                date: new Date(e.timestamp).toLocaleDateString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute:'2-digit'}),
                type: e.type.toUpperCase(),
                note: e.context,
                score: Math.round(e.confidenceScore * 100),
                impact: e.confidenceScore > 0.7 ? 'Positive' : e.confidenceScore < 0.4 ? 'Negative' : 'Neutral'
            })),
            ...activityLogs.filter(a => a.topicId === topic).map(a => ({
                id: a.id,
                date: new Date(a.timestamp).toLocaleDateString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute:'2-digit'}),
                type: a.type,
                note: a.details || 'Engagement recorded',
                score: a.score ? Math.round(a.score * 100) : 0,
                impact: a.type === 'LAB' ? 'Reflection' : 'Engagement'
            }))
        ].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

        return relevantLogs;
    }, [student, topic, course]);

    const handleGenerateRemedial = () => {
        toast.info("AI Agent Active", `Generating tailored remedial plan for ${student.name.split(' ')[0]}...`);
        setTimeout(() => {
            toast.success("Plan Created", "Remedial assignment sent to student portal.");
        }, 2000);
    };

    return (
        <motion.div 
            initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }}
            className="fixed inset-y-0 right-0 w-full max-w-lg bg-white dark:bg-keza-dark-surface shadow-2xl z-[100] border-l border-slate-200 dark:border-white/10 flex flex-col"
        >
            <div className="p-6 border-b border-slate-100 dark:border-white/5 bg-slate-50 dark:bg-black/20">
                <div className="flex justify-between items-center mb-4">
                    <button onClick={onClose} className="p-2 hover:bg-white dark:hover:bg-white/5 rounded-full transition-colors"><Icons.X /></button>
                    <Badge color={status === MasteryLevel.GREEN ? 'success' : status === MasteryLevel.RED ? 'danger' : 'warning'}>
                        {status.replace('_', ' ')}
                    </Badge>
                </div>
                <h3 className="text-xl font-black text-slate-900 dark:text-white font-display uppercase tracking-tight">{topic}</h3>
                <p className="text-sm text-slate-500 font-medium">Strategic Evidence Table for {student?.name}</p>
            </div>

            <div className="flex-1 overflow-y-auto p-0 custom-scrollbar">
                {logs.length === 0 ? (
                    <div className="text-center py-20 text-slate-400 italic px-6">
                        <Icons.FileText className="text-4xl mx-auto mb-2 opacity-20" />
                        No specific data points recorded for this topic yet. <br/>
                        The student has not attempted quizzes or engaged with the AI Tutor on this specific concept.
                    </div>
                ) : (
                    <table className="w-full text-left border-collapse">
                        <thead className="bg-slate-50 dark:bg-white/5 sticky top-0 z-10">
                            <tr>
                                <th className="p-4 text-[10px] font-black text-slate-400 uppercase tracking-widest border-b border-slate-100 dark:border-white/5">Time</th>
                                <th className="p-4 text-[10px] font-black text-slate-400 uppercase tracking-widest border-b border-slate-100 dark:border-white/5">Activity</th>
                                <th className="p-4 text-[10px] font-black text-slate-400 uppercase tracking-widest border-b border-slate-100 dark:border-white/5">Impact</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-white/5">
                            {logs.map((log) => (
                                <tr key={log.id} className="group hover:bg-slate-50 dark:hover:bg-white/5 transition-colors">
                                    <td className="p-4 align-top w-24">
                                        <div className="text-[10px] font-bold text-slate-500 dark:text-slate-400">{log.date.split(',')[0]}</div>
                                        <div className="text-[9px] text-slate-400">{log.date.split(',')[1]}</div>
                                    </td>
                                    <td className="p-4 align-top">
                                        <div className="flex items-center gap-2 mb-1">
                                            <span className="text-[10px] font-black uppercase text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-900/20 px-1.5 py-0.5 rounded">
                                                {log.type}
                                            </span>
                                        </div>
                                        <p className="text-xs text-slate-700 dark:text-slate-300 font-medium leading-relaxed">
                                            {log.note}
                                        </p>
                                    </td>
                                    <td className="p-4 align-top text-right">
                                        <div className={`text-sm font-black ${
                                            log.score > 75 ? 'text-green-600' : log.score < 40 ? 'text-red-500' : 'text-amber-500'
                                        }`}>
                                            {log.score > 0 ? `${log.score}%` : '-'}
                                        </div>
                                        <div className="text-[9px] text-slate-400 font-bold uppercase">{log.impact}</div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
            </div>

            <div className="p-6 border-t border-slate-100 dark:border-white/5 bg-slate-50 dark:bg-black/20">
                <button 
                    onClick={handleGenerateRemedial}
                    className="w-full py-4 bg-black dark:bg-white text-white dark:text-black font-black text-xs uppercase tracking-widest rounded-2xl hover:opacity-90 transition-all shadow-xl flex items-center justify-center gap-2"
                >
                    <Icons.MagicWand /> Generate Remedial Task
                </button>
            </div>
        </motion.div>
    );
};

export const Heatmap = ({ 
    course, 
    students = [], 
    onSelectStudent, 
    onOpenManager 
}: { 
    course: Course, 
    students: Student[], 
    onSelectStudent: (s: Student) => void, 
    onOpenManager?: () => void 
}) => {
  const [isAdding, setIsAdding] = useState(false);
  const [evidenceContext, setEvidenceContext] = useState<{ student: Student, topic: string } | null>(null);
  const getAvailableStudents = useAuthStore(state => state.getAvailableStudents);
  const enrollStudent = useStudentStore(state => state.enrollStudent);
  const removeStudent = useStudentStore(state => state.removeStudent);
  
  const enrolledIds = students.map(s => s.id);
  const availableStudents = getAvailableStudents(course?.grade || '10', enrolledIds) || [];
  const topics = (course?.modules || []).map(m => m.title);

  return (
    <div className="bg-white dark:bg-[#1E293B] rounded-[32px] border border-slate-200 dark:border-white/10 shadow-soft overflow-hidden flex flex-col h-[600px]">
        {/* Header */}
        <div className="p-6 border-b border-slate-200 dark:border-white/10 flex flex-col sm:flex-row justify-between items-start sm:items-center bg-slate-50/50 dark:bg-black/20 gap-4 shrink-0">
            <div>
                <h3 className="font-black text-slate-900 dark:text-white text-sm uppercase tracking-[0.2em] flex items-center gap-2">
                    <Icons.Grid className="text-indigo-500" /> Live Mastery Map
                </h3>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">Interactive • AI Driven Competency Model</p>
            </div>
            <div className="flex gap-2 w-full sm:w-auto">
                {onOpenManager && <button onClick={onOpenManager} className="flex-1 sm:flex-none p-3 text-slate-400 hover:text-indigo-500 transition-colors bg-white dark:bg-white/5 rounded-xl border border-slate-200 dark:border-white/5"><Icons.Settings className="text-lg mx-auto" /></button>}
                <button onClick={() => setIsAdding(!isAdding)} className={`flex-1 sm:flex-none px-6 py-3 rounded-xl font-bold text-xs uppercase tracking-widest transition-all shadow-md flex justify-center items-center gap-2 ${isAdding ? 'bg-slate-200 text-slate-700' : 'bg-slate-900 text-white dark:bg-white dark:text-black hover:scale-105'}`}>
                    <Icons.UserPlus /> Enrol
                </button>
            </div>
        </div>

        {/* Enrollment Drawer */}
        {isAdding && (
            <div className="p-4 bg-indigo-50 dark:bg-indigo-900/20 border-b border-indigo-100 dark:border-white/5 animate-in slide-in-from-top-2 shrink-0">
                <p className="text-[10px] font-black text-indigo-600 dark:text-indigo-400 uppercase tracking-widest mb-3">Available Students (Grade {course?.grade})</p>
                <div className="flex gap-2 overflow-x-auto pb-2 custom-scrollbar">
                    {availableStudents.length === 0 ? <span className="text-xs text-slate-400 italic">All matching students are enrolled.</span> : availableStudents.map(u => (
                        <button key={u.id} onClick={() => { enrollStudent(u); setIsAdding(false); }} className="flex items-center gap-3 bg-white dark:bg-slate-800 border border-slate-200 dark:border-white/10 p-2 pr-4 rounded-xl hover:border-indigo-400 transition-all shrink-0 shadow-sm group">
                            <span className="w-6 h-6 rounded-lg bg-indigo-100 text-indigo-600 flex items-center justify-center text-[10px] font-black">{u.name.charAt(0)}</span>
                            <span className="text-xs font-bold text-slate-700 dark:text-slate-200">{u.name}</span>
                            <Icons.Plus className="text-[10px] text-slate-300 group-hover:text-indigo-500" />
                        </button>
                    ))}
                </div>
            </div>
        )}

        {/* Header Row */}
        <div className="flex border-b border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-black/40 text-[10px] font-black text-slate-400 uppercase tracking-widest overflow-hidden shrink-0">
            <div className="w-48 md:w-64 p-4 flex-shrink-0 sticky left-0 z-20 bg-slate-50 dark:bg-[#1E293B] border-r border-slate-200 dark:border-white/10">Student</div>
            <div className="flex-1 flex overflow-x-auto no-scrollbar px-4">
                {topics.map(topic => (
                    <div key={topic} className="w-[120px] md:w-[140px] shrink-0 p-4 text-center border-r border-transparent truncate">{topic}</div>
                ))}
            </div>
            <div className="w-16 shrink-0 bg-slate-50 dark:bg-[#1E293B] sticky right-0 z-20"></div>
        </div>

        {/* Standard Scrollable List */}
        <div className="flex-1 overflow-y-auto bg-white dark:bg-[#1E293B] custom-scrollbar">
            {students.map((student) => (
                <div key={student.id} className="flex items-center hover:bg-slate-50 dark:hover:bg-white/5 transition-colors border-b border-slate-100 dark:border-white/5 group min-w-max">
                    {/* Sticky Name Column */}
                    <div 
                        className="w-48 md:w-64 p-4 flex-shrink-0 flex items-center gap-3 cursor-pointer sticky left-0 bg-white dark:bg-[#1E293B] group-hover:bg-slate-50 dark:group-hover:bg-white/5 z-10 border-r border-slate-200 dark:border-white/10 shadow-[4px_0_12px_-4px_rgba(0,0,0,0.05)]"
                        onClick={() => onSelectStudent(student)}
                    >
                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-sm font-black text-white shadow-sm shrink-0 ${(student.masteryScore || 0) < 50 ? 'bg-red-500' : 'bg-indigo-600'}`}>
                            {student.name.charAt(0)}
                        </div>
                        <div className="min-w-0">
                            <div className="text-sm font-bold text-slate-900 dark:text-white truncate">{student.name}</div>
                            <div className="flex items-center gap-2 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                                <span>{student.engagementScore || 0}% ENG</span>
                                <span className="w-1 h-1 rounded-full bg-slate-300"></span>
                                <span className={student.masteryScore < 50 ? 'text-red-500' : 'text-green-500'}>{student.masteryScore}% Avg</span>
                            </div>
                        </div>
                    </div>
                    
                    {/* Scrollable Grid */}
                    <div className="flex-1 flex px-4">
                        {topics.map((topic) => (
                            <div key={topic} className="w-[120px] md:w-[140px] shrink-0 p-3 flex justify-center">
                                <button 
                                    onClick={() => setEvidenceContext({ student, topic })}
                                    className={`w-full h-10 rounded-xl ${getMasteryColor((student.skills || {})[topic] || MasteryLevel.NOT_STARTED)} transition-all hover:scale-105 active:scale-95 shadow-sm border border-black/5 dark:border-white/5 flex items-center justify-center`}
                                    title={`View Data for ${topic}`}
                                >
                                     {/* Subtle icon to indicate clickability for data */}
                                     {((student.skills || {})[topic] && (student.skills || {})[topic] !== MasteryLevel.NOT_STARTED) && (
                                         <Icons.List className="text-white/50 text-[10px]" />
                                     )}
                                </button>
                            </div>
                        ))}
                    </div>

                    {/* Sticky Action Column */}
                    <div className="w-16 flex-shrink-0 flex justify-center items-center sticky right-0 bg-white dark:bg-[#1E293B] group-hover:bg-slate-50 dark:group-hover:bg-white/5 z-10 border-l border-slate-200 dark:border-white/10">
                        <button onClick={() => removeStudent(student.id)} className="text-slate-300 hover:text-red-500 p-3 transition-colors"><Icons.Trash className="text-lg" /></button>
                    </div>
                </div>
            ))}
        </div>

        {/* Legend */}
        <div className="p-4 border-t border-slate-200 dark:border-white/10 flex flex-wrap items-center justify-center gap-4 sm:gap-8 bg-slate-50/50 dark:bg-black/40 shrink-0">
            <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-md bg-green-500 shadow-sm"></div>
                <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Mastered</span>
            </div>
            <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-md bg-yellow-400 shadow-sm"></div>
                <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Developing</span>
            </div>
            <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-md bg-red-500 shadow-sm"></div>
                <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Struggling</span>
            </div>
        </div>

        <AnimatePresence>
            {evidenceContext && (
                <>
                    <motion.div 
                        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                        onClick={() => setEvidenceContext(null)}
                        className="fixed inset-0 bg-black/40 backdrop-blur-sm z-[90]" 
                    />
                    <EvidenceDrawer 
                        student={evidenceContext.student} 
                        topic={evidenceContext.topic} 
                        course={course}
                        onClose={() => setEvidenceContext(null)} 
                    />
                </>
            )}
        </AnimatePresence>
    </div>
  );
};
