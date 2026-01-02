
export interface User {
  id: number;
  telegramId: number;
  username: string;
  balanceBirr: number;
  lockedBalance: number;
  banned: boolean;
  isAdmin: boolean;
  referredBy?: number;
  referralCount: number;
}

export enum WithdrawalStatus {
  PENDING = 'pending',
  APPROVED = 'approved',
  REJECTED = 'rejected'
}

export interface Withdrawal {
  id: number;
  userId: number;
  username: string;
  telegramId: number;
  phone: string;
  amount: number;
  status: WithdrawalStatus;
  createdAt: string;
  updatedAt: string;
}

export interface AppSettings {
  referralRewardBirr: number;
  minWithdrawBirr: number;
  withdrawalsEnabled: boolean;
}

export interface AdminStats {
  totalUsers: number;
  totalWithdrawn: number;
  pendingWithdrawals: number;
  totalBalanceInSystem: number;
}
