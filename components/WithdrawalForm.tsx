
import React, { useState } from 'react';
import { User } from '../types';
import { APP_CONFIG } from '../constants';

interface Props {
  user: User;
  setUser: React.Dispatch<React.SetStateAction<User | null>>;
}

const WithdrawalForm: React.FC<Props> = ({ user, setUser }) => {
  const [phone, setPhone] = useState('');
  const [amount, setAmount] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const amountNum = parseFloat(amount);

    if (!phone.match(/^(\+251|0)9[0-9]{8}$/)) {
      window.Telegram.WebApp.showAlert("Please enter a valid Telebirr number (+2519... or 09...)");
      return;
    }

    if (amountNum < APP_CONFIG.MIN_WITHDRAWAL) {
      window.Telegram.WebApp.showAlert(`Minimum withdrawal is ${APP_CONFIG.MIN_WITHDRAWAL} Birr.`);
      return;
    }

    if (amountNum > user.balanceBirr) {
      window.Telegram.WebApp.showAlert("Insufficient balance.");
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await fetch(`${APP_CONFIG.API_BASE_URL}/api/request-withdraw`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          telegramId: user.telegramId, 
          phone, 
          amount: amountNum 
        })
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || "Request failed");
      }
      
      setUser(prev => prev ? {
        ...prev,
        balanceBirr: prev.balanceBirr - amountNum,
        lockedBalance: prev.lockedBalance + amountNum
      } : null);
      
      setSuccess(true);
    } catch (err: any) {
      window.Telegram.WebApp.showAlert(err.message || "Failed to process withdrawal.");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (success) {
    return (
      <div className="bg-white rounded-2xl p-8 shadow-sm text-center">
        <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center text-green-600 mx-auto mb-4">
          <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7"></path></svg>
        </div>
        <h3 className="text-lg font-bold text-gray-800 mb-1">Request Sent</h3>
        <p className="text-xs text-gray-500 mb-6 px-4">Withdrawal request sent. Waiting for admin approval.</p>
        <button 
          onClick={() => { setSuccess(false); setAmount(''); setPhone(''); }}
          className="w-full bg-blue-600 text-white py-3 rounded-xl font-bold text-sm"
        >
          Done
        </button>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl p-6 shadow-sm">
      <div className="flex items-center space-x-2 mb-6">
        <div className="bg-blue-100 p-2 rounded-lg text-blue-600">
           <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
        </div>
        <h3 className="font-bold text-gray-800 text-sm">Withdraw to Telebirr</h3>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1">Telebirr Number</label>
          <input 
            type="tel"
            placeholder="09..."
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className="w-full p-3 bg-gray-50 border border-gray-100 rounded-xl text-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
            required
          />
        </div>

        <div>
          <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1">Amount (Birr)</label>
          <input 
            type="number"
            placeholder={`Min ${APP_CONFIG.MIN_WITHDRAWAL}`}
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className="w-full p-3 bg-gray-50 border border-gray-100 rounded-xl text-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
            required
          />
        </div>

        <button 
          type="submit"
          disabled={isSubmitting || user.balanceBirr < APP_CONFIG.MIN_WITHDRAWAL}
          className={`w-full py-3.5 rounded-xl font-bold text-white text-sm shadow-md transition-all ${
            isSubmitting || user.balanceBirr < APP_CONFIG.MIN_WITHDRAWAL 
            ? 'bg-gray-300' 
            : 'bg-blue-600 active:scale-[0.98]'
          }`}
        >
          {isSubmitting ? 'Processing...' : 'Submit Request'}
        </button>
      </form>
    </div>
  );
};

export default WithdrawalForm;
