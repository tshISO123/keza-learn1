
import React, { useMemo } from 'react';
import { Icons } from '../../common/Icons';
import { Student } from '../../../types';
import { Typography, Card } from '../../common/DesignSystem';
import { motion } from 'framer-motion';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, AreaChart, Area } from 'recharts';

export const SchoolAnalytics = ({ students }: { students: Student[] }) => {
    // Reliability Calculation
    const safeStudents = students || [];
    const totalStudents = safeStudents.length || 1;
    const syncedCount = safeStudents.filter(s => s.sync?.status === 'synced').length;
    const pendingCount = safeStudents.filter(s => s.sync?.status === 'pending').length;
    
    const reliabilityIndex = Math.round((syncedCount / totalStudents) * 100);
    const dataFreshness = reliabilityIndex > 90 ? 'Authoritative' : reliabilityIndex > 60 ? 'Tentative' : 'Speculative';

    // Chart Data Preparation
    const gradePerformance = useMemo(() => {
        const grades = ['8', '9', '10', '11', '12'];
        return grades.map(g => {
            const gradeStudents = safeStudents.filter(s => s.grade === g);
            const avg = gradeStudents.length ? gradeStudents.reduce((acc, s) => acc + s.masteryScore, 0) / gradeStudents.length : 0;
            return {
                grade: `Gr ${g}`,
                mastery: Math.round(avg),
                students: gradeStudents.length
            };
        });
    }, [safeStudents]);

    // Mock Activity Trend (In a real app, this would come from an analytics endpoint)
    const activityData = [
        { day: 'Mon', value: 45 },
        { day: 'Tue', value: 52 },
        { day: 'Wed', value: 38 },
        { day: 'Thu', value: 65 },
        { day: 'Fri', value: 58 },
        { day: 'Sat', value: 20 },
        { day: 'Sun', value: 25 },
    ];

    const CustomTooltip = ({ active, payload, label }: any) => {
        if (active && payload && payload.length) {
            return (
                <div className="bg-white dark:bg-[#1E293B] p-3 rounded-xl shadow-xl border border-gray-100 dark:border-white/10 text-xs">
                    <p className="font-black text-gray-900 dark:text-white mb-1">{label}</p>
                    <p className="font-medium text-indigo-500">
                        {payload[0].name === 'mastery' ? 'Avg Mastery: ' : 'Active Users: '}
                        <span className="font-bold">{payload[0].value}%</span>
                    </p>
                </div>
            );
        }
        return null;
    };

    return (
        <div className="space-y-6 animate-enter">
            {/* Reliability HUD */}
            <div className="bg-white dark:bg-[#0F172A] p-6 rounded-3xl border border-gray-100 dark:border-white/5 shadow-soft flex flex-col md:flex-row items-center justify-between gap-6 relative overflow-hidden group">
                <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-500/5 rounded-full blur-3xl -mr-20 -mt-20 group-hover:bg-indigo-500/10 transition-colors"></div>
                
                <div className="flex items-center gap-6 relative z-10">
                    <div className="w-16 h-16 rounded-2xl bg-indigo-50 dark:bg-indigo-500/10 flex items-center justify-center text-indigo-600 border border-indigo-100 dark:border-indigo-500/20 shadow-inner">
                        <Icons.Shield className="text-3xl" />
                    </div>
                    <div>
                        <h4 className="text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] mb-2">School Integrity Index</h4>
                        <div className="flex items-center gap-4">
                            <span className="text-4xl font-display font-black text-gray-900 dark:text-white leading-none tracking-tight">{reliabilityIndex}%</span>
                            <div className="flex flex-col">
                                <span className={`px-2 py-0.5 rounded-lg text-[9px] font-black uppercase tracking-widest ${
                                    dataFreshness === 'Authoritative' ? 'bg-green-100 text-green-700' : 
                                    dataFreshness === 'Tentative' ? 'bg-amber-100 text-amber-700' : 'bg-red-100 text-red-700'
                                }`}>
                                    {dataFreshness} Data
                                </span>
                                <span className="text-[8px] font-bold text-gray-400 mt-1 uppercase">Cloud Sync Health</span>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="flex gap-8 relative z-10 border-t md:border-t-0 md:border-l border-gray-100 dark:border-white/5 pt-5 md:pt-0 md:pl-8 w-full md:w-auto">
                    <div className="flex-1 md:flex-none">
                        <p className="text-[9px] font-black text-gray-400 uppercase tracking-widest mb-1">Synced Nodes</p>
                        <p className="text-lg font-black text-gray-900 dark:text-white">{syncedCount}</p>
                    </div>
                    <div className="flex-1 md:flex-none">
                        <p className="text-[9px] font-black text-gray-400 uppercase tracking-widest mb-1">Local Buffers</p>
                        <p className="text-lg font-black text-amber-600">{pendingCount}</p>
                    </div>
                    <div className="flex-1 md:flex-none">
                        <p className="text-[9px] font-black text-gray-400 uppercase tracking-widest mb-1">Total Roster</p>
                        <p className="text-lg font-black text-gray-900 dark:text-white">{safeStudents.length}</p>
                    </div>
                </div>
            </div>

            {/* Analytics Visuals */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Grade Performance */}
                <Card className="p-5 md:p-6 flex flex-col h-[360px]">
                    <div className="flex justify-between items-center mb-6">
                        <div>
                            <h3 className="font-bold text-lg text-gray-900 dark:text-white flex items-center gap-2">
                                <Icons.ChartBar className="text-indigo-500" /> Academic Performance
                            </h3>
                            <p className="text-[10px] text-gray-400 uppercase tracking-widest font-bold mt-1">Average Mastery by Grade Level</p>
                        </div>
                        <div className="bg-indigo-50 dark:bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 p-2 rounded-xl">
                            <Icons.TrendUp />
                        </div>
                    </div>
                    <div className="flex-1 w-full min-h-0">
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={gradePerformance} barSize={32}>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" opacity={0.5} />
                                <XAxis 
                                    dataKey="grade" 
                                    axisLine={false} 
                                    tickLine={false} 
                                    tick={{ fill: '#94A3B8', fontSize: 10, fontWeight: 700 }} 
                                    dy={10}
                                />
                                <YAxis 
                                    axisLine={false} 
                                    tickLine={false} 
                                    tick={{ fill: '#94A3B8', fontSize: 10, fontWeight: 700 }} 
                                    domain={[0, 100]}
                                />
                                <Tooltip content={<CustomTooltip />} cursor={{ fill: 'transparent' }} />
                                <Bar 
                                    dataKey="mastery" 
                                    fill="#6366F1" 
                                    radius={[8, 8, 0, 0]}
                                />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </Card>

                {/* Activity Volume */}
                <Card className="p-5 md:p-6 flex flex-col h-[360px]">
                    <div className="flex justify-between items-center mb-6">
                        <div>
                            <h3 className="font-bold text-lg text-gray-900 dark:text-white flex items-center gap-2">
                                <Icons.WifiHigh className="text-emerald-500" /> Platform Traffic
                            </h3>
                            <p className="text-[10px] text-gray-400 uppercase tracking-widest font-bold mt-1">Active Sessions (Last 7 Days)</p>
                        </div>
                        <div className="bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 p-2 rounded-xl">
                            <Icons.UsersThree />
                        </div>
                    </div>
                    <div className="flex-1 w-full min-h-0">
                        <ResponsiveContainer width="100%" height="100%">
                            <AreaChart data={activityData}>
                                <defs>
                                    <linearGradient id="colorActivity" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="#10B981" stopOpacity={0.2}/>
                                        <stop offset="95%" stopColor="#10B981" stopOpacity={0}/>
                                    </linearGradient>
                                </defs>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" opacity={0.5} />
                                <XAxis 
                                    dataKey="day" 
                                    axisLine={false} 
                                    tickLine={false} 
                                    tick={{ fill: '#94A3B8', fontSize: 10, fontWeight: 700 }} 
                                    dy={10}
                                />
                                <YAxis hide />
                                <Tooltip content={<CustomTooltip />} />
                                <Area 
                                    type="monotone" 
                                    dataKey="value" 
                                    stroke="#10B981" 
                                    strokeWidth={3}
                                    fillOpacity={1} 
                                    fill="url(#colorActivity)" 
                                />
                            </AreaChart>
                        </ResponsiveContainer>
                    </div>
                </Card>
            </div>
        </div>
    );
};
