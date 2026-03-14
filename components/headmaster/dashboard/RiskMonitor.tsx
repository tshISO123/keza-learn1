
import React from 'react';
import { Icons } from '../../common/Icons';
import { Student, User } from '../../../types';
import { Button } from '../../common/DesignSystem';

interface RiskMonitorProps {
    atRiskStudents: Student[];
    filteredStudents: Student[];
    search: string;
    onSearchChange: (v: string) => void;
    generatedInterventions: Record<string, string>;
    interventionLoading: string | null;
    selectedTeacher: Record<string, string>;
    onTeacherSelect: (studentId: string, teacherId: string) => void;
    activeTeachers: User[];
    onGenerateIntervention: (s: Student) => void;
    onAssignTeacher: (studentId: string) => void;
}

export const RiskMonitor = ({ 
    atRiskStudents, filteredStudents, search, onSearchChange, 
    generatedInterventions, interventionLoading, selectedTeacher, onTeacherSelect,
    activeTeachers, onGenerateIntervention, onAssignTeacher
}: RiskMonitorProps) => {
    return (
        <div id="risk-monitor" className="bg-white dark:bg-keza-dark-surface rounded-3xl border border-gray-100 dark:border-white/5 shadow-soft p-6">
            <div className="flex items-center justify-between mb-6">
                <div>
                    <h3 className="font-black text-red-600 dark:text-red-400 text-xs uppercase tracking-[0.2em] flex items-center gap-2">
                        <Icons.Warning /> Early Warning System
                    </h3>
                    <p className="text-[9px] font-bold text-gray-400 uppercase tracking-widest mt-1">Predictive Intervention Required</p>
                </div>
                <span className="bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 text-[10px] font-black px-2.5 py-1 rounded-lg border border-red-100 dark:border-red-900/30">{atRiskStudents.length} Students</span>
            </div>
            
            <div className="relative mb-6">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-400"><Icons.MagnifyingGlass className="text-xs" /></div>
                <input 
                    type="text" 
                    value={search}
                    onChange={(e) => onSearchChange(e.target.value)}
                    className="w-full bg-gray-50 dark:bg-black/20 border border-gray-100 dark:border-white/5 text-xs pl-9 pr-4 py-2.5 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-200 dark:focus:ring-red-900/30 transition-all dark:text-white"
                    placeholder="Search flagged profiles..."
                />
            </div>

            <div className="space-y-4 max-h-[350px] overflow-y-auto pr-2 custom-scrollbar">
                {filteredStudents.map(student => (
                    <div key={student.id} className="p-5 rounded-2xl border-2 border-red-50 dark:border-red-900/10 bg-white dark:bg-[#0F172A] shadow-sm hover:border-red-200 dark:hover:border-red-900/30 transition-all group">
                        <div className="flex justify-between items-start mb-3">
                            <div>
                                <div className="font-bold text-gray-900 dark:text-white text-sm">{student.name}</div>
                                <div className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mt-0.5">Grade {student.grade} • {student.masteryScore}% Mastery</div>
                            </div>
                            <div className="w-8 h-8 rounded-xl bg-red-50 dark:bg-red-900/30 text-red-500 flex items-center justify-center font-black text-xs animate-pulse-slow border border-red-100 dark:border-red-800/30">!</div>
                        </div>

                        {generatedInterventions[student.id] ? (
                            <div className="mt-3 space-y-3 animate-in fade-in slide-in-from-top-1">
                                <div className="relative">
                                    <div className="absolute -left-1 top-0 bottom-0 w-1 bg-red-500 rounded-full"></div>
                                    <p className="text-[11px] text-gray-600 dark:text-gray-400 italic bg-gray-50 dark:bg-black/30 p-3 rounded-r-xl leading-relaxed">"{generatedInterventions[student.id]}"</p>
                                </div>
                                <div className="flex flex-col sm:flex-row gap-2">
                                    <select 
                                        className="flex-1 text-[10px] font-bold uppercase tracking-wider bg-white dark:bg-[#1E293B] border border-gray-200 dark:border-white/10 rounded-xl p-2 outline-none focus:ring-2 focus:ring-red-500 dark:text-white"
                                        value={selectedTeacher[student.id] || ''}
                                        onChange={(e) => onTeacherSelect(student.id, e.target.value)}
                                    >
                                        <option value="">Assign Mentor...</option>
                                        {activeTeachers.map(t => <option key={t.id} value={t.id}>{t.name} ({t.subject})</option>)}
                                    </select>
                                    <Button 
                                        size="sm"
                                        variant="danger"
                                        onClick={() => onAssignTeacher(student.id)}
                                    >
                                        Assign
                                    </Button>
                                </div>
                            </div>
                        ) : (
                            <Button 
                                size="sm"
                                variant="danger"
                                className="w-full mt-2"
                                icon={<Icons.Lightning />}
                                onClick={() => onGenerateIntervention(student)}
                                isLoading={interventionLoading === student.id}
                            >
                                Analyze Risk
                            </Button>
                        )}
                    </div>
                ))}
                {filteredStudents.length === 0 && (
                    <div className="flex flex-col items-center justify-center py-12 text-gray-400 opacity-50">
                        <Icons.CheckCircle className="text-4xl mb-2" />
                        <p className="text-[10px] font-bold uppercase tracking-widest">No profiles flagged</p>
                    </div>
                )}
            </div>
        </div>
    );
};
