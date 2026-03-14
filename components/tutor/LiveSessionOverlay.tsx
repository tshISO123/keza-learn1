
import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Icons } from '../common/Icons';
import { AudioVisualizer } from './AudioVisualizer';
import { geminiService } from '../../services/gemini';

interface LiveSessionOverlayProps {
    onClose: () => void;
}

export const LiveSessionOverlay = ({ onClose }: LiveSessionOverlayProps) => {
    const [levels, setLevels] = useState({ input: 0, output: 0 });
    const [status, setStatus] = useState<'listening' | 'speaking' | 'thinking'>('listening');
    const animationRef = useRef<number>(0);
    const lastStateChange = useRef(Date.now());

    useEffect(() => {
        const updateLevels = () => {
            const vol = geminiService.getAudioLevels();
            setLevels(vol);
            
            // Hysteresis Logic to prevent flickering states
            const now = Date.now();
            if (now - lastStateChange.current > 300) { // Lock state for 300ms min
                let nextState: 'listening' | 'speaking' | 'thinking' = 'thinking';
                
                // Priority: AI Speaking > User Speaking > Thinking
                if (vol.output > 0.02) {
                    nextState = 'speaking';
                } else if (vol.input > 0.05) {
                    nextState = 'listening';
                } else {
                    nextState = 'thinking'; // Idle / processing
                }

                if (nextState !== status) {
                    setStatus(nextState);
                    lastStateChange.current = now;
                }
            }

            animationRef.current = requestAnimationFrame(updateLevels);
        };
        animationRef.current = requestAnimationFrame(updateLevels);
        return () => cancelAnimationFrame(animationRef.current);
    }, [status]);

    // Amplify visuals for better effect
    const amplitude = Math.max(levels.input, levels.output) * 3;

    return (
        <motion.div 
            initial={{ opacity: 0 }} 
            animate={{ opacity: 1 }} 
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] bg-[#020617]/95 backdrop-blur-2xl flex flex-col items-center justify-center font-sans"
        >
            <div className="absolute top-8 right-8">
                <button 
                    onClick={onClose} 
                    className="p-4 bg-white/10 hover:bg-white/20 rounded-full text-white transition-all hover:scale-110 active:scale-95"
                >
                    <Icons.X className="text-2xl" />
                </button>
            </div>

            <div className="flex flex-col items-center gap-16 w-full max-w-lg">
                <div className="relative flex items-center justify-center">
                    {/* Ambient Glow */}
                    <motion.div 
                        animate={{ 
                            scale: status === 'speaking' ? [1, 1.2, 1] : 1,
                            opacity: status === 'thinking' ? 0.3 : 0.6
                        }}
                        transition={{ duration: 2, repeat: Infinity }}
                        className={`absolute inset-0 blur-[120px] rounded-full w-80 h-80 -translate-x-1/2 -translate-y-1/2 left-1/2 top-1/2 ${
                            status === 'speaking' ? 'bg-indigo-500' : 
                            status === 'listening' ? 'bg-emerald-500' : 'bg-amber-500'
                        }`}
                    />

                    {/* Central Visualizer */}
                    <div className="relative z-10 scale-150 p-8">
                        <AudioVisualizer 
                            isActive={true} 
                            amplitude={amplitude} 
                            mode={status} 
                        />
                    </div>
                </div>

                <div className="text-center space-y-4 px-6">
                    <motion.div
                        key={status}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="flex flex-col items-center gap-3"
                    >
                        {status === 'speaking' && <Icons.VolumeUp className="text-indigo-400 text-3xl animate-bounce" />}
                        {status === 'listening' && <Icons.Microphone className="text-emerald-400 text-3xl animate-pulse" />}
                        {status === 'thinking' && <Icons.Sparkle className="text-amber-400 text-3xl animate-spin-slow" />}
                        
                        <h2 className="text-4xl font-display font-black text-white tracking-tight leading-none">
                            {status === 'speaking' ? 'Thandi is speaking...' : 
                             status === 'listening' ? 'Listening to you...' : 'Processing...'}
                        </h2>
                    </motion.div>
                    
                    <p className="text-white/50 font-medium text-lg max-w-sm mx-auto">
                        {status === 'listening' ? "Go ahead, I'm listening." : 
                         status === 'speaking' ? "Analyzing response..." : 
                         "Thinking about your question."}
                    </p>
                </div>

                <div className="flex gap-6">
                    <button 
                        className={`p-8 rounded-full border transition-all scale-110 shadow-2xl ${
                            status === 'listening' 
                                ? 'bg-red-500 text-white border-red-400 hover:bg-red-600 shadow-red-500/30' 
                                : 'bg-white/10 text-white border-white/10 hover:bg-white/20'
                        }`}
                        onClick={onClose}
                    >
                        {status === 'listening' ? <Icons.Stop className="text-4xl" /> : <Icons.Microphone className="text-4xl" />}
                    </button>
                </div>
            </div>
        </motion.div>
    );
};
