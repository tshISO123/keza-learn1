
import React from 'react';
import { Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, ResponsiveContainer } from 'recharts';
import { useStore } from '../../services/store';
// Fix: Import TopicMastery to resolve casting requirements
import { TopicMastery } from '../../types';

export const MasteryRadar = ({ subject }: { subject: string }) => {
    const { tutorState } = useStore();
    
    const data = Object.entries(tutorState.mastery)
        .filter(([topic]) => topic !== 'General')
        // Fix: Explicitly cast mastery to TopicMastery to access the score property (resolves error on line 13)
        .map(([topic, mastery]) => ({
            subject: topic,
            A: (mastery as TopicMastery).score * 100,
            fullMark: 100,
        })).slice(0, 6);

    if (data.length < 3) {
        return (
            <div className="h-full flex items-center justify-center text-center p-8 bg-gray-50/50 dark:bg-white/5 rounded-3xl border border-dashed border-gray-200 dark:border-white/10">
                <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest leading-relaxed">
                    Interact with more topics<br/>to generate your<br/>mastery fingerprint.
                </p>
            </div>
        );
    }

    return (
        <div className="h-full w-full min-h-[240px]">
            <ResponsiveContainer width="100%" height="100%">
                <RadarChart cx="50%" cy="50%" outerRadius="80%" data={data}>
                    <PolarGrid stroke="#94a3b8" strokeOpacity={0.2} />
                    <PolarAngleAxis 
                        dataKey="subject" 
                        tick={{ fill: '#64748b', fontSize: 8, fontWeight: 800 }} 
                    />
                    <PolarRadiusAxis angle={30} domain={[0, 100]} tick={false} axisLine={false} />
                    <Radar
                        name="Mastery"
                        dataKey="A"
                        stroke="#4f46e5"
                        fill="#6366f1"
                        fillOpacity={0.3}
                    />
                </RadarChart>
            </ResponsiveContainer>
        </div>
    );
};
