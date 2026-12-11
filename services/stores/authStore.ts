import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { User, UserRole } from '../../types';
import { api } from '../api';
import { MOCK_USERS } from '../../data/mockData';
import { getPlatformStorage } from '../../core/storage/adapter';
import { DEMO_MODE } from '../../core/config';

interface AuthState {
    currentUser: User | null;
    /** Local user directory. Populated with mock users only in demo mode. */
    users: User[];
    login: (identifier: string, password?: string) => Promise<{ success: boolean, message?: string }>;
    logout: () => void;
    register: (user: Partial<User> & { password?: string, email?: string, schoolCode?: string }) => Promise<{ success: boolean, message?: string }>;
    /** Re-reads the signed-in user's profile from the backend (e.g. on app start). */
    refreshProfile: () => Promise<void>;
    updateCurrentUser: (updates: Partial<User>) => void;
    approveUser: (id: string) => void;
    rejectUser: (id: string) => void;
    getAvailableStudents: (grade: string, enrolledStudentIds: string[]) => User[];
    setUsers: (users: User[]) => void;
}

/** Backend profile -> app User. Gamification fields are client-side defaults. */
const toUser = (p: any, previous?: User | null): User => ({
    ...(previous && previous.id === p.id ? previous : {}),
    id: p.id,
    username: p.email,
    name: p.name,
    role: p.role as UserRole,
    grade: p.grade ?? undefined,
    subject: p.subject ?? undefined,
    isApproved: p.isApproved,
    kezaCoins: previous?.id === p.id ? previous.kezaCoins : 0,
    inventory: previous?.id === p.id ? previous.inventory : [],
    unlockedVoices: previous?.id === p.id ? previous.unlockedVoices : ['Kore'],
    activeVoice: previous?.id === p.id ? previous.activeVoice : 'Kore',
} as User);

const messageFrom = (e: any, fallback: string) => {
    const m = e?.data?.message ?? e?.message;
    return Array.isArray(m) ? m.join(' ') : (typeof m === 'string' && m ? m : fallback);
};

export const useAuthStore = create(
    persist<AuthState>(
        (set, get) => ({
            currentUser: null,
            users: DEMO_MODE ? MOCK_USERS : [],

            setUsers: (users) => set({ users }),

            login: async (identifier: string, password?: string) => {
                if (!password) return { success: false, message: 'Password required.' };
                const normalized = identifier.toLowerCase().trim();

                // Demo mode only (never in a production build): mock users sign in locally.
                if (DEMO_MODE) {
                    const mockUser = get().users.find((u) => u.username.toLowerCase() === normalized);
                    if (mockUser && (password === 'password' || mockUser.id.startsWith('u-local-'))) {
                        if (mockUser.isApproved === false) return { success: false, message: 'Account pending approval.' };
                        set({ currentUser: mockUser });
                        return { success: true, message: 'Demo mode sign-in' };
                    }
                }

                try {
                    const tokens = await api.auth.login(normalized, password);
                    if (!tokens?.access_token) return { success: false, message: 'Invalid credentials' };
                    api.setTokens(tokens);
                    const profile = await api.auth.me();
                    set({ currentUser: toUser(profile) });
                    return { success: true };
                } catch (e: any) {
                    api.clearToken();
                    if (e?.status === 403) return { success: false, message: messageFrom(e, 'Invalid email or password.') };
                    if (e?.status === 429) return { success: false, message: 'Too many attempts. Please wait a minute.' };
                    return { success: false, message: 'Could not reach the server. Please try again.' };
                }
            },

            logout: () => {
                api.auth.logout().catch(() => {});
                api.clearToken();
                set({ currentUser: null });
            },

            register: async (userData) => {
                const needsApproval = userData.role === UserRole.TEACHER || userData.role === UserRole.HEADMASTER;
                try {
                    const tokens = await api.auth.register({
                        email: (userData.email || userData.username || '').toLowerCase().trim(),
                        password: userData.password,
                        name: userData.name,
                        role: userData.role || UserRole.STUDENT,
                        grade: userData.grade,
                        subject: userData.subject,
                        schoolCode: userData.schoolCode,
                    });
                    if (needsApproval) {
                        return { success: true, message: 'Account created. A school administrator must approve it before you can sign in.' };
                    }
                    if (tokens?.access_token) {
                        api.setTokens(tokens);
                        const profile = await api.auth.me();
                        set({ currentUser: toUser(profile) });
                    }
                    return { success: true, message: 'Account created.' };
                } catch (e: any) {
                    if (e?.status === 400) return { success: false, message: messageFrom(e, 'Please check the form and try again.') };
                    if (e?.status === 429) return { success: false, message: 'Too many sign-up attempts. Please wait a minute.' };
                    return { success: false, message: 'Could not reach the server. Please try again.' };
                }
            },

            refreshProfile: async () => {
                if (DEMO_MODE && get().currentUser && !api.getToken()) return; // demo session
                if (!api.getToken()) { set({ currentUser: null }); return; }
                try {
                    const profile = await api.auth.me();
                    set({ currentUser: toUser(profile, get().currentUser) });
                } catch (e: any) {
                    if (e?.status === 401 || e?.status === 404) set({ currentUser: null });
                }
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
                return get().users.filter((u) =>
                    u.role === UserRole.STUDENT &&
                    u.grade === grade &&
                    !enrolledIds.includes(u.id)
                );
            }
        }),
        {
            name: 'keza_auth_v101',
            storage: createJSONStorage(() => getPlatformStorage()),
            // Only the signed-in user is persisted; the directory is not cached on the device.
            partialize: (state) => ({ currentUser: state.currentUser, ...(DEMO_MODE ? { users: state.users } : {}) }) as any,
        }
    )
);
