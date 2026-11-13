// Wallet and Transaction types for the Web3 Fiat On-Ramp system

export interface Wallet {
  id: string;
  user_id: string;
  wallet_address: string;
  network: string;
  balance_usdt: number;
  created_at: string;
  updated_at: string;
}

export type TransactionType = 'deposit' | 'withdrawal';
export type TransactionProvider = 'onramper' | 'wert' | 'transak' | 'direct_crypto' | 'sandbox_faucet';
export type PaymentMethod = 'google_pay' | 'card' | 'crypto';
export type FiatCurrency = 'USD' | 'EUR' | 'GBP' | 'CAD' | 'AUD';
export type CryptoCurrency = 'USDT' | 'USDC' | 'ETH' | 'MATIC';
export type TransactionStatus = 'pending' | 'completed' | 'failed';

export interface Transaction {
  id: string;
  user_id: string;
  wallet_id: string;
  type: TransactionType;
  provider: TransactionProvider;
  payment_method: PaymentMethod;
  fiat_amount: number;
  fiat_currency: FiatCurrency;
  crypto_amount: number;
  crypto_currency: CryptoCurrency;
  network: string;
  tx_hash: string | null;
  status: TransactionStatus;
  created_at: string;
}
