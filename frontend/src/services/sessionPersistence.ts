import type { User, UserRole } from '../types';

export interface PersistedSessionState {
  token: string;
  role: UserRole;
  user: User;
  theme: 'dark' | 'light';
  language: string;
}

let currentToken: string | null = null;

const COOKIE_NAME = 'annasetu_session_id';
const API_BASE_URL = (import.meta as any).env?.VITE_API_URL || 'http://127.0.0.1:8000/api';

export const setAuthToken = (token: string | null) => {
  currentToken = token;
};

export const getAuthToken = () => currentToken;

const getCookie = (name: string) => {
  if (typeof document === 'undefined') {
    return null;
  }

  const value = `; ${document.cookie}`;
  const parts = value.split(`; ${name}=`);
  if (parts.length === 2) {
    return parts.pop()?.split(';').shift() || null;
  }
  return null;
};

const setCookie = (name: string, value: string, days = 30) => {
  if (typeof document === 'undefined') {
    return;
  }
  const expires = new Date(Date.now() + days * 24 * 60 * 60 * 1000).toUTCString();
  document.cookie = `${name}=${value}; expires=${expires}; path=/; SameSite=Lax`;
};

const clearCookie = (name: string) => {
  if (typeof document === 'undefined') {
    return;
  }
  document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/`;
};

export const persistSession = async (session: PersistedSessionState) => {
  try {
    localStorage.setItem('annasetu_session_state', JSON.stringify(session));
    const response = await fetch(`${API_BASE_URL}/sessions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(session),
    });

    if (response.ok) {
      const data = await response.json();
      setCookie(COOKIE_NAME, data.session_id);
      localStorage.setItem('annasetu_session_id', data.session_id);
      return data.session_id as string;
    }
    return null;
  } catch (error) {
    console.warn('Persisted session stored locally.', error);
    return null;
  }
};

export const restoreSession = async (): Promise<PersistedSessionState | null> => {
  const sessionId = getCookie(COOKIE_NAME) || localStorage.getItem('annasetu_session_id');
  const cachedState = localStorage.getItem('annasetu_session_state');

  if (sessionId) {
    try {
      const response = await fetch(`${API_BASE_URL}/sessions/${sessionId}`);
      if (response.ok) {
        const sessionData = await response.json();
        setAuthToken(sessionData.token);
        localStorage.setItem('annasetu_session_id', sessionId);
        localStorage.setItem('annasetu_session_state', JSON.stringify(sessionData));
        return sessionData as PersistedSessionState;
      }
    } catch (error) {
      console.warn('Unable to verify session from backend, attempting cached session.', error);
    }
  }

  if (cachedState) {
    try {
      const parsed = JSON.parse(cachedState);
      setAuthToken(parsed.token);
      return parsed;
    } catch (e) {
      clearCookie(COOKIE_NAME);
      localStorage.removeItem('annasetu_session_id');
      localStorage.removeItem('annasetu_session_state');
      return null;
    }
  }

  return null;
};

export const clearSession = async () => {
  const sessionId = getCookie(COOKIE_NAME) || localStorage.getItem('annasetu_session_id');
  clearCookie(COOKIE_NAME);
  localStorage.removeItem('annasetu_session_id');
  localStorage.removeItem('annasetu_session_state');
  setAuthToken(null);

  if (sessionId) {
    try {
      await fetch(`${API_BASE_URL}/sessions/${sessionId}`, { method: 'DELETE' });
    } catch (error) {
      console.warn('Unable to clear session from backend.', error);
    }
  }
};
