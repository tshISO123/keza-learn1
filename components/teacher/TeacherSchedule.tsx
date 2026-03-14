
import React, { useState } from 'react';
import { useStore } from '../../services/store';
import { Icons } from '../common/Icons';
import { Card, Typography, Badge, Button } from '../common/DesignSystem';
import { motion } from 'framer-motion';
import { toast } from '../../services/toast';

export const TeacherSchedule = () => {
    const { schoolEvents, courses, currentUser } = useStore();
    const [filter, setFilter] = useState<'all' | 'exam' | 'meeting' | 'holiday'>('all');

    // Filter events
    const filteredEvents = schoolEvents
        .filter(e => filter === 'all' || e.type === filter)
        .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

    const myCourses = courses.filter(c => c.teacherName === currentUser?.name);

    const handleDownloadPDF = () => {
        toast.info("Generating PDF", "Compiling weekly schedule...");
        setTimeout(() => {
            toast.success("Download Ready", "Weekly_Timetable_Term3.pdf saved to device.");
        }, 1500);
    };

    return (
        <div className="space-y-8 pb-20 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div>
                    <div className="flex items-center gap-3 mb-2">
                        <div className="p-3 bg-purple-100 dark:bg-purple-500/20 rounded-2xl text-purple-600 dark:text-purple-400">
                            <Icons.Calendar className="text-2xl" />
                        </div>
                        <Typography.H1>Schedule & Agenda</Typography.H1>
                    </div>
                    <Typography.Body className="text-gray-500 dark:text-gray-400 max-w-2xl">
                        Manage your academic calendar, upcoming exams, and departmental meetings.
                    </Typography.Body>
                </div>
                
                <div className="flex gap-2 bg-white dark:bg-white/5 p-1.5 rounded-xl border border-gray-200 dark:border-white/10 shadow-sm">
                    {(['all', 'meeting', 'exam', 'holiday'] as const).map(f => (
                        <button
                            key={f}
                            onClick={() => setFilter(f)}
                            className={`px-4 py-2 rounded-lg text-xs font-bold uppercase tracking-wider transition-all ${
                                filter === f 
                                    ? 'bg-purple-600 text-white shadow-md' 
                                    : 'text-gray-500 hover:bg-gray-100 dark:hover:bg-white/10'
                            }`}
                        >
                            {f}
                        </button>
                    ))}
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Main Calendar Feed */}
                <div className="lg:col-span-2 space-y-6">
                    {filteredEvents.length === 0 ? (
                        <div className="flex flex-col items-center justify-center p-12 bg-white dark:bg-white/5 rounded-[32px] border border-gray-200 dark:border-white/10 border-dashed text-gray-400">
                            <Icons.Calendar className="text-4xl mb-4 opacity-50" />
                            <p className="text-sm font-bold">No events found.</p>
                        </div>
                    ) : (
                        filteredEvents.map((event, idx) => (
                            <motion.div 
                                key={event.id}
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: idx * 0.05 }}
                            >
                                <Card className="p-6 flex flex-col md:flex-row gap-6 items-start md:items-center group hover:border-purple-200 dark:hover:border-purple-500/30 transition-colors">
                                    <div className="shrink-0 flex flex-col items-center justify-center w-20 h-20 bg-gray-50 dark:bg-white/5 rounded-2xl border border-gray-100 dark:border-white/5 group-hover:bg-purple-50 dark:group-hover:bg-purple-500/10 transition-colors">
                                        <span className="text-xs font-black text-gray-400 uppercase tracking-widest mb-1 group-hover:text-purple-500">
                                            {new Date(event.date).toLocaleString('en-US', { month: 'short' })}
                                        </span>
                                        <span className="text-2xl font-black text-gray-900 dark:text-white">
                                            {new Date(event.date).getDate()}
                                        </span>
                                    </div>
                                    
                                    <div className="flex-1">
                                        <div className="flex items-center gap-3 mb-2">
                                            <Badge color={
                                                event.type === 'exam' ? 'danger' : 
                                                event.type === 'holiday' ? 'success' : 
                                                'primary'
                                            }>
                                                {event.type}
                                            </Badge>
                                            <span className="text-xs font-medium text-gray-400">All Day</span>
                                        </div>
                                        <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-1 group-hover:text-purple-600 dark:group-hover:text-purple-400 transition-colors">
                                            {event.title}
                                        </h3>
                                        <p className="text-sm text-gray-500 dark:text-gray-400 line-clamp-2">
                                            {event.description || "No additional details provided for this event."}
                                        </p>
                                    </div>

                                    <div className="shrink-0">
                                        <button className="p-3 rounded-xl hover:bg-gray-100 dark:hover:bg-white/10 text-gray-400 hover:text-gray-900 dark:hover:text-white transition-colors">
                                            <Icons.CaretRight />
                                        </button>
                                    </div>
                                </Card>
                            </motion.div>
                        ))
                    )}
                </div>

                {/* Sidebar: Recurring Weekly Schedule (Mocked for Demo) */}
                <div className="space-y-6">
                    <Card className="p-6 bg-[#0F172A] text-white border-none shadow-xl relative overflow-hidden">
                        <div className="absolute top-0 right-0 w-32 h-32 bg-purple-500/20 blur-3xl -mr-10 -mt-10 rounded-full"></div>
                        <div className="relative z-10">
                            <h3 className="text-lg font-bold flex items-center gap-2 mb-6">
                                <Icons.Clock className="text-purple-400" /> Weekly Timetable
                            </h3>
                            
                            <div className="space-y-4">
                                {myCourses.map((course, i) => (
                                    <div key={course.id} className="flex items-center gap-4 p-3 bg-white/5 rounded-xl border border-white/5 hover:bg-white/10 transition-colors cursor-default">
                                        <div className="text-center w-12 shrink-0">
                                            <div className="text-[10px] font-black uppercase text-purple-400 tracking-wider">Mon</div>
                                            <div className="text-sm font-bold">0{8 + i}:00</div>
                                        </div>
                                        <div className="h-8 w-px bg-white/10"></div>
                                        <div>
                                            <div className="text-sm font-bold truncate">{course.title}</div>
                                            <div className="text-[10px] text-gray-400 uppercase tracking-wide">Grade {course.grade} • Room 10{i+1}</div>
                                        </div>
                                    </div>
                                ))}
                                {myCourses.length === 0 && (
                                    <p className="text-sm text-gray-400 italic">No classes assigned.</p>
                                )}
                            </div>

                            <div className="mt-6 pt-6 border-t border-white/10">
                                <button 
                                    onClick={handleDownloadPDF}
                                    className="w-full py-3 bg-purple-600 hover:bg-purple-500 rounded-xl text-xs font-black uppercase tracking-widest transition-colors"
                                >
                                    Download PDF
                                </button>
                            </div>
                        </div>
                    </Card>
                </div>
            </div>
        </div>
    );
};
