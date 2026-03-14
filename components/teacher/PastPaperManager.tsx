
import React, { useState, useRef } from 'react';
import { useStore } from '../../services/store';
import { api } from '../../services/api'; // Import API
import { Icons } from '../common/Icons';
import { PastPaper } from '../../types';
import { toast } from '../../services/toast';
import { motion, AnimatePresence } from 'framer-motion';

export const PastPaperManager = ({ onClose }: { onClose: () => void }) => {
    const { pastPapers, addPastPaper, deletePastPaper, currentUser } = useStore();
    const [isUploadMode, setIsUploadMode] = useState(false);

    // Form State
    const [title, setTitle] = useState('');
    const [subject, setSubject] = useState('Mathematics');
    const [grade, setGrade] = useState('10');
    const [year, setYear] = useState(new Date().getFullYear());
    const [term, setTerm] = useState('4');
    const [type, setType] = useState<PastPaper['type']>('question_paper');
    const [file, setFile] = useState<File | null>(null);
    const [isUploading, setIsUploading] = useState(false); // Loading state
    
    // Upload UI State
    const [dragActive, setDragActive] = useState(false);
    const inputRef = useRef<HTMLInputElement>(null);

    const handleDrag = (e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
        if (e.type === "dragenter" || e.type === "dragover") {
            setDragActive(true);
        } else if (e.type === "dragleave") {
            setDragActive(false);
        }
    };

    const validateAndSetFile = (selectedFile: File) => {
        // 1. Type Validation
        if (selectedFile.type !== 'application/pdf') {
            toast.error("Invalid Format", "Only PDF documents are allowed.");
            return;
        }
        // 2. Size Validation (10MB Limit)
        if (selectedFile.size > 10 * 1024 * 1024) {
            toast.error("File Too Large", "Maximum file size is 10MB.");
            return;
        }
        setFile(selectedFile);
    };

    const handleDrop = (e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
        setDragActive(false);
        if (e.dataTransfer.files && e.dataTransfer.files[0]) {
            validateAndSetFile(e.dataTransfer.files[0]);
        }
    };

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        e.preventDefault();
        if (e.target.files && e.target.files[0]) {
            validateAndSetFile(e.target.files[0]);
        }
    };

    const handleUpload = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!title || !file) {
            toast.error("Missing Info", "Please provide a title and upload a PDF.");
            return;
        }

        setIsUploading(true);

        try {
            // PHASE 1: Real S3 Upload
            const response = await api.uploadFile(file);
            
            if (!response || !response.url) {
                throw new Error("Upload failed to return a URL");
            }

            const newPaper: PastPaper = {
                id: `pp-${Date.now()}`,
                title,
                subject,
                grade,
                year: Number(year),
                term,
                type,
                url: response.url, // Real S3 URL
                uploadedBy: currentUser?.name || 'Teacher',
                dateAdded: new Date().toLocaleDateString(),
                size: `${(file.size / 1024 / 1024).toFixed(2)} MB`
            };

            addPastPaper(newPaper);
            toast.success("Uploaded", `${title} added to the Exam Bank.`);
            setIsUploadMode(false);
            resetForm();
        } catch (error: any) {
            console.error("Upload Error:", error);
            toast.error("Upload Failed", "Could not save file to cloud storage.");
        } finally {
            setIsUploading(false);
        }
    };

    const resetForm = () => {
        setTitle('');
        setFile(null);
        setYear(new Date().getFullYear());
    };

    return (
        <div className="space-y-6">
            <div className="flex items-center gap-4 mb-2">
                <button 
                    onClick={onClose} 
                    className="p-2 hover:bg-gray-100 dark:hover:bg-white/5 rounded-full transition-colors text-white dark:text-white"
                >
                    <Icons.ArrowLeft />
                </button>
                <div>
                    <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Exam Bank Manager</h2>
                    <p className="text-sm text-slate-500">Upload and organize past papers for your students.</p>
                </div>
            </div>
            <div className="flex justify-between items-center">
                <div></div>
                <button 
                    onClick={() => setIsUploadMode(!isUploadMode)}
                    className={`px-6 py-3 rounded-xl font-bold text-sm shadow-md transition-all flex items-center gap-2 ${isUploadMode ? 'bg-slate-200 text-slate-700' : 'bg-indigo-600 text-white hover:bg-indigo-700'}`}
                >
                    {isUploadMode ? <><Icons.X /> Cancel</> : <><Icons.Upload /> Upload New</>}
                </button>
            </div>

            <AnimatePresence>
                {isUploadMode && (
                    <motion.form 
                        initial={{ opacity: 0, height: 0 }} 
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        onSubmit={handleUpload}
                        className="bg-white dark:bg-[#1E293B] p-6 rounded-3xl border border-indigo-100 dark:border-indigo-500/20 shadow-lg overflow-hidden"
                    >
                        <h3 className="text-xs font-black text-indigo-500 uppercase tracking-widest mb-4">New Resource Details</h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                            <div className="space-y-4">
                                <div className="space-y-1">
                                    <label className="text-[10px] font-bold text-slate-400 uppercase">Title</label>
                                    <input value={title} onChange={e => setTitle(e.target.value)} className="w-full p-3 bg-gray-50 dark:bg-black/20 border border-gray-200 dark:border-white/10 rounded-xl text-sm outline-none focus:ring-2 focus:ring-indigo-500 transition-all dark:text-white" placeholder="e.g. Gr10 Math Nov 2023 P1" />
                                </div>
                                <div className="space-y-1">
                                    <label className="text-[10px] font-bold text-slate-400 uppercase">Subject</label>
                                    <select value={subject} onChange={e => setSubject(e.target.value)} className="w-full p-3 bg-gray-50 dark:bg-black/20 border border-gray-200 dark:border-white/10 rounded-xl text-sm outline-none dark:text-white">
                                        <option>Mathematics</option>
                                        <option>Physical Sciences</option>
                                        <option>Accounting</option>
                                        <option>Life Sciences</option>
                                        <option>Geography</option>
                                    </select>
                                </div>
                                <div className="grid grid-cols-2 gap-4">
                                    <div className="space-y-1">
                                        <label className="text-[10px] font-bold text-slate-400 uppercase">Grade</label>
                                        <select value={grade} onChange={e => setGrade(e.target.value)} className="w-full p-3 bg-gray-50 dark:bg-black/20 border border-gray-200 dark:border-white/10 rounded-xl text-sm outline-none dark:text-white">
                                            <option>10</option><option>11</option><option>12</option>
                                        </select>
                                    </div>
                                    <div className="space-y-1">
                                        <label className="text-[10px] font-bold text-slate-400 uppercase">Year</label>
                                        <input type="number" value={year} onChange={e => setYear(Number(e.target.value))} className="w-full p-3 bg-gray-50 dark:bg-black/20 border border-gray-200 dark:border-white/10 rounded-xl text-sm outline-none dark:text-white" />
                                    </div>
                                </div>
                                <div className="space-y-1">
                                    <label className="text-[10px] font-bold text-slate-400 uppercase">Document Type</label>
                                    <select value={type} onChange={e => setType(e.target.value as any)} className="w-full p-3 bg-gray-50 dark:bg-black/20 border border-gray-200 dark:border-white/10 rounded-xl text-sm outline-none dark:text-white">
                                        <option value="question_paper">Question Paper</option>
                                        <option value="memo">Memorandum</option>
                                        <option value="guide">Study Guide</option>
                                    </select>
                                </div>
                            </div>

                            <div className="space-y-1 flex flex-col">
                                <label className="text-[10px] font-bold text-slate-400 uppercase">Upload PDF</label>
                                <div 
                                    className={`flex-1 border-2 border-dashed rounded-2xl flex flex-col items-center justify-center p-6 text-center transition-all cursor-pointer ${dragActive ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-500/10' : 'border-gray-300 dark:border-white/10 hover:border-indigo-400 hover:bg-gray-50 dark:hover:bg-white/5'}`}
                                    onDragEnter={handleDrag}
                                    onDragLeave={handleDrag}
                                    onDragOver={handleDrag}
                                    onDrop={handleDrop}
                                    onClick={() => inputRef.current?.click()}
                                >
                                    <input 
                                        ref={inputRef}
                                        type="file" 
                                        accept=".pdf" 
                                        className="hidden" 
                                        onChange={handleChange} 
                                    />
                                    
                                    {file ? (
                                        <motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="flex flex-col items-center">
                                            <div className="w-16 h-16 bg-red-100 dark:bg-red-900/30 text-red-600 rounded-2xl flex items-center justify-center text-3xl mb-3 shadow-sm">
                                                <Icons.FilePdf />
                                            </div>
                                            <p className="font-bold text-slate-900 dark:text-white text-sm line-clamp-1 max-w-[200px]">{file.name}</p>
                                            <p className="text-xs text-slate-500 mt-1">{(file.size / 1024 / 1024).toFixed(2)} MB</p>
                                            <button 
                                                onClick={(e) => { e.stopPropagation(); setFile(null); }}
                                                className="mt-4 px-4 py-2 bg-red-50 text-red-600 hover:bg-red-100 rounded-lg text-xs font-bold transition-colors"
                                            >
                                                Remove File
                                            </button>
                                        </motion.div>
                                    ) : (
                                        <>
                                            <div className="w-12 h-12 bg-indigo-50 dark:bg-indigo-500/20 text-indigo-500 rounded-full flex items-center justify-center text-xl mb-3">
                                                <Icons.Upload />
                                            </div>
                                            <p className="text-sm font-bold text-slate-700 dark:text-white">Click to upload or drag and drop</p>
                                            <p className="text-xs text-slate-400 mt-1">PDF only (max 10MB)</p>
                                        </>
                                    )}
                                </div>
                            </div>
                        </div>
                        <button 
                            className="w-full py-4 bg-indigo-600 text-white font-bold rounded-xl shadow-lg hover:bg-indigo-700 transition-all flex items-center justify-center gap-2 active:scale-95 disabled:opacity-50 disabled:active:scale-100" 
                            disabled={!file || !title || isUploading}
                        >
                            {isUploading ? (
                                <><div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div> Uploading...</>
                            ) : (
                                <><Icons.FloppyDisk /> Add to Library</>
                            )}
                        </button>
                    </motion.form>
                )}
            </AnimatePresence>

            <div className="bg-white dark:bg-[#1E293B] rounded-3xl border border-gray-200 dark:border-white/5 overflow-hidden">
                <div className="p-4 bg-gray-50 dark:bg-black/20 border-b border-gray-200 dark:border-white/5 flex gap-4 text-[10px] font-black uppercase tracking-widest text-slate-400">
                    <div className="flex-1">Document</div>
                    <div className="w-32 hidden md:block">Metadata</div>
                    <div className="w-24 text-right">Actions</div>
                </div>
                <div className="divide-y divide-gray-100 dark:divide-white/5 max-h-[500px] overflow-y-auto custom-scrollbar">
                    {pastPapers.length === 0 ? (
                        <div className="p-12 text-center text-gray-400">
                            <Icons.FileText className="text-4xl mx-auto mb-2 opacity-30" />
                            <p className="text-sm font-medium">No papers uploaded yet.</p>
                        </div>
                    ) : (
                        pastPapers.map(paper => (
                            <div key={paper.id} className="p-4 flex items-center gap-4 hover:bg-gray-50 dark:hover:bg-white/5 transition-colors group">
                                <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-lg ${paper.type === 'memo' ? 'bg-green-100 text-green-600' : 'bg-blue-100 text-blue-600'}`}>
                                    {paper.type === 'memo' ? <Icons.CheckCircle /> : <Icons.FileText />}
                                </div>
                                <div className="flex-1">
                                    <h4 className="font-bold text-slate-900 dark:text-white text-sm">{paper.title}</h4>
                                    <div className="flex items-center gap-2 mt-0.5">
                                        <span className="text-[10px] font-bold px-1.5 py-0.5 bg-gray-100 dark:bg-white/10 rounded text-slate-500 uppercase">{paper.subject}</span>
                                        <span className="text-xs text-slate-400">• Grade {paper.grade}</span>
                                    </div>
                                </div>
                                <div className="w-32 hidden md:block text-xs text-slate-500">
                                    <p className="font-medium">{paper.year} Term {paper.term}</p>
                                    <p className="opacity-60">{paper.size || 'Unknown size'}</p>
                                </div>
                                <div className="w-24 text-right flex justify-end gap-2 opacity-60 group-hover:opacity-100 transition-opacity">
                                    <button 
                                        onClick={() => window.open(paper.url, '_blank')} 
                                        className="p-2 hover:bg-gray-100 dark:hover:bg-white/10 rounded-lg text-slate-400 hover:text-indigo-600 transition-colors" 
                                        title="Download"
                                    >
                                        <Icons.Download />
                                    </button>
                                    <button 
                                        onClick={() => deletePastPaper(paper.id)} 
                                        className="p-2 hover:bg-red-50 dark:hover:bg-red-900/10 rounded-lg text-slate-400 hover:text-red-500 transition-colors" 
                                        title="Delete"
                                    >
                                        <Icons.Trash />
                                    </button>
                                </div>
                            </div>
                        ))
                    )}
                </div>
            </div>
        </div>
    );
};
