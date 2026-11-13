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
