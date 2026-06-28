import { create } from 'zustand';
import { api } from './api';
import type { User } from '../types';

interface AuthState {
    user: User | null;
    token: string | null;
    isLoading: boolean;
    isAuthenticated: boolean;
    login: (email: string, password: string) => Promise<void>;
    register: (email: string, name: string, password: string) => Promise<void>;
    logout: () => void;
    loadUser: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set) => ({
    user: null,
    token: localStorage.getItem('finora_token'),
    isLoading: true,
    isAuthenticated: false,

    login: async (email, password) => {
        const res = await api.auth.login(email, password);
        localStorage.setItem('finora_token', res.token);
        set({ user: res.user, token: res.token, isAuthenticated: true });
    },

    register: async (email, name, password) => {
        const res = await api.auth.register(email, name, password);
        localStorage.setItem('finora_token', res.token);
        set({ user: res.user, token: res.token, isAuthenticated: true });
    },

    logout: () => {
        localStorage.removeItem('finora_token');
        set({ user: null, token: null, isAuthenticated: false });
    },

    loadUser: async () => {
        const token = localStorage.getItem('finora_token');
        if (!token) {
            set({ isLoading: false, isAuthenticated: false });
            return;
        }
        try {
            const res = await api.auth.me();
            set({ user: res.user, isAuthenticated: true, isLoading: false });
        } catch {
            localStorage.removeItem('finora_token');
            set({ user: null, token: null, isAuthenticated: false, isLoading: false });
        }
    },
}));