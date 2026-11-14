// Wallet and Transaction types for the Web3 Fiat On-Ramp system

export interface Wallet {
  id: string;
  user_id: string;
  wallet_address: string;
  network: string;
  derivation_index: number;
  is_hd_derived: boolean;
  hd_derivation_path: string;
  loss_derivation_path: string;
  loss_wallet_address: string;
  loss_pool_usdt: number;
  onchain_settled_usdt: number;
  unsettled_delta_usdt: number;
  balance_usdt: number;
  created_at: string;
  updated_at: string;
}

export type TransactionType = 'deposit' | 'withdrawal' | 'bet' | 'win' | 'payout' | 'tournament_buyin' | 'tournament_prize';
export type TransactionProvider = 'onramper' | 'wert' | 'transak' | 'direct_crypto' | 'sandbox_faucet';
export type PaymentMethod = 'google_pay' | 'card' | 'crypto';
export type FiatCurrency = 'USD' | 'EUR' | 'GBP' | 'CAD' | 'AUD';
export type CryptoCurrency = 'USDT' | 'USDC' | 'ETH' | 'MATIC';
export type TransactionStatus = 'pending' | 'processing' | 'completed' | 'failed';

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
  game_round_id?: string | null;
  destination_address?: string | null;
  withdrawal_request_id?: string | null;
  status: TransactionStatus;
  created_at: string;
}

export type CoinSide = 'heads' | 'tails';
export interface CoinFlipResult {
  round_id: string;
  won: boolean;
  outcome: CoinSide;
  bet_amount: number;
  payout_total: number;
  new_balance: number;
  new_loss_pool: number;
  paid_from_loss_pool: number;
  paid_from_house: number;
  house_balance: number;
  server_seed_hash: string;
  server_seed: string;
  next_server_seed_hash: string;
}
