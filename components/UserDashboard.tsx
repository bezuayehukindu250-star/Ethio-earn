
import React, { useState, useEffect } from 'react';
import { User, Withdrawal } from '../types';
import { APP_CONFIG } from '../constants';
import WithdrawalForm from './WithdrawalForm';

interface Props {
  user: User;
  setUser: React.Dispatch<React.SetStateAction<User | null>>;
}

const UserDashboard: React.FC<Props> = ({ user, setUser }) => {
  const [history, setHistory] = useState<Withdrawal[]>([]);
  const [activeTab, setActiveTab] = useState<'home' | 'wallet' | 'refer' | 'history'>('home');

  const referralLink = `https://t.me/${APP_CONFIG.BOT_USERNAME.replace('@', '')}?start=${user.telegramId}`;

  useEffect(() => {
    if (activeTab === 'history') {
      fetchHistory();
    }
  }, [activeTab]);

  const fetchHistory = async () => {
    try {
      const response = await fetch(`${APP_CONFIG.API_BASE_URL}/api/withdraw-status?telegramId=${user.telegramId}`);
      if (response.ok) {
        const data = await response.json();
        setHistory(data);
      }
    } catch (err) {
      console.error("History fetch error", err);
    }
  };

  const copyReferralLink = () => {
    navigator.clipboard.writeText(referralLink);
    window.Telegram.WebApp.showPopup({
      title: 'Link Copied!',
      message: 'Share this link to earn 2 Birr per friend!',
      buttons: [{ type: 'ok' }]
    });
  };

  return (
    <div className="p-4 max-w-md mx-auto pb-24">
      <div className="bg-white rounded-2xl p-4 shadow-sm mb-4 border-l-4 border-blue-500 flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center text-blue-600 font-bold">
            {user.username.charAt(0).toUpperCase()}
          </div>
          <div>
            <h2 className="font-bold text-gray-800 text-sm">@{user.username}</h2>
            <p className="text-[10px] text-gray-400">ID: {user.telegramId}</p>
          </div>
        </div>
        <div className="bg-green-100 text-green-700 px-2 py-1 rounded text-[10px] font-bold">ACTIVE</div>
      </div>

      <div className="bg-gradient-to-br from-blue-600 to-indigo-700 rounded-2xl p-6 text-white shadow-lg mb-6 relative overflow-hidden">
        <p className="text-blue-100 text-xs font-medium mb-1">Available Balance</p>
        <div className="flex items-baseline space-x-2">
          <h1 className="text-4xl font-black">{user.balanceBirr.toFixed(2)}</h1>
          <span className="text-lg font-bold opacity-80">Birr</span>
        </div>
        {user.lockedBalance > 0 && (
          <div className="mt-3 flex items-center text-[10px] bg-white/10 w-fit px-2 py-1 rounded-lg">
            <span className="w-2 h-2 bg-yellow-400 rounded-full mr-2 animate-pulse"></span>
            Locked: {user.lockedBalance.toFixed(2)} Birr (Processing)
          </div>
        )}
      </div>

      <div className="flex bg-white rounded-xl p-1 mb-6 shadow-sm border border-gray-100">
        {(['home', 'wallet', 'refer', 'history'] as const).map(tab => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`flex-1 py-2 text-[10px] font-bold rounded-lg transition-all ${
              activeTab === tab ? 'bg-blue-600 text-white shadow-sm' : 'text-gray-500'
            }`}
          >
            {tab.toUpperCase()}
          </button>
        ))}
      </div>

      <div className="space-y-4">
        {activeTab === 'home' && (
          <div className="bg-white rounded-2xl p-6 shadow-sm">
            <h3 className="font-bold text-gray-800 mb-2">How to earn?</h3>
            <p className="text-gray-600 text-sm mb-4 leading-relaxed">
              Ethio Earn pays you 2 Birr for every active Ethiopian user you invite to our platform.
            </p>
            <div className="space-y-2">
              <div className="flex items-center space-x-3 p-3 bg-gray-50 rounded-xl">
                 <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center text-blue-600 font-bold text-sm">1</div>
                 <p className="text-xs text-gray-700 font-medium">Invite friends via link</p>
              </div>
              <div className="flex items-center space-x-3 p-3 bg-gray-50 rounded-xl">
                 <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center text-blue-600 font-bold text-sm">2</div>
                 <p className="text-xs text-gray-700 font-medium">Friend joins the bot</p>
              </div>
              <div className="flex items-center space-x-3 p-3 bg-gray-50 rounded-xl">
                 <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center text-blue-600 font-bold text-sm">3</div>
                 <p className="text-xs text-gray-700 font-medium">Get 2 Birr instantly</p>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'refer' && (
          <div className="bg-white rounded-2xl p-6 shadow-sm">
            <h3 className="font-bold text-gray-800 mb-4">Referral Link</h3>
            <div className="bg-gray-50 p-4 rounded-xl border border-gray-100 break-all text-[11px] font-mono text-blue-600 mb-4 select-all">
              {referralLink}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <button onClick={copyReferralLink} className="bg-blue-600 text-white py-3 rounded-xl font-bold text-sm">Copy</button>
              <button 
                onClick={() => window.Telegram.WebApp.openTelegramLink(`https://t.me/share/url?url=${encodeURIComponent(referralLink)}&text=${encodeURIComponent("Join Ethio Earn! 🤑")}`)}
                className="bg-green-500 text-white py-3 rounded-xl font-bold text-sm"
              >
                Share
              </button>
            </div>
          </div>
        )}

        {activeTab === 'wallet' && <WithdrawalForm user={user} setUser={setUser} />}

        {activeTab === 'history' && (
          <div className="bg-white rounded-2xl p-4 shadow-sm min-h-[300px]">
             <h3 className="font-bold text-gray-800 mb-4 text-sm">Recent Withdrawals</h3>
             {history.length === 0 ? (
               <div className="flex flex-col items-center justify-center py-10 text-gray-400">
                  <p className="text-xs">No records found</p>
               </div>
             ) : (
               <div className="space-y-3">
                 {history.map(item => (
                   <div key={item.id} className="flex justify-between items-center p-3 border-b border-gray-50">
                      <div>
                        <p className="text-xs font-bold text-gray-800">{item.amount} Birr</p>
                        <p className="text-[10px] text-gray-500">{new Date(item.createdAt).toLocaleDateString()}</p>
                      </div>
                      <div className={`text-[10px] font-black px-2 py-1 rounded-full uppercase ${
                        item.status === 'pending' ? 'bg-yellow-100 text-yellow-700' :
                        item.status === 'approved' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
                      }`}>
                        {item.status}
                      </div>
                   </div>
                 ))}
               </div>
             )}
          </div>
        )}
      </div>
    </div>
  );
};

export default UserDashboard;
