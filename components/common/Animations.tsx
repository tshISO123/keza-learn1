
import React from 'react';
import { motion, HTMLMotionProps } from 'framer-motion';

export const FadeIn = ({ children, delay = 0, className, ...props }: { children?: React.ReactNode, delay?: number, className?: string } & HTMLMotionProps<"div">) => (
  <motion.div
    initial={{ opacity: 0, y: 10 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ duration: 0.4, delay, ease: "easeOut" }}
    className={className}
    {...props}
  >
    {children}
  </motion.div>
);

export const ScaleIn = ({ children, delay = 0, className, ...props }: { children?: React.ReactNode, delay?: number, className?: string } & HTMLMotionProps<"div">) => (
  <motion.div
    initial={{ opacity: 0, scale: 0.95 }}
    animate={{ opacity: 1, scale: 1 }}
    transition={{ duration: 0.3, delay, ease: "backOut" }}
    className={className}
    {...props}
  >
    {children}
  </motion.div>
);

export const Skeleton = ({ className, height = "h-4", width = "w-full" }: { className?: string, height?: string, width?: string }) => (
  <motion.div 
    className={`bg-gray-200 rounded ${height} ${width} ${className || ''}`}
    animate={{ opacity: [0.5, 1, 0.5] }}
    transition={{ duration: 1.5, repeat: Infinity, ease: "easeInOut" }}
  />
);

export const TypingDots = () => (
  <div className="flex gap-1 items-center p-2">
    {[0, 1, 2].map((i) => (
      <motion.div
        key={i}
        className="w-1.5 h-1.5 bg-gray-400 rounded-full"
        animate={{ y: [0, -5, 0] }}
        transition={{ duration: 0.6, repeat: Infinity, delay: i * 0.2 }}
      />
    ))}
  </div>
);

export const ProcessingStepper = ({ steps = ["Analyzing context...", "Aligning with curriculum...", "Formulating response..."] }) => {
  const [index, setIndex] = React.useState(0);
  
  React.useEffect(() => {
    const interval = setInterval(() => {
        setIndex(prev => (prev + 1) % steps.length);
    }, 1800);
    return () => clearInterval(interval);
  }, [steps]);

  return (
    <div className="flex items-center gap-3 p-3 bg-gray-50 dark:bg-white/5 rounded-xl border border-gray-100 dark:border-white/5 w-fit animate-in fade-in">
        <div className="relative">
            <div className="w-4 h-4 border-2 border-indigo-500/30 border-t-indigo-500 rounded-full animate-spin"></div>
        </div>
        <div className="flex flex-col">
            <span className="text-[10px] font-black font-mono text-indigo-600 dark:text-indigo-400 uppercase tracking-widest leading-none">
                System Active
            </span>
            <span key={index} className="text-xs text-gray-500 dark:text-gray-400 font-medium animate-in slide-in-from-bottom-1 fade-in duration-300">
                {steps[index]}
            </span>
        </div>
    </div>
  );
};

export const SuccessCheck = () => (
  <svg viewBox="0 0 50 50" className="w-12 h-12 text-green-500">
    <motion.path
      fill="none"
      strokeWidth="4"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      d="M10 25 L22 37 L40 13"
      initial={{ pathLength: 0, opacity: 0 }}
      animate={{ pathLength: 1, opacity: 1 }}
      transition={{ duration: 0.5, ease: "easeInOut" }}
    />
  </svg>
);
