import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export interface User {
  id: string;
  roll: string;
  anonymousName: string;
  genderTag: 'Jinn' | 'Pori';
  isAdmin?: boolean;
}

interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  login: (user: User) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      isAuthenticated: false,
      login: (user) => set({ user, isAuthenticated: true }),
      logout: () => set({ user: null, isAuthenticated: false }),
    }),
    {
      name: 'djmc-auth-storage',
    }
  )
);
