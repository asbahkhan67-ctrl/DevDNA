import { create } from 'zustand';
import {
  devdnaClient,
  type AuthResponse,
  type AuthUser,
  type LoginPayload,
  type SignUpPayload,
} from '@/services/devdnaClient';

interface AuthState {
  user: AuthUser | null;
  loading: boolean;
  hydrate: () => Promise<void>;
  signUp: (payload: SignUpPayload) => Promise<AuthResponse>;
  login: (payload: LoginPayload) => Promise<AuthResponse>;
  continueWithGithub: (handle?: string) => Promise<AuthResponse>;
  logout: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: devdnaClient.getCurrentUser(),
  loading: false,

  async hydrate() {
    const synced = await devdnaClient.refreshSession();
    set({ user: synced });
  },

  async signUp(payload) {
    set({ loading: true });
    try {
      const res = await devdnaClient.signUp(payload);
      if (res.ok) {
        set({ user: res.user });
      }
      return res;
    } finally {
      set({ loading: false });
    }
  },

  async login(payload) {
    set({ loading: true });
    try {
      const res = await devdnaClient.login(payload);
      if (res.ok) {
        set({ user: res.user });
      }
      return res;
    } finally {
      set({ loading: false });
    }
  },

  async continueWithGithub(handle) {
    set({ loading: true });
    try {
      const res = await devdnaClient.continueWithGithubPreview(handle);
      if (res.ok) {
        set({ user: res.user });
      }
      return res;
    } finally {
      set({ loading: false });
    }
  },

  async logout() {
    await devdnaClient.logout();
    set({ user: null });
  },
}));
