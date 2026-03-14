
import React, { useState, useEffect } from 'react';
import { useAuthStore, useUiStore, useStore, useStudentStore } from '../../services/store';
import { Icons } from '../common/Icons';
import { KezaLogo } from '../common/Brand';
import { UserRole } from '../../types';
import { Badge } from '../common/DesignSystem';
import { motion, AnimatePresence } from 'framer-motion';
import { ErrorBoundary } from '../common/ErrorBoundary';

interface AppLayoutProps {
  children?: React.ReactNode;
  title?: string;
  description?: string;
  actions?: React.ReactNode;
}

interface NavItemProps {
  icon: React.ReactNode;
  label: string;
  active?: boolean;
  collapsed?: boolean;
  onClick?: () => void;
}

const NavItem: React.FC<NavItemProps> = ({ 
  icon, 
  label, 
  active, 
  collapsed, 
  onClick
}) => (
  <button 
    onClick={onClick}
    aria-label={label}
    className={`
            w-full flex items-center gap-2.5 sm:gap-3 px-3 sm:px-3.5 py-2.5 sm:py-3 mb-1 rounded-xl transition-all duration-200 group relative min-h-[44px]
      ${active 
        ? 'bg-indigo-50 dark:bg-white/10 text-indigo-700 dark:text-white font-bold shadow-sm' 
        : 'text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-white/5 active:bg-slate-100 dark:active:bg-white/10'
      }
    `}
    title={collapsed ? label : undefined}
  >
        <span className={`text-base sm:text-lg ${active ? 'scale-105' : ''} transition-transform`}>
      {icon}
    </span>
    {!collapsed && (
      <span className="truncate text-sm font-medium">
        {label}
      </span>
    )}
  </button>
);

export const AppLayout = ({ children, title, description, actions }: AppLayoutProps) => {
  const { currentUser, logout } = useAuthStore();
  const { isOffline, theme, setTheme, setUiTrigger, liteMode, toggleLiteMode, navigateTo, activeView } = useUiStore();
  const { getRelevantAnnouncements } = useStore(); 
  const { students } = useStudentStore();
  
  const [collapsed, setCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Data Freshness Calculation
  const lastSyncTime = React.useMemo(() => {
      const myStudentData = students.find(s => s.id === currentUser?.id);
      return myStudentData?.sync?.lastSyncedAt || Date.now();
  }, [students, currentUser]);

  const [timeAgo, setTimeAgo] = useState('Just now');

  useEffect(() => {
      const updateTime = () => {
          const diff = Math.floor((Date.now() - lastSyncTime) / 60000);
          if (diff < 1) setTimeAgo('Just now');
          else if (diff < 60) setTimeAgo(`${diff}m ago`);
          else setTimeAgo(`${Math.floor(diff/60)}h ago`);
      };
      updateTime();
      const timer = setInterval(updateTime, 60000);
      return () => clearInterval(timer);
  }, [lastSyncTime]);

  useEffect(() => {
    const root = window.document.documentElement;
    if (theme === 'dark' || (theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
        root.classList.add('dark');
    } else {
        root.classList.remove('dark');
    }
  }, [theme]);

  const handleNav = (target: string, label: string) => {
      // Logic: If target starts with 'view:', switch the main view.
      // If target starts with 'action:', trigger a UI action (scroll, modal).
      
      if (target.startsWith('view:')) {
          const viewName = target.split(':')[1] as any;
          navigateTo(viewName);
      } else if (target.startsWith('action:')) {
          const action = target.split(':')[1];
          if (action === 'dashboard') {
              setUiTrigger({ id: Date.now().toString(), action: 'scroll', target: 'dashboard' });
              navigateTo('dashboard');
          }
      } else {
          // Fallback or specific scroll targets
          setUiTrigger({ id: Date.now().toString(), action: 'scroll', target });
      }
  };

  const getNavItems = () => {
      const role = currentUser?.role;
      const items: { label: string; icon: React.ReactNode; target: string; activeCheck?: boolean }[] = [];
      
      if (role === UserRole.HEADMASTER) {
          items.push(
              { label: 'Overview', icon: <Icons.Layout />, target: 'view:dashboard', activeCheck: activeView === 'dashboard' },
              { label: 'Staff', icon: <Icons.UserGear />, target: 'view:staff', activeCheck: activeView === 'staff' },
              { label: 'Analytics', icon: <Icons.ChartBar />, target: 'view:analytics', activeCheck: activeView === 'analytics' }
          );
      } else if (role === UserRole.TEACHER) {
          items.push({ label: 'Home', icon: <Icons.Layout />, target: 'action:dashboard' }, { label: 'Mastery', icon: <Icons.ChartBar />, target: 'heatmap' }, { label: 'Schedule', icon: <Icons.Calendar />, target: 'calendar' });
      } else if (role === UserRole.STUDENT) {
          // Minimal Student Navigation - Everything central on dashboard
          items.push({ label: 'Home', icon: <Icons.House />, target: 'action:dashboard' });
      } else if (role === UserRole.PARENT) {
          items.push({ label: 'Home', icon: <Icons.Layout />, target: 'action:dashboard' }, { label: 'Kids', icon: <Icons.Family />, target: 'children' }, { label: 'Reports', icon: <Icons.ChartBar />, target: 'heatmap' });
      }
      return items;
  };

  const navItems = getNavItems();

  // Phase 2 Optimization: Conditional Glassmorphism
  const headerClass = liteMode 
        ? "bg-white dark:bg-[#121214] border-b border-slate-200 dark:border-white/5" 
        : "bg-white/80 dark:bg-[#121214]/80 backdrop-blur-3xl border-b border-slate-200 dark:border-white/5";

  return (
        <div className="flex h-screen bg-slate-50 dark:bg-[#0E0E10] font-sans overflow-hidden transition-colors duration-300">
      
      {/* Desktop Sidebar */}
            <motion.aside 
                initial={false} animate={{ width: collapsed ? 80 : 256 }} transition={{ type: 'spring', stiffness: 300, damping: 30 }}
                className="hidden lg:flex bg-white dark:bg-[#1A1A1D] border-r border-slate-200 dark:border-white/5 flex-col h-full overflow-hidden z-40 shadow-lg"
      >
                <div className="h-20 flex items-center px-6 border-b border-slate-50 dark:border-white/5">
            <div className={`flex items-center transition-all duration-500 ${collapsed ? 'scale-110' : ''}`}>
                <div className="w-9 h-9 bg-indigo-600 rounded-xl flex items-center justify-center shadow-glow-sm relative overflow-hidden group">
                    <div className="absolute inset-0 bg-gradient-to-tr from-indigo-600 to-indigo-400 opacity-100 group-hover:opacity-90 transition-opacity"></div>
                    <KezaLogo className="text-white w-5 h-5 relative z-10" />
                </div>
                {!collapsed && (
                    <div className="ml-3">
                        <h1 className="font-display font-black text-slate-900 dark:text-white tracking-tighter text-lg">KezaLearn</h1>
                        <p className="text-[10px] text-emerald-500 font-bold uppercase tracking-wider mt-0.5">Studio v1.3</p>
                    </div>
                )}
            </div>
        </div>
        <nav className="flex-1 py-6 px-3 overflow-y-auto space-y-1.5 no-scrollbar">
            {navItems.map((item) => (
                <NavItem 
                    key={item.label} 
                    label={item.label} 
                    icon={item.icon} 
                    active={item.activeCheck} 
                    collapsed={collapsed} 
                    onClick={() => handleNav(item.target, item.label)} 
                />
            ))}
        </nav>
        <div className="p-4 border-t border-slate-50 dark:border-white/5">
            <button onClick={() => setCollapsed(!collapsed)} aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"} className="w-full flex items-center justify-center p-2.5 rounded-xl text-slate-400 hover:bg-slate-50 dark:hover:bg-white/5 transition-all">
                {collapsed ? <Icons.CaretRight className="text-xl" /> : <Icons.ChevronLeft className="text-xl" />}
            </button>
        </div>
      </motion.aside>

      {/* Mobile Drawer (Slide-out Navigation) - Mobile First */}
      <AnimatePresence>
        {mobileMenuOpen && (
            <>
                <motion.div 
                    initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                    onClick={() => setMobileMenuOpen(false)}
                    className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[60] lg:hidden"
                />
                <motion.aside
                    initial={{ x: '-100%' }} animate={{ x: 0 }} exit={{ x: '-100%' }}
                    transition={{ type: 'spring', damping: 25, stiffness: 200 }}
                    className="fixed inset-y-0 left-0 w-[85vw] max-w-[320px] bg-white dark:bg-[#1A1A1D] z-[70] shadow-2xl flex flex-col lg:hidden border-r border-slate-200 dark:border-white/5"
                >
                    <div className="h-20 sm:h-24 flex items-center justify-between px-5 sm:px-8 border-b border-slate-50 dark:border-white/5">
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 sm:w-12 sm:h-12 bg-indigo-600 rounded-xl flex items-center justify-center shadow-glow-sm">
                                <KezaLogo className="text-white w-6 h-6 sm:w-7 sm:h-7" />
                            </div>
                            <div>
                                <h1 className="font-display font-black text-slate-900 dark:text-white tracking-tighter text-lg sm:text-xl">KezaLearn</h1>
                                <p className="text-[9px] sm:text-[10px] text-emerald-500 font-bold uppercase tracking-wider mt-0.5">Studio v1.3</p>
                            </div>
                        </div>
                        <button 
                            onClick={() => setMobileMenuOpen(false)} 
                            aria-label="Close menu" 
                            className="p-2.5 sm:p-3 text-slate-400 hover:text-slate-600 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/10 active:bg-slate-200 dark:active:bg-white/20 rounded-xl transition-all min-w-[44px] min-h-[44px] flex items-center justify-center"
                        >
                            <Icons.X className="text-xl" />
                        </button>
                    </div>
                    <nav className="flex-1 py-4 sm:py-6 px-3 sm:px-4 overflow-y-auto space-y-1 sm:space-y-2">
                        {navItems.map((item) => (
                            <NavItem 
                                key={item.label} 
                                label={item.label} 
                                icon={item.icon} 
                                active={item.activeCheck} 
                                onClick={() => { handleNav(item.target, item.label); setMobileMenuOpen(false); }} 
                            />
                        ))}
                    </nav>
                    <div className="p-4 sm:p-6 border-t border-slate-50 dark:border-white/5 space-y-1 sm:space-y-2 safe-bottom">
                        <button 
                            onClick={toggleLiteMode} 
                            className="w-full flex items-center gap-3 sm:gap-4 px-3 sm:px-4 py-3 rounded-xl sm:rounded-2xl text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-white/5 active:bg-slate-100 dark:active:bg-white/10 transition-all min-h-[48px]"
                        >
                            <Icons.Lightning className={`text-lg sm:text-xl ${liteMode ? 'text-amber-500' : ''}`} />
                            <span className="text-sm font-medium">{liteMode ? 'Lite Mode On' : 'Lite Mode Off'}</span>
                        </button>
                        <button 
                            onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')} 
                            className="w-full flex items-center gap-3 sm:gap-4 px-3 sm:px-4 py-3 rounded-xl sm:rounded-2xl text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-white/5 active:bg-slate-100 dark:active:bg-white/10 transition-all min-h-[48px]"
                        >
                            {theme === 'dark' ? <Icons.Sun className="text-lg sm:text-xl" /> : <Icons.Moon className="text-lg sm:text-xl" />}
                            <span className="text-sm font-medium">Toggle Theme</span>
                        </button>
                        <button 
                            onClick={logout} 
                            className="w-full flex items-center gap-3 sm:gap-4 px-3 sm:px-4 py-3 rounded-xl sm:rounded-2xl text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10 active:bg-red-100 dark:active:bg-red-500/20 transition-all min-h-[48px]"
                        >
                            <Icons.SignOut className="text-lg sm:text-xl" />
                            <span className="text-sm font-medium">Sign Out</span>
                        </button>
                    </div>
                </motion.aside>
            </>
        )}
      </AnimatePresence>

      {/* Main Viewport */}
      <div className="flex-1 flex flex-col min-w-0 relative h-full">
        {/* Responsive Header - Mobile First */}
        <header className={`h-14 sm:h-16 md:h-20 flex items-center justify-between px-3 sm:px-5 md:px-8 z-30 sticky top-0 shrink-0 ${headerClass}`}>
            <div className="flex items-center gap-2 sm:gap-3 md:gap-4 flex-1 min-w-0">
                {/* Mobile Menu Trigger */}
                <button 
                    onClick={() => setMobileMenuOpen(true)} 
                    aria-label="Open menu" 
                    className="lg:hidden p-2 -ml-1 text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-white/5 active:bg-slate-200 dark:active:bg-white/10 rounded-xl transition-all min-w-[44px] min-h-[44px] flex items-center justify-center"
                >
                    <Icons.List className="text-lg sm:text-xl" />
                </button>

                <div className="animate-in fade-in slide-in-from-left-4 duration-700 min-w-0 flex-1">
                    <h2 className="text-base sm:text-lg md:text-xl font-display font-black text-slate-900 dark:text-white tracking-tight truncate leading-tight">{title}</h2>
                    <div className="flex items-center gap-1.5 sm:gap-2 mt-0.5 sm:mt-1">
                        {description && <p className="text-[10px] sm:text-[11px] text-slate-500 dark:text-slate-400 truncate font-bold uppercase tracking-wide hidden sm:block">{description}</p>}
                        
                        {/* Data Freshness Indicator - Hidden on smallest screens */}
                        <div className="hidden md:flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-slate-100 dark:bg-white/10 ml-2">
                            <div className={`w-1.5 h-1.5 rounded-full ${isOffline ? 'bg-amber-500' : 'bg-green-500'}`}></div>
                            <span className="text-[9px] font-mono text-slate-500 dark:text-slate-300 font-bold uppercase">
                                {isOffline ? 'Offline' : `Updated ${timeAgo}`}
                            </span>
                        </div>
                    </div>
                </div>
            </div>
            
            <div className="flex items-center flex-shrink-0">
                {/* The Actions prop now fully controls the right side of the header */}
                {actions}
            </div>
        </header>

        {/* Content Container - Mobile First */}
        <main className="flex-1 overflow-y-auto pb-4 sm:pb-5 md:pb-8 custom-scrollbar bg-slate-50/50 dark:bg-transparent scroll-smooth">
            <ErrorBoundary>
                <div className="max-w-7xl mx-auto p-3 sm:p-4 md:p-6 lg:p-8">
                    {children}
                </div>
            </ErrorBoundary>
        </main>
      </div>
    </div>
  );
};
