import React, { useState } from 'react';
import { Icons } from '../../common/Icons';
import { RichTextRenderer } from '../../common/Renderers';
import { useStore, useStudentStore } from '../../../services/store';
import { motion, AnimatePresence } from 'framer-motion';
import DOMPurify from 'dompurify';
import { useTutorEngine } from '../../../hooks/useTutorEngine';
import { Viewport } from '../../tutor/board/Viewport';
import { BlockRenderer } from '../../tutor/TutorRenderers';

interface AILessonViewProps {
    data: string;
    onBack: () => void;
}

export const AILessonView = ({ data, onBack }: AILessonViewProps) => {
    const { currentUser } = useStore();
    const { commitSessionData } = useStudentStore();
    
    // Simple parsing, no memo overhead
    let lesson: any = {
        title: "Lesson",
        description: "Content",
        subject: "General",
        slides: [],
        isInteractive: false
    };

    try {
        const parsed = JSON.parse(data);
        lesson = {
            ...lesson,
            ...parsed,
            slides: Array.isArray(parsed.slides) ? parsed.slides : []
        };
    } catch (e) {
        // Fallback for raw text
        lesson.slides = [{ title: "Note", content: data, visualType: 'none' }];
    }

    const [currentSlideIndex, setCurrentSlideIndex] = useState(0);
    const [viewMode, setViewMode] = useState<'visual' | 'notes'>('visual');
    const [chatInput, setChatInput] = useState('');
    
    const slides = lesson.slides;
    const currentSlide = slides[currentSlideIndex] || {};
    const isInteractive = lesson.isInteractive;
    
    // Only initialize tutor engine if interactive
    const { messages, status, handleSendMessage, canvasState } = useTutorEngine(
        isInteractive ? { 
            subject: lesson.subject, 
            topic: lesson.title,
            grade: currentUser?.grade || '10'
        } : null,
        lesson.sessionId // Optional: Attach to specific session
    );

    const handleChatSubmit = () => {
        if (!chatInput.trim() || status !== 'idle') return;
        handleSendMessage(chatInput);
        setChatInput('');
    };

    const renderVisual = (slide: any) => {
        if (isInteractive) {
            return (
                <div className="w-full h-full p-4">
                    <Viewport 
                        payload={{ 
                            mode: (canvasState.mode !== 'none' ? canvasState.mode : 'scientific') as any, 
                            data: canvasState.data || canvasState, 
                            title: "Interactive Workspace", 
                            incremental: true,
                            theme: 'slate'
                        }} 
                        subject="Lesson"
                    />
                </div>
            );
        }

        if (slide.visualType === 'image' && slide.visualData) {
            return (
                <div className="w-full h-full flex items-center justify-center p-6">
                    <img src={slide.visualData} alt="Visual" className="max-w-full max-h-full object-contain rounded-xl shadow-lg" />
                </div>
            );
        }
        
        if (slide.visualType === 'svg' && slide.visualData) {
             return (
                <div className="w-full h-full flex items-center justify-center p-8">
                     <div dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(slide.visualData) }} className="w-full h-full [&>svg]:w-full [&>svg]:h-full" />
                </div>
             );
        }

        return (
            <div className="w-full h-full flex flex-col items-center justify-center bg-gray-50 dark:bg-white/5 text-gray-400">
                <Icons.FileImage className="text-4xl mb-2 opacity-50" />
                <span className="text-xs font-bold uppercase tracking-widest">No Visual Data</span>
            </div>
        );
    };

    return (
        <div className="flex flex-col h-full w-full bg-white dark:bg-[#020617]">
            {/* Toolbar */}
            <div className="shrink-0 p-4 border-b border-gray-200 dark:border-white/10 flex items-center justify-between bg-white dark:bg-[#0B1120]">
                <div className="flex items-center gap-4">
                    <div className="flex flex-col">
                        <h1 className="text-lg font-bold text-gray-900 dark:text-white leading-none">{lesson.title}</h1>
                        <span className="text-[10px] text-gray-500 uppercase tracking-widest mt-1">Slide {currentSlideIndex + 1} / {slides.length}</span>
                    </div>
                </div>
                <div className="flex bg-gray-100 dark:bg-white/5 p-1 rounded-lg">
                    <button onClick={() => setViewMode('visual')} className={`px-4 py-2 rounded-md text-xs font-bold transition-colors ${viewMode === 'visual' ? 'bg-white dark:bg-indigo-600 shadow-sm text-indigo-600 dark:text-white' : 'text-gray-500'}`}>Visuals</button>
                    <button onClick={() => setViewMode('notes')} className={`px-4 py-2 rounded-md text-xs font-bold transition-colors ${viewMode === 'notes' ? 'bg-white dark:bg-indigo-600 shadow-sm text-indigo-600 dark:text-white' : 'text-gray-500'}`}>Notes</button>
                </div>
            </div>

            {/* Content Body */}
            <div className="flex-1 overflow-hidden flex flex-col md:flex-row">
                {viewMode === 'visual' ? (
                    <div className="flex-1 bg-gray-100 dark:bg-black/20 relative">
                        {renderVisual(currentSlide)}
                    </div>
                ) : (
                    <div className="flex-1 overflow-y-auto p-8 md:p-12 custom-scrollbar bg-[#FAF9F6] dark:bg-[#020617]">
                        <div className="max-w-3xl mx-auto prose prose-lg dark:prose-invert font-serif">
                            <h3>{currentSlide.title}</h3>
                            <RichTextRenderer content={currentSlide.content || ''} />
                        </div>
                    </div>
                )}

                {/* Right/Bottom Interactive Panel (If Interactive) */}
                {isInteractive && viewMode === 'visual' && (
                     <div className="w-full md:w-96 bg-white dark:bg-[#0B1120] border-t md:border-t-0 md:border-l border-gray-200 dark:border-white/10 flex flex-col h-1/2 md:h-full">
                        <div className="flex-1 overflow-y-auto p-4 space-y-4">
                            {messages.map((msg, i) => (
                                <div key={i} className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}>
                                    <div className={`p-3 rounded-2xl text-sm max-w-[90%] ${msg.role === 'user' ? 'bg-indigo-600 text-white' : 'bg-gray-100 dark:bg-white/10 dark:text-gray-200'}`}>
                                        {msg.blocks.map((b, bi) => <BlockRenderer key={bi} block={b} onAction={(a, l) => handleSendMessage(l)} />)}
                                    </div>
                                </div>
                            ))}
                        </div>
                        <div className="p-4 border-t border-gray-200 dark:border-white/10 flex gap-2">
                            <input 
                                value={chatInput} 
                                onChange={e => setChatInput(e.target.value)}
                                onKeyDown={e => e.key === 'Enter' && handleChatSubmit()}
                                className="flex-1 bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-xl px-4 py-2 text-sm outline-none dark:text-white"
                                placeholder="Ask about this slide..."
                            />
                            <button onClick={handleChatSubmit} className="p-2 bg-indigo-600 text-white rounded-xl"><Icons.PaperPlaneRight /></button>
                        </div>
                     </div>
                )}
            </div>

            {/* Footer Navigation (Non-Interactive) */}
            {!isInteractive && (
                <div className="shrink-0 p-4 border-t border-gray-200 dark:border-white/10 flex justify-between bg-white dark:bg-[#0B1120]">
                    <button 
                        onClick={() => setCurrentSlideIndex(Math.max(0, currentSlideIndex - 1))}
                        disabled={currentSlideIndex === 0}
                        className="px-6 py-3 rounded-xl font-bold text-xs bg-gray-100 dark:bg-white/5 hover:bg-gray-200 dark:hover:bg-white/10 disabled:opacity-50 text-gray-700 dark:text-white transition-colors"
                    >
                        Previous
                    </button>
                    <button 
                        onClick={() => {
                            if (currentSlideIndex < slides.length - 1) setCurrentSlideIndex(currentSlideIndex + 1);
                            else onBack();
                        }}
                        className="px-6 py-3 rounded-xl font-bold text-xs bg-indigo-600 text-white hover:bg-indigo-700 transition-colors shadow-lg"
                    >
                        {currentSlideIndex < slides.length - 1 ? "Next Slide" : "Finish Lesson"}
                    </button>
                </div>
            )}
        </div>
    );
};