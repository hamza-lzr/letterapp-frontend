"use client";

// Added useMemo for username extraction
import { useEffect, useState, useCallback, useMemo } from 'react';
import useAuth from './hooks/useAuth';
import { useRouter } from 'next/navigation';

interface Letter {
  id: number;
  title: string;
  content: string;
  sender: { username: string };
  recipient: { username: string };
  sentAt: string;
  readAt: string | null;
}

const API_URL = 'http://localhost:8080/api/letters';

/**
 * --- FIX 1 (Helper Function) ---
 * Helper to parse the username from the JWT payload.
 * This is a simplified parser; a robust library is better for production.
 */
const getUsernameFromToken = (token: string | null): string | null => {
  if (!token) return null;
  try {
    const payload = token.split('.')[1];
    const decodedPayload = atob(payload);
    const parsed = JSON.parse(decodedPayload);
    return parsed.sub; // 'sub' (subject) is the standard field for username in JWTs
  } catch (e) {
    console.error("Failed to parse JWT", e);
    return null;
  }
};

export default function HomePage() {
  const { token, logout } = useAuth();
  
  // --- FIX 2: Get current user's name from the token ---
  const currentUsername = useMemo(() => getUsernameFromToken(token), [token]);

  const router = useRouter();
  const [letters, setLetters] = useState<Letter[]>([]);
  const [newLetter, setNewLetter] = useState({ recipientName: '', title: '', content: '' });

  // --- FIX 3: Add `isClient` state for hydration fix ---
  const [isClient, setIsClient] = useState(false);
  useEffect(() => {
    setIsClient(true);
  }, []);

  /**
   * --- FIX 4 (Helper Function) ---
   * Formats dates only on the client to prevent hydration errors.
   */
  const formatDate = (dateString: string | null) => {
    if (!isClient || !dateString) return "..."; // Show placeholder on server
    return new Date(dateString).toLocaleString();
  };

  const fetchHistory = useCallback(async () => {
    if (token) {
      const response = await fetch(`${API_URL}/history`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (response.ok) {
        const data = await response.json();
        setLetters(data);
      } else if (response.status === 401 || response.status === 403) {
        // Token might be expired
        logout();
      }
    }
  }, [token, logout]); // Added logout as a dependency

  useEffect(() => {
    if (!token) {
      router.push('/login');
    } else {
      fetchHistory(); // Call directly
    }
  }, [token, router, fetchHistory]); // --- FIX 5: Added fetchHistory dependency ---

  const handleSendLetter = async (e: React.FormEvent) => {
    e.preventDefault();
    const response = await fetch(API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(newLetter),
    });

    if (response.ok) {
      setNewLetter({ recipientName: '', title: '', content: '' });
      fetchHistory();
    } else {
      // TODO: Show user-friendly error
      console.error('Failed to send letter');
    }
  };

  const handleMarkAsRead = async (letterId: number) => {
    const response = await fetch(`${API_URL}/${letterId}/read`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${token}` },
    });

    if (response.ok) {
      fetchHistory();
    }
  };

  if (!token || !currentUsername) {
    return null; // Or a loading spinner
  }

  return (
    <div className="min-h-screen bg-gray-100">
      <nav className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex">
              <div className="flex-shrink-0 flex items-center">
                <h1 className="text-2xl font-bold text-indigo-600">Letters App</h1>
              </div>
            </div>
            <div className="flex items-center">
              {/* Show the user's name */}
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
          {/* Send Letter Form */}
          <div className="md:col-span-1">
            <div className="bg-white p-6 rounded-lg shadow">
              <h2 className="text-xl font-bold mb-4">Send a New Letter</h2>
              <form onSubmit={handleSendLetter} className="space-y-4">
                {/* ... form inputs (no changes) ... */}
                <div>
                  <label htmlFor="recipientName" className="block text-sm font-medium text-gray-700">Recipient</label>
                  <input
                    type="text"
                    id="recipientName"
                    value={newLetter.recipientName}
                    onChange={(e) => setNewLetter({ ...newLetter, recipientName: e.target.value })}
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
                <button type="submit" className="w-full py-2 px-4 bg-indigo-600 text-white rounded-md hover:bg-indigo-700">
                  Send Letter
                </button>
              </form>
            </div>
          </div>

          {/* Letter History */}
          <div className="md:col-span-2">
            <div className="bg-white p-6 rounded-lg shadow">
              <h2 className="text-xl font-bold mb-4">Your Letter History</h2>
              <div className="space-y-4">
                {letters.length > 0 ? (
                  letters.map((letter) => {
                    // --- FIX 6: Determine if letter is received and unread ---
                    const isReceived = letter.recipient.username === currentUsername;
                    const isUnread = !letter.readAt;

                    return (
                      <div key={letter.id} className={`p-4 rounded-lg border ${isReceived && isUnread ? 'bg-blue-50 border-blue-200' : 'bg-gray-50'}`}>
                        <div className="flex justify-between items-start">
                          <div>
                            <h3 className="font-bold">{letter.title}</h3>
                            <p className="text-sm text-gray-600">
                              From: {letter.sender.username} | To: {letter.recipient.username}
                            </p>
                            {/* --- FIX 7: Use formatDate helper --- */}
                            <p className="text-sm text-gray-500">{formatDate(letter.sentAt)}</p>
                          </div>
                          {/* --- FIX 8: Only show button if received and unread --- */}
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
                          // --- FIX 9: Use formatDate helper ---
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