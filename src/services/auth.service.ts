/**
 * Authentication service — login, logout, token refresh.
 * All state is held in localStorage; context reads from here.
 */

import { apiFetch, setTokens, clearTokens } from './api';
import type { User } from '@/types/lea';

export interface LoginResponse {
  user: User;
  accessToken: string;
  refreshToken: string;
}

export const authService = {
  async login(email: string, password: string): Promise<LoginResponse> {
    const res = await apiFetch<{ success: boolean; data: LoginResponse }>(
      '/api/auth/login',
      {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      },
    );
    const { user, accessToken, refreshToken } = res.data;
    setTokens(accessToken, refreshToken);
    localStorage.setItem('user', JSON.stringify(user));
    return res.data;
  },

  async logout(): Promise<void> {
    const refreshToken = localStorage.getItem('refreshToken');
    try {
      await apiFetch('/api/auth/logout', {
        method: 'POST',
        body: JSON.stringify({ refreshToken }),
      });
    } finally {
      clearTokens();
      localStorage.removeItem('user');
    }
  },

  getCurrentUser(): User | null {
    const raw = localStorage.getItem('user');
    if (!raw) return null;
    try {
      return JSON.parse(raw) as User;
    } catch {
      return null;
    }
  },

  isAuthenticated(): boolean {
    return !!localStorage.getItem('accessToken');
  },
};
