import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  getCurrentUserProfile,
  getStoredToken,
  loginAccount,
  loginDemoAccount,
  registerAccount,
  setStoredToken,
  updateUserProfile
} from '../lib/api.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [stats, setStats] = useState(null);
  const [token, setToken] = useState(() => getStoredToken());
  const [initializing, setInitializing] = useState(() => Boolean(getStoredToken()));

  const applySession = useCallback((data) => {
    if (data?.token) {
      setStoredToken(data.token);
      setToken(data.token);
    }
    if (data?.user) {
      setUser(data.user);
    }
    if (data?.stats) {
      setStats(data.stats);
    }
  }, []);

  const logout = useCallback(() => {
    setStoredToken('');
    setToken('');
    setUser(null);
    setStats(null);
  }, []);

  const refreshProfile = useCallback(async () => {
    const activeToken = getStoredToken();
    if (!activeToken) {
      setUser(null);
      setStats(null);
      setInitializing(false);
      return null;
    }

    try {
      const data = await getCurrentUserProfile();
      setUser(data?.user || null);
      setStats(data?.stats || null);
      return data;
    } catch {
      logout();
      return null;
    } finally {
      setInitializing(false);
    }
  }, [logout]);

  useEffect(() => {
    refreshProfile();
  }, [refreshProfile]);

  const login = useCallback(
    async ({ email, password }) => {
      const data = await loginAccount({ email, password });
      applySession(data);
      await refreshProfile();
      return data;
    },
    [applySession, refreshProfile]
  );

  const register = useCallback(
    async ({ name, email, password }) => {
      const data = await registerAccount({ name, email, password });
      applySession(data);
      await refreshProfile();
      return data;
    },
    [applySession, refreshProfile]
  );

  const loginDemo = useCallback(async () => {
    const data = await loginDemoAccount();
    applySession(data);
    await refreshProfile();
    return data;
  }, [applySession, refreshProfile]);

  const updateProfile = useCallback(async (payload) => {
    const data = await updateUserProfile(payload);
    if (data?.user) {
      setUser(data.user);
    }
    return data;
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        stats,
        token,
        initializing,
        isAuthenticated: Boolean(user && token),
        login,
        register,
        loginDemo,
        logout,
        refreshProfile,
        updateProfile
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside an AuthProvider');
  }
  return ctx;
}

