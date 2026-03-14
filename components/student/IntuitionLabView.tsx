
import React, { useState, useEffect, useMemo, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Icons } from '../common/Icons';
import { useIntuitionEngine } from '../../hooks/useIntuitionEngine';
import { useStore, useStudentStore } from '../../services/store';
import { LabAssignmentConfig } from '../../types';
import { IntuitionCanvas } from '../tutor/board/IntuitionCanvas';
import { IntuitionTimeline } from './intuition/IntuitionTimeline';
import { IntuitionHUD } from './intuition/IntuitionHUD';

// --- MOCK SIMULATION DATA: PARABOLA MASTERCLASS ---
const PARABOLA_MASTERCLASS = {
    title: "Parabola Masterclass: Anatomy of a Curve",
    steps: [
        {
            duration: 6,
            label: "The Parent",
            commentary: "Meet the parent graph, y = x². It touches the origin (0,0) and opens upwards. Every quadratic function is a transformation of this shape.",
            objects: [
                { id: "parent-plot", type: "plot", latex: "x^2", color: "#6366f1", strokeWidth: 4, label: "Parent", logicNote: "The simplest quadratic. When x=2, y=4." },
                { id: "origin-dot", type: "circle", coords: [0,0], radius: 0.15, color: "#1e293b", strokeWidth: 0, label: "Vertex", logicNote: "The Turning Point at (0,0)." },
                { id: "label-eq", type: "formula", latex: "y = x^2", coords: [2.5, 4], color: "#4338ca", anchor: [2, 4] }
            ]
        },
        {
            duration: 7,
            label: "The Stretch (a > 1)",
            commentary: "When we multiply x² by a number greater than 1 (like 3), the graph stretches vertically. It looks narrower because y grows faster.",
            objects: [
                { id: "parent-plot", type: "plot", latex: "x^2", color: "#cbd5e1", strokeWidth: 2, isDashed: true }, // Ghost parent
                { id: "stretch-plot", type: "plot", latex: "3*x^2", color: "#ec4899", strokeWidth: 4, label: "Stretched", logicNote: "Steeper gradient. For x=1, y=3." },
                { id: "label-eq", type: "formula", latex: "y = 3x^2", coords: [1.5, 6], color: "#be185d", anchor: [1, 3] },
                { id: "label-note", type: "formula", latex: "a > 1", coords: [-3, 5], color: "#94a3b8" }
            ]
        },
        {
            duration: 7,
            label: "The Reflection (a < 0)",
            commentary: "If 'a' is negative, the graph reflects across the x-axis. We call this the 'Sad Face' parabola.",
            objects: [
                { id: "parent-plot", type: "plot", latex: "x^2", color: "#cbd5e1", strokeWidth: 2, isDashed: true },
                { id: "neg-plot", type: "plot", latex: "-1*x^2", color: "#ef4444", strokeWidth: 4, label: "Reflected", logicNote: "Maximum turning point at (0,0)." },
                { id: "label-eq", type: "formula", latex: "y = -x^2", coords: [3, -5], color: "#b91c1c", anchor: [2, -4] },
                { id: "label-note", type: "formula", latex: "a < 0", coords: [-3, -2], color: "#f87171" }
            ]
        },
        {
            duration: 8,
            label: "Vertical Shift (+q)",
            commentary: "Adding a constant 'q' shifts the entire graph up or down. Here, q = 2, so the vertex moves to (0,2).",
            objects: [
                { id: "parent-plot", type: "plot", latex: "x^2", color: "#cbd5e1", strokeWidth: 2, isDashed: true },
                { id: "shift-plot", type: "plot", latex: "x^2 + 2", color: "#10b981", strokeWidth: 4, label: "Shifted", logicNote: "Every y-value is increased by 2." },
                { id: "origin-dot", type: "circle", coords: [0,2], radius: 0.15, color: "#065f46", strokeWidth: 0, label: "New Vertex" },
                { id: "label-eq", type: "formula", latex: "y = x^2 + 2", coords: [3, 7], color: "#047857", anchor: [2, 6] },
                // Visualizing the shift distance
                { id: "shift-line", type: "line", start: [0,0], end: [0,2], color: "#10b981", isDashed: true }
            ]
        },
        {
            duration: 8,
            label: "Horizontal Shift (-p)",
            commentary: "Subtracting from x shifts the graph horizontally. Notice how (x-2)² moves the graph 2 units to the RIGHT.",
            objects: [
                { id: "parent-plot", type: "plot", latex: "x^2", color: "#cbd5e1", strokeWidth: 2, isDashed: true },
                { id: "h-shift-plot", type: "plot", latex: "(x-2)^2", color: "#f59e0b", strokeWidth: 4, label: "Translated", logicNote: "Root is now at x=2." },
                { id: "origin-dot", type: "circle", coords: [2,0], radius: 0.15, color: "#78350f", strokeWidth: 0 },
                { id: "label-eq", type: "formula", latex: "y = (x-2)^2", coords: [5, 4], color: "#b45309", anchor: [4, 4] },
                { id: "shift-line", type: "line", start: [0,0], end: [2,0], color: "#f59e0b", isDashed: true }
            ]
        },
        {
            duration: 10,
            label: "The Master Formula",
            commentary: "Putting it all together: a defines the shape, p shifts it horizontally, and q shifts it vertically. The Turning Point is always (p, q).",
            objects: [
                { id: "final-plot", type: "plot", latex: "0.5*(x-3)^2 + 1", color: "#8b5cf6", strokeWidth: 4, label: "Complex Parabola" },
                { id: "tp-dot", type: "circle", coords: [3,1], radius: 0.2, color: "#4c1d95", strokeWidth: 0, label: "TP (3,1)" },
                { id: "label-master", type: "formula", latex: "y = a(x-p)^2 + q", coords: [-3, 8], color: "#5b21b6" },
                { id: "label-specific", type: "formula", latex: "y = \\frac{1}{2}(x-3)^2 + 1", coords: [6, 6], color: "#6d28d9", anchor: [5, 3] },
                { id: "sym-line", type: "line", start: [3,-2], end: [3,10], color: "#cbd5e1", isDashed: true, label: "Axis of Sym x=3" }
            ]
        }
    ]
};

// --- SCENARIO: TRIGONOMETRIC GRAPHS ---
const TRIG_MASTERCLASS = {
    title: "Trig Masterclass: The Rhythm of Waves",
    bounds: { minX: -45, maxX: 380, minY: -3, maxY: 3 }, // Wide X for 0-360 degrees
    steps: [
        {
            duration: 8,
            label: "The Sine Wave",
            commentary: "Meet the sine wave, the heartbeat of mathematics. It starts at 0, peaks at 90°, returns to 0 at 180°, and completes a full cycle at 360°.",
            objects: [
                { id: "main-wave", type: "plot", latex: "sin(x * pi / 180)", color: "#06b6d4", strokeWidth: 4, label: "y = sin(x)" },
                { id: "dot-0", type: "circle", coords: [0,0], radius: 5, color: "#164e63", label: "0°" },
                { id: "dot-90", type: "circle", coords: [90,1], radius: 5, color: "#164e63", label: "90° (Max)" },
                { id: "dot-180", type: "circle", coords: [180,0], radius: 5, color: "#164e63", label: "180°" },
                { id: "dot-270", type: "circle", coords: [270,-1], radius: 5, color: "#164e63", label: "270° (Min)" },
                { id: "dot-360", type: "circle", coords: [360,0], radius: 5, color: "#164e63", label: "360°" },
                { id: "label-eq", type: "formula", latex: "y = \\sin x", coords: [120, 2], color: "#0891b2" }
            ]
        },
        {
            duration: 8,
            label: "Amplitude (a)",
            commentary: "The value 'a' controls Amplitude (Height). Watch how y = 2sin(x) stretches vertically to reach a maximum of 2.",
            objects: [
                { id: "ghost-wave", type: "plot", latex: "sin(x * pi / 180)", color: "#cbd5e1", strokeWidth: 2, isDashed: true },
                { id: "main-wave", type: "plot", latex: "2 * sin(x * pi / 180)", color: "#ec4899", strokeWidth: 4, label: "y = 2sin(x)" },
                { id: "label-eq", type: "formula", latex: "y = 2\\sin x", coords: [90, 2.5], color: "#be185d" },
                { id: "line-amp", type: "line", start: [90,0], end: [90,2], color: "#ec4899", isDashed: true, label: "Amp = 2" }
            ]
        },
        {
            duration: 8,
            label: "Period (k)",
            commentary: "Multiplying x changes the Period (Frequency). y = sin(2x) speeds up the wave, completing TWO full cycles in 360°.",
            objects: [
                { id: "ghost-wave", type: "plot", latex: "sin(x * pi / 180)", color: "#cbd5e1", strokeWidth: 2, isDashed: true },
                { id: "main-wave", type: "plot", latex: "sin(2 * x * pi / 180)", color: "#8b5cf6", strokeWidth: 4, label: "y = sin(2x)" },
                { id: "label-eq", type: "formula", latex: "y = \\sin 2x", coords: [200, 1.5], color: "#6d28d9" },
                { id: "period-note", type: "formula", latex: "\\text{Period} = 180^{\\circ}", coords: [250, -2], color: "#4c1d95" }
            ]
        },
        {
            duration: 8,
            label: "Vertical Shift (q)",
            commentary: "Adding 'q' shifts the wave up or down. Here, y = sin(x) + 1 moves the entire centerline up by 1 unit.",
            objects: [
                { id: "ghost-wave", type: "plot", latex: "sin(x * pi / 180)", color: "#cbd5e1", strokeWidth: 2, isDashed: true },
                { id: "main-wave", type: "plot", latex: "sin(x * pi / 180) + 1", color: "#10b981", strokeWidth: 4, label: "Shifted" },
                { id: "center-line", type: "plot", latex: "1", color: "#059669", strokeWidth: 1, isDashed: true },
                { id: "label-eq", type: "formula", latex: "y = \\sin x + 1", coords: [45, 2.5], color: "#047857", anchor: [2, 6] },
                { id: "shift-arrow", type: "line", start: [270,-1], end: [270,0], color: "#10b981", label: "+1" }
            ]
        },
        {
            duration: 10,
            label: "Phase Shift (p)",
            commentary: "Subtracting from x shifts the wave horizontally. y = sin(x - 30°) moves the starting point 30 degrees to the RIGHT.",
            objects: [
                { id: "ghost-wave", type: "plot", latex: "sin(x * pi / 180)", color: "#cbd5e1", strokeWidth: 2, isDashed: true },
                { id: "main-wave", type: "plot", latex: "sin((x - 30) * pi / 180)", color: "#f59e0b", strokeWidth: 4, label: "Shifted Right" },
                { id: "start-dot", type: "circle", coords: [30,0], radius: 5, color: "#b45309", label: "Start 30°" },
                { id: "label-eq", type: "formula", latex: "y = \\sin(x - 30^{\\circ})", coords: [300, 1.5], color: "#b45309" },
                { id: "shift-vis", type: "line", start: [0,0], end: [30,0], color: "#f59e0b", isDashed: true }
            ]
        }
    ]
};

// --- NEW SCENARIO: CONGRUENCY MASTERCLASS ---
const CONGRUENCY_MASTERCLASS = {
    title: "Congruency: The Art of Twins",
    bounds: { minX: -8, maxX: 8, minY: -5, maxY: 5 },
    steps: [
        {
            duration: 8,
            label: "The Concept",
            commentary: "Two triangles are congruent ($\\equiv$) if they are perfect clones. They have exactly the same size and shape, regardless of position.",
            objects: [
                { id: "tri-1", type: "triangle", points: [[-6, -2], [-2, -2], [-4, 2]], color: "#6366f1", strokeWidth: 3, opacity: 0.2, label: "ABC" },
                { id: "p1", type: "point", coords: [-6, -2], label: "B" },
                { id: "p2", type: "point", coords: [-2, -2], label: "C" },
                { id: "p3", type: "point", coords: [-4, 2], label: "A" },
                
                { id: "tri-2", type: "triangle", points: [[4, 2], [2, -2], [6, -2]], color: "#10b981", strokeWidth: 3, opacity: 0.2 },
                { id: "p4", type: "point", coords: [4, 2], label: "D" },
                { id: "p5", type: "point", coords: [2, -2], label: "E" },
                { id: "p6", type: "point", coords: [6, -2], label: "F" }
            ]
        },
        {
            duration: 8,
            label: "SSS Condition",
            commentary: "Side-Side-Side (SSS): If three corresponding sides are equal, the triangles MUST be congruent. The structure is rigid.",
            objects: [
                { id: "s1-a", type: "line", start: [-6, -2], end: [-2, -2], color: "#ef4444", strokeWidth: 5 },
                { id: "s1-b", type: "line", start: [2, -2], end: [6, -2], color: "#ef4444", strokeWidth: 5, label: "S1" },
                { id: "s2-a", type: "line", start: [-6, -2], end: [-4, 2], color: "#f59e0b", strokeWidth: 5 },
                { id: "s2-b", type: "line", start: [2, -2], end: [4, 2], color: "#f59e0b", strokeWidth: 5, label: "S2" },
                { id: "s3-a", type: "line", start: [-2, -2], end: [-4, 2], color: "#3b82f6", strokeWidth: 5 },
                { id: "s3-b", type: "line", start: [6, -2], end: [4, 2], color: "#3b82f6", strokeWidth: 5, label: "S3" },
                { id: "tri-1", type: "triangle", points: [[-6, -2], [-2, -2], [-4, 2]], color: "#6366f1", opacity: 0.1 },
                { id: "tri-2", type: "triangle", points: [[4, 2], [2, -2], [6, -2]], color: "#10b981", opacity: 0.1 }
            ]
        },
        {
            duration: 8,
            label: "SAS Condition",
            commentary: "Side-Angle-Side (SAS): If two sides and the INCLUDED angle match, the third side is forced into place.",
            objects: [
                { id: "tri-1", type: "triangle", points: [[-6, -2], [-2, -2], [-4, 2]], color: "#6366f1", opacity: 0.1 },
                { id: "tri-2", type: "triangle", points: [[4, 2], [2, -2], [6, -2]], color: "#10b981", opacity: 0.1 },
                { id: "sas-s1", type: "line", start: [-6, -2], end: [-2, -2], color: "#ef4444", strokeWidth: 5, label: "Side" },
                { id: "sas-s1b", type: "line", start: [2, -2], end: [6, -2], color: "#ef4444", strokeWidth: 5 },
                { id: "sas-s2", type: "line", start: [-6, -2], end: [-4, 2], color: "#f59e0b", strokeWidth: 5, label: "Side" },
                { id: "sas-s2b", type: "line", start: [2, -2], end: [4, 2], color: "#f59e0b", strokeWidth: 5 },
                { id: "angle-b", type: "circle", coords: [-6, -2], radius: 0.8, color: "#ffffff", strokeWidth: 2, label: "∠" },
                { id: "angle-e", type: "circle", coords: [2, -2], radius: 0.8, color: "#ffffff", strokeWidth: 2 }
            ]
        },
        {
            duration: 8,
            label: "The Visual Proof",
            commentary: "Watch as we translate $\\triangle DEF$ onto $\\triangle ABC$. Every vertex lands perfectly on its twin. This superposition proves congruency.",
            objects: [
                { id: "tri-1", type: "triangle", points: [[-6, -2], [-2, -2], [-4, 2]], color: "#6366f1", strokeWidth: 2, opacity: 0.2 },
                { id: "tri-2", type: "triangle", points: [[-6, -2], [-2, -2], [-4, 2]], color: "#10b981", strokeWidth: 3, opacity: 0.5, label: "Overlap" },
                { id: "label-match", type: "formula", latex: "\\triangle ABC \\equiv \\triangle DEF", coords: [0, 4], color: "#10b981" }
            ]
        }
    ]
};

const SUGGESTIONS = [
    "Visualize sine waves",
    "Show me circle area",
    "Explain slope",
    "Derive Pythagoras"
];

export const IntuitionLabView = ({ onBack, topic, assignment }: { onBack: () => void, topic?: string, assignment?: LabAssignmentConfig }) => {
    const { currentUser, logEngagement } = useStore();
    const { commitSessionData, recordLabReflection, submitEvidence } = useStudentStore();
    const [chatInput, setChatInput] = useState('');
    const [reflectionInput, setReflectionInput] = useState('');
    const [reflectionSubmitted, setReflectionSubmitted] = useState(false);
    const [currentTime, setCurrentTime] = useState(0);
    const [isPlaying, setIsPlaying] = useState(false);
    const [highlightedObjectId, setHighlightedObjectId] = useState<string | null>(null);
    
    // Connect to the Isolated Intuition Lab Engine
    // Uses the specialized useIntuitionEngine hook
    const { messages, status, handleSendMessage, canvasState } = useIntuitionEngine();

    // Logging Effect - Tracks total session duration
    useEffect(() => {
        const start = Date.now();
        return () => {
            if (currentUser) {
                const duration = (Date.now() - start) / 1000;
                logEngagement(currentUser.id, duration, 'intuition-lab');
                commitSessionData(); // Flush on unmount
            }
        };
    }, [currentUser, logEngagement, commitSessionData]);

    // SCENE SELECTION LOGIC
    const activeScene = useMemo(() => {
        // 1. Explicit Topic Selection (from Course View)
        if (topic === 'Trig Masterclass') return TRIG_MASTERCLASS;
        if (topic === 'Parabola Masterclass') return PARABOLA_MASTERCLASS;
        if (topic === 'Congruency Masterclass') return CONGRUENCY_MASTERCLASS;
        
        // 2. AI Generated Scene (from Tutor) - CHECK CANVAS STATE MODE
        if ((canvasState as any)?.mode === 'intuition' && canvasState.scene) return canvasState.scene;

        // 3. Fallback Default
        return PARABOLA_MASTERCLASS;
    }, [topic, canvasState]);
    
    const steps = activeScene?.steps || [];
    const totalDuration = steps.reduce((acc: number, s: any) => acc + s.duration, 0) || 10;

    const currentStepIndex = useMemo(() => {
        let elapsed = 0;
        for (let i = 0; i < steps.length; i++) {
            if (currentTime >= elapsed && currentTime <= elapsed + steps[i].duration) return i;
            elapsed += steps[i].duration;
        }
        return Math.max(0, steps.length - 1);
    }, [steps, currentTime]);

    const activeCommentary = steps[currentStepIndex]?.commentary || "Initializing geometric logic...";

    const handleChatSubmit = (text?: string) => {
        const payload = text || chatInput;
        if (!payload.trim() || status !== 'idle') return;
        handleSendMessage(payload);
        setChatInput('');
        setIsPlaying(true); // Auto-play on new generation
    };

    const handleBack = () => {
        commitSessionData();
        onBack();
    };

    const handleSubmitReflection = () => {
        if (!currentUser || reflectionSubmitted) return;
        const trimmed = reflectionInput.trim();
        if (!trimmed) return;
        const prompt = assignment?.reflectionPrompt || 'Lab Reflection';
        const topicId = topic || activeScene?.title || 'Visual Lab';
        recordLabReflection(currentUser.id, topicId, prompt, trimmed);
        if (assignment?.objectiveId) {
            submitEvidence(currentUser.id, topicId, {
                objectiveId: assignment.objectiveId,
                type: 'explanation',
                confidenceScore: 0.6,
                context: `Reflection: ${prompt} | ${trimmed}`
            });
        }
        setReflectionSubmitted(true);
    };

    useEffect(() => {
        if (!isPlaying) return;

        const interval = setInterval(() => {
            setCurrentTime(prev => {
                const next = Math.min(prev + 0.1, totalDuration);
                if (next >= totalDuration) {
                    setIsPlaying(false);
                }
                return next;
            });
        }, 100);

        return () => clearInterval(interval);
    }, [isPlaying, totalDuration]);

    // Reset scrubber when scene changes
    useEffect(() => {
        setCurrentTime(0);
        setIsPlaying(true);
    }, [activeScene]);

    useEffect(() => {
        setReflectionInput('');
        setReflectionSubmitted(false);
    }, [assignment?.reflectionPrompt, topic]);

    return (
        <div className="flex flex-col h-screen bg-[#F8FAFC] text-slate-900 font-sans overflow-hidden selection:bg-indigo-100 selection:text-indigo-900">
            {/* 1. Static Top Bar */}
            <div className="relative z-20 shrink-0 shadow-sm bg-white">
                <IntuitionHUD 
                    title={activeScene?.title || topic || "Keza Logic Studio"} 
                    onBack={handleBack} 
                    status={status}
                />
            </div>

            {/* 2. Main Stage (Flex Grow) */}
            <div className="flex-1 relative flex flex-col min-h-0 p-4 lg:p-6 pb-0 bg-[#F1F5F9]">
                <div className="flex-1 relative bg-white rounded-t-[32px] rounded-b-[16px] border border-slate-200 shadow-xl overflow-hidden ring-1 ring-slate-100">
                    {/* The Canvas */}
                    <div className="absolute inset-0">
                        <IntuitionCanvas 
                            scene={activeScene} 
                            currentTime={currentTime} 
                            highlightedId={highlightedObjectId}
                        />
                    </div>

                    {/* Integrated Commentary Caption (Bottom of Stage) */}
                    <div className="absolute bottom-8 inset-x-0 flex justify-center pointer-events-none px-6">
                        <AnimatePresence mode="wait">
                            <motion.div 
                                key={currentStepIndex}
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: -10 }}
                                className="bg-white/90 backdrop-blur-xl px-8 py-5 rounded-2xl border border-slate-200 shadow-lg text-center max-w-3xl pointer-events-auto"
                            >
                                <p className="text-lg md:text-xl font-serif font-medium text-slate-800 leading-relaxed">
                                    {activeCommentary}
                                </p>
                            </motion.div>
                        </AnimatePresence>
                    </div>
                </div>
            </div>

            {/* 3. Static Bottom Bar (Controls & Input) */}
            <div className="shrink-0 bg-white border-t border-slate-200 px-6 lg:px-10 py-4 pb-6 z-20 flex flex-col gap-4 shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.05)]">
                <div className="flex items-center gap-6">
                    <div className="flex-1">
                        <IntuitionTimeline 
                            currentTime={currentTime} 
                            totalDuration={totalDuration} 
                            isPlaying={isPlaying}
                            setIsPlaying={setIsPlaying}
                            onScrub={(t) => { setCurrentTime(t); setIsPlaying(false); }}
                            steps={steps}
                        />
                    </div>
                </div>

                {assignment?.prompt && (
                    <div className="bg-indigo-50 border border-indigo-100 text-indigo-700 rounded-2xl px-4 py-3 text-xs font-semibold">
                        <span className="uppercase tracking-widest text-[9px] font-black text-indigo-500">Teacher Goal</span>
                        <div className="mt-1">{assignment.prompt}</div>
                    </div>
                )}

                {/* Director's Input Dock */}
                <div className="bg-slate-50 rounded-2xl border border-slate-200 p-2 flex gap-4 mt-1 items-center">
                    <div className="hidden md:flex gap-2 px-2">
                        {SUGGESTIONS.map(s => (
                            <button 
                                key={s}
                                onClick={() => handleChatSubmit(s)}
                                disabled={status !== 'idle'}
                                className="px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-[10px] font-bold text-slate-500 hover:text-indigo-600 hover:border-indigo-200 transition-colors whitespace-nowrap"
                            >
                                {s}
                            </button>
                        ))}
                    </div>
                    
                    <div className="h-8 w-px bg-slate-200 hidden md:block"></div>

                    <div className="flex-1 flex gap-3 bg-white p-2 rounded-xl border border-slate-200 focus-within:border-indigo-500/50 transition-colors shadow-sm items-center">
                        <Icons.MagicWand className="text-slate-400 ml-2 text-lg" />
                        <input 
                            value={chatInput}
                            onChange={e => setChatInput(e.target.value)}
                            onKeyDown={e => e.key === 'Enter' && handleChatSubmit()}
                            placeholder={status === 'thinking' ? "Thinking..." : "Describe a concept to visualize (e.g. 'Show me a helix')..."}
                            disabled={status !== 'idle'}
                            className="flex-1 bg-transparent border-none px-2 text-sm outline-none text-slate-900 placeholder-slate-400 font-medium disabled:opacity-50"
                        />
                        <button 
                            onClick={() => handleChatSubmit()}
                            disabled={!chatInput.trim() || status !== 'idle'}
                            className="px-4 py-2 bg-indigo-600 text-white rounded-lg font-bold text-xs uppercase tracking-widest hover:bg-indigo-700 shadow-sm disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                        >
                            {status === 'thinking' ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : 'Visualize'}
                        </button>
                    </div>
                </div>

                {assignment?.reflectionPrompt && (
                    <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
                        <div className="flex items-center justify-between mb-2">
                            <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">Reflection</span>
                            {reflectionSubmitted && (
                                <span className="text-[10px] font-black text-emerald-600">Submitted</span>
                            )}
                        </div>
                        <p className="text-xs text-slate-600 mb-3">{assignment.reflectionPrompt}</p>
                        <div className="flex flex-col md:flex-row gap-3">
                            <textarea
                                value={reflectionInput}
                                onChange={e => setReflectionInput(e.target.value)}
                                placeholder="Write a short response..."
                                rows={2}
                                className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs outline-none resize-none"
                                disabled={reflectionSubmitted}
                            />
                            <button
                                onClick={handleSubmitReflection}
                                disabled={reflectionSubmitted || !reflectionInput.trim()}
                                className="px-4 py-2 bg-slate-900 text-white rounded-xl text-xs font-black uppercase tracking-widest disabled:opacity-50"
                            >
                                Submit
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};
