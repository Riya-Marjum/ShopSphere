import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { authApi } from '../api/services';

const AuthContext = createContext(null);

const TOKEN_KEY = 'shopsphere_token';
const USER_KEY = 'shopsphere_user';

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY));
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem(USER_KEY);
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [loading, setLoading] = useState(Boolean(localStorage.getItem(TOKEN_KEY)));

  const persistSession = useCallback((authData) => {
    localStorage.setItem(TOKEN_KEY, authData.token);
    localStorage.setItem(USER_KEY, JSON.stringify(authData.user));
    setToken(authData.token);
    setUser(authData.user);
  }, []);

  const clearSession = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    setToken(null);
    setUser(null);
  }, []);

  useEffect(() => {
    const handleExpired = () => clearSession();
    window.addEventListener('shopsphere:auth-expired', handleExpired);
    return () => window.removeEventListener('shopsphere:auth-expired', handleExpired);
  }, [clearSession]);

  useEffect(() => {
    let active = true;
    async function verifyStoredSession() {
      if (!token) {
        setLoading(false);
        return;
      }
      try {
        const currentUser = await authApi.me();
        if (active) {
          setUser(currentUser);
          localStorage.setItem(USER_KEY, JSON.stringify(currentUser));
        }
      } catch {
        if (active) clearSession();
      } finally {
        if (active) setLoading(false);
      }
    }
    verifyStoredSession();
    return () => {
      active = false;
    };
  }, [token, clearSession]);

  const login = async (email, password) => {
    const authData = await authApi.login({ email, password });
    persistSession(authData);
    return authData.user;
  };

  const register = async (name, email, password) => {
    const authData = await authApi.register({ name, email, password });
    persistSession(authData);
    return authData.user;
  };

  const logout = async () => {
    try {
      await authApi.logout();
    } catch {
      // Stateless JWT logout proceeds locally even if the network call fails.
    } finally {
      clearSession();
    }
  };

  const value = {
    token,
    user,
    loading,
    isAuthenticated: Boolean(token && user),
    isAdmin: user?.role === 'ADMIN',
    login,
    register,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside an AuthProvider');
  }
  return ctx;
}
