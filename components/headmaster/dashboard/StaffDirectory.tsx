
import React from 'react';
import { Icons } from '../../common/Icons';
import { User, Course, Student } from '../../../types';

interface StaffDirectoryProps {
    pendingTeachers: User[];
    activeTeachers: User[];
    filteredTeachers: User[];
    search: string;
    onSearchChange: (val: string) => void;
    onApprove: (id: string) => void;
    onReject: (id: string) => void;
    courses: Course[];
    students: Student[];
}

const TeacherRowItem: React.FC<{ teacher: User, courses: Course[], students: Student[] }> = ({ teacher, courses, students }) => {
    // Calculate Teacher Workload Stats
    const teacherCourses = courses.filter((c: Course) => c.teacherName === teacher.name);
    const teacherStudents = students.filter((s: Student) => s.grade === teacher.grade);
    const teacherAvgMastery = teacherStudents.length > 0
        ? Math.round(teacherStudents.reduce((acc: number, s: Student) => acc + s.masteryScore, 0) / teacherStudents.length)
        : 0;

    return (
        <div className="p-3.5 rounded-xl border border-gray-100 dark:border-white/5 bg-white dark:bg-[#1E293B] hover:shadow-md cursor-pointer transition-all duration-300 group">
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-3.5">
                    <div className="w-10 h-10 rounded-xl bg-gray-100 dark:bg-white/10 text-slate-500 dark:text-slate-300 flex items-center justify-center font-bold text-base group-hover:bg-indigo-50 dark:group-hover:bg-indigo-500/20 group-hover:text-indigo-600 transition-colors">
                        {teacher.name.charAt(0)}
                    </div>
                    <div>
                        <div className="font-bold text-slate-900 dark:text-white text-sm">{teacher.name}</div>
                        <div className="text-xs text-slate-500 font-medium flex items-center gap-1.5 mt-0.5">
                            <span className="bg-gray-100 dark:bg-white/10 px-1.5 py-0.5 rounded text-[10px] uppercase tracking-wide">{teacher.subject || 'General'}</span>
                            <span>• Grade {teacher.grade || 'N/A'}</span>
                        </div>
                    </div>
                </div>
                
                <div className="flex items-center gap-4">
                    <div className="hidden sm:block text-right">
                        <div className="text-[9px] font-black text-slate-400 uppercase tracking-wider">Avg Mastery</div>
                        <div className={`text-sm font-bold ${teacherAvgMastery > 70 ? 'text-green-600' : 'text-orange-600'}`}>{teacherAvgMastery}%</div>
                    </div>
                    <div className="p-2 text-slate-300 group-hover:text-indigo-500 transition-colors"><Icons.CaretRight /></div>
                </div>
            </div>
        </div>
    );
};

export const StaffDirectory = ({ 
    pendingTeachers, activeTeachers, filteredTeachers, 
    search, onSearchChange, onApprove, onReject,
    courses, students 
}: StaffDirectoryProps) => {

    return (
        <div id="staff-directory" className="bg-white dark:bg-keza-dark-surface rounded-3xl border border-gray-200 dark:border-white/5 shadow-soft overflow-hidden flex flex-col h-[560px]">
            <div className="p-5 border-b border-gray-100 dark:border-white/5 flex flex-col gap-3 bg-slate-50/50 dark:bg-black/20 flex-shrink-0">
                <div className="flex justify-between items-center w-full">
                    <h3 className="font-bold text-slate-900 dark:text-white text-lg flex items-center gap-2">
                        <Icons.UserGear /> Staff Directory
                    </h3>
                    <div className="flex items-center gap-1 bg-white dark:bg-black/20 border border-gray-200 dark:border-white/10 rounded-xl p-1">
                        <span className="text-[10px] font-bold px-3 py-1.5 rounded-lg bg-slate-900 text-white dark:bg-white dark:text-black">All</span>
                        <span className="text-[10px] font-bold px-3 py-1.5 rounded-lg text-slate-400 hover:text-slate-900 cursor-pointer transition-colors">Math</span>
                    </div>
                </div>
                
                <div className="relative w-full">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                        <Icons.MagnifyingGlass className="text-lg" />
                    </div>
                    <input 
                        type="text" 
                        value={search}
                        onChange={(e) => onSearchChange(e.target.value)}
                        className="w-full pl-10 pr-4 py-2.5 border border-gray-200 dark:border-white/10 rounded-xl text-sm font-medium focus:ring-2 focus:ring-indigo-500/20 outline-none bg-white dark:bg-black/20 dark:text-white placeholder-slate-400"
                        placeholder="Search teachers by name or subject..."
                    />
                </div>
            </div>

            <div className="flex-1 overflow-y-auto bg-slate-50/30 dark:bg-transparent custom-scrollbar p-3.5 space-y-3.5">
                {/* Pending Requests Section */}
                {pendingTeachers.length > 0 && (
                    <div className="bg-orange-50 dark:bg-orange-900/10 rounded-xl border border-orange-100 dark:border-orange-500/20 p-3.5">
                        <h4 className="text-xs font-black text-orange-600 dark:text-orange-400 uppercase tracking-widest mb-3 px-2 flex items-center gap-2">
                            <Icons.Warning /> Pending Approval ({pendingTeachers.length})
                        </h4>
                        <div className="space-y-3">
                            {pendingTeachers.map(teacher => (
                                <div key={teacher.id} className="bg-white dark:bg-[#1E293B] p-3.5 rounded-xl border border-orange-100 dark:border-orange-500/20 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-3.5">
                                    <div className="flex items-center gap-3">
                                        <div className="w-10 h-10 rounded-full bg-orange-100 text-orange-600 flex items-center justify-center font-bold">{teacher.name.charAt(0)}</div>
                                        <div>
                                            <div className="font-bold text-slate-900 dark:text-white">{teacher.name}</div>
                                            <div className="text-xs text-slate-500">{teacher.subject} • Grade {teacher.grade}</div>
                                        </div>
                                    </div>
                                    <div className="flex gap-2 w-full sm:w-auto">
                                        <button onClick={() => onReject(teacher.id)} className="flex-1 sm:flex-none px-4 py-2 text-xs font-bold text-red-600 bg-red-50 hover:bg-red-100 rounded-xl transition-colors">Reject</button>
                                        <button onClick={() => onApprove(teacher.id)} className="flex-1 sm:flex-none px-4 py-2 text-xs font-bold text-white bg-slate-900 dark:bg-white dark:text-black hover:opacity-90 rounded-xl shadow-md transition-all">Approve</button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {/* Active Teachers List */}
                {filteredTeachers.length > 0 ? (
                    <div className="space-y-2">
                        {filteredTeachers.map((teacher) => (
                            <TeacherRowItem 
                                key={teacher.id} 
                                teacher={teacher} 
                                courses={courses} 
                                students={students} 
                            />
                        ))}
                    </div>
                ) : (
                    <div className="flex flex-col items-center justify-center py-20 text-slate-400">
                        <Icons.UserGear className="text-4xl mb-2 opacity-20" />
                        <p className="text-sm font-medium italic">No teachers found matching your search.</p>
                    </div>
                )}
            </div>
        </div>
    );
};
