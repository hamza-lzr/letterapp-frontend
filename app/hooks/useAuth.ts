"use client";

import { useState } from 'react';
import { useRouter } from 'next/navigation';

const API_URL = 'http://localhost:8080/api/auth';

export default function useAuth() {
  const router = useRouter();
  const [token, setToken] = useState<string | null>(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('jwt');
    }
    return null;
  });

  const login = async (username, password) => {
    const response = await fetch(`${API_URL}/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password }),
    });

    if (response.ok) {
      const { jwt } = await response.json();
      localStorage.setItem('jwt', jwt);
      setToken(jwt);
      router.push('/');
    } else {
      // Handle error
      console.error('Failed to login');
    }
  };

  const register = async (username, password) => {
    const response = await fetch(`${API_URL}/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password }),
    });

    if (response.ok) {
      router.push('/login');
    } else {
      // Handle error
      console.error('Failed to register');
    }
  };

  const logout = () => {
    localStorage.removeItem('jwt');
    setToken(null);
    router.push('/login');
  };

  return { token, login, register, logout };
}
