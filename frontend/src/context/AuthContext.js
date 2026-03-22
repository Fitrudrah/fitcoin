import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { FitWalletService } from '../services/fitwallet';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  // Initialize auth state from localStorage on mount
  const initializeAuth = useCallback(async () => {
    setIsLoading(true);
    try {
      const token = FitWalletService.getToken();
      const savedUser = FitWalletService.getUser();
      
      if (token && savedUser) {
        // Verify token is still valid by fetching profile
        try {
          const profile = await FitWalletService.getProfile();
          setUser({ ...savedUser, ...profile });
          setIsAuthenticated(true);
          
          // Update localStorage with fresh data
          localStorage.setItem('fitWalletUser', JSON.stringify({ ...savedUser, ...profile }));
        } catch (error) {
          // Token might be expired, but keep user logged in with cached data
          // Only logout if it's a clear auth error
          if (error.message.includes('401') || error.message.includes('unauthorized')) {
            FitWalletService.disconnect();
            setUser(null);
            setIsAuthenticated(false);
          } else {
            // Network error or other issue - keep user logged in with cached data
            setUser(savedUser);
            setIsAuthenticated(true);
          }
        }
      } else {
        setUser(null);
        setIsAuthenticated(false);
      }
    } catch (error) {
      console.error('Auth initialization error:', error);
      // Keep user logged in if we have cached data
      const savedUser = FitWalletService.getUser();
      if (savedUser) {
        setUser(savedUser);
        setIsAuthenticated(true);
      }
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    initializeAuth();
  }, [initializeAuth]);

  // Listen for storage changes (multi-tab support)
  useEffect(() => {
    const handleStorageChange = (e) => {
      if (e.key === 'fitWalletToken' || e.key === 'fitWalletUser') {
        initializeAuth();
      }
    };
    
    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, [initializeAuth]);

  const login = useCallback(async (email, password) => {
    const result = await FitWalletService.login(email, password);
    setUser(result.user);
    setIsAuthenticated(true);
    return result;
  }, []);

  const signup = useCallback(async (name, email, password) => {
    const result = await FitWalletService.signup(name, email, password);
    setUser(result.user);
    setIsAuthenticated(true);
    return result;
  }, []);

  const logout = useCallback(() => {
    FitWalletService.disconnect();
    setUser(null);
    setIsAuthenticated(false);
  }, []);

  const refreshUser = useCallback(async () => {
    try {
      const profile = await FitWalletService.getProfile();
      const savedUser = FitWalletService.getUser();
      const updatedUser = { ...savedUser, ...profile };
      setUser(updatedUser);
      localStorage.setItem('fitWalletUser', JSON.stringify(updatedUser));
      return updatedUser;
    } catch (error) {
      console.error('Refresh user error:', error);
      return user;
    }
  }, [user]);

  const value = {
    user,
    isLoading,
    isAuthenticated,
    login,
    signup,
    logout,
    refreshUser,
    getToken: FitWalletService.getToken,
    getAddress: () => user?.ftc_address || FitWalletService.getAddress()
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

export default AuthContext;
