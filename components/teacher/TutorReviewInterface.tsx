
import React, { useState, useEffect } from 'react';
import { useStore } from '../../services/store';
import { Icons } from '../common/Icons';
import { Student, ChatMessage } from '../../types';

interface TutorReviewInterfaceProps {
    studentId: string;
    onClose: () => void;
}

export const TutorReviewInterface = ({ studentId, onClose }: TutorReviewInterfaceProps) => {
    const { students, studentLogs, updateTutorStrategy } = useStore();
    const student = students.find(s => s.id === studentId);
    const messages = studentLogs[studentId] || [];
    
    const [instruction, setInstruction] = useState('');
    const [selectedStrategy, setSelectedStrategy] = useState('Standard Scaffolding');

    if (!student) return null;

    const handleApprove = () => {
        const finalInstruction = instruction ? `${selectedStrategy}. Override: ${instruction}` : selectedStrategy;
        updateTutorStrategy(studentId, finalInstruction);
        onClose();
    };

    return (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-md flex items-center justify-center z-50 p-4 animate-in fade-in duration-300">
            <div className="bg-white rounded-3xl shadow-2xl w-full max-w-6xl h-[90vh] flex flex-col overflow-hidden">
                {/* Header */}
                <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-gray-50/50">
                    <div className="flex items-center gap-4">
                        <div className="w-12 h-12 rounded-full bg-keza-secondary text-white flex items-center justify-center text-xl font-bold shadow-sm">
                            {student.name.charAt(0)}
                        </div>
                        <div>
                            <h2 className="text-lg font-bold text-gray-900">{student.name}</h2>
                            <p className="text-xs text-gray-500">Grade {student.grade} • Reviewing Tutor Session</p>
                        </div>
                    </div>
                    <div className="flex gap-2">
                        <span className="px-3 py-1 bg-red-50 text-red-600 rounded-full text-xs font-bold border border-red-100 flex items-center gap-1">
                            <Icons.Warning /> Flagged for Review
                        </span>
                        <button onClick={onClose} className="p-2 hover:bg-gray-200 rounded-full text-gray-500"><Icons.X /></button>
                    </div>
                </div>

                <div className="flex-1 flex overflow-hidden">
                    {/* Left: Chat Log */}
                    <div className="flex-1 bg-gray-50 border-r border-gray-200 flex flex-col">
                        <div className="p-4 bg-white border-b border-gray-100 font-bold text-gray-700 text-sm flex items-center justify-between">
                            <span>Conversation History</span>
                            <span className="text-xs font-normal text-gray-400">{messages.length} messages</span>
                        </div>
                        <div className="flex-1 overflow-y-auto p-6 space-y-6">
                            {messages.length === 0 ? (
                                <div className="text-center text-gray-400 py-10 italic">No recorded sessions found for this student.</div>
                            ) : (
                                messages.map((msg) => (
                                    <div key={msg.id} className={`flex flex-col ${msg.sender === 'user' ? 'items-end' : 'items-start'}`}>
                                        <div className={`max-w-[80%] p-4 rounded-2xl text-sm shadow-sm relative group ${msg.sender === 'user' ? 'bg-white border border-gray-200 text-gray-800 rounded-br-none' : 'bg-blue-600 text-white rounded-bl-none'}`}>
                                            {/* Label */}
                                            <span className={`absolute -top-5 text-[10px] font-bold text-gray-400 ${msg.sender === 'user' ? 'right-0' : 'left-0'}`}>
                                                {msg.sender === 'user' ? student.name.split(' ')[0] : 'Keza AI'}
                                            </span>
                                            
                                            <p>{msg.text}</p>
                                            
                                            {/* AI Reasoning Tooltip */}
                                            {msg.sender === 'ai' && msg.reasoning && (
                                                <div className="mt-3 pt-3 border-t border-blue-500/30 text-xs text-blue-100 italic flex items-start gap-2">
                                                    <Icons.Brain className="mt-0.5" />
                                                    <span>Reasoning: {msg.reasoning}</span>
                                                </div>
                                            )}
                                        </div>
                                        <span className="text-[10px] text-gray-300 mt-1">{new Date(msg.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>

                    {/* Right: Controls */}
                    <div className="w-[350px] bg-white flex flex-col shadow-xl z-10">
                        <div className="p-6 border-b border-gray-100">
                            <h3 className="font-bold text-gray-900 mb-4 flex items-center gap-2">
                                <Icons.UserGear /> Pedagogical Steering
                            </h3>
                            
                            <div className="space-y-6">
                                {/* Risk Analysis */}
                                <div className="bg-orange-50 p-4 rounded-xl border border-orange-100">
                                    <div className="flex items-center gap-2 text-orange-700 font-bold text-xs uppercase tracking-wider mb-2">
                                        <Icons.ChartBar /> Risk Factor
                                    </div>
                                    <p className="text-sm text-gray-700 leading-relaxed">
                                        Student exhibits <span className="font-bold">conceptual gaps</span> in Quadratic Equations. Specifically struggling with negative roots and factorization.
                                    </p>
                                </div>

                                {/* Strategy Selector */}
                                <div>
                                    <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Intervention Strategy</label>
                                    <div className="space-y-2">
                                        {['Standard Scaffolding', 'Direct Instruction', 'Visual First', 'Drill & Practice'].map(strat => (
                                            <button 
                                                key={strat}
                                                onClick={() => setSelectedStrategy(strat)}
                                                className={`w-full text-left px-4 py-3 rounded-xl text-sm font-medium border transition-all ${selectedStrategy === strat ? 'bg-blue-50 border-blue-200 text-blue-700 shadow-inner' : 'bg-white border-gray-200 text-gray-600 hover:border-gray-300'}`}
                                            >
                                                <div className="flex justify-between items-center">
                                                    {strat}
                                                    {selectedStrategy === strat && <Icons.CheckCircle />}
                                                </div>
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                {/* Fine Tuning */}
                                <div>
                                    <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Human Override (Optional)</label>
                                    <textarea 
                                        value={instruction}
                                        onChange={(e) => setInstruction(e.target.value)}
                                        className="w-full h-32 border border-gray-200 rounded-xl p-3 text-sm focus:ring-2 focus:ring-keza-primary outline-none resize-none bg-gray-50 focus:bg-white transition-colors"
                                        placeholder="E.g., Force the student to draw the parabola before solving algebraically..."
                                    />
                                    <p className="text-[10px] text-gray-400 mt-1 text-right">Instructions will guide the AI in the next session.</p>
                                </div>
                            </div>
                        </div>

                        <div className="p-6 mt-auto bg-gray-50 border-t border-gray-100">
                            <button 
                                onClick={handleApprove}
                                className="w-full bg-keza-dark text-white font-bold py-3.5 rounded-xl hover:bg-gray-800 shadow-lg flex items-center justify-center gap-2 transition-all"
                            >
                                <Icons.Check /> Approve Intervention
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};
