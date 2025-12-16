import React, { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { authService, AuthResult } from '../services/authService';

interface User {
  id: string;
  email: string;
  name: string;
  avatar?: string;
  provider: string;
}

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  signIn: (method: string, data?: any) => Promise<void>;
  signUp: (method: string, data?: any) => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

interface AuthProviderProps {
  children: ReactNode;
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  useEffect(() => {
    checkAuthStatus();
  }, []);

  const checkAuthStatus = async () => {
    try {
      const isAuth = await authService.isAuthenticated();
      setIsAuthenticated(isAuth);

      if (isAuth) {
        // In a real app, you would fetch user data from your backend
        // For now, we'll use mock data
        setUser({
          id: 'demo-user',
          email: 'user@example.com',
          name: 'Demo User',
          provider: 'demo',
        });
      }
    } catch (error) {
      console.error('Failed to check auth status:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleAuthResult = (result: AuthResult): void => {
    if (result.success && result.user) {
      setUser(result.user);
      setIsAuthenticated(true);
    } else {
      throw new Error(result.error || 'Authentication failed');
    }
  };

  const signIn = async (method: string, data?: any): Promise<void> => {
    setIsLoading(true);
    try {
      let result: AuthResult;

      if (method === 'email' && data) {
        result = await authService.authenticateWithEmail(data.email, data.password);
      } else {
        result = await authService.authenticateWithProvider(method);
      }

      handleAuthResult(result);
    } catch (error) {
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  const signUp = async (method: string, data?: any): Promise<void> => {
    setIsLoading(true);
    try {
      let result: AuthResult;

      if (method === 'email' && data) {
        result = await authService.signUpWithEmail(data.email, data.password);
      } else {
        result = await authService.authenticateWithProvider(method);
      }

      handleAuthResult(result);
    } catch (error) {
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  const signOut = async (): Promise<void> => {
    setIsLoading(true);
    try {
      await authService.logout();
      setUser(null);
      setIsAuthenticated(false);
    } catch (error) {
      console.error('Failed to sign out:', error);
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  const contextValue: AuthContextType = {
    user,
    isLoading,
    isAuthenticated,
    signIn,
    signUp,
    signOut,
  };

  return (
    <AuthContext.Provider value={contextValue}>
      {children}
    </AuthContext.Provider>
  );
};