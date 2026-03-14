
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { User, UserRole } from '../../types';
import { api } from '../api';
import { MOCK_USERS } from '../../data/mockData';
import { getPlatformStorage } from '../../core/storage/adapter';

interface AuthState {
    currentUser: User | null;
    users: User[]; 
    login: (username: string, password?: string) => Promise<{ success: boolean, message?: string }>;
    logout: () => void;
    register: (user: Partial<User> & { password?: string, email?: string }) => Promise<{ success: boolean, message?: string }>;
    updateCurrentUser: (updates: Partial<User>) => void;
    approveUser: (id: string) => void;
    rejectUser: (id: string) => void;
    getAvailableStudents: (grade: string, enrolledStudentIds: string[]) => User[];
    setUsers: (users: User[]) => void; // Added for Seeding
}

export const useAuthStore = create(
    persist<AuthState>(
        (set, get) => ({
            currentUser: null,
            users: MOCK_USERS, 

            setUsers: (users) => set({ users }), // Implementation

            login: async (username: string, password?: string) => {
                if (!password) return { success: false, message: 'Password required.' };

                const normalizedUser = username.toLowerCase().trim();
                
                // 1. Check Local Mock Users (Registered during this session/persisted)
                let targetUser = get().users.find((u) => u.username.toLowerCase() === normalizedUser);

                // --- 1. INSTANT DEV BYPASS ---
                const isLocalUser = targetUser && targetUser.id.startsWith('u-local-');
                const isCorrectPassword = password === 'password' || isLocalUser; 

                if (targetUser && isCorrectPassword) {
                    if (targetUser.isApproved === false) {
                         return { success: false, message: 'Account pending approval.' };
                    }
                    
                    await new Promise(r => setTimeout(r, 500));
                    
                    set({ currentUser: targetUser });
                    return { success: true, message: 'Dev Mode: Instant Access' };
                }

                // --- 2. REAL API ATTEMPT ---
                try {
                    const response = await api.auth.login(username, password);
                    
                    if (response && response.access_token) {
                        api.setToken(response.access_token);
                        
                        set({ currentUser: targetUser || { 
                            id: 'u-live', 
                            username, 
                            name: username, 
                            role: UserRole.STUDENT, 
                            kezaCoins: 0, 
                            grade: '10', 
                            isApproved: true 
                        } as any });
                        
                        return { success: true };
                    }
                    
                    return { success: false, message: 'Invalid credentials' };
                } catch (e: any) {
                    console.warn("Backend connection failed.", e);
                    return { success: false, message: 'Connection failed. Try "password" for dev access.' };
                }
            },

            logout: () => {
                api.auth.logout().catch(console.error);
                api.clearToken();
                set({ currentUser: null });
            },

            register: async (userData) => {
                console.log("Registering locally for session...");
                await new Promise(r => setTimeout(r, 800));
                
                const isDemoMode = true; 
                const needsApproval = !isDemoMode && (userData.role === UserRole.TEACHER || userData.role === UserRole.HEADMASTER);

                const newUser: User = {
                    id: `u-local-${Date.now()}`,
                    username: userData.username || 'user',
                    name: userData.name || 'User',
                    role: userData.role || UserRole.STUDENT,
                    grade: userData.grade || '10',
                    subject: userData.subject,
                    isApproved: !needsApproval,
                    kezaCoins: 50,
                    inventory: [],
                    unlockedVoices: ['Kore'],
                    activeVoice: 'Kore',
                    language: 'EN'
                };
                
                set(state => ({ users: [...state.users, newUser] }));
                
                return { 
                    success: true, 
                    message: needsApproval ? 'Profile pending approval.' : 'Profile created locally.' 
                };
            },

            updateCurrentUser: (updates) => set(state => {
                if (!state.currentUser) return {};
                const updatedUser = { ...state.currentUser, ...updates };
                return {
                    currentUser: updatedUser,
                    users: state.users.map(u => u.id === updatedUser.id ? updatedUser : u)
                };
            }),

            approveUser: (id) => set(state => ({
                users: state.users.map(u => u.id === id ? { ...u, isApproved: true } : u)
            })),

            rejectUser: (id) => set(state => ({
                users: state.users.filter(u => u.id !== id)
            })),

            getAvailableStudents: (grade, enrolledIds) => {
                const state = get();
                return state.users.filter((u) => 
                    u.role === UserRole.STUDENT && 
                    u.grade === grade &&
                    !enrolledIds.includes(u.id)
                );
            }
        }),
        {
            name: 'keza_auth_v100_final', 
            storage: createJSONStorage(() => getPlatformStorage()),
            partialize: (state) => ({ currentUser: state.currentUser, users: state.users }) as any, 
        }
    )
);
