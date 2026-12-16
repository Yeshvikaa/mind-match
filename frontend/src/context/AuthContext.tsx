import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import { API_BASE, IS_REMOTE_STATIC_DEMO } from '../config';

export interface UserStats {
  gamesPlayed: number;
  gamesWon: number;
  totalMoves: number;
  totalTime: number;
  avgCompletionTime: number;
  bestTimeEasy: number;
  bestTimeMedium: number;
  bestTimeHard: number;
  bestScore: number;
  points: number;
}

export interface User {
  _id: string;
  username: string;
  email?: string;
  isGuest: boolean;
  avatarSeed: string;
  theme: string;
  cardTheme: string;
  soundEnabled: boolean;
  role: 'user' | 'admin';
  stats: UserStats;
  achievementsUnlocked: Array<{ achievementId: string; unlockedAt: string }>;
  dailyStreak: { count: number; lastActive: string | null };
  createdAt: string;
}

export interface ToastItem {
  id: number;
  message: string;
  type: 'info' | 'success' | 'warning' | 'error' | 'achievement';
}

interface AuthContextValue {
  user: User | null;
  token: string | null;
  loading: boolean;
  register: (username: string, email: string, password: string) => Promise<any>;
  login: (email: string, password: string) => Promise<any>;
  resetPassword: (email: string, username: string, newPassword: string) => Promise<any>;
  logout: () => Promise<void>;
  updateProfile: (updates: Partial<User>) => Promise<any>;
  refreshProfile: () => Promise<void>;
  authHeaders: () => { headers: { Authorization: string } };
  addToast: (message: string, type?: ToastItem['type'], duration?: number) => void;
  toasts: ToastItem[];
  removeToast: (id: number) => void;
  isAdmin: boolean;
  isAuthenticated: boolean;
}

const AuthContext = createContext<AuthContextValue | null>(null);
const TOKEN_KEY = 'mm_token';
const LOCAL_USER_KEY = 'mm_local_user';

const createLocalUser = (username: string, email: string): User => ({
  _id: `local_${Date.now()}`,
  username: username || email.split('@')[0] || 'Explorer',
  email,
  isGuest: false,
  avatarSeed: 'avatar-1',
  theme: 'spatial',
  cardTheme: 'neon-brain',
  soundEnabled: true,
  role: 'user',
  stats: {
    gamesPlayed: 0,
    gamesWon: 0,
    totalMoves: 0,
    totalTime: 0,
    avgCompletionTime: 0,
    bestTimeEasy: 0,
    bestTimeMedium: 0,
    bestTimeHard: 0,
    bestScore: 0,
    points: 0,
  },
  achievementsUnlocked: [],
  dailyStreak: { count: 1, lastActive: new Date().toISOString() },
  createdAt: new Date().toISOString(),
});

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const addToast = useCallback((message: string, type: ToastItem['type'] = 'info', duration = 3500) => {
    const id = Date.now() + Math.random();
    setToasts(prev => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, duration);
  }, []);

  const removeToast = useCallback((id: number) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  }, []);

  const authHeaders = useCallback(() => ({
    headers: { Authorization: `Bearer ${token}` },
  }), [token]);

  useEffect(() => {
    const init = async () => {
      try {
        const storedToken = await AsyncStorage.getItem(TOKEN_KEY);
        if (storedToken) {
          if (storedToken === 'local-studio-token' || IS_REMOTE_STATIC_DEMO) {
            const rawLocal = await AsyncStorage.getItem(LOCAL_USER_KEY);
            if (rawLocal) {
              setToken('local-studio-token');
              setUser(JSON.parse(rawLocal));
              return;
            }
          }
          setToken(storedToken);
          const { data } = await axios.get(`${API_BASE}/auth/profile`, {
            headers: { Authorization: `Bearer ${storedToken}` },
          });
          if (data.success) {
            setUser(data.user);
          } else {
            await AsyncStorage.removeItem(TOKEN_KEY);
            setToken(null);
          }
        }
      } catch {
        await AsyncStorage.removeItem(TOKEN_KEY);
        setToken(null);
      } finally {
        setLoading(false);
      }
    };
    init();
  }, []);

  const register = async (username: string, email: string, password: string) => {
    if (IS_REMOTE_STATIC_DEMO) {
      const localUser = createLocalUser(username, email);
      await AsyncStorage.setItem(TOKEN_KEY, 'local-studio-token');
      await AsyncStorage.setItem(LOCAL_USER_KEY, JSON.stringify(localUser));
      setToken('local-studio-token');
      setUser(localUser);
      addToast(`Welcome, ${localUser.username}! (Offline Studio Mode)`, 'success');
      return { success: true, token: 'local-studio-token', user: localUser };
    }
    const { data } = await axios.post(`${API_BASE}/auth/register`, { username, email, password });
    if (data.success) {
      await AsyncStorage.setItem(TOKEN_KEY, data.token);
      setToken(data.token);
      setUser(data.user);
      addToast(`Welcome, ${data.user.username}! 🧠`, 'success');
    }
    return data;
  };

  const login = async (email: string, password: string) => {
    if (IS_REMOTE_STATIC_DEMO) {
      const rawLocal = await AsyncStorage.getItem(LOCAL_USER_KEY);
      const localUser = rawLocal ? JSON.parse(rawLocal) : createLocalUser('', email);
      await AsyncStorage.setItem(TOKEN_KEY, 'local-studio-token');
      await AsyncStorage.setItem(LOCAL_USER_KEY, JSON.stringify(localUser));
      setToken('local-studio-token');
      setUser(localUser);
      addToast(`Welcome back, ${localUser.username}! (Offline Studio Mode)`, 'success');
      return { success: true, token: 'local-studio-token', user: localUser };
    }
    const { data } = await axios.post(`${API_BASE}/auth/login`, { email, password });
    if (data.success) {
      await AsyncStorage.setItem(TOKEN_KEY, data.token);
      setToken(data.token);
      setUser(data.user);
      addToast(`Welcome back, ${data.user.username}! ⚡`, 'success');
    }
    return data;
  };

  const logout = async () => {
    await AsyncStorage.removeItem(TOKEN_KEY);
    setToken(null);
    setUser(null);
    addToast('Logged out. See you soon! 👋', 'info');
  };

  const updateProfile = async (updates: Partial<User>) => {
    const { data } = await axios.put(`${API_BASE}/auth/profile`, updates, authHeaders());
    if (data.success) {
      setUser(data.user);
      addToast('Profile updated! ✨', 'success');
    }
    return data;
  };

  const refreshProfile = useCallback(async () => {
    if (!token) return;
    try {
      const { data } = await axios.get(`${API_BASE}/auth/profile`, authHeaders());
      if (data.success) setUser(data.user);
    } catch {
      // ignore
    }
  }, [token, authHeaders]);

  const resetPassword = async (email: string, username: string, newPassword: string) => {
    if (IS_REMOTE_STATIC_DEMO) {
      const localUser = createLocalUser(username, email);
      await AsyncStorage.setItem(LOCAL_USER_KEY, JSON.stringify(localUser));
      return { success: true, message: 'Local studio password updated! You can now sign in.' };
    }
    const { data } = await axios.post(`${API_BASE}/auth/forgot-password`, {
      email,
      username,
      newPassword,
    });
    return data;
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        register,
        login,
        resetPassword,
        logout,
        updateProfile,
        refreshProfile,
        authHeaders,
        addToast,
        toasts,
        removeToast,
        isAdmin: user?.role === 'admin',
        isAuthenticated: !!user,
      }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};
