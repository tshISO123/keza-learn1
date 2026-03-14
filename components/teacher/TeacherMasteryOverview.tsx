
import React, { useEffect, useState } from 'react';
import { useAuthStore, useStudentStore, useStore } from '../../services/store';
import { Heatmap } from './Heatmap';
import { TopicManager } from './TopicManager'; 
import { Icons } from '../common/Icons';
import { EmptyState, Typography } from '../common/DesignSystem';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from '../../services/toast';
import { api } from '../../services/api';
import { DailySummaryCard } from './DailySummaryCard';

export const TeacherMasteryOverview = () => {
    const { currentUser } = useAuthStore();
    const { students, processNightlyUpdates } = useStudentStore();
    const { courses } = useStore();
    
    const [managingCourseId, setManagingCourseId] = useState<string | null>(null);
    const [isSyncing, setIsSyncing] = useState(false);
    const [dailySummary, setDailySummary] = useState<any>(null);
    const [isSummaryLoading, setIsSummaryLoading] = useState(false);

    const myCourses = courses.filter(c => c.teacherName === currentUser?.name);
    const summaryGrade = myCourses[0]?.grade;

    const loadDailySummary = async () => {
        if (!summaryGrade) return;
        setIsSummaryLoading(true);
        try {
            const summary = await api.analytics.getDailyGradeSummary(summaryGrade);
            setDailySummary(summary);
        } catch {
            setDailySummary(null);
        } finally {
            setIsSummaryLoading(false);
        }
    };

    useEffect(() => {
        loadDailySummary();
    }, [summaryGrade]);

    // New: Trigger batch processing
    const handleNightlySync = async () => {
        setIsSyncing(true);
        toast.info("Nightly Processor", "Aggregating daily logs for analysis...");

        if (summaryGrade) {
            api.analytics.runDailyAssessment({ grade: summaryGrade }).catch(() => {});
        }
        
        // Simulate iterating through enrolled students
        const promises = students.map(s => processNightlyUpdates(s.id));
        await Promise.all(promises);
        
        setIsSyncing(false);
        toast.success("Analysis Complete", "Mastery scores updated based on daily activity.");
        await loadDailySummary();
    };

    if (myCourses.length === 0) {
        return (
            <div className="h-[60vh]">
                <EmptyState 
                    icon={<Icons.ChartBar />} 
                    title="No Courses Found" 
                    description="You need to create a course and enroll students to see mastery analytics." 
                />
            </div>
        );
    }

    return (
        <div className="space-y-12 pb-20 animate-in fade-in slide-in-from-bottom-4 duration-500 relative">
            <div className="flex items-center justify-between">
                <div>
                    <div className="flex items-center gap-3 mb-2">
                        <div className="p-3 bg-indigo-100 dark:bg-indigo-500/20 rounded-2xl text-indigo-600 dark:text-indigo-400">
                            <Icons.ChartBar className="text-2xl" />
                        </div>
                        <Typography.H1>Mastery Overview</Typography.H1>
                    </div>
                    <Typography.Body className="text-gray-500 dark:text-gray-400 max-w-2xl">
                        Scores update nightly based on aggregated activity logs.
                    </Typography.Body>
                </div>
                <button 
                    onClick={handleNightlySync}
                    disabled={isSyncing}
                    className="flex items-center gap-2 px-4 py-2 bg-slate-900 dark:bg-white text-white dark:text-black rounded-xl text-xs font-bold uppercase tracking-widest hover:opacity-90 disabled:opacity-50 transition-all shadow-md"
                >
                    {isSyncing ? <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin"></div> : <Icons.Lightning />}
                    Run Nightly Analysis
                </button>
            </div>

            <div className="space-y-16">
                <DailySummaryCard
                    summary={dailySummary}
                    isLoading={isSummaryLoading}
                    onRefresh={handleNightlySync}
                />
                {myCourses.map((course, index) => {
                    const enrolledStudents = students.filter(s => 
                        course.enrollments?.some(e => e.studentId === s.id && e.status === 'approved')
                    );

                    return (
                        <motion.div 
                            key={course.id}
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: index * 0.1 }}
                            className="space-y-4"
                        >
                            <div className="flex items-center gap-4 px-2">
                                <div className="h-8 w-1.5 bg-gradient-to-b from-indigo-500 to-purple-600 rounded-full"></div>
                                <div>
                                    <h3 className="text-xl font-display font-black text-slate-900 dark:text-white uppercase tracking-tight">
                                        {course.title}
                                    </h3>
                                    <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">
                                        Grade {course.grade} • {enrolledStudents.length} Students
                                    </p>
                                </div>
                            </div>

                            {enrolledStudents.length > 0 ? (
                                <Heatmap 
                                    course={course} 
                                    students={enrolledStudents} 
                                    onSelectStudent={(s) => console.log('Selected', s)}
                                    onOpenManager={() => setManagingCourseId(course.id)}
                                />
                            ) : (
                                <div className="bg-slate-50 dark:bg-white/5 border-2 border-dashed border-slate-200 dark:border-white/10 rounded-3xl p-8 text-center text-gray-400">
                                    <Icons.Users className="text-3xl mx-auto mb-2 opacity-50" />
                                    <p className="text-sm font-bold">No students enrolled yet.</p>
                                    <button 
                                        onClick={() => setManagingCourseId(course.id)}
                                        className="mt-4 text-xs font-bold text-indigo-500 hover:underline"
                                    >
                                        Manage Topics
                                    </button>
                                </div>
                            )}
                        </motion.div>
                    );
                })}
            </div>

            <AnimatePresence>
                {managingCourseId && (
                    <TopicManager 
                        courseId={managingCourseId} 
                        onClose={() => setManagingCourseId(null)} 
                    />
                )}
            </AnimatePresence>
        </div>
    );
};
