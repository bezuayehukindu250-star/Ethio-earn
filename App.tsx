
import React, { useState, useEffect } from 'react';
import { User } from './types';
import { APP_CONFIG } from './constants';
import UserDashboard from './components/UserDashboard';
import AdminDashboard from './components/AdminDashboard';

declare global {
  interface Window {
    Telegram: any;
  }
}

const App: React.FC = () => {
  const [user, setUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const tg = window.Telegram.WebApp;
    tg.ready();
    tg.expand();

    const initDataUnsafe = tg.initDataUnsafe;
    const tgUser = initDataUnsafe?.user;

    if (!tgUser) {
      setError("Please open this app inside Telegram.");
      setLoading(false);
      return;
    }

    if (tgUser.id === APP_CONFIG.ADMIN_TELEGRAM_ID) {
      setIsAdmin(true);
    }

    syncUser(tg.initData);
  }, []);

  const syncUser = async (tgData: string) => {
    try {
      setLoading(true);
      const startParam = window.Telegram.WebApp.initDataUnsafe?.start_param;
      const referrerId = startParam ? parseInt(startParam) : null;

      const response = await fetch(`${APP_CONFIG.API_BASE_URL}/api/sync-user`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tgData, referrerId })
      });

      if (!response.ok) throw new Error("Sync failed");
      
      const userData: User = await response.json();
      setUser(userData);
    } catch (err) {
      console.error(err);
      setError("Failed to sync user data with server.");
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-screen bg-gray-50">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mb-4"></div>
        <p className="text-gray-600 font-medium">Loading Ethio Earn...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-8 text-center bg-gray-50 h-screen flex flex-col justify-center">
        <div className="text-red-500 text-4xl mb-4">⚠️</div>
        <p className="text-gray-800 font-bold">{error}</p>
        <button 
          onClick={() => window.location.reload()}
          className="mt-4 bg-blue-600 text-white px-6 py-2 rounded-lg"
        >
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-100">
      {isAdmin ? (
        <AdminDashboard currentUser={user!} />
      ) : (
        <UserDashboard user={user!} setUser={setUser} />
      )}
    </div>
  );
};

export default App;
