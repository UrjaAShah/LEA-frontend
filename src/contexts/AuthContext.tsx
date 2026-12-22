import React, { createContext, useContext, useState, useCallback, ReactNode } from 'react';
import { User } from '@/types/lea';
import { authService } from '@/services/auth.service';

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<{ success: boolean; error?: string }>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(() => authService.getCurrentUser());

  const login = useCallback(async (email: string, password: string) => {
    try {
      const { user } = await authService.login(email, password);
      setUser(user);
      return { success: true };
    } catch (e) {
      // Ensure local auth state is clean if anything after token storage failed,
      // otherwise getCurrentUser() would resurrect a phantom session on refresh.
      await authService.logout().catch(() => { /* best-effort cleanup */ });
      setUser(null);
      const message = e instanceof Error ? e.message : 'Login failed';
      return { success: false, error: message };
    }
  }, []);

  const logout = useCallback(async () => {
    await authService.logout();
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider value={{
      user,
      isAuthenticated: !!user,
      login,
      logout,
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
