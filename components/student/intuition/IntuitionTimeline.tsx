
import React from 'react';
import { motion } from 'framer-motion';
import { Icons } from '../../common/Icons';

interface IntuitionTimelineProps {
    currentTime: number;
    totalDuration: number;
    isPlaying: boolean;
    setIsPlaying: (v: boolean) => void;
    onScrub: (v: number) => void;
    steps: any[];
}

export const IntuitionTimeline = ({ currentTime, totalDuration, isPlaying, setIsPlaying, onScrub, steps }: IntuitionTimelineProps) => {
    const formatTime = (t: number) => {
        const mins = Math.floor(t / 60);
        const secs = Math.floor(t % 60);
        return `${mins}:${secs.toString().padStart(2, '0')}`;
    };

    return (
        <div className="w-full flex items-center gap-6">
            <button 
                onClick={() => setIsPlaying(!isPlaying)}
                className="w-12 h-12 shrink-0 rounded-xl bg-indigo-600 hover:bg-indigo-700 flex items-center justify-center text-white shadow-lg shadow-indigo-200 transition-all active:scale-95"
            >
                {isPlaying ? <Icons.Minus className="text-lg text-white" /> : <Icons.PlayFilled className="text-lg" />}
            </button>

            <div className="flex-1 flex flex-col justify-center gap-2">
                <div className="flex justify-between items-center px-0.5">
                    <span className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">Timeline</span>
                    <span className="text-[10px] font-mono text-slate-400 font-bold">
                        <span className="text-slate-900">{formatTime(currentTime)}</span> / {formatTime(totalDuration)}
                    </span>
                </div>
                
                <div className="relative h-1.5 w-full bg-slate-100 rounded-full cursor-pointer group/scrubber">
                    {/* Step Markers */}
                    {steps.map((step, i) => {
                        const stepStart = steps.slice(0, i).reduce((a, b) => a + b.duration, 0);
                        const left = (stepStart / totalDuration) * 100;
                        return <div key={i} style={{ left: `${left}%` }} className="absolute top-0 bottom-0 w-px bg-slate-300 z-10" />;
                    })}

                    <input 
                        type="range" 
                        min="0" 
                        max={totalDuration} 
                        step="0.1"
                        value={currentTime} 
                        onChange={(e) => onScrub(parseFloat(e.target.value))}
                        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-30" 
                    />
                    
                    <motion.div 
                        className="h-full bg-indigo-500 rounded-full relative shadow-sm"
                        style={{ width: `${(currentTime / totalDuration) * 100}%` }}
                    >
                        <div className="absolute right-0 top-1/2 -translate-y-1/2 w-4 h-4 bg-white border-2 border-indigo-500 rounded-full shadow-md scale-0 group-hover/scrubber:scale-100 transition-transform"></div>
                    </motion.div>
                </div>
            </div>
        </div>
    );
};
