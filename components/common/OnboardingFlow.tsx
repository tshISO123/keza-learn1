
import React, { useState } from 'react';
import { useAuthStore, useUiStore } from '../../services/store';
import { UserRole } from '../../types';
import { Icons } from './Icons';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from './DesignSystem';

export const OnboardingFlow = () => {
    const { currentUser } = useAuthStore();
    const { hasSeenOnboarding, completeOnboarding } = useUiStore();
    const [step, setStep] = useState(0);

    if (!currentUser || hasSeenOnboarding) return null;

    const getSteps = (role: UserRole) => {
        const commonSteps = [
            {
                title: "Welcome to KezaLearn",
                description: "Your new AI-powered educational platform designed for the South African curriculum.",
                icon: <div className="text-5xl text-keza-primary-600"><Icons.GraduationCap /></div>,
                color: "bg-keza-primary-50"
            }
        ];

        const roleSteps = {
            [UserRole.STUDENT]: [
                {
                    title: "Meet Thandi, Your AI Tutor",
                    description: "Stuck on a problem? Thandi is available 24/7 to explain concepts, guide you through math problems, and help you prep for exams.",
                    icon: <div className="text-5xl text-purple-500"><Icons.Sparkle /></div>,
                    color: "bg-purple-50"
                },
                {
                    title: "Track Your Mastery",
                    description: "See exactly which topics you've mastered and where you need more practice. Watch your progress bars turn green!",
                    icon: <div className="text-5xl text-green-500"><Icons.Target /></div>,
                    color: "bg-green-50"
                }
            ],
            [UserRole.TEACHER]: [
                {
                    title: "Automated Grading & Insights",
                    description: "Instant feedback on student performance. Identify at-risk students before they fall behind.",
                    icon: <div className="text-5xl text-blue-500"><Icons.ChartBar /></div>,
                    color: "bg-blue-50"
                },
                {
                    title: "AI Curriculum Builder",
                    description: "Generate lesson plans, quizzes, and resources aligned to CAPS in seconds using our generative AI tools.",
                    icon: <div className="text-5xl text-orange-500"><Icons.MagicWand /></div>,
                    color: "bg-orange-50"
                }
            ],
            [UserRole.HEADMASTER]: [
                {
                    title: "School-Wide Analytics",
                    description: "Get a bird's-eye view of teacher performance, student attendance, and academic trends.",
                    icon: <div className="text-5xl text-red-500"><Icons.Buildings /></div>,
                    color: "bg-red-50"
                },
                {
                    title: "Risk Monitor",
                    description: "Proactively identify students and subjects that need intervention using AI predictive analysis.",
                    icon: <div className="text-5xl text-yellow-500"><Icons.Warning /></div>,
                    color: "bg-yellow-50"
                }
            ],
            [UserRole.PARENT]: [
                {
                    title: "Monitor Progress",
                    description: "Stay updated on your child's academic journey, assignments, and areas where they might need support.",
                    icon: <div className="text-5xl text-indigo-500"><Icons.Family /></div>,
                    color: "bg-indigo-50"
                }
            ],
            [UserRole.ADMIN]: []
        };

        return [...commonSteps, ...(roleSteps[role] || [])];
    };

    const steps = getSteps(currentUser.role);
    const currentStepData = steps[step];

    const handleNext = () => {
        if (step < steps.length - 1) {
            setStep(step + 1);
        } else {
            completeOnboarding();
        }
    };

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
            <motion.div 
                initial={{ opacity: 0, scale: 0.9, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                className="bg-white dark:bg-[#1E293B] w-full max-w-md rounded-[32px] overflow-hidden shadow-2xl relative"
            >
                {/* Decorative Background */}
                <div className={`absolute top-0 inset-x-0 h-32 ${currentStepData.color} dark:bg-white/5 transition-colors duration-500`}></div>
                
                <div className="relative pt-10 px-8 pb-8 flex flex-col items-center text-center h-full">
                    {/* Icon Container */}
                    <motion.div 
                        key={step}
                        initial={{ scale: 0.5, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        transition={{ type: "spring", stiffness: 260, damping: 20 }}
                        className="w-24 h-24 bg-white dark:bg-[#0F172A] rounded-full shadow-lg flex items-center justify-center mb-6 relative z-10"
                    >
                        {currentStepData.icon}
                    </motion.div>

                    {/* Content */}
                    <AnimatePresence mode='wait'>
                        <motion.div
                            key={step}
                            initial={{ opacity: 0, x: 20 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, x: -20 }}
                            transition={{ duration: 0.2 }}
                            className="space-y-3 min-h-[140px]"
                        >
                            <h2 className="text-2xl font-extrabold text-gray-900 dark:text-white font-display">
                                {currentStepData.title}
                            </h2>
                            <p className="text-gray-500 dark:text-gray-400 text-sm leading-relaxed">
                                {currentStepData.description}
                            </p>
                        </motion.div>
                    </AnimatePresence>

                    {/* Dots Indicator */}
                    <div className="flex gap-2 mb-8 mt-4">
                        {steps.map((_, i) => (
                            <div 
                                key={i} 
                                className={`h-2 rounded-full transition-all duration-300 ${i === step ? 'w-6 bg-keza-primary-600' : 'w-2 bg-gray-200 dark:bg-white/10'}`}
                            />
                        ))}
                    </div>

                    {/* Actions */}
                    <div className="flex w-full gap-3">
                        <button 
                            onClick={completeOnboarding}
                            className="flex-1 py-3 text-sm font-bold text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 transition-colors"
                        >
                            Skip
                        </button>
                        <Button 
                            onClick={handleNext}
                            className="flex-[2] shadow-lg shadow-keza-primary-500/20"
                        >
                            {step === steps.length - 1 ? "Get Started" : "Next"}
                        </Button>
                    </div>
                </div>
            </motion.div>
        </div>
    );
};
