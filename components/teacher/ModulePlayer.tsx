
import React, { useState, useEffect } from 'react';
import { Icons } from '../common/Icons';
import { Module, Course, ModuleItem } from '../../types';
import { useStore } from '../../services/store';
import { Badge } from '../common/DesignSystem';
import { motion } from 'framer-motion';

// Specialized Logic Imports (Shared with Student)
import { YouTubePlayer } from '../student/player/YouTubePlayer';
import { AILessonView } from '../student/player/AILessonView';
import { AssessmentView } from '../student/player/AssessmentView';
import { IntuitionLabView } from '../student/IntuitionLabView';
import { GraphingTutor } from '../student/GraphingTutor';
import { RichTextRenderer } from '../common/Renderers';

/**
 * Teacher Module Player (v2.0)
 * Redesigned to remove "glitches" by reusing the exact sub-components 
 * that students see. This ensures what the teacher builds is what the student receives.
 */
export const ModulePlayer = ({ module, course, onBack }: { module: Module, course: Course, onBack: () => void }) => {
    const { isOffline } = useStore();
    // Safe access to items
    const items = module.items || [];
    const [selectedItem, setSelectedItem] = useState<ModuleItem | null>(items.length > 0 ? items[0] : null);

    // Dynamic Logic Routing
    if (selectedItem?.type === 'intuition_lab') {
        return <IntuitionLabView onBack={() => setSelectedItem(null)} topic={selectedItem.title} />;
    }

    if (selectedItem?.type === 'ai_lesson') {
        // Safe Parse to check for specialized subjects
        let parsed: any = {};
        try {
            parsed = JSON.parse(selectedItem.content || '{}');
        } catch (e) {}

        if (parsed.subject === 'graphing-lab') {
            return <GraphingTutor data={parsed} onBack={onBack} />;
        }

        return <AILessonView data={selectedItem.content || '{}'} onBack={onBack} />;
    }
    
    if (selectedItem?.type === 'quiz' || selectedItem?.type === 'past_paper') {
        return <AssessmentView item={selectedItem} course={course} onBack={() => setSelectedItem(null)} />;
    }

    return (
        <div className="h-full w-full bg-[#050B18] flex flex-col font-sans overflow-hidden">
            {/* HUD Header */}
            <div className="bg-[#0B1120] text-white px-6 py-4 flex items-center justify-between shadow-xl shrink-0 z-30 border-b border-white/5">
                <div className="flex items-center gap-6">
                    <button onClick={onBack} className="p-2.5 bg-white/5 hover:bg-white/10 rounded-xl transition-all hover:scale-105 border border-white/10"><Icons.ArrowLeft /></button>
                    <div>
                        <h2 className="text-xl font-display font-black uppercase tracking-tight leading-none">{module.title}</h2>
                        <div className="flex items-center gap-3 mt-2 text-[10px] text-gray-400 font-bold uppercase tracking-[0.3em]">
                            <span className="text-indigo-400">Preview Engine</span>
                            <Icons.CaretRight className="text-[8px] opacity-30" />
                            <span className="text-white truncate">{selectedItem?.title || 'Sequence Entry'}</span>
                        </div>
                    </div>
                </div>
                <div className="flex items-center gap-4">
                    <Badge color="primary" className="bg-indigo-600/20 text-indigo-400 border-indigo-500/30 px-3 py-1 font-black tracking-wide">Builder Review</Badge>
                </div>
            </div>

            <div className="flex-1 flex flex-col lg:flex-row overflow-hidden relative">
                {/* Stage Canvas */}
                <div className="flex-1 bg-[#020617] flex items-center justify-center overflow-y-auto relative order-1">
                    <div className="absolute inset-0 bg-mesh-dark opacity-20 pointer-events-none"></div>
                    {selectedItem ? (
                        <div key={selectedItem.id} className="w-full h-full flex flex-col items-center justify-center animate-in fade-in duration-700 zoom-in-95">
                            {selectedItem.type === 'video' && (
                                <div className="w-full h-full relative">
                                    <YouTubePlayer url={selectedItem.content || ''} title={selectedItem.title} />
                                </div>
                            )}
                            
                            {selectedItem.type === 'file' && (
                                <div className="bg-[#0F172A] p-10 rounded-3xl text-center shadow-xl border border-white/5 max-w-xl mx-6 relative overflow-hidden group">
                                    <div className="absolute top-0 right-0 p-8 opacity-5 group-hover:rotate-12 transition-transform duration-1000"><Icons.FilePdf className="text-7xl" /></div>
                                    <div className="w-20 h-20 bg-red-600 text-white rounded-2xl flex items-center justify-center mb-7 mx-auto shadow-glow">
                                        <Icons.FilePdf className="text-4xl" />
                                    </div>
                                    <h3 className="text-3xl font-display font-black text-white mb-4 leading-tight tracking-tight">{selectedItem.title}</h3>
                                    <p className="text-gray-400 mb-8 text-sm font-medium leading-relaxed tracking-normal">Document resources are formatted for the integrated PDF viewer. Ensure your source URL is accessible.</p>
                                    <button onClick={() => window.open(selectedItem.content, '_blank')} className="w-full py-3.5 bg-white text-black rounded-xl font-black text-xs uppercase tracking-wide shadow-xl hover:bg-gray-100 transition-all active:scale-95 flex items-center justify-center gap-3">
                                        <Icons.Download /> Verify Link Integrity
                                    </button>
                                </div>
                            )}

                             {selectedItem.type === 'note' && (
                                <div className="h-full w-full bg-[#FAF9F6] overflow-y-auto p-6 md:p-10 custom-scrollbar overscroll-contain">
                                    <div className="max-w-3xl mx-auto bg-white p-8 md:p-12 rounded-3xl shadow-[0_24px_64px_rgba(0,0,0,0.1)] relative border border-gray-100 paper-texture">
                                        <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-indigo-500 to-purple-600 rounded-t-3xl"></div>
                                        <div className="flex items-center gap-3 mb-8 text-indigo-600">
                                            <Icons.Scroll className="text-2xl" />
                                            <span className="text-xs font-black uppercase tracking-[0.2em]">Draft Verification</span>
                                        </div>
                                        <h3 className="text-3xl md:text-4xl font-display font-black text-gray-900 mb-10 tracking-tight leading-tight drop-shadow-sm">{selectedItem.title}</h3>
                                        <div className="prose prose-lg prose-indigo max-w-none font-serif text-gray-700 leading-relaxed">
                                            <RichTextRenderer content={selectedItem.content || ''} />
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>
                    ) : (
                        <div className="text-gray-700 font-display font-black uppercase tracking-[0.5em] animate-pulse">Initializing Protocol...</div>
                    )}
                </div>

                {/* Navigation Sidebar */}
                <div className="w-full lg:w-[320px] h-[40vh] lg:h-auto bg-[#0B1120] border-t lg:border-t-0 lg:border-l border-white/5 flex flex-col order-2 z-20 shrink-0 shadow-xl">
                    <div className="p-5 bg-[#0F172A] border-b border-white/5 shrink-0 flex items-center justify-between">
                        <div className="flex flex-col gap-1">
                            <span className="text-[10px] font-black text-indigo-400 uppercase tracking-[0.3em]">Sequence Context</span>
                            <span className="text-sm font-black text-white uppercase tracking-widest">Logic Nodes</span>
                        </div>
                        <span className="bg-white/5 border border-white/10 px-3 py-1 rounded-xl text-[10px] font-black text-gray-400 uppercase tracking-widest">{items.length} Units</span>
                    </div>
                    <div className="flex-1 overflow-y-auto custom-scrollbar p-4 space-y-2.5">
                        {items.map((item) => (
                            <button 
                                key={item.id} 
                                onClick={() => setSelectedItem(item)} 
                                className={`w-full text-left p-4 rounded-2xl transition-all flex items-start gap-4 group relative overflow-hidden ${selectedItem?.id === item.id 
                                    ? 'bg-indigo-600 text-white shadow-[0_20px_40px_rgba(79,70,229,0.3)]' 
                                    : 'bg-transparent text-gray-400 hover:bg-white/5'}`}
                            >
                                <div className={`mt-1 flex-shrink-0 text-xl transition-all duration-500 group-hover:scale-110 ${selectedItem?.id === item.id ? 'text-white' : 'text-gray-600 group-hover:text-indigo-500'}`}>
                                    {item.type === 'video' ? <Icons.PlayFilled /> : (item.type === 'quiz' || item.type === 'past_paper') ? <Icons.Exam /> : item.type === 'ai_lesson' ? <Icons.MagicWand /> : item.type === 'intuition_lab' ? <Icons.Sparkle /> : <Icons.FileText />}
                                </div>
                                <div className="min-w-0 pr-4">
                                    <h4 className={`text-[13px] font-black leading-tight mb-2 truncate uppercase tracking-tight ${selectedItem?.id === item.id ? 'text-white' : 'text-gray-300 group-hover:text-white'}`}>{item.title}</h4>
                                    <p className={`text-[9px] font-black uppercase tracking-[0.2em] ${selectedItem?.id === item.id ? 'text-indigo-100' : 'text-gray-500'}`}>{item.type.replace('_', ' ')}</p>
                                </div>
                                {selectedItem?.id === item.id && (
                                    <motion.div layoutId="active-indicator-teacher" className="absolute right-4 top-1/2 -translate-y-1/2 w-1.5 h-7 bg-white rounded-full shadow-glow" />
                                )}
                            </button>
                        ))}
                    </div>
                    <div className="p-4 bg-[#050B18] border-t border-white/5">
                        <div className="flex items-center gap-3 text-[9px] font-black text-gray-500 uppercase tracking-widest justify-center">
                            <div className="w-1.5 h-1.5 rounded-full bg-indigo-500 shadow-glow"></div> Visual Simulation Pipeline Active
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};
