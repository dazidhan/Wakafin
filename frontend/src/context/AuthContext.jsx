import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { api, getStoredToken, setStoredToken } from '../services/api.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(Boolean(getStoredToken()));

  const refreshMe = useCallback(async () => {
    const token = getStoredToken();
    if (!token) {
      setUser(null);
      setIsLoading(false);
      return null;
    }

    try {
      const res = await api.get('/auth/me');
      const fetchedUser = res.data?.data?.user ?? null;
      setUser(fetchedUser);
      return fetchedUser;
    } catch {
      setStoredToken(null);
      setUser(null);
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshMe();
  }, [refreshMe]);

  const login = async (credentials) => {
    const res = await api.post('/auth/login', credentials);
    const { token, user: loggedUser } = res.data.data;
    setStoredToken(token);
    setUser(loggedUser);
    return loggedUser;
  };

  const register = async (payload) => {
    const res = await api.post('/auth/register', payload);
    const { token, user: createdUser } = res.data.data;
    setStoredToken(token);
    setUser(createdUser);
    return createdUser;
  };

  const logout = () => {
    setStoredToken(null);
    setUser(null);
  };

  const updateUser = useCallback((nextUser) => {
    setUser((prev) => (typeof nextUser === 'function' ? nextUser(prev) : nextUser));
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: Boolean(user),
        isLoading,
        login,
        register,
        logout,
        refreshMe,
        updateUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth harus digunakan di dalam AuthProvider.');
  }
  return ctx;
}
