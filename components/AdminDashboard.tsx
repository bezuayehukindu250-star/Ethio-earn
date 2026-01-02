
import React, { useState, useEffect } from 'react';
import { User, Withdrawal, AdminStats, WithdrawalStatus } from '../types';
import { APP_CONFIG } from '../constants';

interface Props {
  currentUser: User;
}

const AdminDashboard: React.FC<Props> = ({ currentUser }) => {
  const [withdrawals, setWithdrawals] = useState<Withdrawal[]>([]);
  const [stats, setStats] = useState<AdminStats>({
    totalUsers: 0,
    totalWithdrawn: 0,
    pendingWithdrawals: 0,
    totalBalanceInSystem: 0
  });
  const [activeFilter, setActiveFilter] = useState<WithdrawalStatus | 'ALL'>('pending' as WithdrawalStatus);

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 15000); // 15s polling
    return () => clearInterval(interval);
  }, []);

  const fetchData = async () => {
    try {
      const [wRes, sRes] = await Promise.all([
        fetch(`${APP_CONFIG.API_BASE_URL}/api/admin/withdrawals?telegramId=${currentUser.telegramId}`),
        fetch(`${APP_CONFIG.API_BASE_URL}/api/admin/stats?telegramId=${currentUser.telegramId}`)
      ]);

      if (wRes.ok) {
        const wData = await wRes.json();
        setWithdrawals(wData);
      }
      if (sRes.ok) {
        const sData = await sRes.json();
        setStats(sData);
      }
    } catch (err) {
      console.error("Admin fetch error", err);
    }
  };

  const handleAction = async (id: number, action: 'approve' | 'reject') => {
    try {
      const response = await fetch(`${APP_CONFIG.API_BASE_URL}/api/admin/${action}-withdraw`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ withdrawalId: id, telegramId: currentUser.telegramId })
      });

      if (response.ok) {
        window.Telegram.WebApp.showPopup({
          title: 'Success',
          message: `Request #${id} marked as ${action}d.`
        });
        fetchData();
      }
    } catch (err) {
      window.Telegram.WebApp.showAlert("Operation failed");
    }
  };

  const filteredWithdrawals = withdrawals.filter(w => 
    activeFilter === 'ALL' ? true : w.status === activeFilter
  );

  return (
    <div className="bg-[#0f172a] min-h-screen text-white p-4 font-sans">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-xl font-black text-blue-400">ETHIO EARN <span className="text-white">PRO</span></h1>
          <p className="text-[10px] text-gray-500 uppercase tracking-widest">Administrator Control</p>
        </div>
        <div className="w-10 h-10 bg-blue-600 rounded-lg flex items-center justify-center font-bold">A</div>
      </div>

      <div className="grid grid-cols-2 gap-4 mb-8">
        {[
          { label: 'Total Users', value: stats.totalUsers },
          { label: 'Pending', value: stats.pendingWithdrawals, color: 'text-yellow-400' },
          { label: 'Paid Out', value: `${stats.totalWithdrawn} Br`, color: 'text-green-400' },
          { label: 'System Float', value: `${stats.totalBalanceInSystem} Br`, color: 'text-red-400' },
        ].map((item, i) => (
          <div key={i} className="bg-[#1e293b] p-4 rounded-xl border border-white/5">
            <p className="text-[9px] text-gray-500 font-bold uppercase mb-1">{item.label}</p>
            <p className={`text-lg font-black ${item.color || 'text-white'}`}>{item.value}</p>
          </div>
        ))}
      </div>

      <div className="bg-[#1e293b] rounded-2xl overflow-hidden border border-white/5">
        <div className="p-4 flex justify-between items-center border-b border-white/5">
          <h2 className="text-xs font-bold uppercase tracking-widest">Transactions</h2>
          <select 
            className="bg-[#0f172a] text-[10px] p-1 px-2 rounded border border-white/10 outline-none"
            value={activeFilter}
            onChange={(e) => setActiveFilter(e.target.value as any)}
          >
            <option value="pending">Pending Only</option>
            <option value="approved">Approved Only</option>
            <option value="rejected">Rejected Only</option>
            <option value="ALL">Show All</option>
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#0f172a]/50 text-gray-500">
              <tr>
                <th className="px-4 py-3 font-bold uppercase text-[9px]">User</th>
                <th className="px-4 py-3 font-bold uppercase text-[9px]">Amount</th>
                <th className="px-4 py-3 font-bold uppercase text-[9px] text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {filteredWithdrawals.length === 0 ? (
                <tr><td colSpan={3} className="px-4 py-10 text-center text-gray-500">No requests found</td></tr>
              ) : (
                filteredWithdrawals.map(w => (
                  <tr key={w.id} className="hover:bg-white/5 transition-colors">
                    <td className="px-4 py-4">
                      <p className="font-bold">@{w.username}</p>
                      <p className="text-[9px] text-gray-500">{w.phone}</p>
                    </td>
                    <td className="px-4 py-4">
                      <p className="font-black text-blue-400">{w.amount} Br</p>
                      <p className="text-[8px] text-gray-500 uppercase">{w.status}</p>
                    </td>
                    <td className="px-4 py-4">
                      {w.status === 'pending' ? (
                        <div className="flex justify-center space-x-2">
                          <button onClick={() => handleAction(w.id, 'approve')} className="bg-green-600 p-2 rounded-lg"><svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7"></path></svg></button>
                          <button onClick={() => handleAction(w.id, 'reject')} className="bg-red-600 p-2 rounded-lg"><svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M6 18L18 6M6 6l12 12"></path></svg></button>
                        </div>
                      ) : (
                         <div className="text-center text-[9px] text-gray-600 uppercase font-black">Settled</div>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
