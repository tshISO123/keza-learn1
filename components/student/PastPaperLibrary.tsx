
import React, { useState, useMemo } from 'react';
import { useStore } from '../../services/store';
import { Icons } from '../common/Icons';
import { PastPaper } from '../../types';
import { motion, AnimatePresence } from 'framer-motion';

export const PastPaperLibrary = ({ onBack }: { onBack: () => void }) => {
    const { pastPapers, currentUser } = useStore();
    const [selectedSubject, setSelectedSubject] = useState('All');
    const [selectedYear, setSelectedYear] = useState('All');
    const [viewingPaper, setViewingPaper] = useState<PastPaper | null>(null);

    // Safe access to pastPapers
    const safePapers = pastPapers || [];

    const subjects = useMemo(() => Array.from(new Set(safePapers.map(p => p.subject))) as string[], [safePapers]);
    const years = useMemo(() => Array.from(new Set(safePapers.map(p => p.year))).sort((a,b) => Number(b) - Number(a)) as number[], [safePapers]);

    const filteredPapers = safePapers.filter(p => {
        const subjectMatch = selectedSubject === 'All' || p.subject === selectedSubject;
        const yearMatch = selectedYear === 'All' || p.year.toString() === selectedYear;
        // Optionally filter by user grade:
        const gradeMatch = currentUser?.grade ? p.grade === currentUser.grade : true;
        return subjectMatch && yearMatch && gradeMatch;
    });

    return (
        <div className="fixed inset-0 z-50 bg-[#F8FAFC] dark:bg-[#020617] flex flex-col font-sans animate-in fade-in duration-300">
            {/* Header */}
            <div className="bg-white dark:bg-[#0B1120] border-b border-gray-200 dark:border-white/5 p-6 flex justify-between items-center shadow-sm z-10">
                <div className="flex items-center gap-4">
                    <button onClick={onBack} className="p-2 hover:bg-gray-100 dark:hover:bg-white/5 rounded-full transition-colors">
                        <Icons.ArrowLeft />
                    </button>
                    <div>
                        <h1 className="text-xl font-display font-black text-slate-900 dark:text-white uppercase tracking-tight">Exam Bank</h1>
                        <p className="text-xs text-slate-500 font-bold uppercase tracking-widest">Past Papers & Memos</p>
                    </div>
                </div>
                <div className="hidden md:flex gap-3">
                    <select 
                        value={selectedSubject} 
                        onChange={(e) => setSelectedSubject(e.target.value)}
                        className="bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-xl px-4 py-2 text-sm font-bold outline-none focus:border-indigo-500 dark:text-white"
                    >
                        <option value="All">All Subjects</option>
                        {subjects.map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                    <select 
                        value={selectedYear} 
                        onChange={(e) => setSelectedYear(e.target.value)}
                        className="bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-xl px-4 py-2 text-sm font-bold outline-none focus:border-indigo-500 dark:text-white"
                    >
                        <option value="All">All Years</option>
                        {years.map(y => <option key={y} value={y}>{y}</option>)}
                    </select>
                </div>
            </div>

            {/* Mobile Filters */}
            <div className="md:hidden flex gap-2 p-4 overflow-x-auto no-scrollbar bg-white dark:bg-[#0B1120] border-b border-gray-200 dark:border-white/5">
                <button 
                    onClick={() => setSelectedSubject(selectedSubject === 'All' ? subjects[0] || 'All' : 'All')}
                    className={`px-4 py-2 rounded-full text-xs font-bold whitespace-nowrap transition-colors ${selectedSubject === 'All' ? 'bg-gray-100 text-gray-500' : 'bg-indigo-600 text-white'}`}
                >
                    {selectedSubject === 'All' ? 'Filter Subject' : selectedSubject}
                </button>
                <button 
                    onClick={() => setSelectedYear(selectedYear === 'All' ? years[0]?.toString() || 'All' : 'All')}
                    className={`px-4 py-2 rounded-full text-xs font-bold whitespace-nowrap transition-colors ${selectedYear === 'All' ? 'bg-gray-100 text-gray-500' : 'bg-indigo-600 text-white'}`}
                >
                    {selectedYear === 'All' ? 'Filter Year' : selectedYear}
                </button>
            </div>

            {/* Grid */}
            <div className="flex-1 overflow-y-auto p-4 md:p-8 custom-scrollbar">
                <div className="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {filteredPapers.length === 0 ? (
                        <div className="col-span-full flex flex-col items-center justify-center py-20 text-gray-400">
                            <Icons.FileText className="text-6xl mb-4 opacity-20" />
                            <p className="text-sm font-bold">No papers found for these filters.</p>
                        </div>
                    ) : (
                        filteredPapers.map((paper, idx) => (
                            <motion.div 
                                key={paper.id}
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: idx * 0.05 }}
                                className="bg-white dark:bg-[#1E293B] rounded-[24px] border border-gray-100 dark:border-white/5 p-6 shadow-soft hover:shadow-xl transition-all group relative overflow-hidden flex flex-col"
                            >
                                <div className={`absolute top-0 left-0 w-1.5 h-full ${paper.type === 'memo' ? 'bg-green-500' : 'bg-blue-500'}`}></div>
                                
                                <div className="flex justify-between items-start mb-4 pl-3">
                                    <div>
                                        <span className={`text-[9px] font-black uppercase tracking-widest px-2 py-1 rounded-md ${paper.type === 'memo' ? 'bg-green-100 text-green-700' : 'bg-blue-100 text-blue-700'}`}>
                                            {paper.type === 'memo' ? 'Memorandum' : 'Question Paper'}
                                        </span>
                                        <h3 className="text-lg font-bold text-slate-900 dark:text-white mt-2 leading-tight">{paper.title}</h3>
                                        <p className="text-xs text-slate-500 font-medium mt-1">{paper.subject} • Grade {paper.grade}</p>
                                    </div>
                                    <div className="text-center bg-gray-50 dark:bg-white/5 p-2 rounded-xl border border-gray-100 dark:border-white/5">
                                        <span className="block text-xl font-black text-slate-900 dark:text-white">{paper.year}</span>
                                        <span className="text-[9px] font-bold text-slate-400 uppercase">Term {paper.term}</span>
                                    </div>
                                </div>

                                <div className="pl-3 mt-auto pt-6 border-t border-gray-100 dark:border-white/5 flex justify-between items-center">
                                    <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">{paper.size || 'PDF'}</span>
                                    <div className="flex gap-2">
                                        <button 
                                            onClick={() => setViewingPaper(paper)}
                                            className="px-3 py-2 bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-300 rounded-lg text-xs font-bold uppercase tracking-wide hover:bg-indigo-100 dark:hover:bg-indigo-900/50 flex items-center gap-2"
                                        >
                                            <Icons.Eye className="text-xs" /> View
                                        </button>
                                        <button 
                                            onClick={() => window.open(paper.url, '_blank')}
                                            className="px-3 py-2 bg-slate-900 dark:bg-white text-white dark:text-black rounded-lg text-xs font-bold uppercase tracking-wide hover:opacity-90 flex items-center gap-2"
                                        >
                                            <Icons.Download className="text-xs" /> Save
                                        </button>
                                    </div>
                                </div>
                            </motion.div>
                        ))
                    )}
                </div>
            </div>

            {/* DOCUMENT VIEWER OVERLAY */}
            <AnimatePresence>
                {viewingPaper && (
                    <motion.div 
                        initial={{ opacity: 0, y: 50 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 50 }}
                        className="fixed inset-0 z-[60] bg-slate-900 flex flex-col"
                    >
                        <div className="h-16 bg-[#0B1120] border-b border-white/10 flex items-center justify-between px-6 shadow-2xl shrink-0">
                            <div className="flex items-center gap-4">
                                <button onClick={() => setViewingPaper(null)} className="p-2 hover:bg-white/10 rounded-full text-white/70 hover:text-white transition-colors">
                                    <Icons.X />
                                </button>
                                <div>
                                    <h2 className="text-sm font-bold text-white leading-tight">{viewingPaper.title}</h2>
                                    <p className="text-[10px] text-indigo-400 font-bold uppercase tracking-widest">{viewingPaper.subject} • {viewingPaper.year}</p>
                                </div>
                            </div>
                            <button 
                                onClick={() => window.open(viewingPaper.url, '_blank')}
                                className="flex items-center gap-2 px-4 py-2 bg-white text-black rounded-lg text-xs font-black uppercase tracking-wide hover:bg-indigo-50"
                            >
                                <Icons.Download className="text-sm" /> Download
                            </button>
                        </div>
                        <div className="flex-1 bg-[#1E293B] relative flex items-center justify-center">
                            {/* Loader behind iframe */}
                            <div className="absolute inset-0 flex items-center justify-center">
                                <div className="w-8 h-8 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
                            </div>
                            <iframe 
                                src={viewingPaper.url} 
                                className="w-full h-full relative z-10 border-none bg-white"
                                title={viewingPaper.title}
                            />
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
};
