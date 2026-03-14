
import React, { useState } from 'react';
import { Icons } from '../common/Icons';
import { geminiService } from '../../services/gemini';
import { api } from '../../services/api';
import { useStore } from '../../services/store';
import { Subject } from '../../types';
import { RichTextRenderer } from '../common/Renderers';
import { toast } from '../../services/toast';

export const ContentIngestor = ({ onClose }: { onClose: () => void }) => {
    const { addSubject } = useStore();
    const [step, setStep] = useState(1);
    const [text, setText] = useState('');
    const [subjectName, setSubjectName] = useState('');
    const [grade, setGrade] = useState('10');
    const [standard, setStandard] = useState('CAPS');
    const [isGenerating, setIsGenerating] = useState(false);
    const [addToMemory, setAddToMemory] = useState(true); // New Toggle
    const [generatedSubject, setGeneratedSubject] = useState<Subject | null>(null);

    const handleGenerate = async () => {
        if (!text.trim() || !subjectName) return;
        setIsGenerating(true);
        try {
            // 1. Generate Structured Curriculum (Schema)
            const result = await geminiService.generateCurriculumFromMaterial(text, { subject: subjectName, grade, standard });
            
            if (result) {
                // Construct a full Subject object from the partial AI result
                const newSubject: Subject = {
                    id: `sub-${Date.now()}`,
                    name: subjectName,
                    grade_range: grade,
                    phase: 'FET', // Default assumption
                    curriculum_standard: standard,
                    strands: (result as any).strands || []
                };
                setGeneratedSubject(newSubject);
                setStep(2);
                
                // 2. Optional: Ingest into Vector Memory (RAG)
                if (addToMemory) {
                    try {
                        toast.info("Ingesting Knowledge", "Processing text for AI Long-term Memory...");
                        await api.ingestion.ingestText(text, {
                            source: 'admin_upload',
                            subject: subjectName,
                            grade: grade,
                            standard: standard,
                            title: `Curriculum Policy: ${subjectName} ${grade}`
                        });
                        toast.success("Memory Updated", "AI can now reference this document in chat.");
                    } catch (e) {
                        console.error("Vector Ingestion Failed", e);
                        toast.warning("Memory Skip", "Curriculum generated, but AI memory update failed.");
                    }
                }
            } else {
                toast.error("Generation Failed", "Could not structure the provided text.");
            }
        } catch (error) {
            console.error(error);
            toast.error("System Error", "Curriculum engine encountered a fault.");
        } finally {
            setIsGenerating(false);
        }
    };

    const handleSave = () => {
        if (generatedSubject) {
            addSubject(generatedSubject);
            toast.success("Curriculum Imported", `${generatedSubject.name} is now available to teachers.`);
            onClose();
        }
    };

    return (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-md flex items-center justify-center z-50 p-2 md:p-4 animate-in fade-in duration-300">
            <div className="bg-white dark:bg-keza-dark-bg rounded-2xl md:rounded-3xl shadow-2xl w-full max-w-6xl h-[95vh] md:h-[85vh] flex flex-col overflow-hidden">
                {/* Header */}
                <div className="px-4 md:px-8 py-4 md:py-5 border-b border-gray-100 dark:border-white/5 flex justify-between items-center bg-gray-50/50 dark:bg-black/20 shrink-0">
                    <div className="flex items-center gap-3">
                        <div className="p-2 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-lg text-white shadow-md">
                            <Icons.MagicWand className="text-lg md:text-xl" />
                        </div>
                        <div>
                            <h2 className="text-lg md:text-xl font-bold text-gray-900 dark:text-white leading-tight">Curriculum Import</h2>
                            <p className="text-[10px] md:text-xs text-gray-500 dark:text-gray-400 hidden sm:block">Convert documents into structured pedagogical data</p>
                        </div>
                    </div>
                    <button onClick={onClose} className="text-gray-400 hover:text-gray-600 p-2 rounded-full hover:bg-gray-100 dark:hover:bg-white/10 transition-colors">
                        <Icons.X />
                    </button>
                </div>

                {/* Body */}
                <div className="flex-1 flex flex-col md:flex-row overflow-hidden">
                    {/* Left Pane: Input */}
                    <div className={`
                        w-full md:w-1/3 border-b md:border-b-0 md:border-r border-gray-100 dark:border-white/5 flex flex-col bg-white dark:bg-keza-dark-bg p-4 md:p-6 transition-all duration-500
                        ${step === 2 ? 'hidden md:flex md:opacity-50 md:pointer-events-none' : 'flex'}
                    `}>
                        <div className="space-y-4 md:space-y-6 flex-1 flex flex-col">
                            <div>
                                <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Subject Details</label>
                                <div className="grid grid-cols-2 gap-3 mb-3">
                                    <input 
                                        value={subjectName}
                                        onChange={e => setSubjectName(e.target.value)}
                                        placeholder="Subject Name"
                                        className="w-full border border-gray-200 dark:border-white/10 p-3 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500 outline-none bg-white dark:bg-black/20 dark:text-white"
                                    />
                                    <select 
                                        value={grade}
                                        onChange={e => setGrade(e.target.value)}
                                        className="w-full border border-gray-200 dark:border-white/10 p-3 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500 outline-none bg-white dark:bg-black/20 dark:text-white"
                                    >
                                        <option value="10">Grade 10</option>
                                        <option value="11">Grade 11</option>
                                        <option value="12">Grade 12</option>
                                    </select>
                                </div>
                                <select 
                                    value={standard}
                                    onChange={e => setStandard(e.target.value)}
                                    className="w-full border border-gray-200 dark:border-white/10 p-3 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500 outline-none bg-white dark:bg-black/20 dark:text-white"
                                >
                                    <option value="CAPS">CAPS (South Africa)</option>
                                    <option value="IEB">IEB</option>
                                    <option value="Cambridge">Cambridge IGCSE</option>
                                </select>
                            </div>

                            <div className="flex-1 flex flex-col min-h-0">
                                <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Source Material</label>
                                <textarea 
                                    value={text}
                                    onChange={e => setText(e.target.value)}
                                    placeholder="Paste text from curriculum policy document, textbook chapter, or exam guidelines here..."
                                    className="flex-1 w-full border border-gray-200 dark:border-white/10 p-4 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500 outline-none resize-none bg-gray-50/50 dark:bg-black/30 dark:text-white"
                                />
                                <div className="flex justify-between items-center mt-2">
                                    <label className="flex items-center gap-2 cursor-pointer group">
                                        <div className={`w-4 h-4 rounded border flex items-center justify-center transition-colors ${addToMemory ? 'bg-indigo-600 border-indigo-600' : 'border-gray-300'}`}>
                                            {addToMemory && <Icons.Check className="text-white text-[10px]" />}
                                        </div>
                                        <input type="checkbox" checked={addToMemory} onChange={e => setAddToMemory(e.target.checked)} className="hidden" />
                                        <span className="text-[10px] font-bold text-gray-500 group-hover:text-indigo-600 transition-colors uppercase tracking-wide">Add to AI Knowledge Base</span>
                                    </label>
                                    <p className="text-[10px] text-gray-400">{text.length} chars</p>
                                </div>
                            </div>

                            <button 
                                onClick={handleGenerate}
                                disabled={isGenerating || !text || !subjectName}
                                className="w-full py-3.5 md:py-4 bg-indigo-600 text-white font-bold rounded-xl shadow-lg shadow-indigo-200 dark:shadow-none hover:bg-indigo-700 disabled:opacity-50 disabled:shadow-none transition-all flex items-center justify-center gap-2 text-sm md:text-base"
                            >
                                {isGenerating ? (
                                    <><div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div> Processing...</>
                                ) : (
                                    <><Icons.Lightning /> Analyze & Import</>
                                )}
                            </button>
                        </div>
                    </div>

                    {/* Right Pane: Preview */}
                    <div className={`
                        flex-1 bg-gray-50 dark:bg-[#020617] flex-col relative overflow-hidden
                        ${step === 1 ? 'hidden md:flex' : 'flex'}
                    `}>
                        {generatedSubject ? (
                            <div className="flex-1 flex flex-col h-full">
                                <div className="p-4 bg-white dark:bg-keza-dark-surface border-b border-gray-200 dark:border-white/5 flex flex-wrap justify-between items-center shadow-sm z-10 gap-3">
                                    <div className="flex items-center gap-2">
                                        <span className="bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 text-[10px] font-bold px-2 py-1 rounded border border-green-200 dark:border-green-800/30 uppercase tracking-wide">Ready</span>
                                        <div className="flex flex-col">
                                            <span className="font-bold text-gray-900 dark:text-white text-sm md:text-base">{generatedSubject.name}</span>
                                            <span className="text-[10px] text-gray-500 dark:text-gray-400 font-medium">Grade {generatedSubject.grade_range} • {generatedSubject.strands.length} Strands</span>
                                        </div>
                                    </div>
                                    <div className="flex gap-2 w-full md:w-auto">
                                        <button onClick={() => setStep(1)} className="flex-1 md:flex-none px-4 py-2 text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-white/5 rounded-lg text-xs font-bold border border-gray-200 dark:border-white/10 md:border-transparent">Back</button>
                                        <button onClick={handleSave} className="flex-1 md:flex-none px-4 py-2 bg-black dark:bg-white text-white dark:text-black rounded-lg text-xs font-bold hover:bg-gray-800 dark:hover:bg-gray-100 shadow-md flex items-center justify-center gap-2">
                                            <Icons.Check /> Confirm Import
                                        </button>
                                    </div>
                                </div>
                                <div className="flex-1 overflow-y-auto p-4 md:p-6 space-y-4 md:space-y-6 custom-scrollbar overscroll-contain">
                                    {generatedSubject.strands.map((strand, sIdx) => (
                                        <div key={sIdx} className="bg-white dark:bg-keza-dark-surface rounded-2xl border border-gray-200 dark:border-white/5 shadow-sm overflow-hidden">
                                            <div className="bg-gray-50 dark:bg-black/20 px-4 py-3 border-b border-gray-100 dark:border-white/5 font-black text-gray-800 dark:text-gray-200 flex items-center gap-3 text-sm uppercase tracking-widest">
                                                <div className="w-8 h-8 bg-indigo-100 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 rounded-xl flex items-center justify-center text-xs shrink-0 font-black">{sIdx + 1}</div>
                                                {strand.name}
                                            </div>
                                            <div className="divide-y divide-gray-100 dark:divide-white/5">
                                                {strand.topics.map((topic: any, tIdx: number) => (
                                                    <div key={tIdx} className="p-4 md:p-6">
                                                        <h4 className="font-black text-xs md:text-sm text-gray-900 dark:text-white mb-4 flex items-center gap-3 uppercase tracking-wider">
                                                            <Icons.BookOpen className="text-indigo-500" /> 
                                                            <RichTextRenderer content={topic.name} className="inline" />
                                                        </h4>
                                                        <div className="pl-4 md:pl-8 space-y-4">
                                                            {topic.subtopics?.map((sub: any, stIdx: number) => (
                                                                <div key={stIdx} className="border-l-2 border-gray-100 dark:border-white/5 pl-4 md:pl-6 py-1">
                                                                    <div className="text-[10px] md:text-xs font-black text-gray-400 uppercase tracking-widest mb-3">{sub.name}</div>
                                                                    <div className="space-y-3">
                                                                        {sub.learning_outcomes?.map((lo: any, loIdx: number) => (
                                                                            <div key={loIdx} className="group relative bg-gray-50 dark:bg-black/20 hover:bg-indigo-50 dark:hover:bg-indigo-900/10 p-3 md:p-4 rounded-xl border border-transparent hover:border-indigo-100 dark:hover:border-indigo-500/20 transition-all">
                                                                                <div className="flex flex-col md:flex-row md:justify-between md:items-start gap-2 md:gap-4">
                                                                                    <div className="text-xs md:text-sm text-gray-700 dark:text-gray-300 font-medium leading-relaxed">
                                                                                        <RichTextRenderer content={lo.statement} />
                                                                                    </div>
                                                                                    <div className="flex gap-2 shrink-0">
                                                                                        <span className="text-[9px] font-black bg-white dark:bg-keza-dark-bg border border-gray-200 dark:border-white/5 px-2 py-0.5 rounded-md text-gray-500 uppercase tracking-widest">DOK {lo.depth_of_knowledge}</span>
                                                                                        <span className="text-[9px] font-black bg-white dark:bg-keza-dark-bg border border-gray-200 dark:border-white/5 px-2 py-0.5 rounded-md text-gray-500 uppercase tracking-widest">{lo.cognitive_process}</span>
                                                                                    </div>
                                                                                </div>
                                                                            </div>
                                                                        ))}
                                                                    </div>
                                                                </div>
                                                            ))}
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        ) : (
                            <div className="h-full flex flex-col items-center justify-center text-gray-400 p-8 text-center bg-[#020617]">
                                <div className="relative mb-8">
                                    <div className="w-24 h-24 md:w-32 md:h-32 bg-indigo-500/10 rounded-[40px] flex items-center justify-center text-4xl md:text-5xl text-indigo-500 animate-pulse-slow border border-indigo-500/20">
                                        <Icons.Robot />
                                    </div>
                                    <div className="absolute inset-0 bg-indigo-500/10 blur-3xl rounded-full scale-150"></div>
                                </div>
                                <h3 className="text-2xl font-display font-black text-white mb-4 uppercase tracking-tight">AI Curriculum Architect</h3>
                                <p className="text-sm text-gray-400 max-w-md leading-relaxed font-medium">
                                    Paste any text (PDF content, textbook chapter, or policy document). 
                                    <br/><br/>
                                    Thandi will:
                                    <br/>1. Extract structured topics & outcomes.
                                    <br/>2. Ingest the raw knowledge for Q&A.
                                </p>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};
