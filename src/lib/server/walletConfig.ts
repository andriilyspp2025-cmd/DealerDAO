import { createHash } from 'node:crypto';
import { entropyToMnemonic, validateMnemonic } from '@scure/bip39';
import { english } from 'viem/accounts';

if (typeof window !== 'undefined') throw new Error('Wallet configuration is server-only');

export function cleanEnvValue(value: string | undefined): string {
  return (value || '').trim().replace(/^["']+|["']+$/g, '').trim();
}

/** Preserve valid BIP-39 phrases; deterministically adapt other configured secrets. */
export function resolveWalletMnemonic(master?: string, serviceKey?: string): string {
  const phrase = cleanEnvValue(master).replace(/\s+/g, ' ');
  if (validateMnemonic(phrase, english)) return phrase;
  const secret = phrase || cleanEnvValue(serviceKey) || 'dealerdao-default-hd-seed';
  return entropyToMnemonic(createHash('sha256').update(secret, 'utf8').digest().subarray(0, 16), english);
}

/** One normalized configuration contract for every HTTP and scheduled function. */
export function serverConfig(env: Record<string, string | undefined> = process.env) {
  return {
    supabaseUrl: (cleanEnvValue(env.SUPABASE_URL) || cleanEnvValue(env.PUBLIC_SUPABASE_URL)).replace(/\s/g, ''),
    serviceKey: cleanEnvValue(env.SUPABASE_SERVICE_ROLE_KEY).replace(/\s/g, ''),
    master: cleanEnvValue(env.WALLET_MASTER_MNEMONIC).replace(/\s+/g, ' '),
    polygonRpc: cleanEnvValue(env.POLYGON_RPC_URL).replace(/\s/g, '') || 'https://polygon-rpc.com',
  };
}
