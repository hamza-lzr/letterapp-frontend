"use client";


import { useState, useCallback } from 'react'; 
import { useRouter } from 'next/navigation';

const API_URL = 'http://localhost:8080/api/auth';

interface AuthError {
  message: string;
  code: string;
}

interface AuthState {
  token: string | null;
  loading: boolean;
  error: AuthError | null;
}

export default function useAuth() {
  const router = useRouter();
  const [state, setState] = useState<AuthState>(() => ({
    token: typeof window !== 'undefined' ? localStorage.getItem('jwt') : null,
    loading: false,
    error: null
  }));

  // 2. Envelopper les fonctions dans useCallback
  const login = useCallback(async (username: string, password: string) => {
    try {
      setState(prev => ({ ...prev, loading: true, error: null }));
      const response = await fetch(`${API_URL}/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });

      const data = await response.json();
      
      if (response.ok) {
        localStorage.setItem('jwt', data.jwt);
        setState(prev => ({ ...prev, token: data.jwt, loading: false }));
        router.push('/');
      } else {
        setState(prev => ({
          ...prev,
          loading: false,
          error: { message: data.message || 'Failed to login', code: 'AUTH_ERROR' }
        }));
      }
    } catch (error) {
      setState(prev => ({
        ...prev,
        loading: false,
        error: { message: 'Network error occurred', code: 'NETWORK_ERROR' }
      }));
    }
  }, [router]); // 3. Ajouter les dépendances (router)

  const register = useCallback(async (username: string, password: string) => {
    try {
      setState(prev => ({ ...prev, loading: true, error: null }));
      const response = await fetch(`${API_URL}/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });

      const data = await response.json();

      if (response.ok) {
        setState(prev => ({ ...prev, loading: false }));
        router.push('/login');
      } else {
        setState(prev => ({
          ...prev,
          loading: false,
          error: { message: data.message || 'Failed to register', code: 'REGISTER_ERROR' }
        }));
      }
    } catch (error) {
      setState(prev => ({
        ...prev,
        loading: false,
        error: { message: 'Network error occurred', code: 'NETWORK_ERROR' }
      }));
    }
  }, [router]);

  const logout = useCallback(() => {
    localStorage.removeItem('jwt');
    setState({ token: null, loading: false, error: null });
    router.push('/login');
  }, [router]); // 3. Ajouter les dépendances (router)

  return {
    token: state.token,
    loading: state.loading,
    error: state.error,
    login,
    register,
    logout
  };
}
