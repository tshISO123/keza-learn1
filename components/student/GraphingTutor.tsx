
import React, { useMemo, useState, useEffect } from 'react';
import { create, all } from 'mathjs';
import { useGraphingEngine } from '../../hooks/useGraphingEngine';
import { Viewport } from '../tutor/board/Viewport';
import { Icons } from '../common/Icons';
import { motion, AnimatePresence } from 'framer-motion';
import { BlockRenderer } from '../tutor/TutorRenderers';
import { useStore, useStudentStore } from '../../services/store';
import { LabAssignmentConfig } from '../../types';
import { LatexRenderer } from '../common/Renderers';
import { toast } from '../../services/toast';

interface GraphingTutorProps {
    onBack: () => void;
    // Optional props for standalone usage
    data?: LabAssignmentConfig; 
}

// CAPS-Aligned South African Curriculum Functions
const CAPS_FUNCTIONS = {
  grade10: {
    label: 'Grade 10 (CAPS)',
    icon: '📘',
    functions: [
      { formula: '2*x + 1', name: 'Linear', topic: 'y = mx + c', description: 'Straight line functions' },
      { formula: 'x^2', name: 'Parabola', topic: 'y = ax²', description: 'Quadratic functions' },
      { formula: '(x-1)^2 + 2', name: 'Turning Point', topic: 'y = a(x-p)² + q', description: 'Vertex form' },
      { formula: '1/x', name: 'Hyperbola', topic: 'y = a/x', description: 'Reciprocal functions' },
      { formula: '2^x', name: 'Exponential', topic: 'y = ab^x', description: 'Growth and decay' }
    ]
  },
  grade11: {
    label: 'Grade 11 (CAPS)',
    icon: '📗',
    functions: [
      { formula: 'sin(x)', name: 'Sine Wave', topic: 'Trigonometry', description: 'Periodic function' },
      { formula: 'cos(x)', name: 'Cosine Wave', topic: 'Trigonometry', description: 'Periodic function' },
      { formula: 'tan(x)', name: 'Tangent', topic: 'Trigonometry', description: 'With asymptotes' },
      { formula: 'log(x)', name: 'Logarithm', topic: 'Log base 10', description: 'Inverse of exponential' },
      { formula: 'ln(x)', name: 'Natural Log', topic: 'Log base e', description: 'Natural logarithm' }
    ]
  },
  grade12: {
    label: 'Grade 12 (CAPS)',
    icon: '📕',
    functions: [
      { formula: 'sin(x) + cos(x)', name: 'Compound Angles', topic: 'Advanced Trig', description: 'Sum of trig functions' },
      { formula: 'asin(x)', name: 'Inverse Sine', topic: 'Inverse Trig', description: 'Arc sine' },
      { formula: 'x^3 - 2*x', name: 'Cubic', topic: 'Polynomials', description: 'Higher degree' },
      { formula: 'sqrt(x)', name: 'Square Root', topic: 'Surds', description: 'Root functions' },
      { formula: 'abs(x)', name: 'Absolute Value', topic: 'Piecewise', description: 'V-shape graph' }
    ]
  }
};

const MATH_HELPERS = [
    // Trigonometric Functions
    { label: 'sin', insert: 'sin(' },
    { label: 'cos', insert: 'cos(' },
    { label: 'tan', insert: 'tan(' },
    // Inverse Trigonometric
    { label: 'asin', insert: 'asin(' },
    { label: 'acos', insert: 'acos(' },
    { label: 'atan', insert: 'atan(' },
    // Logarithmic Functions
    { label: 'log', insert: 'log(' },
    { label: 'ln', insert: 'ln(' },
    // Other Functions
    { label: 'sqrt', insert: 'sqrt(' },
    { label: 'abs', insert: 'abs(' },
    { label: 'exp', insert: 'exp(' },
    { label: 'pi', insert: 'pi' },
    // Operators
    { label: '^', insert: '^' },
    { label: '(', insert: '(' },
    { label: ')', insert: ')' },
    { label: '*', insert: '*' }
];

export const GraphingTutor: React.FC<GraphingTutorProps> = ({ onBack, data }) => {
    const { currentUser } = useStore();
    const { logEngagement, commitSessionData, recordLabReflection, submitEvidence, updateGraphingLabSession } = useStudentStore();
    const { messages, status, handleSendMessage, plotFunction, addPlotFunction, canvasState } = useGraphingEngine();

    const [functionInput, setFunctionInput] = useState('');
    const [formulaError, setFormulaError] = useState<string | null>(null);
    const [chatInput, setChatInput] = useState('');
    const [hasInitialized, setHasInitialized] = useState(false);
    const [reflectionInput, setReflectionInput] = useState('');
    const [reflectionSubmitted, setReflectionSubmitted] = useState(false);
    const presetLoadedRef = React.useRef(false);

    // 🎨 TRANSFORMATION STATE
    const [transformations, setTransformations] = useState({
        verticalShift: 0,      // f(x) + k (shift up/down)
        horizontalShift: 0,    // f(x - h) (shift left/right)
        verticalScale: 1,      // a*f(x) (stretch/compress vertically)
        horizontalScale: 1,    // f(x/b) (stretch/compress horizontally)
        reflectX: false,       // -f(x) (flip over x-axis)
        reflectY: false,       // f(-x) (flip over y-axis)
    });
    const [showTransformPanel, setShowTransformPanel] = useState(false);
    const [mobileTab, setMobileTab] = useState<'plot' | 'transform' | 'range' | 'angle' | 'chat'>('plot');
    const [showFuncDrawer, setShowFuncDrawer] = useState(false);
    const [showRangePanel, setShowRangePanel] = useState(false);
    const [showToolsPanel, setShowToolsPanel] = useState(false);
    const [currentPlotIndex, setCurrentPlotIndex] = useState(0);
    const [showChatPanel, setShowChatPanel] = useState(false);
    const [selectedGrade, setSelectedGrade] = useState<'grade10' | 'grade11' | 'grade12'>('grade10');
    const [drawerState, setDrawerState] = useState<'collapsed' | 'half' | 'full'>('collapsed');
    const [sessionDataUsage, setSessionDataUsage] = useState(0);
    const [showFeaturesMenu, setShowFeaturesMenu] = useState(false);
    const [isLockingEnabled, setIsLockingEnabled] = useState(false);
    const [lockedBounds, setLockedBounds] = useState({ minX: null, maxX: null, minY: null, maxY: null });
    const [enabledFeatures, setEnabledFeatures] = useState({ grid: true, axes: true, labels: true, functionLabel: true, transformPanel: false, angleMode: false, criticalPoints: true, domainRangeDisplay: true });
    const [domainRangeInputs, setDomainRangeInputs] = useState({ minX: '-10', maxX: '10', minY: '-10', maxY: '10' });
    
    // 🎲 ANGLE MODE (Radians vs Degrees)
    const [angleMode, setAngleMode] = useState<'radians' | 'degrees'>('radians');
    
    // 📐 COORDINATE RANGE CONTROLS
    const [domainType, setDomainType] = useState<'numbers' | 'radians'>('numbers');
    const [customBounds, setCustomBounds] = useState({
        minX: -10,
        maxX: 10,
        minY: -10,
        maxY: 10
    });
    const [showBoundsPanel, setShowBoundsPanel] = useState(false);

    const math = useMemo(() => {
        const instance = create(all, {});
        instance.import({
            // Trigonometric
            csc: (x: number) => 1 / Math.sin(x),
            sec: (x: number) => 1 / Math.cos(x),
            cot: (x: number) => 1 / Math.tan(x),
            acsc: (x: number) => Math.asin(1 / x),
            asec: (x: number) => Math.acos(1 / x),
            acot: (x: number) => Math.atan(1 / x),
            // Absolute Value
            abs: (x: number) => Math.abs(x),
            // Natural Logarithm
            ln: (x: number) => Math.log(x),
            // Euler's Number
            e: Math.E
        }, { override: true });
        return instance;
    }, []);

    // Logging
    useEffect(() => {
        const start = Date.now();
        return () => {
            if (currentUser) {
                logEngagement(currentUser.id, (Date.now() - start) / 1000, 'graphing-lab');
                commitSessionData(); // Flush on unmount
            }
        };
    }, [currentUser, logEngagement, commitSessionData]);

    // Auto-plot initial trig function
    useEffect(() => {
        if (data?.preset && !presetLoadedRef.current) {
            plotFunction(data.preset);
            setFunctionInput(data.preset);
            presetLoadedRef.current = true;
            setHasInitialized(true);
            return;
        }

        if (!hasInitialized && (!canvasState.data?.commands || canvasState.data.commands.length === 0)) {
            const timer = setTimeout(() => {
                plotFunction('sin(x)'); // Start with a clean trigonometric function
                setFunctionInput('sin(x)');
            }, 800);
            setHasInitialized(true);
            return () => clearTimeout(timer);
        }
    }, [hasInitialized, canvasState, plotFunction, data?.preset]);

    useEffect(() => {
        setReflectionInput('');
        setReflectionSubmitted(false);
    }, [data?.reflectionPrompt]);

    const validateFormula = (formula: string) => {
        try {
            math.parse(formula).compile();
            return null;
        } catch (err: any) {
            return err?.message || 'Invalid expression';
        }
    };

    const applyBoundsToCanvas = (bounds: { minX: number; maxX: number; minY: number; maxY: number }) => {
        const currentState = canvasState || { mode: 'scientific', data: {} };
        const currentData = (currentState as any).data || {};
        updateGraphingLabSession(undefined, {
            ...currentState,
            mode: 'scientific',
            data: {
                ...currentData,
                bounds
            }
        });
    };

    const handlePlot = () => {
        if (!functionInput.trim()) return;
        const error = validateFormula(functionInput);
        if (error) {
            setFormulaError(error);
            return;
        }
        setFormulaError(null);
        addPlotFunction(functionInput, customBounds);
    };

    const handleAddPlot = () => {
        if (!functionInput.trim()) return;
        const error = validateFormula(functionInput);
        if (error) {
            setFormulaError(error);
            return;
        }
        setFormulaError(null);
        addPlotFunction(functionInput, customBounds);
    };
    
    const applyBoundsPreset = (preset: 'default' | 'trig' | 'zoom-in' | 'zoom-out') => {
        if (isLockingEnabled && (preset === 'zoom-in' || preset === 'zoom-out')) {
            toast.warning('🔒 Locked', 'Bounds are locked. Unlock to zoom.');
            return;
        }

        switch (preset) {
            case 'default':
                {
                    const nextBounds = { minX: -10, maxX: 10, minY: -10, maxY: 10 };
                    applyBoundsWithLock(nextBounds);
                }
                setDomainType('numbers');
                break;
            case 'trig':
                {
                    const nextBounds = { minX: -2 * Math.PI, maxX: 2 * Math.PI, minY: -2, maxY: 2 };
                    applyBoundsWithLock(nextBounds);
                }
                setDomainType('radians');
                break;
            case 'zoom-in':
                setCustomBounds(prev => {
                    const nextBounds = {
                        minX: prev.minX / 2,
                        maxX: prev.maxX / 2,
                        minY: prev.minY / 2,
                        maxY: prev.maxY / 2
                    };
                    applyBoundsWithLock(nextBounds);
                    return nextBounds;
                });
                break;
            case 'zoom-out':
                setCustomBounds(prev => {
                    const nextBounds = {
                        minX: prev.minX * 2,
                        maxX: prev.maxX * 2,
                        minY: prev.minY * 2,
                        maxY: prev.maxY * 2
                    };
                    applyBoundsWithLock(nextBounds);
                    return nextBounds;
                });
                break;
        }
    };

    const applyTransformations = (baseFormula: string) => {
        const { verticalShift, horizontalShift, verticalScale, horizontalScale, reflectX, reflectY } = transformations;
        
        // 🎨 Build transformation formula in a way the direct evaluator recognizes
        // Pattern: [scale]*func(x [+- hshift] [/ hscale]) [+- vshift]
        
        let transformedFormula = baseFormula;
        let displayDesc = baseFormula;
        
        // 1. Extract base function name if it's a simple trig/log function
        const baseFunc = baseFormula.toLowerCase().match(/^(sin|cos|tan|asin|acos|atan|log|ln|e\^x)/)?.[1] || baseFormula;
        const isTrig = ['sin', 'cos', 'tan', 'asin', 'acos', 'atan'].includes(baseFunc);
        const isLog = ['log', 'ln'].includes(baseFunc);
        const isExp = baseFunc === 'e^x';
        
        // 2. Build horizontal transformation: x ± shift, x / scale, x (reflected)
        let xTransform = 'x';
        if (horizontalShift !== 0) {
            xTransform = `x${horizontalShift > 0 ? ' - ' : ' + '}${Math.abs(horizontalShift)}`;
        }
        if (horizontalScale !== 1) {
            xTransform = `(${xTransform})/${horizontalScale}`;
        }
        if (reflectY) {
            xTransform = `-${xTransform}`;
        }
        
        // 3. Build the function with transformed x
        if (isTrig) {
            transformedFormula = `${baseFunc}(${xTransform})`;
        } else if (isLog) {
            transformedFormula = `${baseFunc}(${xTransform})`;
        } else if (isExp) {
            transformedFormula = `e^${xTransform}`;
        } else {
            // For unknown functions, try simple substitution
            transformedFormula = baseFormula.replace(/x/g, `(${xTransform})`);
        }
        
        // 4. Add vertical scale: v_scale * function
        if (verticalScale !== 1) {
            if (verticalScale < 0) {
                transformedFormula = `${verticalScale}*${transformedFormula}`;
                reflectX && (transformedFormula = `-${transformedFormula}`); // Don't double negate
            } else {
                transformedFormula = `${verticalScale}*${transformedFormula}`;
            }
        }
        
        // 5. Add reflection X (negate the whole thing): -f(x)
        if (reflectX && verticalScale >= 0) {
            transformedFormula = `-${transformedFormula}`;
        }
        
        // 6. Add vertical shift: function ± shift
        if (verticalShift !== 0) {
            transformedFormula += verticalShift > 0 ? ` + ${verticalShift}` : ` - ${Math.abs(verticalShift)}`;
        }
        
        // 7. Build display description
        let parts = [baseFormula];
        if (horizontalShift !== 0) parts.push(`shift x ${horizontalShift > 0 ? '←' : '→'} ${Math.abs(horizontalShift)}`);
        if (horizontalScale !== 1) parts.push(`scale x by ${horizontalScale}`);
        if (verticalScale !== 1) parts.push(`scale y by ${verticalScale}`);
        if (verticalShift !== 0) parts.push(`shift y ${verticalShift > 0 ? '↑' : '↓'} ${Math.abs(verticalShift)}`);
        if (reflectX) parts.push('flip x-axis');
        if (reflectY) parts.push('flip y-axis');
        
        displayDesc = parts.join(', ');
        
        console.log('🎨 Transformation Applied:');
        console.log('  Base:', baseFormula);
        console.log('  Transformed:', transformedFormula);
        console.log('  Description:', displayDesc);
        
        // Apply the transformation to the input and plot
        setFunctionInput(transformedFormula);
        const bounds = domainType === 'radians' 
            ? { minX: -2 * Math.PI, maxX: 2 * Math.PI, minY: customBounds.minY, maxY: customBounds.maxY }
            : customBounds;
        plotFunction(transformedFormula, bounds);
    };

    const insertHelper = (text: string) => {
        setFunctionInput(prev => prev + text);
        setFormulaError(null);
        const inputEl = document.getElementById('formula-input');
        if(inputEl) inputEl.focus();
    };

    const handleBack = () => {
        commitSessionData();
        onBack();
    };

    // WhatsApp Share Function
    const handleWhatsAppShare = async () => {
        const functionText = plotCommands
            .map((cmd: any) => `f(x) = ${cmd.formula}`)
            .join(', ');
        
        const message = `📊 Graphing Lab - ${currentUser?.name || 'Student'}\n\n${functionText}\n\nView on Keza Learn\n\n#MathsMadeEasy #MatricPrep`;

        if (navigator.share) {
            try {
                await navigator.share({ title: 'My Graph', text: message });
                logEngagement('graph_shared', { method: 'native', functions: plotCommands.length });
                toast.success('Shared!', 'Graph sent successfully');
            } catch (err) {
                console.log('Share cancelled');
            }
        } else {
            const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(message)}`;
            window.open(whatsappUrl, '_blank');
        }
    };

    // Toggle drawer states
    const toggleDrawer = () => {
        if (drawerState === 'collapsed') setDrawerState('half');
        else if (drawerState === 'half') setDrawerState('full');
        else setDrawerState('collapsed');
    };

    // Lock current bounds
    const lockCurrentBounds = () => {
        setLockedBounds({
            minX: customBounds.minX,
            maxX: customBounds.maxX,
            minY: customBounds.minY,
            maxY: customBounds.maxY
        });
        setIsLockingEnabled(true);
        toast.success('Locked!', 'Domain and range are now locked');
    };

    const unlockBounds = () => {
        setLockedBounds({ minX: null, maxX: null, minY: null, maxY: null });
        setIsLockingEnabled(false);
        toast.info('Unlocked', 'You can now zoom freely');
    };

    const applyCustomBounds = () => {
        try {
            const minX = parseFloat(domainRangeInputs.minX);
            const maxX = parseFloat(domainRangeInputs.maxX);
            const minY = parseFloat(domainRangeInputs.minY);
            const maxY = parseFloat(domainRangeInputs.maxY);
            
            if (isNaN(minX) || isNaN(maxX) || isNaN(minY) || isNaN(maxY)) {
                toast.error('Invalid input', 'Please enter valid numbers');
                return;
            }
            
            if (minX >= maxX || minY >= maxY) {
                toast.error('Invalid range', 'Min must be less than Max');
                return;
            }
            
            // Apply bounds
            const newBounds = { minX, maxX, minY, maxY };
            applyBoundsToCanvas(newBounds);
            setCustomBounds(newBounds);
            
            // Auto-lock after setting bounds
            setLockedBounds(newBounds);
            setIsLockingEnabled(true);
            toast.success('Bounds set & locked!', `X: [${minX}, ${maxX}] Y: [${minY}, ${maxY}]`);
            setShowFeaturesMenu(false);
        } catch (err) {
            toast.error('Error', 'Failed to apply bounds');
        }
    };

    // Apply bounds with lock respecting
    const applyBoundsWithLock = (newBounds: typeof customBounds) => {
        if (!isLockingEnabled) {
            applyBoundsToCanvas(newBounds);
            setCustomBounds(newBounds);
            return;
        }
        const constrainedBounds = {
            minX: lockedBounds.minX !== null ? lockedBounds.minX : newBounds.minX,
            maxX: lockedBounds.maxX !== null ? lockedBounds.maxX : newBounds.maxX,
            minY: lockedBounds.minY !== null ? lockedBounds.minY : newBounds.minY,
            maxY: lockedBounds.maxY !== null ? lockedBounds.maxY : newBounds.maxY
        };
        applyBoundsToCanvas(constrainedBounds);
        setCustomBounds(constrainedBounds);
    };

    const submitChat = () => {
        const trimmed = chatInput.trim();
        if (!trimmed || status !== 'idle') return;
        handleSendMessage(trimmed);
        setChatInput('');
    };

    const handleSubmitReflection = () => {
        if (!currentUser || reflectionSubmitted) return;
        const trimmed = reflectionInput.trim();
        if (!trimmed) return;
        const prompt = data?.reflectionPrompt || 'Lab Reflection';
        recordLabReflection(currentUser.id, 'Graphing Lab', prompt, trimmed);
        if (data?.objectiveId) {
            submitEvidence(currentUser.id, 'Graphing Lab', {
                objectiveId: data.objectiveId,
                type: 'explanation',
                confidenceScore: 0.6,
                context: `Reflection: ${prompt} | ${trimmed}`
            });
        }
        setReflectionSubmitted(true);
    };

    const formatForLatex = (expression: string) => {
        return expression
            .replace(/\bpi\b/g, '\\pi')
            .replace(/\*/g, '\\cdot ')
            .replace(/sqrt\(([^)]+)\)/g, '\\sqrt{$1}');
    };

    const plotCommands = ((canvasState as any)?.data?.commands || []).filter((cmd: any) => cmd?.type === 'plot' && cmd?.formula);

    // Quick plot function from CAPS
    const quickPlot = (formula: string, name: string) => {
        setFunctionInput(formula);
        const bounds = domainType === 'radians' 
            ? { minX: -2 * Math.PI, maxX: 2 * Math.PI, minY: customBounds.minY, maxY: customBounds.maxY }
            : customBounds;
        plotFunction(formula, bounds);
        toast.success('Plotted!', name);
        setDrawerState('collapsed');
    };

    useEffect(() => {
        if (plotCommands.length === 0) {
            setCurrentPlotIndex(0);
            return;
        }
        setCurrentPlotIndex((prev) => Math.min(prev, plotCommands.length - 1));
    }, [plotCommands.length]);

    const selectPlotByIndex = (index: number) => {
        if (plotCommands.length === 0) {
            toast.info('No plots yet', 'Add a function to navigate.');
            return;
        }
        const boundedIndex = ((index % plotCommands.length) + plotCommands.length) % plotCommands.length;
        setCurrentPlotIndex(boundedIndex);
        setFunctionInput(plotCommands[boundedIndex].formula);
    };

    const handlePrevPlot = () => selectPlotByIndex(currentPlotIndex - 1);
    const handleNextPlot = () => selectPlotByIndex(currentPlotIndex + 1);

    const removePlotAtIndex = (index: number) => {
        if (plotCommands.length === 0) return;
        const currentState = canvasState || { mode: 'scientific', data: {} };
        const currentData = (currentState as any).data || {};
        const nextCommands = plotCommands.filter((_: any, i: number) => i !== index);
        updateGraphingLabSession(undefined, {
            ...currentState,
            mode: 'scientific',
            data: {
                ...currentData,
                commands: nextCommands
            }
        });
        if (currentPlotIndex >= nextCommands.length) {
            setCurrentPlotIndex(Math.max(0, nextCommands.length - 1));
        }
    };

    const handleSaveGraph = () => {
        if (plotCommands.length === 0) {
            toast.info('Nothing to save', 'Plot a function first.');
            return;
        }
        try {
            const payload = {
                title: 'Untitled Graph',
                commands: plotCommands,
                bounds: (canvasState as any)?.data?.bounds || customBounds
            };
            localStorage.setItem('graphingLab:lastGraph', JSON.stringify(payload));
            toast.success('Saved', 'Graph saved locally.');
        } catch {
            toast.error('Save failed', 'Unable to save graph locally.');
        }
    };

    const renderChatPanel = () => {
        return (
            <div className="flex flex-col h-full bg-white">
                {/* Chat Header */}
                <div className="border-b border-slate-200 p-3 bg-gradient-to-r from-indigo-50 to-purple-50">
                    <h3 className="font-bold text-slate-800">Chat with Thandi</h3>
                    <p className="text-xs text-slate-500">AI Tutor</p>
                </div>

                {/* Messages Area */}
                <div className="flex-1 overflow-y-auto p-3 space-y-3">
                    {messages.length === 0 ? (
                        <div className="text-center text-slate-400 text-sm mt-4">
                            <p>Hi! I'm Thandi, your AI tutor.</p>
                            <p>Ask me anything about graphing functions!</p>
                        </div>
                    ) : (
                        messages.map((msg: any, i: number) => (
                            <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                                <div className={`px-3 py-2 rounded-lg max-w-xs text-sm ${
                                    msg.role === 'user'
                                        ? 'bg-indigo-600 text-white'
                                        : 'bg-slate-200 text-slate-900'
                                }`}>
                                    {msg.content}
                                </div>
                            </div>
                        ))
                    )}
                </div>

                {/* Input Area */}
                <div className="border-t border-slate-200 p-3 bg-slate-50">
                    <div className="flex gap-2">
                        <input
                            value={chatInput}
                            onChange={(e) => setChatInput(e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && submitChat()}
                            placeholder="Ask Thandi..."
                            className="flex-1 px-3 py-2 border border-slate-300 rounded-lg text-sm outline-none focus:border-indigo-500"
                        />
                        <button
                            onClick={submitChat}
                            disabled={!chatInput.trim() || status === 'thinking' || status === 'acting'}
                            className="px-3 py-2 bg-indigo-600 text-white rounded-lg text-sm font-medium hover:bg-indigo-700 disabled:opacity-50 transition-all"
                        >
                            {status === 'thinking' || status === 'acting' ? '...' : 'Send'}
                        </button>
                    </div>
                </div>
            </div>
        );
    };

    const renderMobilePanel = () => {
        if (showChatPanel) {
            return renderChatPanel();
        }

        if (drawerState === 'collapsed') {
            // STATE 1: Just the swipe handle
            return null;
        }

        if (drawerState === 'half') {
            // STATE 2: Quick Start - 3 big cards for selected grade
            const gradeFunctions = CAPS_FUNCTIONS[selectedGrade].functions.slice(0, 3);
            return (
                <div className="space-y-6 p-6">
                    {/* Grade Selector */}
                    <div>
                        <p className="text-sm font-bold text-slate-800 mb-3 flex items-center gap-2">
                            📚 CAPS CURRICULUM
                            <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-full font-bold">
                                Matric Ready
                            </span>
                        </p>
                        <div className="grid grid-cols-3 gap-3">
                            {(Object.keys(CAPS_FUNCTIONS) as Array<keyof typeof CAPS_FUNCTIONS>).map((key) => {
                                const grade = CAPS_FUNCTIONS[key];
                                return (
                                    <button
                                        key={key}
                                        onClick={() => setSelectedGrade(key)}
                                        className={`
                                            py-4 px-2 rounded-2xl text-center transition-all
                                            touch-manipulation min-h-[72px] shadow-sm
                                            ${selectedGrade === key 
                                                ? 'bg-gradient-to-br from-indigo-600 to-purple-600 text-white shadow-lg scale-105' 
                                                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                                            }
                                        `}
                                    >
                                        <div className="text-3xl mb-1">{grade.icon}</div>
                                        <div className="text-xs font-bold leading-tight">
                                            {key === 'grade10' ? 'Gr 10' : key === 'grade11' ? 'Gr 11' : 'Gr 12'}
                                        </div>
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    {/* Quick Start Functions */}
                    <div>
                        <p className="text-sm font-bold text-slate-800 mb-3">
                            ⚡ QUICK START
                        </p>
                        <div className="space-y-3">
                            {gradeFunctions.map((fn, i) => (
                                <button
                                    key={i}
                                    onClick={() => quickPlot(fn.formula, fn.name)}
                                    className="w-full p-4 bg-gradient-to-r from-blue-50 to-indigo-50 
                                             hover:from-blue-100 hover:to-indigo-100 
                                             rounded-2xl text-left border-l-4 border-indigo-500
                                             transition-all active:scale-98 touch-manipulation
                                             shadow-sm hover:shadow-md min-h-[80px]"
                                >
                                    <div className="flex justify-between items-start gap-3">
                                        <div className="flex-1">
                                            <div className="text-base font-bold text-indigo-900 mb-1">
                                                {fn.name}
                                            </div>
                                            <div className="text-sm text-slate-600 mb-1">
                                                {fn.topic}
                                            </div>
                                            <div className="text-xs text-slate-500">
                                                {fn.description}
                                            </div>
                                        </div>
                                        <span className="text-xs bg-indigo-200 text-indigo-800 px-2 py-1 rounded-full font-bold whitespace-nowrap">
                                            Plot →
                                        </span>
                                    </div>
                                </button>
                            ))}
                        </div>
                    </div>

                    <button 
                        onClick={() => setDrawerState('full')}
                        className="w-full py-3 text-sm font-semibold text-indigo-600 hover:text-indigo-800 transition-colors"
                    >
                        Show More Functions ↑
                    </button>
                </div>
            );
        }

        // STATE 3: Full - All functions + Custom keyboard
        return (
            <div className="p-6 flex flex-col h-full overflow-y-auto">
                {/* Function Input Bar - TOP PRIORITY */}
                <div className="bg-gradient-to-r from-indigo-50 to-blue-50 rounded-2xl border-2 border-indigo-300 p-4 shadow-md mb-6 flex-shrink-0">
                    <label className="text-xs font-bold text-slate-600 mb-2 block">📊 Function Input</label>
                    <input
                        type="text"
                        readOnly
                        value={functionInput}
                        onClick={() => setDrawerState('full')}
                        placeholder="f(x) = ... (use keyboard below)"
                        className="w-full px-4 py-3 bg-white border-2 border-indigo-400 rounded-xl font-mono text-slate-900 placeholder-slate-400 cursor-pointer focus:outline-none focus:ring-2 focus:ring-indigo-500 touch-manipulation select-none"
                        onFocus={(e) => {
                            e.target.style.caretColor = 'transparent';
                            // Blur immediately to prevent real keyboard
                            setTimeout(() => e.target.blur(), 0);
                        }}
                        onPaste={(e) => e.preventDefault()}
                        onCut={(e) => e.preventDefault()}
                        onCopy={(e) => e.preventDefault()}
                    />
                    <p className="text-xs text-slate-500 mt-2 italic">
                        ✓ Click above and use the keyboard buttons below only (no real keyboard)
                    </p>
                </div>

                {/* Custom Scientific Calculator Keyboard - RIGHT AFTER INPUT */}
                <div className="bg-gradient-to-b from-slate-800 to-slate-900 rounded-3xl p-4 shadow-2xl border-4 border-slate-700 flex-shrink-0 mb-6">
                    {/* Display */}
                    <div className="bg-black rounded-2xl p-4 mb-4 text-right">
                        <p className="text-slate-500 text-sm mb-1">Function:</p>
                        <p className="text-white text-2xl font-mono font-bold break-words">
                            {functionInput || '0'}
                        </p>
                    </div>

                    {/* Angle Mode Toggle */}
                    <div className="flex gap-2 mb-3">
                        <button
                            onClick={() => setAngleMode('radians')}
                            className={`flex-1 py-2 rounded-lg text-xs font-bold transition-all ${
                                angleMode === 'radians'
                                    ? 'bg-blue-600 text-white'
                                    : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
                            }`}
                        >
                            Rad
                        </button>
                        <button
                            onClick={() => setAngleMode('degrees')}
                            className={`flex-1 py-2 rounded-lg text-xs font-bold transition-all ${
                                angleMode === 'degrees'
                                    ? 'bg-blue-600 text-white'
                                    : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
                            }`}
                        >
                            Deg
                        </button>
                    </div>

                    {/* Scientific Functions Grid */}
                    <div className="grid grid-cols-6 gap-2 mb-3">
                        {[
                            { label: '(', insert: '(' },
                            { label: ')', insert: ')' },
                            { label: 'sin', insert: 'sin(' },
                            { label: 'cos', insert: 'cos(' },
                            { label: 'tan', insert: 'tan(' },
                            { label: 'π', insert: 'pi' },
                            { label: 'x²', insert: 'x^2' },
                            { label: 'x³', insert: 'x^3' },
                            { label: '√', insert: 'sqrt(' },
                            { label: 'ln', insert: 'ln(' },
                            { label: 'log', insert: 'log(' },
                            { label: 'e', insert: 'e' },
                        ].map((btn) => (
                            <button
                                key={btn.label}
                                onClick={() => insertHelper(btn.insert)}
                                className="py-2 px-1 bg-slate-700 hover:bg-slate-600 text-white rounded-lg text-xs font-bold transition-all active:scale-95 touch-manipulation"
                            >
                                {btn.label}
                            </button>
                        ))}
                    </div>

                    {/* Number Pad + Operations */}
                    <div className="grid grid-cols-4 gap-2">
                        {/* Row 1 */}
                        <button
                            onClick={() => insertHelper('(')}
                            className="py-3 bg-slate-700 hover:bg-slate-600 text-white rounded-xl font-bold text-sm transition-all active:scale-95 touch-manipulation"
                        >
                            (
                        </button>
                        <button
                            onClick={() => insertHelper(')')}
                            className="py-3 bg-slate-700 hover:bg-slate-600 text-white rounded-xl font-bold text-sm transition-all active:scale-95 touch-manipulation"
                        >
                            )
                        </button>
                        <button
                            onClick={() => setFunctionInput('')}
                            className="py-3 bg-slate-700 hover:bg-slate-600 text-white rounded-xl font-bold text-sm transition-all active:scale-95 touch-manipulation col-span-2"
                        >
                            AC (Clear)
                        </button>

                        {/* Row 2 - 7,8,9 and divide */}
                        <button
                            onClick={() => insertHelper('7')}
                            className="py-3 bg-slate-700 hover:bg-slate-600 text-white rounded-xl font-bold text-lg transition-all active:scale-95 touch-manipulation"
                        >
                            7
                        </button>
                        <button
                            onClick={() => insertHelper('8')}
                            className="py-3 bg-slate-700 hover:bg-slate-600 text-white rounded-xl font-bold text-lg transition-all active:scale-95 touch-manipulation"
                        >
                            8
                        </button>
                        <button
                            onClick={() => insertHelper('9')}
                            className="py-3 bg-slate-700 hover:bg-slate-600 text-white rounded-xl font-bold text-lg transition-all active:scale-95 touch-manipulation"
                        >
                            9
                        </button>
                        <button
                            onClick={() => insertHelper(' / ')}
                            className="py-3 bg-orange-500 hover:bg-orange-600 text-white rounded-xl font-bold text-lg transition-all active:scale-95 touch-manipulation"
                        >
                            ÷
                        </button>

                        {/* Row 3 - 4,5,6 and multiply */}
                        <button
                            onClick={() => insertHelper('4')}
                            className="py-3 bg-slate-700 hover:bg-slate-600 text-white rounded-xl font-bold text-lg transition-all active:scale-95 touch-manipulation"
                        >
                            4
                        </button>
                        <button
                            onClick={() => insertHelper('5')}
                            className="py-3 bg-slate-700 hover:bg-slate-600 text-white rounded-xl font-bold text-lg transition-all active:scale-95 touch-manipulation"
                        >
                            5
                        </button>
                        <button
                            onClick={() => insertHelper('6')}
                            className="py-3 bg-slate-700 hover:bg-slate-600 text-white rounded-xl font-bold text-lg transition-all active:scale-95 touch-manipulation"
                        >
                            6
                        </button>
                        <button
                            onClick={() => insertHelper(' * ')}
                            className="py-3 bg-orange-500 hover:bg-orange-600 text-white rounded-xl font-bold text-lg transition-all active:scale-95 touch-manipulation"
                        >
                            ×
                        </button>

                        {/* Row 4 - 1,2,3 and minus */}
                        <button
                            onClick={() => insertHelper('1')}
                            className="py-3 bg-slate-700 hover:bg-slate-600 text-white rounded-xl font-bold text-lg transition-all active:scale-95 touch-manipulation"
                        >
                            1
                        </button>
                        <button
                            onClick={() => insertHelper('2')}
                            className="py-3 bg-slate-700 hover:bg-slate-600 text-white rounded-xl font-bold text-lg transition-all active:scale-95 touch-manipulation"
                        >
                            2
                        </button>
                        <button
                            onClick={() => insertHelper('3')}
                            className="py-3 bg-slate-700 hover:bg-slate-600 text-white rounded-xl font-bold text-lg transition-all active:scale-95 touch-manipulation"
                        >
                            3
                        </button>
                        <button
                            onClick={() => insertHelper(' - ')}
                            className="py-3 bg-orange-500 hover:bg-orange-600 text-white rounded-xl font-bold text-lg transition-all active:scale-95 touch-manipulation"
                        >
                            −
                        </button>

                        {/* Row 5 - 0, decimal, backspace and plus */}
                        <button
                            onClick={() => insertHelper('0')}
                            className="py-3 bg-slate-700 hover:bg-slate-600 text-white rounded-xl font-bold text-lg transition-all active:scale-95 touch-manipulation col-span-2"
                        >
                            0
                        </button>
                        <button
                            onClick={() => insertHelper('.')}
                            className="py-3 bg-slate-700 hover:bg-slate-600 text-white rounded-xl font-bold text-lg transition-all active:scale-95 touch-manipulation"
                        >
                            .
                        </button>
                        <button
                            onClick={() => setFunctionInput(prev => prev.slice(0, -1))}
                            className="py-3 bg-red-600 hover:bg-red-700 text-white rounded-xl font-bold text-lg transition-all active:scale-95 touch-manipulation"
                        >
                            ⌫
                        </button>

                        {/* Row 6 - Plus (full width on second row) */}
                        <button
                            onClick={() => insertHelper(' + ')}
                            className="py-3 bg-orange-500 hover:bg-orange-600 text-white rounded-xl font-bold text-lg transition-all active:scale-95 touch-manipulation col-span-4"
                        >
                            +
                        </button>
                    </div>
                </div>

                {/* All CAPS Functions - BELOW KEYBOARD */}
                <div className="flex-1 overflow-y-auto">
                    <p className="text-sm font-bold text-slate-800 mb-3">
                        {CAPS_FUNCTIONS[selectedGrade].icon} {CAPS_FUNCTIONS[selectedGrade].label}
                    </p>
                    <div className="space-y-2">
                        {CAPS_FUNCTIONS[selectedGrade].functions.map((fn, i) => (
                            <button
                                key={i}
                                onClick={() => quickPlot(fn.formula, fn.name)}
                                className="w-full p-3 bg-white hover:bg-slate-50 
                                         rounded-xl text-left border-2 border-slate-200
                                         hover:border-indigo-400
                                         transition-all active:scale-98 touch-manipulation
                                         shadow-sm min-h-[72px]"
                            >
                                <div className="flex justify-between items-start gap-2">
                                    <div className="flex-1">
                                        <div className="text-sm font-bold text-slate-900 mb-1">
                                            {fn.name} • {fn.topic}
                                        </div>
                                        <div className="text-xs text-slate-600">
                                            <LatexRenderer content={`y = ${formatForLatex(fn.formula)}`} />
                                        </div>
                                    </div>
                                </div>
                            </button>
                        ))}
                    </div>
                </div>

                {/* Plot Button */}
                <button
                    onClick={() => {
                        if (!functionInput.trim()) {
                            toast.error('Empty input', 'Enter a function first');
                            return;
                        }
                        plotFunction(functionInput, customBounds);
                        toast.success('Plotted!', 'Function added to graph');
                        setDrawerState('collapsed');
                    }}
                    disabled={!functionInput.trim()}
                    className="w-full py-4 bg-gradient-to-r from-green-500 to-indigo-600 hover:from-green-600 hover:to-indigo-700 disabled:from-gray-400 disabled:to-gray-400 text-white rounded-xl font-bold text-lg shadow-lg transition-all active:scale-95 disabled:opacity-50 touch-manipulation"
                >
                    ✓ Plot Function
                </button>
            </div>
        );
    };

    return (
        <div className="fixed inset-0 z-50 bg-white text-slate-900 font-sans flex flex-col">
            {/* MINIMAL HEADER */}
            <div className="h-14 bg-gradient-to-r from-green-600 to-yellow-500 text-white flex items-center justify-between px-4 shrink-0 z-30 shadow-md">
                <div className="flex items-center gap-3">
                    <button 
                        onClick={handleBack} 
                        className="p-2 rounded-lg hover:bg-white/10 transition-colors touch-manipulation active:scale-95"
                    >
                        <Icons.ArrowLeft className="w-5 h-5" />
                    </button>
                    <div>
                        <span className="text-base font-bold">
                            {plotCommands.length > 0 ? `${plotCommands.length} ${plotCommands.length === 1 ? 'Graph' : 'Graphs'}` : 'Graphing Lab'}
                        </span>
                        {!navigator.onLine && (
                            <span className="ml-2 text-xs bg-orange-500 px-2 py-0.5 rounded-full">
                                📴 Offline
                            </span>
                        )}
                    </div>
                </div>
                <div className="flex items-center gap-2">
                    <span className="text-xs bg-white/20 px-2 py-1 rounded-md hidden sm:block">
                        📊 {(sessionDataUsage / 1024).toFixed(1)}KB
                    </span>
                    
                    {/* Angle Mode indicator */}
                    <span className="text-xs bg-blue-500 px-2 py-1 rounded-md font-bold">
                        {angleMode === 'radians' ? '📐 Rad' : '° Deg'}
                    </span>
                    
                    {/* Lock indicator */}
                    {isLockingEnabled && (
                        <span className="text-xs bg-orange-500 px-2 py-1 rounded-md font-bold">
                            🔒 Locked
                        </span>
                    )}
                    
                    {/* Features Menu Button */}
                    <div className="relative">
                        <button 
                            onClick={() => setShowFeaturesMenu(!showFeaturesMenu)}
                            className="px-3 py-1.5 bg-slate-600 hover:bg-slate-700 rounded-lg text-xs font-bold flex items-center gap-1 touch-manipulation active:scale-95 transition-all"
                            title="Features & Settings"
                        >
                            ⚙️ Settings
                        </button>
                        
                        {/* Features Menu Dropdown */}
                        {showFeaturesMenu && (
                            <div className="absolute right-0 mt-2 w-80 bg-white border-2 border-slate-300 rounded-2xl shadow-2xl p-4 z-50 text-slate-900">
                                <div className="flex items-center justify-between mb-3">
                                    <h3 className="text-sm font-bold">Features</h3>
                                    <button 
                                        onClick={() => setShowFeaturesMenu(false)}
                                        className="text-slate-400 hover:text-slate-600 text-lg"
                                    >
                                        ✕
                                    </button>
                                </div>
                                
                                <div className="space-y-3 border-b border-slate-200 pb-3 mb-3">
                                    <h4 className="text-xs font-bold text-slate-600 uppercase">Graph Display</h4>
                                    <label className="flex items-center gap-2 cursor-pointer p-2 rounded-lg hover:bg-slate-100">
                                        <input 
                                            type="checkbox" 
                                            checked={enabledFeatures.grid}
                                            onChange={(e) => setEnabledFeatures({...enabledFeatures, grid: e.target.checked})}
                                            className="w-4 h-4"
                                        />
                                        <span className="text-sm">📐 Show Grid</span>
                                    </label>
                                    <label className="flex items-center gap-2 cursor-pointer p-2 rounded-lg hover:bg-slate-100">
                                        <input 
                                            type="checkbox" 
                                            checked={enabledFeatures.axes}
                                            onChange={(e) => setEnabledFeatures({...enabledFeatures, axes: e.target.checked})}
                                            className="w-4 h-4"
                                        />
                                        <span className="text-sm">➕ Show Axes</span>
                                    </label>
                                    <label className="flex items-center gap-2 cursor-pointer p-2 rounded-lg hover:bg-slate-100">
                                        <input 
                                            type="checkbox" 
                                            checked={enabledFeatures.labels}
                                            onChange={(e) => setEnabledFeatures({...enabledFeatures, labels: e.target.checked})}
                                            className="w-4 h-4"
                                        />
                                        <span className="text-sm">1️⃣ Axis Labels</span>
                                    </label>
                                    <label className="flex items-center gap-2 cursor-pointer p-2 rounded-lg hover:bg-slate-100">
                                        <input 
                                            type="checkbox" 
                                            checked={enabledFeatures.functionLabel}
                                            onChange={(e) => setEnabledFeatures({...enabledFeatures, functionLabel: e.target.checked})}
                                            className="w-4 h-4"
                                        />
                                        <span className="text-sm">ƒ Function Label</span>
                                    </label>
                                    <label className="flex items-center gap-2 cursor-pointer p-2 rounded-lg hover:bg-slate-100">
                                        <input 
                                            type="checkbox" 
                                            checked={enabledFeatures.criticalPoints}
                                            onChange={(e) => setEnabledFeatures({...enabledFeatures, criticalPoints: e.target.checked})}
                                            className="w-4 h-4"
                                        />
                                        <span className="text-sm">📍 Critical Points</span>
                                    </label>
                                    <label className="flex items-center gap-2 cursor-pointer p-2 rounded-lg hover:bg-slate-100">
                                        <input 
                                            type="checkbox" 
                                            checked={enabledFeatures.domainRangeDisplay}
                                            onChange={(e) => setEnabledFeatures({...enabledFeatures, domainRangeDisplay: e.target.checked})}
                                            className="w-4 h-4"
                                        />
                                        <span className="text-sm">📏 Domain & Range Info</span>
                                    </label>
                                </div>
                                
                                <div className="space-y-3 border-b border-slate-200 pb-3 mb-3">
                                    <h4 className="text-xs font-bold text-slate-600 uppercase">Angle Mode (Trig Functions)</h4>
                                    <div className="flex gap-2">
                                        <button
                                            onClick={() => setAngleMode('radians')}
                                            className={`flex-1 py-2 rounded-lg text-xs font-bold transition-all ${
                                                angleMode === 'radians' 
                                                    ? 'bg-indigo-600 text-white' 
                                                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                                            }`}
                                        >
                                            📐 Radians
                                        </button>
                                        <button
                                            onClick={() => setAngleMode('degrees')}
                                            className={`flex-1 py-2 rounded-lg text-xs font-bold transition-all ${
                                                angleMode === 'degrees' 
                                                    ? 'bg-indigo-600 text-white' 
                                                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                                            }`}
                                        >
                                            ° Degrees
                                        </button>
                                    </div>
                                    <p className="text-xs text-slate-500 italic">
                                        {angleMode === 'radians' 
                                            ? 'Inputs like sin(π/2) = 1' 
                                            : 'Inputs like sin(90) = 1'}
                                    </p>
                                </div>
                                
                                <div className="space-y-3 border-b border-slate-200 pb-3 mb-3">
                                    <h4 className="text-xs font-bold text-slate-600 uppercase">Domain & Range</h4>
                                    
                                    {/* Manual Input Fields */}
                                    <div className="grid grid-cols-2 gap-2 mb-3">
                                        <div>
                                            <label className="text-xs font-semibold text-slate-600">Min X</label>
                                            <input
                                                type="number"
                                                value={domainRangeInputs.minX}
                                                onChange={(e) => setDomainRangeInputs({...domainRangeInputs, minX: e.target.value})}
                                                className="w-full px-2 py-1.5 border border-slate-300 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
                                                placeholder="-10"
                                            />
                                        </div>
                                        <div>
                                            <label className="text-xs font-semibold text-slate-600">Max X</label>
                                            <input
                                                type="number"
                                                value={domainRangeInputs.maxX}
                                                onChange={(e) => setDomainRangeInputs({...domainRangeInputs, maxX: e.target.value})}
                                                className="w-full px-2 py-1.5 border border-slate-300 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
                                                placeholder="10"
                                            />
                                        </div>
                                        <div>
                                            <label className="text-xs font-semibold text-slate-600">Min Y</label>
                                            <input
                                                type="number"
                                                value={domainRangeInputs.minY}
                                                onChange={(e) => setDomainRangeInputs({...domainRangeInputs, minY: e.target.value})}
                                                className="w-full px-2 py-1.5 border border-slate-300 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
                                                placeholder="-10"
                                            />
                                        </div>
                                        <div>
                                            <label className="text-xs font-semibold text-slate-600">Max Y</label>
                                            <input
                                                type="number"
                                                value={domainRangeInputs.maxY}
                                                onChange={(e) => setDomainRangeInputs({...domainRangeInputs, maxY: e.target.value})}
                                                className="w-full px-2 py-1.5 border border-slate-300 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
                                                placeholder="10"
                                            />
                                        </div>
                                    </div>
                                    
                                    <button
                                        onClick={applyCustomBounds}
                                        className="w-full py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg text-xs font-bold transition-all"
                                    >
                                        ✓ Apply & Lock
                                    </button>
                                    
                                    {isLockingEnabled ? (
                                        <button
                                            onClick={unlockBounds}
                                            className="w-full py-2 bg-orange-500 hover:bg-orange-600 text-white rounded-lg text-xs font-bold transition-all"
                                        >
                                            🔓 Unlock Bounds
                                        </button>
                                    ) : (
                                        <button
                                            onClick={lockCurrentBounds}
                                            className="w-full py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold transition-all"
                                        >
                                            🔒 Lock Current Bounds
                                        </button>
                                    )}
                                    {isLockingEnabled && (
                                        <div className="text-xs text-slate-600 p-2 bg-slate-50 rounded-lg">
                                            <p className="font-bold mb-1">Locked Bounds:</p>
                                            <p>X: [{lockedBounds.minX?.toFixed(2)}, {lockedBounds.maxX?.toFixed(2)}]</p>
                                            <p>Y: [{lockedBounds.minY?.toFixed(2)}, {lockedBounds.maxY?.toFixed(2)}]</p>
                                        </div>
                                    )}
                                </div>
                                
                                <div className="space-y-2">
                                    <h4 className="text-xs font-bold text-slate-600 uppercase">Actions</h4>
                                    <button
                                        onClick={handleWhatsAppShare}
                                        disabled={plotCommands.length === 0}
                                        className="w-full py-2 bg-green-500 hover:bg-green-600 disabled:bg-gray-400 disabled:opacity-50 text-white rounded-lg text-xs font-bold transition-all"
                                    >
                                        📱 Share on WhatsApp
                                    </button>
                                    <button
                                        onClick={handleSaveGraph}
                                        disabled={plotCommands.length === 0}
                                        className="w-full py-2 bg-indigo-600 hover:bg-indigo-700 disabled:bg-gray-400 disabled:opacity-50 text-white rounded-lg text-xs font-bold transition-all"
                                    >
                                        💾 Save Graph
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* CLEAN GRAPH CANVAS - Full Screen */}
            <div className="flex-1 relative bg-white overflow-hidden">
                <Viewport 
                    payload={{
                        mode: 'scientific', 
                        data: canvasState.data || canvasState,
                        title: '',
                        theme: 'paper',
                        incremental: true,
                        showGrid: enabledFeatures.grid,
                        showAxes: enabledFeatures.axes,
                        showLabels: enabledFeatures.labels,
                        showCriticalPoints: enabledFeatures.criticalPoints,
                        isLocked: isLockingEnabled
                    }}
                    subject=""
                    angleMode={angleMode}
                    hideHud={true}
                />

                {/* Floating Function Label - Only if enabled */}
                {plotCommands.length > 0 && enabledFeatures.functionLabel && (
                    <div className="absolute top-4 left-4 bg-white/90 backdrop-blur-sm px-3 py-2 rounded-lg shadow-md border border-slate-200">
                        {plotCommands.map((cmd: any, i: number) => (
                            <div key={i} className="flex items-center gap-2 text-sm">
                                <span className="w-2 h-2 rounded-full bg-indigo-500"></span>
                                <span className="font-mono text-slate-700">f(x) = {cmd.formula}</span>
                            </div>
                        ))}
                    </div>
                )}

                {/* Domain & Range Display - Bottom Left */}
                {enabledFeatures.domainRangeDisplay && (
                    <div className="absolute bottom-4 left-4 bg-white/90 backdrop-blur-sm px-3 py-2 rounded-lg shadow-md border border-slate-200">
                        <div className="text-xs space-y-1">
                            <div className="flex items-center gap-2">
                                <span className="font-bold text-slate-600">Domain:</span>
                                <span className="font-mono text-slate-900">
                                    [{customBounds.minX?.toFixed(1)}, {customBounds.maxX?.toFixed(1)}]
                                </span>
                            </div>
                            <div className="flex items-center gap-2">
                                <span className="font-bold text-slate-600">Range:</span>
                                <span className="font-mono text-slate-900">
                                    [{customBounds.minY?.toFixed(1)}, {customBounds.maxY?.toFixed(1)}]
                                </span>
                            </div>
                        </div>
                    </div>
                )}

                {/* Chat FAB - Single Primary Action */}
                <button
                    onClick={() => setShowChatPanel(!showChatPanel)}
                    className={`
                        fixed bottom-32 right-4 md:bottom-24 md:right-8 
                        w-16 h-16 rounded-full shadow-2xl
                        flex items-center justify-center text-3xl
                        active:scale-95 transition-all touch-manipulation z-20
                        ${showChatPanel 
                            ? 'bg-slate-600 hover:bg-slate-700' 
                            : 'bg-gradient-to-br from-indigo-600 to-purple-600 hover:shadow-indigo-500/50'
                        }
                    `}
                    title="Chat with Thandi"
                >
                    💬
                </button>
            </div>

            {/* BOTTOM DRAWER */}
            <div 
                className={`
                    fixed bottom-0 left-0 right-0 bg-white
                    rounded-t-3xl shadow-2xl border-t-4 border-indigo-500
                    transition-all duration-300 ease-out z-30
                    ${drawerState === 'collapsed' ? 'h-24' : drawerState === 'half' ? 'h-[55vh]' : 'h-[85vh]'}
                    md:rounded-t-none md:relative md:h-auto md:border-t-0 md:border-l-4
                `}
            >
                {/* Swipe Handle (Mobile Only) */}
                <div 
                    className="md:hidden flex justify-center py-3 cursor-pointer touch-manipulation"
                    onClick={toggleDrawer}
                >
                    <div className="w-12 h-1.5 bg-slate-300 rounded-full"></div>
                </div>

                {/* Input Bar */}
                <div className="border-b border-slate-200 px-4 py-3">
                    <div className="flex items-center gap-2">
                        <div className="flex-1 flex items-center bg-slate-50 border-2 border-slate-200 rounded-xl px-3 py-2 focus-within:border-indigo-500 transition-colors">
                            <span className="text-sm font-bold text-slate-500 mr-2">f(x) =</span>
                            <input
                                value={functionInput}
                                onChange={(e) => {
                                    setFunctionInput(e.target.value);
                                    if (formulaError) setFormulaError(null);
                                }}
                                onKeyDown={(e) => e.key === 'Enter' && handlePlot()}
                                onFocus={() => drawerState === 'collapsed' && setDrawerState('half')}
                                placeholder="Enter function..."
                                className="flex-1 bg-transparent text-base outline-none font-mono text-slate-900"
                                autoComplete="off"
                            />
                            {functionInput && (
                                <button
                                    onClick={() => setFunctionInput('')}
                                    className="p-1 text-slate-400 hover:text-slate-600 transition-colors"
                                >
                                    <Icons.X className="w-4 h-4" />
                                </button>
                            )}
                        </div>
                        <button
                            onClick={handlePlot}
                            disabled={!functionInput.trim()}
                            className="px-6 py-3 bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 disabled:text-slate-500 text-white rounded-xl text-sm font-bold transition-all active:scale-95 touch-manipulation shadow-md disabled:shadow-none min-h-[48px]"
                        >
                            Plot →
                        </button>
                    </div>
                    {formulaError && (
                        <div className="mt-2 px-3 py-2 text-xs text-red-600 bg-red-50 rounded-lg border border-red-200">
                            {formulaError}
                        </div>
                    )}
                </div>

                {/* Drawer Content */}
                <div className="overflow-y-auto" style={{ height: drawerState === 'collapsed' ? '0' : 'calc(100% - 120px)' }}>
                    {showChatPanel ? (
                        renderChatPanel()
                    ) : plotCommands.length > 0 && drawerState !== 'full' ? (
                        // Show plotted functions when collapsed/half and has plots
                        <div className="p-4">
                            <p className="text-sm font-bold text-slate-800 mb-3">PLOTTED FUNCTIONS</p>
                            <div className="space-y-2">
                                {plotCommands.map((cmd: any, i: number) => (
                                    <div 
                                        key={`${cmd.formula}-${i}`} 
                                        className="flex items-center gap-3 p-3 bg-slate-50 rounded-xl border border-slate-200"
                                    >
                                        <span className="w-3 h-3 rounded-full bg-indigo-500 flex-shrink-0"></span>
                                        <div className="flex-1 text-sm text-slate-900 font-mono">
                                            <LatexRenderer content={`y = ${formatForLatex(cmd.formula)}`} />
                                        </div>
                                        <button
                                            onClick={() => removePlotAtIndex(i)}
                                            className="p-2 text-slate-400 hover:text-red-600 transition-colors touch-manipulation"
                                            title="Remove"
                                        >
                                            <Icons.X className="w-5 h-5" />
                                        </button>
                                    </div>
                                ))}
                            </div>
                            {drawerState === 'half' && (
                                <button 
                                    onClick={() => setDrawerState('full')}
                                    className="w-full mt-4 py-3 text-sm font-semibold text-indigo-600 hover:text-indigo-800 transition-colors"
                                >
                                    Add More Functions ↑
                                </button>
                            )}
                        </div>
                    ) : (
                        renderMobilePanel()
                    )}
                </div>
            </div>

            {/* Tools Panel Desktop Only */}
            {showToolsPanel && (
                <div className="hidden md:block absolute right-4 bottom-24 w-80 bg-white border border-slate-300 rounded-2xl shadow-xl p-4 z-20">
                    <div className="flex items-center justify-between mb-3">
                        <span className="text-sm font-bold text-slate-800">TOOLS</span>
                        <button onClick={() => setShowToolsPanel(false)} className="text-slate-400 hover:text-slate-600">
                            <Icons.X className="w-5 h-5" />
                        </button>
                    </div>
                    <div className="space-y-2">
                        <button
                            onClick={() => applyBoundsPreset('zoom-in')}
                            className="w-full py-2 bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded-lg text-sm font-semibold"
                        >
                            Zoom In
                        </button>
                        <button
                            onClick={() => applyBoundsPreset('zoom-out')}
                            className="w-full py-2 bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded-lg text-sm font-semibold"
                        >
                            Zoom Out
                        </button>
                        <button
                            onClick={() => applyBoundsPreset('default')}
                            className="w-full py-2 bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded-lg text-sm font-semibold"
                        >
                            Reset View
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
};

export default GraphingTutor;
