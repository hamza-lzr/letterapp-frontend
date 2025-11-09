'use client';

import dynamic from 'next/dynamic';

// Use dynamic import with no SSR to prevent hydration issues
const LettersDashboard = dynamic(() => import('./components/LettersDashboard'), {
  ssr: false,
  loading: () => (
    <div className="min-h-screen bg-gray-100 flex items-center justify-center">
      <div className="animate-spin rounded-full h-32 w-32 border-t-2 border-b-2 border-indigo-500"></div>
    </div>
  ),
});

export default function HomePage() {
  return <LettersDashboard />;
}