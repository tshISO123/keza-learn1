
import React from 'react';
import { Icons } from './Icons';
import { motion, HTMLMotionProps } from 'framer-motion';

// --- Typography ---
export const Typography = {
  H1: ({ children, className, ...props }: React.HTMLAttributes<HTMLHeadingElement> & { children?: React.ReactNode }) => (
    <h1 className={`text-xl md:text-2xl lg:text-3xl font-bold font-display text-slate-900 dark:text-slate-100 tracking-tight leading-tight ${className || ''}`} {...props}>{children}</h1>
  ),
  H2: ({ children, className, ...props }: React.HTMLAttributes<HTMLHeadingElement> & { children?: React.ReactNode }) => (
    <h2 className={`text-lg md:text-xl lg:text-2xl font-bold font-display text-slate-900 dark:text-slate-100 tracking-tight ${className || ''}`} {...props}>{children}</h2>
  ),
  H3: ({ children, className, ...props }: React.HTMLAttributes<HTMLHeadingElement> & { children?: React.ReactNode }) => (
    <h3 className={`text-lg md:text-xl font-bold font-display text-slate-900 dark:text-slate-200 ${className || ''}`} {...props}>{children}</h3>
  ),
  Body: ({ children, className, ...props }: React.HTMLAttributes<HTMLParagraphElement> & { children?: React.ReactNode }) => (
    <p className={`text-sm md:text-[15px] font-sans text-slate-600 dark:text-slate-300 leading-relaxed ${className || ''}`} {...props}>{children}</p>
  ),
  Caption: ({ children, className, ...props }: React.HTMLAttributes<HTMLParagraphElement> & { children?: React.ReactNode }) => (
    <p className={`text-[11px] md:text-xs text-slate-500 dark:text-slate-400 font-bold font-sans uppercase tracking-wider ${className || ''}`} {...props}>{children}</p>
  ),
};

// --- Button ---
type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger' | 'surface' | 'gradient';
  size?: 'sm' | 'md' | 'lg' | 'xl';
  isLoading?: boolean;
  icon?: React.ReactNode;
};

export const Button = ({ children, variant = 'primary', size = 'md', isLoading, icon, className, ...props }: ButtonProps) => {
  const baseStyle = "relative font-semibold rounded-xl transition-all duration-200 flex items-center justify-center gap-2 active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none tracking-normal font-sans focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 dark:focus:ring-offset-gray-900 overflow-hidden";
  
  const variants = {
    primary: "bg-indigo-600 hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-400 text-white shadow-lg shadow-indigo-500/20 border border-transparent",
    gradient: "bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white shadow-xl shadow-indigo-500/30 border border-transparent",
    secondary: "bg-emerald-500 hover:bg-emerald-600 text-white shadow-lg shadow-emerald-500/20 border border-transparent",
    surface: "bg-white text-slate-900 hover:bg-slate-50 border-white shadow-lg hover:shadow-xl", // High contrast for dark backgrounds
    outline: "bg-transparent border-2 border-gray-200 dark:border-white/10 text-slate-600 dark:text-slate-200 hover:border-indigo-500 hover:text-indigo-600 dark:hover:border-indigo-400 dark:hover:text-indigo-400",
    ghost: "bg-transparent text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-white/5 border border-transparent",
    danger: "bg-red-50 hover:bg-red-100 text-red-600 border border-transparent dark:bg-red-900/20 dark:text-red-400 dark:hover:bg-red-900/30"
  };

  const sizes = {
    sm: "px-3 sm:px-3.5 py-2 sm:py-2 text-xs sm:text-sm min-h-[40px] sm:min-h-[44px]",
    md: "px-4 sm:px-4.5 py-2.5 sm:py-2.5 text-sm min-h-[44px] sm:min-h-[46px]",
    lg: "px-5 sm:px-6 py-2.5 sm:py-3 text-sm sm:text-base min-h-[46px] sm:min-h-[50px]",
    xl: "px-6 sm:px-8 py-3 sm:py-3.5 text-base sm:text-base min-h-[48px] sm:min-h-[54px]"
  };

  return (
    <button 
      className={`${baseStyle} ${variants[variant]} ${sizes[size]} ${className || ''}`}
      disabled={isLoading || props.disabled}
      aria-busy={isLoading}
      {...props}
    >
      {isLoading ? (
        <div className="absolute inset-0 flex items-center justify-center bg-inherit">
           <div className="w-5 h-5 border-2 border-current border-t-transparent rounded-full animate-spin"></div>
        </div>
      ) : null}
      
      <span className={`flex items-center gap-2 ${isLoading ? 'opacity-0' : 'opacity-100'}`}>
        {icon && <span className="text-base leading-none">{icon}</span>}
        {children}
      </span>
    </button>
  );
};

// --- Card ---
export const Card = ({ children, className, onClick, ...props }: HTMLMotionProps<"div">) => (
  <motion.div 
    onClick={onClick}
    initial={{ opacity: 0, y: 10 }}
    animate={{ opacity: 1, y: 0 }}
    whileHover={onClick ? { y: -4, boxShadow: "0 20px 40px -4px rgba(0,0,0,0.1)" } : undefined}
    transition={{ type: "spring", stiffness: 300, damping: 25 }}
    className={`
        bg-white dark:bg-[#1E293B]
      w-full rounded-[20px] md:rounded-[24px]
        border border-gray-200 dark:border-white/5
        shadow-soft transition-all duration-300
        ${onClick ? 'cursor-pointer' : ''}
        ${className || ''}
    `}
    {...props}
  >
    {children}
  </motion.div>
);

// --- Badge ---
export const Badge = ({ children, color = 'neutral', className }: { children?: React.ReactNode, color?: 'primary' | 'secondary' | 'success' | 'warning' | 'danger' | 'neutral', className?: string }) => {
  const styles = {
    primary: "bg-indigo-50 dark:bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 border-indigo-100 dark:border-indigo-500/20",
    secondary: "bg-teal-50 dark:bg-teal-500/10 text-teal-700 dark:text-teal-300 border-teal-100 dark:border-teal-500/20",
    success: "bg-green-50 dark:bg-green-500/10 text-green-700 dark:text-green-300 border-green-100 dark:border-green-500/20",
    warning: "bg-amber-50 dark:bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-100 dark:border-amber-500/20",
    danger: "bg-red-50 dark:bg-red-500/10 text-red-700 dark:text-red-300 border-red-100 dark:border-red-500/20",
    neutral: "bg-gray-100 dark:bg-white/5 text-slate-500 dark:text-slate-400 border-gray-200 dark:border-white/10",
  };

  return (
    <span className={`inline-flex items-center px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider border ${styles[color]} ${className || ''}`}>
      {children}
    </span>
  );
};

// --- Input ---
export const Input = ({ label, icon, error, className, id: providedId, ...props }: React.InputHTMLAttributes<HTMLInputElement> & { label?: string, icon?: React.ReactNode, error?: string }) => {
  const id = providedId || props.name || Math.random().toString(36).substr(2, 9);

  return (
    <div className={`space-y-1.5 w-full ${className || ''}`}>
      <div className="relative group w-full">
        {icon && (
          <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-400 dark:text-slate-500 transition-colors z-10 group-focus-within:text-indigo-500">
            {icon}
          </div>
        )}
        <input
          id={id}
          className={`
            peer block w-full rounded-xl border 
            ${error ? 'border-red-500/30 bg-red-50/50' : 'border-gray-200 dark:border-white/5 bg-white dark:bg-black/20 focus:border-indigo-500/50 dark:focus:border-indigo-500/50'}
            ${icon ? 'pl-11' : 'pl-4'} pr-4 
            pt-6 pb-2.5 
            text-sm md:text-base font-bold text-slate-900 dark:text-white
            focus:outline-none focus:ring-4 focus:ring-indigo-500/10
            transition-all duration-300 placeholder-transparent
          `}
          placeholder=" " 
          {...props}
        />
        {label && (
          <label
            htmlFor={id}
            className={`
              absolute left-0 
              ${icon ? 'left-11' : 'left-4'}
              text-[10px] font-bold uppercase tracking-widest text-slate-400
              transition-all duration-300 origin-[0]
              peer-placeholder-shown:top-1/2 peer-placeholder-shown:-translate-y-1/2 peer-placeholder-shown:text-sm peer-placeholder-shown:normal-case peer-placeholder-shown:font-medium
              peer-focus:top-3 peer-focus:-translate-y-0 peer-focus:text-[9px] peer-focus:font-black peer-focus:text-indigo-500
              ${props.value ? 'top-3 -translate-y-0 text-[9px] font-black' : ''}
              pointer-events-none
            `}
          >
            {label}
          </label>
        )}
      </div>
      {error && <p className="text-[10px] text-red-500 font-bold ml-1">{error}</p>}
    </div>
  );
};

// --- Section ---
export const Section = ({ title, children, className, action, description, id }: { title?: string, description?: string, children?: React.ReactNode, className?: string, action?: React.ReactNode, id?: string }) => (
  <section id={id} className={`mb-10 md:mb-12 ${className || ''}`}>
    {(title || action) && (
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-end gap-4 mb-6 px-1">
        <div>
          {title && <Typography.H3 className="text-slate-900 dark:text-white">{title}</Typography.H3>}
          {description && <Typography.Body className="mt-1 text-slate-500 dark:text-slate-400">{description}</Typography.Body>}
        </div>
        <div className="flex shrink-0">{action}</div>
      </div>
    )}
    {children}
  </section>
);

// --- Empty State ---
export const EmptyState = ({ icon, title, description, action }: { icon: React.ReactNode, title: string, description: string, action?: React.ReactNode }) => (
  <div className="flex flex-col items-center justify-center text-center p-8 bg-slate-50/50 dark:bg-white/5 rounded-3xl border-2 border-dashed border-slate-200 dark:border-white/5 h-full w-full min-h-[260px]">
    <div className="w-14 h-14 bg-white dark:bg-slate-800 rounded-xl flex items-center justify-center text-slate-400 shadow-sm mb-5 border border-slate-100 dark:border-white/5">
      {icon}
    </div>
    <Typography.H3 className="mb-2 dark:text-white">{title}</Typography.H3>
    <Typography.Body className="max-w-xs mx-auto mb-8 text-slate-500 dark:text-slate-400">
      {description}
    </Typography.Body>
    {action && <div>{action}</div>}
  </div>
);
