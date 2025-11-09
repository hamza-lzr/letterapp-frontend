"use client";

import { useState, useCallback, useMemo, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import useAuth from '../hooks/useAuth';

interface Letter {
  id: number;
  title: string;
  content: string;
  recipientUsername:  string;
  senderUsername: string;
  sentAt: string;
  readAt: string | null;
}

const API_URL = 'http://localhost:8080/api/letters';

const getUsernameFromToken = (token: string | null): string | null => {
  if (!token) return null;
  try {
    const payload = token.split('.')[1];
    const decodedPayload = atob(payload);
    const parsed = JSON.parse(decodedPayload);
    return parsed.sub;
  } catch (e) {
    console.error("Failed to parse JWT", e);
    return null;
  }
};

export default function LettersDashboard() {
  const { token, logout } = useAuth();
  const currentUsername = useMemo(() => getUsernameFromToken(token), [token]);
  const router = useRouter();
  const [letters, setLetters] = useState<Letter[]>([]);
  const [newLetter, setNewLetter] = useState({ recipientUsername: '', title: '', content: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sendingLetter, setSendingLetter] = useState(false);
  const [markingAsRead, setMarkingAsRead] = useState<number | null>(null);

  const formatDate = (dateString: string | null) => {
    if (!dateString) return "";
    try {
      // Use Intl.DateTimeFormat for consistent formatting between server and client
      return new Intl.DateTimeFormat('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }).format(new Date(dateString));
    } catch (e) {
      return dateString;
    }
  };

  const fetchHistory = useCallback(async (authToken: string, logoutFn: () => void) => {
    setLoading(true);
    setError(null);
    
    try {
      const response = await fetch(`${API_URL}/history`, {
        headers: { Authorization: `Bearer ${authToken}` },
      });
      
      if (response.ok) {
        const data = await response.json();
        setLetters(data);
      } else if (response.status === 401 || response.status === 403) {
        logoutFn();
      } else {
        const errorData = await response.json();
        setError(errorData.message || 'Failed to fetch letters');
      }
    } catch (error) {
      setError('Network error while fetching letters');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!token) {
      router.push('/login');
      return;
    }

    let mounted = true;
    
    const loadData = async () => {
      if (mounted) {
        await fetchHistory(token, logout);
      }
    };

    const frame = requestAnimationFrame(() => {
      loadData();
    });

    return () => {
      mounted = false;
      cancelAnimationFrame(frame);
    };
  }, [token, router, fetchHistory, logout]);

  const handleSendLetter = async (e: React.FormEvent) => {
    e.preventDefault();
    setSendingLetter(true);
    setError(null);
    
    try {
      const response = await fetch(API_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(newLetter),
      });

      if (response.ok) {
        setNewLetter({ recipientUsername: '', title: '', content: '' });
        if (token) {
          await fetchHistory(token, logout);
        }
      } else {
        const errorData = await response.json();
        setError(errorData.message || 'Failed to send letter');
      }
    } catch (error) {
      console.error('Error sending letter:', error);
    }
  };

  const handleMarkAsRead = async (letterId: number) => {
    try {
      const response = await fetch(`${API_URL}/${letterId}/read`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${token}` },
      });

      if (response.ok && token) {
        fetchHistory(token, logout);
      }
    } catch (error) {
      console.error('Error marking letter as read:', error);
    }
  };

  if (!token || !currentUsername) {
    return null;
  }

  return (
    <div className="min-h-screen bg-gray-100">
      {error && (
        <div className="fixed top-0 left-0 right-0 z-50 bg-red-100 border-b border-red-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3">
            <div className="flex items-center justify-between">
              <p className="text-sm text-red-700">{error}</p>
              <button
                onClick={() => setError(null)}
                className="ml-4 text-red-700 hover:text-red-900"
              >
                <span className="sr-only">Dismiss</span>
                <svg className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                </svg>
              </button>
            </div>
          </div>
        </div>
      )}
      <nav className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex">
              <div className="shrink-0 flex items-center">
                <h1 className="text-2xl font-bold text-indigo-600">Letters App</h1>
              </div>
            </div>
            <div className="flex items-center">
              <span className="text-gray-700 mr-4">Hi, {currentUsername}</span>
              <button
                onClick={logout}
                className="ml-4 px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700"
              >
                Logout
              </button>
            </div>
          </div>
        </div>
      </nav>

      <main className="py-10">
        <div className="max-w-7xl mx-auto sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="md:col-span-1">
            <div className="bg-white p-6 rounded-lg shadow">
              <h2 className="text-xl font-bold mb-4">Send a New Letter</h2>
              <form onSubmit={handleSendLetter} className="space-y-4">
                <div>
                  <label htmlFor="recipientName" className="block text-sm font-medium text-gray-700">Recipient</label>
                  <input
                    type="text"
                    id="recipientUsername"
                    value={newLetter.recipientUsername}
                    onChange={(e) => setNewLetter({ ...newLetter, recipientUsername: e.target.value })}
                    className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                    required
                  />
                </div>
                <div>
                  <label htmlFor="title" className="block text-sm font-medium text-gray-700">Title</label>
                  <input
                    type="text"
                    id="title"
                    value={newLetter.title}
                    onChange={(e) => setNewLetter({ ...newLetter, title: e.target.value })}
                    className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                    required
                  />
                </div>
                <div>
                  <label htmlFor="content" className="block text-sm font-medium text-gray-700">Content</label>
                  <textarea
                    id="content"
                    rows={4}
                    value={newLetter.content}
                    onChange={(e) => setNewLetter({ ...newLetter, content: e.target.value })}
                    className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                    required
                  />
                </div>
                <button
                  type="submit"
                  disabled={sendingLetter}
                  className={`w-full flex justify-center py-2 px-4 rounded-md text-white ${
                    sendingLetter
                      ? 'bg-indigo-400 cursor-not-allowed'
                      : 'bg-indigo-600 hover:bg-indigo-700'
                  }`}
                >
                  {sendingLetter ? (
                    <>
                      <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </svg>
                      Sending...
                    </>
                  ) : (
                    'Send Letter'
                  )}
                </button>
              </form>
            </div>
          </div>

          <div className="md:col-span-2">
            <div className="bg-white p-6 rounded-lg shadow">
              <h2 className="text-xl font-bold mb-4">Your Letter History</h2>
              <div className="space-y-4">
                {loading ? (
                  <div className="flex justify-center items-center py-8">
                    <svg className="animate-spin h-8 w-8 text-indigo-600" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                  </div>
                ) : letters.length > 0 ? (
                  letters.map((letter) => {
                    const isReceived = letter.recipientUsername === currentUsername;
                    const isUnread = !letter.readAt;

                    return (
                      <div key={letter.id} className={`p-4 rounded-lg border ${isReceived && isUnread ? 'bg-blue-50 border-blue-200' : 'bg-gray-50'}`}>
                        <div className="flex justify-between items-start">
                          <div>
                            <h3 className="font-bold">{letter.title}</h3>
                            <p className="text-sm text-gray-600">
                              From: {letter.senderUsername} | To: {letter.recipientUsername}
                            </p>
                            <p className="text-sm text-gray-500">{formatDate(letter.sentAt)}</p>
                          </div>
                          {isReceived && isUnread && (
                            <button
                              onClick={() => handleMarkAsRead(letter.id)}
                              className="text-sm text-indigo-600 hover:text-indigo-800"
                            >
                              Mark as Read
                            </button>
                          )}
                        </div>
                        <p className="mt-2 whitespace-pre-wrap">{letter.content}</p>
                        {letter.readAt && (
                          <p className="text-xs text-gray-400 mt-2">Read at: {formatDate(letter.readAt)}</p>
                        )}
                      </div>
                    );
                  })
                ) : (
                  <p>No letters found.</p>
                )}
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}