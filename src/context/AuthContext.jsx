import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  authCheckIn,
  authGoogle,
  authLogin,
  authMe,
  authRegister,
  authUpdateProfile,
  clearUserCache,
  getAuthToken,
  onUnauthorized,
  setAuthToken,
} from '../api/client';
import { useTheme } from './ThemeContext';
import { useLanguage } from './LanguageContext';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const { themeMode, setThemeMode } = useTheme();
  const { language, setLanguage } = useLanguage();

  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(() => Boolean(getAuthToken()));

  const logout = useCallback(() => {
    const prevId = user?.id;
    setAuthToken('');
    clearUserCache(prevId);
    setUser(null);
  }, [user?.id]);

  useEffect(() => {
    onUnauthorized(() => {
      setAuthToken('');
      setUser(null);
    });
  }, []);

  const syncUserPreferences = useCallback(
    (u) => {
      if (u?.themeMode && ['dark', 'light', 'system'].includes(u.themeMode)) {
        setThemeMode(u.themeMode);
      }
      if (u?.language) {
        setLanguage(u.language);
      }
    },
    [setThemeMode, setLanguage]
  );

  const refreshUser = useCallback(async () => {
    const token = getAuthToken();
    if (!token) {
      setUser(null);
      setAuthLoading(false);
      return null;
    }
    try {
      const res = await authMe();
      setUser(res.user);
      syncUserPreferences(res.user);
      return res.user;
    } catch (err) {
      // Only drop the session when the server actually rejects the token. Network errors or
      // a cold-starting backend should not silently log the user out.
      if (err?.status === 401 || err?.status === 403) {
        setAuthToken('');
        setUser(null);
      }
      return null;
    } finally {
      setAuthLoading(false);
    }
  }, [syncUserPreferences]);

  useEffect(() => {
    if (getAuthToken()) {
      refreshUser();
    } else {
      setAuthLoading(false);
    }
  }, [refreshUser]);

  const register = async ({ name, email, password }) => {
    const res = await authRegister({ name, email, password, themeMode, language });
    setAuthToken(res.token);
    setUser(res.user);
    return res.user;
  };

  const login = async ({ email, password }) => {
    const res = await authLogin({ email, password });
    setAuthToken(res.token);
    setUser(res.user);
    syncUserPreferences(res.user);
    return res.user;
  };

  const googleLogin = async (credential) => {
    const res = await authGoogle(credential, { themeMode, language });
    setAuthToken(res.token);
    setUser(res.user);
    syncUserPreferences(res.user);
    return res.user;
  };

  const updateProfile = async (updates) => {
    const res = await authUpdateProfile(updates);
    setUser(res.user);
    if (updates.themeMode) setThemeMode(updates.themeMode);
    if (updates.language) setLanguage(updates.language);
    return res.user;
  };

  const checkIn = async () => {
    const res = await authCheckIn();
    if (res.user) setUser(res.user);
    return res;
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        authLoading,
        isAuthenticated: Boolean(user),
        register,
        login,
        googleLogin,
        logout,
        updateProfile,
        refreshUser,
        checkIn,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
