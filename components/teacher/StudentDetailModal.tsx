
import React, { useState } from 'react';
import { Icons } from '../common/Icons';
import { Student, MasteryLevel } from '../../types';
import { Button, Typography } from '../common/DesignSystem';
import { toast } from '../../services/toast';

interface StudentDetailModalProps {
    student: Student;
    onClose: () => void;
    onGenerateIntervention: () => void;
}

export const StudentDetailModal = ({ student, onClose, onGenerateIntervention }: StudentDetailModalProps) => {
    const [filter, setFilter] = useState<'all' | 'pending' | 'overdue'>('all');
    const persistedAt = student.dailySummary?.updatedAt || student.dailySummary?.createdAt;
    const freshnessLabel = (() => {
        if (!persistedAt) return null;
        const persistedTime = new Date(persistedAt).getTime();
        if (Number.isNaN(persistedTime)) return null;
        const diffMs = Date.now() - persistedTime;
        const diffMinutes = Math.max(0, Math.floor(diffMs / 60000));
        if (diffMinutes < 60) return `${diffMinutes}m ago`;
        const diffHours = Math.floor(diffMinutes / 60);
        if (diffHours < 24) return `${diffHours}h ago`;
        const diffDays = Math.floor(diffHours / 24);
        return `${diffDays}d ago`;
    })();
    
    const getMasteryColor = (level: string) => {
        if (level === MasteryLevel.GREEN) return 'bg-green-100 text-green-700 border-green-200';
        if (level === MasteryLevel.YELLOW) return 'bg-yellow-100 text-yellow-700 border-yellow-200';
        if (level === MasteryLevel.RED) return 'bg-red-100 text-red-700 border-red-200';
        return 'bg-gray-100 text-gray-500 border-gray-200';
    };

    const sortedAssignments = [...(student.assignments || [])].sort((a, b) => {
        if (!a.dueDate) return 1;
        if (!b.dueDate) return -1;
        return new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime();
    });

    const filteredAssignments = sortedAssignments.filter(a => {
        if (filter === 'all') return true;
        if (filter === 'pending') return a.status === 'pending';
        if (filter === 'overdue') return a.status === 'overdue';
        return true;
    });

    const handleSaveReschedule = (title: string) => {
        toast.success("Assignment Updated", `New due date set for ${title}.`);
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-200">
            <div className="bg-white dark:bg-[#1E293B] rounded-[32px] shadow-2xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[90vh]">
                <div className="relative h-32 bg-gradient-to-r from-blue-600 to-indigo-600 shrink-0">
                    <button onClick={onClose} className="absolute top-4 right-4 p-2 bg-black/20 hover:bg-black/40 text-white rounded-full transition-colors backdrop-blur-md">
                        <Icons.X />
                    </button>
                    <div className="absolute -bottom-10 left-8 flex items-end gap-4">
                        <div className="w-24 h-24 rounded-[24px] bg-white dark:bg-gray-800 p-1 shadow-xl">
                            <div className="w-full h-full rounded-[20px] bg-gray-100 dark:bg-gray-700 flex items-center justify-center text-3xl font-bold text-gray-400">
                                {student.name.charAt(0)}
                            </div>
                        </div>
                        <div className="mb-3">
                            <h2 className="text-2xl font-bold text-white shadow-sm">{student.name}</h2>
                            <p className="text-blue-100 text-sm font-medium flex items-center gap-2">
                                <span className="bg-white/20 px-2 py-0.5 rounded text-xs backdrop-blur-sm">Grade {student.grade}</span>
                                <span>• Student ID: {student.id.split('-')[1] || 'N/A'}</span>
                            </p>
                        </div>
                    </div>
                </div>

                <div className="pt-14 px-8 pb-8 overflow-y-auto flex-1 custom-scrollbar">
                    <div className="grid grid-cols-2 gap-4 mb-8">
                        <div className="p-4 bg-gray-50 dark:bg-white/5 rounded-2xl border border-gray-100 dark:border-white/10 flex items-center gap-4">
                            <div className={`w-12 h-12 rounded-xl flex items-center justify-center text-xl ${student.masteryScore > 70 ? 'bg-green-100 text-green-600' : 'bg-yellow-100 text-yellow-600'}`}>
                                <Icons.Trophy />
                            </div>
                            <div>
                                <div className="text-xs font-bold text-gray-400 uppercase tracking-wider">Avg Mastery</div>
                                <div className="text-2xl font-extrabold text-gray-900 dark:text-white">{student.masteryScore}%</div>
                            </div>
                        </div>
                        <div className="p-4 bg-gray-50 dark:bg-white/5 rounded-2xl border border-gray-100 dark:border-white/10 flex items-center gap-4">
                            <div className="w-12 h-12 rounded-xl bg-blue-100 text-blue-600 flex items-center justify-center text-xl">
                                <Icons.Lightning />
                            </div>
                            <div>
                                <div className="text-xs font-bold text-gray-400 uppercase tracking-wider">Engagement</div>
                                <div className="text-2xl font-extrabold text-gray-900 dark:text-white">{student.engagementScore}/100</div>
                            </div>
                        </div>
                    </div>

                    <div className="mb-8">
                        <div className="flex items-center justify-between mb-4">
                            <h3 className="font-bold text-gray-900 dark:text-white flex items-center gap-2">
                                <Icons.ChartBar /> Daily Summary
                            </h3>
                            <div className="text-[10px] font-bold uppercase tracking-widest text-gray-400 text-right">
                                <div>{student.dailySummary?.dateKey || 'Awaiting analysis'}</div>
                                {(student.dailySummary?.updatedAt || student.dailySummary?.createdAt) && (
                                    <div className="mt-1">
                                        Stored {new Date(student.dailySummary?.updatedAt || student.dailySummary?.createdAt || '').toLocaleString()}
                                    </div>
                                )}
                                {freshnessLabel && (
                                    <div className="mt-1 text-[9px] font-black uppercase tracking-widest text-emerald-600">
                                        Updated {freshnessLabel}
                                    </div>
                                )}
                            </div>
                        </div>
                        <div className="p-4 bg-gray-50 dark:bg-white/5 rounded-2xl border border-gray-100 dark:border-white/10 space-y-4">
                            <p className="text-sm text-gray-600 dark:text-gray-300">
                                {student.dailySummary?.summary?.text || 'Daily insights will appear after the nightly assessment.'}
                            </p>
                            <div className="grid grid-cols-3 gap-3">
                                <div className="rounded-xl bg-white dark:bg-white/5 border border-gray-100 dark:border-white/10 p-3">
                                    <div className="text-[10px] font-bold uppercase tracking-widest text-gray-400">Lessons</div>
                                    <div className="text-lg font-extrabold text-gray-900 dark:text-white">
                                        {student.dailySummary?.stats?.lessonsCompleted ?? 0}
                                    </div>
                                </div>
                                <div className="rounded-xl bg-white dark:bg-white/5 border border-gray-100 dark:border-white/10 p-3">
                                    <div className="text-[10px] font-bold uppercase tracking-widest text-gray-400">Quiz Avg</div>
                                    <div className="text-lg font-extrabold text-gray-900 dark:text-white">
                                        {Math.round(student.dailySummary?.stats?.quizAverage ?? 0)}%
                                    </div>
                                </div>
                                <div className="rounded-xl bg-white dark:bg-white/5 border border-gray-100 dark:border-white/10 p-3">
                                    <div className="text-[10px] font-bold uppercase tracking-widest text-gray-400">Tutor Turns</div>
                                    <div className="text-lg font-extrabold text-gray-900 dark:text-white">
                                        {student.dailySummary?.stats?.tutorTurns ?? 0}
                                    </div>
                                </div>
                            </div>
                            <div className="grid md:grid-cols-3 gap-4">
                                <div>
                                    <div className="text-[10px] font-bold uppercase tracking-widest text-gray-400 mb-2">Highlights</div>
                                    {(student.dailySummary?.summary?.highlights || []).length > 0 ? (
                                        <ul className="text-xs text-gray-600 dark:text-gray-300 space-y-1">
                                            {student.dailySummary?.summary?.highlights?.map((item, index) => (
                                                <li key={`highlight-${index}`} className="flex items-start gap-2">
                                                    <span className="mt-1 h-1.5 w-1.5 rounded-full bg-emerald-400"></span>
                                                    {item}
                                                </li>
                                            ))}
                                        </ul>
                                    ) : (
                                        <p className="text-xs text-gray-400">No highlights yet.</p>
                                    )}
                                </div>
                                <div>
                                    <div className="text-[10px] font-bold uppercase tracking-widest text-gray-400 mb-2">Risks</div>
                                    {(student.dailySummary?.summary?.risks || []).length > 0 ? (
                                        <ul className="text-xs text-gray-600 dark:text-gray-300 space-y-1">
                                            {student.dailySummary?.summary?.risks?.map((item, index) => (
                                                <li key={`risk-${index}`} className="flex items-start gap-2">
                                                    <span className="mt-1 h-1.5 w-1.5 rounded-full bg-rose-400"></span>
                                                    {item}
                                                </li>
                                            ))}
                                        </ul>
                                    ) : (
                                        <p className="text-xs text-gray-400">No risks flagged.</p>
                                    )}
                                </div>
                                <div>
                                    <div className="text-[10px] font-bold uppercase tracking-widest text-gray-400 mb-2">Next Steps</div>
                                    {(student.dailySummary?.summary?.nextSteps || []).length > 0 ? (
                                        <ul className="text-xs text-gray-600 dark:text-gray-300 space-y-1">
                                            {student.dailySummary?.summary?.nextSteps?.map((item, index) => (
                                                <li key={`next-${index}`} className="flex items-start gap-2">
                                                    <span className="mt-1 h-1.5 w-1.5 rounded-full bg-indigo-400"></span>
                                                    {item}
                                                </li>
                                            ))}
                                        </ul>
                                    ) : (
                                        <p className="text-xs text-gray-400">No next steps suggested.</p>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="mb-8">
                        <h3 className="font-bold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
                            <Icons.List /> Curriculum Progress
                        </h3>
                        <div className="space-y-2">
                            {Object.entries(student.skills).length === 0 ? (
                                <p className="text-gray-400 text-sm italic">No topic data recorded yet.</p>
                            ) : (
                                Object.entries(student.skills).map(([topic, level]) => (
                                    <div key={topic} className="flex items-center justify-between p-3 bg-white dark:bg-white/5 border border-gray-100 dark:border-white/10 rounded-xl">
                                        <span className="text-sm font-medium text-gray-700 dark:text-gray-300">{topic}</span>
                                        <span className={`text-[10px] font-bold px-2 py-1 rounded-lg uppercase tracking-wide border ${getMasteryColor(level as string)}`}>
                                            {(level as string).replace('_', ' ')}
                                        </span>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>

                    <div className="mb-8">
                        <div className="flex items-center justify-between mb-4">
                            <h3 className="font-bold text-gray-900 dark:text-white flex items-center gap-2">
                                <Icons.FileText /> Assignments & Tasks
                            </h3>
                            <div className="flex bg-gray-100 dark:bg-white/5 p-1 rounded-lg">
                                {['all', 'pending', 'overdue'].map((f) => (
                                    <button 
                                        key={f}
                                        onClick={() => setFilter(f as any)}
                                        className={`px-3 py-1 text-[10px] font-bold uppercase rounded-md transition-colors ${filter === f ? 'bg-white dark:bg-white/20 shadow-sm text-gray-900 dark:text-white' : 'text-gray-400 hover:text-gray-600'}`}
                                    >
                                        {f}
                                    </button>
                                ))}
                            </div>
                        </div>
                        
                        <div className="space-y-3">
                            {filteredAssignments.length === 0 ? (
                                <p className="text-gray-400 text-sm italic text-center py-4 bg-gray-50 rounded-xl">No tasks found matching filter.</p>
                            ) : (
                                filteredAssignments.map(a => (
                                    <div key={a.id} className="p-3 bg-white dark:bg-white/5 border border-gray-100 dark:border-white/10 rounded-xl group hover:border-blue-100 transition-colors">
                                        <div className="flex items-start justify-between">
                                            <div className="flex items-center gap-3">
                                                <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm ${a.status === 'completed' ? 'bg-green-100 text-green-600' : a.status === 'overdue' ? 'bg-red-100 text-red-600' : 'bg-blue-100 text-blue-600'}`}>
                                                    {a.status === 'completed' ? <Icons.Check /> : a.status === 'overdue' ? <Icons.Warning /> : <Icons.Clock />}
                                                </div>
                                                <div>
                                                    <span className="block text-sm font-bold text-gray-900 dark:text-white line-clamp-1">{a.title}</span>
                                                    <span className="text-xs text-gray-500 dark:text-gray-400 capitalize">{a.type} • {a.status}</span>
                                                </div>
                                            </div>
                                            <div className="text-right">
                                                <div className="text-[10px] font-bold text-gray-400 uppercase tracking-wide">Due Date</div>
                                                <div className={`text-xs font-medium ${a.status === 'overdue' ? 'text-red-500' : 'text-gray-700 dark:text-gray-300'}`}>
                                                    {a.dueDate || 'No Date'}
                                                </div>
                                            </div>
                                        </div>
                                        
                                        {/* Simple inline edit for due date simulation */}
                                        <div className="mt-3 pt-2 border-t border-gray-50 dark:border-white/5 hidden group-hover:flex justify-end items-center gap-2">
                                            <span className="text-[10px] font-bold text-gray-400">Reschedule:</span>
                                            <input 
                                                type="date" 
                                                className="text-xs bg-gray-50 dark:bg-black/20 border border-gray-200 dark:border-white/10 rounded px-2 py-1 outline-none focus:ring-1 focus:ring-blue-500"
                                                defaultValue={a.dueDate}
                                            />
                                            <button 
                                                onClick={() => handleSaveReschedule(a.title)}
                                                className="text-[10px] font-bold bg-blue-50 text-blue-600 px-2 py-1 rounded hover:bg-blue-100 transition-colors"
                                            >
                                                Save
                                            </button>
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>
                </div>

                <div className="p-6 border-t border-gray-100 dark:border-white/10 bg-gray-50 dark:bg-black/20 flex gap-3 shrink-0">
                    <Button variant="outline" className="flex-1" onClick={onClose}>Close</Button>
                    <Button onClick={onGenerateIntervention} className="flex-[2] shadow-lg" icon={<Icons.UserGear />}>Manage Intervention</Button>
                </div>
            </div>
        </div>
    );
};
