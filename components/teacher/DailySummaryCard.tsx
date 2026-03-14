import React from 'react';
import { Icons } from '../common/Icons';

interface DailySummaryCardProps {
    summary: {
        dateKey: string;
        createdAt?: string;
        updatedAt?: string;
        stats: {
            studentCount: number;
            activeStudents: number;
            averageMastery: number;
            atRiskCount: number;
        };
        summary: {
            text: string;
            highlights: string[];
            risks: string[];
            nextSteps: string[];
        };
    } | null;
    isLoading: boolean;
    onRefresh?: () => void;
}

export const DailySummaryCard = ({ summary, isLoading, onRefresh }: DailySummaryCardProps) => {
    const highlights = summary?.summary?.highlights || [];
    const risks = summary?.summary?.risks || [];
    const nextSteps = summary?.summary?.nextSteps || [];
    const persistedAt = summary?.updatedAt || summary?.createdAt;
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

    return (
        <div className="bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-white/10 rounded-[28px] p-6 shadow-soft">
            <div className="flex items-start justify-between gap-4">
                <div>
                    <div className="flex items-center gap-3">
                        <div className="p-3 rounded-2xl bg-emerald-100 dark:bg-emerald-500/20 text-emerald-600 dark:text-emerald-300">
                            <Icons.ChartBar className="text-xl" />
                        </div>
                        <div>
                            <p className="text-xs font-black uppercase tracking-[0.2em] text-slate-400">Daily Summary</p>
                            <h3 className="text-xl font-black text-slate-900 dark:text-white">
                                {summary?.dateKey || 'Awaiting analysis'}
                            </h3>
                            {persistedAt && (
                                <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400 mt-1">
                                    Stored {new Date(persistedAt).toLocaleString()}
                                </p>
                            )}
                            {freshnessLabel && (
                                <span className="inline-flex mt-2 px-2 py-1 rounded-full text-[9px] font-black uppercase tracking-widest bg-emerald-100 text-emerald-700">
                                    Updated {freshnessLabel}
                                </span>
                            )}
                        </div>
                    </div>
                    <p className="text-sm text-slate-500 dark:text-slate-400 mt-3 max-w-2xl">
                        {summary?.summary?.text || 'Daily insights will appear after the nightly assessment.'}
                    </p>
                </div>

                {onRefresh && (
                    <button
                        onClick={onRefresh}
                        disabled={isLoading}
                        className="px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-widest bg-slate-900 text-white dark:bg-white dark:text-black hover:opacity-90 disabled:opacity-50"
                    >
                        {isLoading ? 'Refreshing...' : 'Refresh'}
                    </button>
                )}
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6">
                <div className="rounded-2xl bg-slate-50 dark:bg-white/5 p-4">
                    <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Learners</p>
                    <p className="text-lg font-black text-slate-900 dark:text-white">{summary?.stats?.studentCount ?? 0}</p>
                </div>
                <div className="rounded-2xl bg-slate-50 dark:bg-white/5 p-4">
                    <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Active</p>
                    <p className="text-lg font-black text-slate-900 dark:text-white">{summary?.stats?.activeStudents ?? 0}</p>
                </div>
                <div className="rounded-2xl bg-slate-50 dark:bg-white/5 p-4">
                    <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Avg Mastery</p>
                    <p className="text-lg font-black text-slate-900 dark:text-white">{summary?.stats?.averageMastery ?? 0}%</p>
                </div>
                <div className="rounded-2xl bg-slate-50 dark:bg-white/5 p-4">
                    <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">At Risk</p>
                    <p className="text-lg font-black text-rose-500">{summary?.stats?.atRiskCount ?? 0}</p>
                </div>
            </div>

            <div className="grid md:grid-cols-3 gap-6 mt-6">
                <div>
                    <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2">Highlights</p>
                    {highlights.length > 0 ? (
                        <ul className="space-y-2 text-sm text-slate-700 dark:text-slate-300">
                            {highlights.map((item, index) => (
                                <li key={`highlight-${index}`} className="flex items-start gap-2">
                                    <span className="mt-1 h-1.5 w-1.5 rounded-full bg-emerald-400"></span>
                                    {item}
                                </li>
                            ))}
                        </ul>
                    ) : (
                        <p className="text-sm text-slate-400">No highlights yet.</p>
                    )}
                </div>
                <div>
                    <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2">Risks</p>
                    {risks.length > 0 ? (
                        <ul className="space-y-2 text-sm text-slate-700 dark:text-slate-300">
                            {risks.map((item, index) => (
                                <li key={`risk-${index}`} className="flex items-start gap-2">
                                    <span className="mt-1 h-1.5 w-1.5 rounded-full bg-rose-400"></span>
                                    {item}
                                </li>
                            ))}
                        </ul>
                    ) : (
                        <p className="text-sm text-slate-400">No risks flagged.</p>
                    )}
                </div>
                <div>
                    <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2">Next Steps</p>
                    {nextSteps.length > 0 ? (
                        <ul className="space-y-2 text-sm text-slate-700 dark:text-slate-300">
                            {nextSteps.map((item, index) => (
                                <li key={`next-${index}`} className="flex items-start gap-2">
                                    <span className="mt-1 h-1.5 w-1.5 rounded-full bg-indigo-400"></span>
                                    {item}
                                </li>
                            ))}
                        </ul>
                    ) : (
                        <p className="text-sm text-slate-400">No next steps suggested.</p>
                    )}
                </div>
            </div>
        </div>
    );
};
