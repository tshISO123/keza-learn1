
import React, { useRef } from 'react';
import { Icons } from '../../common/Icons';
import { CurriculumStandard } from '../../../types';
import { SUBJECT_REGISTRY } from '../../../registry/index';
import { motion } from 'framer-motion';
import { toast } from '../../../services/toast';

interface CourseSettingsProps {
    title: string; setTitle: (v: string) => void;
    subjectName: string; setSubjectName: (v: string) => void;
    grade: string; setGrade: (v: string) => void;
    imgUrl: string; setImgUrl: (v: string) => void;
    standard: CurriculumStandard; setStandard: (v: CurriculumStandard) => void;
    onSave: () => void;
}

export const CourseSettings = ({ 
    title, setTitle, 
    subjectName, setSubjectName, 
    grade, setGrade, 
    imgUrl, setImgUrl, 
    standard, setStandard,
    onSave 
}: CourseSettingsProps) => {
    const fileInputRef = useRef<HTMLInputElement>(null);

    const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            if (file.size > 5 * 1024 * 1024) {
                toast.error("File Too Large", "Max image size is 5MB");
                return;
            }
            const reader = new FileReader();
            reader.onloadend = () => {
                setImgUrl(reader.result as string);
                toast.success("Image Uploaded", "Course header updated.");
            };
            reader.readAsDataURL(file);
        }
    };

    return (
        <div className="bg-white dark:bg-[#0B1120] p-6 lg:p-8 rounded-[28px] border border-slate-200 dark:border-white/10 shadow-lg sticky top-28 overflow-hidden">
            {/* Visual Profile Block */}
            <div className="relative h-28 sm:h-36 rounded-[24px] overflow-hidden mb-6 sm:mb-8 shadow-md border border-slate-200/60 dark:border-white/10 bg-slate-900">
                <motion.img 
                    initial={{ scale: 1.1 }}
                    animate={{ scale: 1 }}
                    src={imgUrl || 'https://images.unsplash.com/photo-1503676260728-1c00da094a0b?w=800&auto=format'} 
                    className="w-full h-full object-cover opacity-60 transition-all duration-1000" 
                    alt="" 
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent"></div>
                <div className="absolute bottom-4 left-6 right-6 z-10">
                    <span className="text-[10px] font-semibold text-slate-200 uppercase tracking-[0.2em] mb-1 block">Subject Overview</span>
                    <h3 className="text-lg font-semibold text-white leading-tight truncate">{title || 'New Subject'}</h3>
                </div>
            </div>

            <div className="space-y-8 lg:space-y-10">
                <section className="space-y-6">
                    <div className="flex items-center justify-between">
                        <h4 className="text-xs font-semibold text-slate-500 uppercase tracking-[0.2em]">General Information</h4>
                        <span className="text-[10px] text-slate-400">Required</span>
                    </div>

                    <div className="space-y-4">
                        <div className="relative">
                            <label className="absolute left-4 top-2 text-[10px] font-semibold text-slate-500 uppercase tracking-widest z-10">Subject</label>
                            <select 
                                value={subjectName} 
                                onChange={e => setSubjectName(e.target.value)} 
                                className="w-full bg-slate-50 dark:bg-black/40 border border-slate-200 dark:border-white/10 p-4 pt-7 rounded-2xl text-sm font-semibold focus:border-slate-400 outline-none transition-all appearance-none dark:text-white"
                            >
                                {Object.values(SUBJECT_REGISTRY).map(sub => (
                                    <option key={sub.id} value={sub.name}>{sub.name}</option>
                                ))}
                            </select>
                            <p className="mt-2 text-[11px] text-slate-400">Choose the academic subject for this stream.</p>
                        </div>

                        <div className="relative">
                            <label className="absolute left-4 top-2 text-[10px] font-semibold text-slate-500 uppercase tracking-widest z-10">Class Display Name</label>
                            <input 
                                value={title} 
                                onChange={e => setTitle(e.target.value)} 
                                className="w-full bg-slate-50 dark:bg-black/40 border border-slate-200 dark:border-white/10 p-4 pt-7 rounded-2xl text-sm font-semibold focus:border-slate-400 outline-none transition-all dark:text-white"
                                placeholder="e.g. Grade 10 Physical Sciences (A)"
                            />
                            <p className="mt-2 text-[11px] text-slate-400">Displayed on student dashboards and reports.</p>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                             <div className="relative">
                                    <label className="absolute left-4 top-2 text-[10px] font-semibold text-slate-500 uppercase tracking-widest z-10">Target Grade</label>
                                <select 
                                    value={grade} 
                                    onChange={e => setGrade(e.target.value)} 
                                        className="w-full bg-slate-50 dark:bg-black/40 border border-slate-200 dark:border-white/10 p-4 pt-7 rounded-2xl text-sm font-semibold focus:border-slate-400 outline-none transition-all appearance-none dark:text-white"
                                >
                                    {[7,8,9,10,11,12].map(g => <option key={g} value={g.toString()}>Grade {g}</option>)}
                                </select>
                            </div>
                            <div className="relative">
                                <label className="absolute left-4 top-2 text-[10px] font-semibold text-slate-500 uppercase tracking-widest z-10">Curriculum</label>
                                <div className="flex bg-slate-50 dark:bg-black/60 p-1 rounded-2xl border border-slate-200 dark:border-white/10 mt-2">
                                    <button onClick={() => setStandard('CAPS')} className={`flex-1 py-3 text-[10px] font-semibold uppercase rounded-xl transition-all ${standard === 'CAPS' ? 'bg-white dark:bg-slate-700 text-slate-700 dark:text-white shadow-sm' : 'text-slate-400'}`}>CAPS</button>
                                    <button onClick={() => setStandard('IEB')} className={`flex-1 py-3 text-[10px] font-semibold uppercase rounded-xl transition-all ${standard === 'IEB' ? 'bg-white dark:bg-slate-700 text-slate-700 dark:text-white shadow-sm' : 'text-slate-400'}`}>IEB</button>
                                </div>
                                <p className="mt-2 text-[11px] text-slate-400">Sets the syllabus and assessment standard.</p>
                            </div>
                        </div>
                    </div>
                </section>

                <section className="space-y-4">
                    <div className="flex items-center justify-between">
                        <h4 className="text-xs font-semibold text-slate-500 uppercase tracking-[0.2em]">Appearance</h4>
                        <span className="text-[10px] text-slate-400">Optional</span>
                    </div>
                    <div className="relative flex flex-col gap-3 sm:flex-row">
                        <div className="flex-1 relative">
                            <label className="absolute left-4 top-2 text-[10px] font-semibold text-slate-500 uppercase tracking-widest z-10">Header Image URL</label>
                            <input 
                                value={imgUrl} 
                                onChange={e => setImgUrl(e.target.value)} 
                                className="w-full bg-slate-50 dark:bg-black/40 border border-slate-200 dark:border-white/10 p-4 pt-7 rounded-2xl text-[11px] font-mono focus:border-slate-400 outline-none transition-all dark:text-white"
                                placeholder="Paste image link from Unsplash..."
                            />
                        </div>
                        <button 
                            onClick={() => fileInputRef.current?.click()}
                            className="w-16 bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-2xl flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-white transition-all"
                            title="Upload Image"
                        >
                            <Icons.Upload />
                        </button>
                        <input 
                            ref={fileInputRef}
                            type="file" 
                            accept="image/*" 
                            className="hidden" 
                            onChange={handleImageUpload} 
                        />
                    </div>
                </section>

                <div className="pt-8 border-t border-slate-100 dark:border-white/5">
                    <button 
                        onClick={onSave}
                        className="w-full py-4 bg-slate-900 text-white rounded-[20px] font-semibold text-xs uppercase tracking-[0.2em] shadow-lg hover:bg-slate-800 transition-all active:scale-95 flex items-center justify-center gap-3"
                    >
                        <Icons.FloppyDisk /> Save Settings
                    </button>
                </div>
            </div>
        </div>
    );
};
