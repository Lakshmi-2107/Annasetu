import React, { createContext, useContext, useEffect, useState } from 'react';
import { clearSession, persistSession, restoreSession, setAuthToken } from '../services/sessionPersistence';
import { User, UserRole } from '../types';

interface AuthContextType {
  user: User | null;
  token: string | null;
  role: UserRole | null;
  theme: 'dark' | 'light';
  language: string;
  login: (token: string, role: UserRole, userProfile: any) => void;
  logout: () => void;
  toggleTheme: () => void;
  setLanguage: (lang: string) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [token, setToken] = useState<string | null>(null);
  const [role, setRole] = useState<UserRole | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const [language, setLanguageState] = useState(
  () => localStorage.getItem('annasetu-language') || 'English'
);

  useEffect(() => {
    const hydrateSession = async () => {
      const restored = await restoreSession();
      if (restored) {
        setToken(restored.token);
        setRole(restored.role);
        setUser(restored.user);
        setTheme(restored.theme);
        const savedLanguage =
        localStorage.getItem('annasetu-language') ||
        restored.language ||
        'English';

        setLanguageState(savedLanguage);
        setAuthToken(restored.token);
      } else {
        setAuthToken(null);
      }
    };

    hydrateSession();
  }, []);

  const syncSession = async (nextToken: string | null, nextRole: UserRole | null, nextUser: User | null, nextTheme: 'dark' | 'light', nextLanguage: string) => {
    if (nextToken && nextRole && nextUser) {
      await persistSession({
        token: nextToken,
        role: nextRole,
        user: nextUser,
        theme: nextTheme,
        language: nextLanguage,
      });
    }
  };

  const toggleTheme = async () => {
    const nextTheme = theme === 'dark' ? 'light' : 'dark';
    setTheme(nextTheme);
    if (nextTheme === 'light') {
      document.documentElement.classList.remove('dark');
      document.documentElement.classList.add('light');
    } else {
      document.documentElement.classList.remove('light');
      document.documentElement.classList.add('dark');
    }

    await syncSession(token, role, user, nextTheme, language);
  };
  const setLanguage = async (lang: string) => {
    setLanguageState(lang);

    localStorage.setItem('annasetu-language', lang);

    await syncSession(token, role, user, theme, lang);
  };

  const login = async (accessToken: string, userRole: UserRole, profileData: any) => {
    const userData: User = {
      id: profileData.id,
      mobile_number: profileData.mobile_number || '',
      role: userRole,
      profile: profileData
    };
    setToken(accessToken);
    setRole(userRole);
    setUser(userData);
    setAuthToken(accessToken);
    await syncSession(accessToken, userRole, userData, theme, language);
  };

  const logout = async () => {
    setToken(null);
    setRole(null);
    setUser(null);
    setAuthToken(null);
    await clearSession();
  };

  return (
    <AuthContext.Provider value={{
      user, token, role, theme, language,
      login: (token, role, userProfile) => void login(token, role, userProfile),
      logout: () => void logout(),
      toggleTheme: () => void toggleTheme(),
      setLanguage: (lang) => void setLanguage(lang)
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
