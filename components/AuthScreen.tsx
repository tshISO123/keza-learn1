
import React, { useState, useEffect } from 'react';
import { useAuthStore } from '../services/store';
import { UserRole } from '../types';
import { Icons } from './common/Icons';
import { KezaLogo } from './common/Brand';
import { Button } from './common/DesignSystem';
import { toast } from '../services/toast';
import { motion, AnimatePresence } from 'framer-motion';
import { z } from 'zod';
import { MOCK_USERS } from '../data/mockData';
import { DEMO_MODE } from '../core/config';

// --- Validation Schemas ---
// Outside demo mode, accounts are identified by email (matches the backend).
const loginSchema = z.object({
    username: DEMO_MODE
        ? z.string().min(3, "Email or demo username is required")
        : z.string().email("Enter the email address you registered with"),
    password: z.string().min(1, "Password is required")
});

const registerSchema = z.object({
    name: z.string().min(2, "Name must be at least 2 letters"),
    username: z.string().email("Enter a valid email address"),
    password: z.string().min(10, "Password must be at least 10 characters").max(128, "Password is too long"),
    role: z.nativeEnum(UserRole),
    grade: z.string().optional(),
    subject: z.string().optional(),
    schoolCode: z.string().optional(), // NEW: School Code
    isSchoolLinked: z.boolean().optional()
});

// --- Protea Dawn Visual Components ---

const TopographicMap = () => (
    <div className="absolute inset-0 opacity-20 pointer-events-none mix-blend-soft-light">
        <svg className="w-full h-full" viewBox="0 0 100 100" preserveAspectRatio="none">
            <path d="M0 100 C 20 0 50 0 100 100 Z" fill="none" stroke="white" strokeWidth="0.1" />
            <path d="M0 100 C 30 20 60 20 100 100 Z" fill="none" stroke="white" strokeWidth="0.1" />
            <path d="M0 100 C 40 40 70 40 100 100 Z" fill="none" stroke="white" strokeWidth="0.1" />
            <path d="M0 80 Q 50 70 100 80" fill="none" stroke="white" strokeWidth="0.05" />
            <path d="M0 60 Q 50 50 100 60" fill="none" stroke="white" strokeWidth="0.05" />
        </svg>
    </div>
);

const SunBurst = () => (
    <div className="absolute bottom-0 left-0 right-0 h-[500px] bg-gradient-to-t from-orange-500/40 via-rose-500/20 to-transparent pointer-events-none blur-3xl"></div>
);

const EcosystemVisual = ({ activeRole, isAuthenticating, isSuccess }: { activeRole: UserRole | null, isAuthenticating: boolean, isSuccess: boolean }) => {
    return (
        <div className="relative w-full h-full bg-[#0F172A] overflow-hidden flex flex-col items-center justify-center select-none">
            {/* Photographic Background: South Africa */}
            <div className="absolute inset-0 z-0">
                <img 
                    src="https://images.unsplash.com/photo-1580060839134-75a5edca2e99?q=80&w=2071&auto=format&fit=crop" 
                    alt="South Africa Landscape" 
                    className="w-full h-full object-cover scale-105 animate-[kenburns_20s_infinite_alternate]"
                    style={{ animationDuration: '40s' }}
                />
                {/* Gradient Overlays for "Protea Dawn" feel */}
                <div className="absolute inset-0 bg-gradient-to-b from-[#1e1b4b]/80 via-[#312e81]/40 to-[#c2410c]/90 mix-blend-multiply"></div>
                <div className="absolute inset-0 bg-black/20"></div>
            </div>
            
            <TopographicMap />
            <SunBurst />

            {/* Central Animated Badge */}
            <div className="relative z-10 flex flex-col items-center justify-center h-full pb-20">
                <motion.div 
                    initial={{ scale: 0.9, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ duration: 1 }}
                    className="relative"
                >
                    <div className="absolute inset-0 bg-orange-500/20 blur-3xl rounded-full"></div>
                    <div className="w-40 h-40 rounded-full border border-white/20 bg-white/5 backdrop-blur-md shadow-2xl flex items-center justify-center relative overflow-hidden">
                        <div className="absolute inset-0 bg-gradient-to-tr from-white/10 to-transparent"></div>
                        <KezaLogo className="w-24 h-24 text-white drop-shadow-[0_0_15px_rgba(255,255,255,0.5)] relative z-10" />
                        
                        {/* Orbiting Loading Indicator */}
                        {isAuthenticating && (
                            <motion.div 
                                animate={{ rotate: 360 }}
                                transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
                                className="absolute inset-0 border-t-2 border-orange-400 rounded-full"
                            />
                        )}
                    </div>
                </motion.div>

                {/* Status Text */}
                <div className="mt-8 text-center max-w-sm px-6">
                    <AnimatePresence mode="wait">
                        {isSuccess ? (
                            <motion.div 
                                key="success"
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                className="flex flex-col items-center gap-2"
                            >
                                <div className="text-green-400 text-3xl mb-2"><Icons.CheckCircle /></div>
                                <h3 className="text-2xl font-display font-black text-white uppercase tracking-wide">Access Granted</h3>
                                <p className="text-green-200/80 text-sm font-medium">Welcome back to the network.</p>
                            </motion.div>
                        ) : (
                            <motion.div 
                                key="default"
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                className="space-y-4"
                            >
                                <div className="h-px w-16 bg-gradient-to-r from-transparent via-orange-400 to-transparent mx-auto"></div>
                                <div>
                                    <p className="text-xs font-bold text-orange-100/90 uppercase tracking-[0.3em] mb-2">National Education Network</p>
                                    <p className="text-xs text-white/60 leading-relaxed">
                                        Connecting classrooms from the Karoo to the Coast. 
                                        <br/>One Syllabus. One Future.
                                    </p>
                                </div>
                            </motion.div>
                        )}
                    </AnimatePresence>
                </div>
            </div>

            {/* Bottom Gradient Fade */}
            <div className="absolute bottom-0 left-0 right-0 h-32 bg-gradient-to-t from-[#020617] to-transparent z-10"></div>
        </div>
    );
};

export const AuthScreen = () => {
    const [isLogin, setIsLogin] = useState(true);
    const { login, register, users } = useAuthStore();
    
    // Form State
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [name, setName] = useState('');
    const [role, setRole] = useState<UserRole>(UserRole.STUDENT);
    const [grade, setGrade] = useState('10');
    const [subject, setSubject] = useState('Mathematics');
    const [schoolCode, setSchoolCode] = useState(''); 
    
    const [isLoading, setIsLoading] = useState(false);
    const [isSuccess, setIsSuccess] = useState(false);
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [visualRole, setVisualRole] = useState<UserRole | null>(null);

    // Rotating Greeting
    const [greeting, setGreeting] = useState("Molo");
    useEffect(() => {
        const greetings = ["Molo", "Sawubona", "Dumelang", "Hello", "Goeie Dag"];
        let i = 0;
        const interval = setInterval(() => {
            i = (i + 1) % greetings.length;
            setGreeting(greetings[i]);
        }, 3000);
        return () => clearInterval(interval);
    }, []);

    useEffect(() => {
        if (isLogin && username) {
            const found = users.find(u => u.username.toLowerCase() === username.toLowerCase());
            if (found) setVisualRole(found.role);
            else setVisualRole(null);
        } else if (!isLogin) {
            setVisualRole(role);
        } else {
            setVisualRole(null);
        }
    }, [username, isLogin, role, users]);

    const handleReset = () => {
        if (window.confirm("Reset all data to demo defaults? This will clear local storage and reload.")) {
            localStorage.clear();
            // Use standard browser API if available, otherwise catch error
            try {
                const req = indexedDB.deleteDatabase('KezaLearn_DB');
                req.onsuccess = () => window.location.reload();
                req.onerror = () => window.location.reload();
            } catch (e) {
                window.location.reload();
            }
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setErrors({});
        setIsLoading(true);

        try {
            if (isLogin) {
                const result = loginSchema.safeParse({ username, password });
                if (result.success === false) {
                    const formatted = result.error.errors.reduce((acc, curr) => ({ ...acc, [curr.path[0]]: curr.message }), {});
                    setErrors(formatted);
                    setIsLoading(false);
                    return;
                }

                const response = await login(username, password);
                if (!response.success) {
                    toast.error("Access Denied", response.message);
                    setIsLoading(false);
                } else {
                    setIsSuccess(true);
                }
            } else {
                const payload = { 
                    name, 
                    username, 
                    password, 
                    role, 
                    grade, 
                    subject: role === 'TEACHER' ? subject : undefined,
                    schoolCode: schoolCode || undefined,
                    isSchoolLinked: !!schoolCode
                };
                
                const result = registerSchema.safeParse(payload);
                
                if (result.success === false) {
                    const formatted = result.error.errors.reduce((acc, curr) => ({ ...acc, [curr.path[0]]: curr.message }), {});
                    setErrors(formatted);
                    setIsLoading(false);
                    return;
                }

                const response = await register({ ...payload, email: payload.username });
                if (response.success) {
                    // Students and parents are signed in straight away. Staff accounts
                    // wait for approval, so return to the sign-in form with a notice.
                    toast.success("Account created", response.message);
                    setIsLoading(false);
                    setPassword('');
                    setIsLogin(true);
                } else {
                    toast.error("Registration Failed", response.message);
                    setIsLoading(false);
                }
            }
        } catch (e) {
            toast.error("System Error", "Please try again later.");
            setIsLoading(false);
        }
    };

    // Helper to auto-fill mock users
    const handleMockLogin = (mockUser: any) => {
        setIsLogin(true);
        setUsername(mockUser.username);
        setPassword('password'); // Hardcoded default for mock users
    };

    const MOCK_DISPLAY_USERS = MOCK_USERS.filter(u => ['principal', 'dlamini', 'lethabo', 'parent'].includes(u.username));

    return (
        <div className="h-screen w-full flex flex-col lg:flex-row bg-[#FAF9F6] dark:bg-[#121214] overflow-hidden">
            {/* Left Panel: Protea Dawn Visual - Hidden on mobile, takes half width on desktop */}
            <div className="hidden lg:block lg:w-1/2 h-full relative border-r border-white/5 shadow-2xl z-10 order-2 lg:order-1">
                <EcosystemVisual activeRole={visualRole} isAuthenticating={isLoading} isSuccess={isSuccess} />
            </div>

            {/* Right Panel: Clean Form - Full width on mobile, half on desktop. SCROLLABLE. */}
            <div className="w-full lg:w-1/2 h-full overflow-y-auto bg-[#FAF9F6] dark:bg-[#0E0E10] order-1 lg:order-2">
                <div className="min-h-full flex flex-col justify-center items-center p-5 lg:p-12 py-8 relative">
                    <div className="w-full max-w-md space-y-8 relative z-10">
                        <div className="text-center lg:text-left">
                            <motion.div 
                                key={greeting}
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                className="text-xs font-bold text-orange-600 dark:text-orange-400 uppercase tracking-wide mb-2"
                            >
                                {greeting}.
                            </motion.div>
                            <h1 className="text-3xl lg:text-4xl font-display font-black text-slate-900 dark:text-white tracking-tight mb-3 leading-tight">
                                {isLogin ? 'Rise and Learn.' : 'Join the Future.'}
                            </h1>
                            <p className="text-slate-500 dark:text-slate-400 font-medium text-base leading-relaxed">
                                {isLogin ? 'Access your secure educational dashboard.' : 'Build your profile on the Keza network.'}
                            </p>
                        </div>

                        <form onSubmit={handleSubmit} className="space-y-5">
                            {!isLogin && (
                                <div className="space-y-4 animate-in slide-in-from-top-4 fade-in duration-300">
                                    <div className="space-y-2">
                                        <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 dark:text-slate-400">Full Name</label>
                                        <input 
                                            value={name} onChange={e => setName(e.target.value)}
                                            className="w-full bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-xl px-4 py-3 outline-none focus:border-orange-400 dark:focus:border-orange-500 text-slate-900 dark:text-white transition-all font-bold placeholder-slate-300"
                                            placeholder="e.g. Nelson Mandela"
                                        />
                                        {errors.name && <p className="text-red-500 text-xs font-bold mt-1">{errors.name}</p>}
                                    </div>

                                    <div className="grid grid-cols-2 gap-4">
                                        <div className="space-y-2">
                                            <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 dark:text-slate-400">Role</label>
                                            <div className="relative">
                                                <select 
                                                    value={role} onChange={e => setRole(e.target.value as UserRole)}
                                                    className="w-full bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-xl px-4 py-3 outline-none focus:border-orange-400 dark:focus:border-orange-500 text-slate-900 dark:text-white transition-all font-bold appearance-none"
                                                >
                                                    <option value={UserRole.STUDENT}>Student</option>
                                                    <option value={UserRole.TEACHER}>Teacher</option>
                                                    <option value={UserRole.PARENT}>Parent</option>
                                                    <option value={UserRole.HEADMASTER}>Headmaster</option>
                                                </select>
                                                <Icons.CaretDown className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                                            </div>
                                        </div>
                                        <div className="space-y-2">
                                            <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 dark:text-slate-400">Grade</label>
                                            <div className="relative">
                                                <select 
                                                    value={grade} onChange={e => setGrade(e.target.value)}
                                                    disabled={role !== UserRole.STUDENT && role !== UserRole.TEACHER}
                                                    className="w-full bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-xl px-4 py-3 outline-none focus:border-orange-400 dark:focus:border-orange-500 text-slate-900 dark:text-white transition-all font-bold appearance-none disabled:opacity-50"
                                                >
                                                    {[7,8,9,10,11,12].map(g => <option key={g} value={g.toString()}>{g}</option>)}
                                                    <option value="N/A">N/A</option>
                                                </select>
                                                <Icons.CaretDown className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                                            </div>
                                        </div>
                                    </div>

                                    {/* School Code Input */}
                                    <div className="space-y-2">
                                        <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 dark:text-slate-400">School Code (Optional)</label>
                                        <div className="relative group">
                                            <Icons.Buildings className="absolute left-4 top-3 text-slate-400 group-focus-within:text-orange-500 transition-colors" />
                                            <input 
                                                value={schoolCode} onChange={e => setSchoolCode(e.target.value)}
                                                className="w-full bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-xl pl-12 pr-4 py-3 outline-none focus:border-orange-400 dark:focus:border-orange-500 text-slate-900 dark:text-white transition-all font-bold placeholder-slate-300 uppercase tracking-wide"
                                                placeholder="e.g. KZN-HS-2024"
                                            />
                                        </div>
                                        <p className="text-[10px] text-gray-400">Enter your school's code to link your account to their plan.</p>
                                    </div>
                                </div>
                            )}

                            <div className="space-y-2">
                                <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 dark:text-slate-400">Email</label>
                                <div className="relative group">
                                    <Icons.User className="absolute left-4 top-3 text-slate-400 group-focus-within:text-orange-500 transition-colors" />
                                    <input 
                                        id="auth-email"
                                        aria-label="Email"
                                        type={DEMO_MODE ? 'text' : 'email'}
                                        autoComplete="username"
                                        value={username} onChange={e => setUsername(e.target.value)}
                                        className="w-full bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-xl pl-12 pr-4 py-3 outline-none focus:border-orange-400 dark:focus:border-orange-500 text-slate-900 dark:text-white transition-all font-bold placeholder-slate-300"
                                        placeholder="you@school.co.za"
                                    />
                                </div>
                                {errors.username && <p className="text-red-500 text-xs font-bold mt-1">{errors.username}</p>}
                            </div>

                            <div className="space-y-2">
                                <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 dark:text-slate-400">Password</label>
                                <div className="relative group">
                                    <Icons.Lock className="absolute left-4 top-3 text-slate-400 group-focus-within:text-orange-500 transition-colors" />
                                    <input 
                                        id="auth-password"
                                        aria-label="Password"
                                        type="password"
                                        autoComplete={isLogin ? 'current-password' : 'new-password'}
                                        value={password} onChange={e => setPassword(e.target.value)}
                                        className="w-full bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-xl pl-12 pr-4 py-3 outline-none focus:border-orange-400 dark:focus:border-orange-500 text-slate-900 dark:text-white transition-all font-bold placeholder-slate-300"
                                        placeholder="••••••••"
                                    />
                                </div>
                                {errors.password && <p className="text-red-500 text-xs font-bold mt-1">{errors.password}</p>}
                            </div>

                            <Button 
                                className="w-full py-3.5 text-sm font-black uppercase tracking-[0.1em] shadow-xl hover:shadow-2xl hover:scale-[1.02] active:scale-[0.98] bg-blue-600 hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-400 border-none transition-all duration-300 text-white"
                                isLoading={isLoading}
                                disabled={isSuccess}
                            >
                                {isSuccess ? 'Verified' : isLogin ? 'Authenticate' : 'Initialize Account'}
                            </Button>
                        </form>

                        <div className="text-center pt-2 flex flex-col gap-2">
                            <button 
                                onClick={() => { setIsLogin(!isLogin); setErrors({}); }}
                                className="text-xs font-bold text-slate-500 dark:text-slate-400 hover:text-orange-600 dark:hover:text-orange-400 transition-colors uppercase tracking-wide px-4 py-2 rounded-lg hover:bg-slate-100 dark:hover:bg-white/5"
                            >
                                {isLogin ? "New here? Register Device" : "Already have an ID? Login"}
                            </button>
                            
                            {DEMO_MODE && <button 
                                onClick={handleReset}
                                className="text-[10px] font-black text-red-400 hover:text-red-600 transition-colors uppercase tracking-widest px-4 py-1"
                            >
                                Reset Demo Data
                            </button>}
                        </div>

                        {/* Demo-mode only: shortcuts for the bundled mock users */}
                        {DEMO_MODE && <div className="mt-6 pt-6 border-t border-slate-200 dark:border-white/10 pb-6">
                            <div className="flex items-center justify-center gap-2 mb-4 opacity-70">
                                <Icons.Code className="text-xs text-indigo-500" />
                                <p className="text-[10px] font-black text-indigo-500 uppercase tracking-widest text-center">Development Access Keys</p>
                            </div>
                            <div className="grid grid-cols-2 gap-2.5">
                                {MOCK_DISPLAY_USERS.map((u) => (
                                    <button 
                                        key={u.id}
                                        type="button"
                                        onClick={() => handleMockLogin(u)}
                                        className="text-left p-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-white/5 hover:bg-indigo-50 dark:hover:bg-indigo-900/20 hover:border-indigo-200 dark:hover:border-indigo-500/30 transition-all group"
                                    >
                                        <div className="flex items-center gap-2 mb-1">
                                            <div className={`w-2 h-2 rounded-full ${u.role === 'HEADMASTER' ? 'bg-red-500' : u.role === 'TEACHER' ? 'bg-blue-500' : u.role === 'PARENT' ? 'bg-orange-500' : 'bg-green-500'}`}></div>
                                            <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 group-hover:text-indigo-500">{u.role}</span>
                                        </div>
                                        <div className="text-xs font-bold text-slate-700 dark:text-slate-200 truncate">{u.name}</div>
                                    </button>
                                ))}
                            </div>
                            <p className="text-[9px] text-center text-gray-400 mt-2">Tap a user to auto-fill credentials.</p>
                        </div>}
                    </div>
                    
                </div>
            </div>
        </div>
    );
};
    