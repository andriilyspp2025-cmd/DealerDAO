import { mnemonicToAccount } from 'viem/accounts';
import { english } from 'viem/accounts';
import { validateMnemonic } from '@scure/bip39';

if (typeof window !== 'undefined') throw new Error('HD custody is server-only');

export type VaultType = 'active' | 'loss' | 'house';

export function vaultPath(vault: VaultType, index: number): `m/44'/60'/${string}` {
  if (!Number.isSafeInteger(index) || index < 0 || index >= 2 ** 31) throw new Error('Invalid derivation index');
  if (!['active', 'loss', 'house'].includes(vault)) throw new Error('Invalid vault type');
  return `m/44'/60'/${vault === 'active' ? 0 : vault === 'loss' ? 1 : 2}'/0/${vault === 'house' ? 0 : index}`;
}

/** Signing material stays in this process. Never serialize or log this account. */
export function deriveVaultAccount(mnemonic: string, vault: VaultType, derivationIndex: number) {
  if (!validateMnemonic(mnemonic, english)) throw new Error('Invalid BIP-39 master mnemonic');
  return mnemonicToAccount(mnemonic, { path: vaultPath(vault, derivationIndex) });
}

/** Public projection only; never returns accounts, seeds, or private keys. */
export function deriveWalletAddresses(mnemonic: string, derivationIndex: number) {
  return {
    wallet_address: deriveVaultAccount(mnemonic, 'active', derivationIndex).address,
    loss_wallet_address: deriveVaultAccount(mnemonic, 'loss', derivationIndex).address,
    house_wallet_address: deriveVaultAccount(mnemonic, 'house', 0).address,
    hd_derivation_path: vaultPath('active', derivationIndex),
    loss_derivation_path: vaultPath('loss', derivationIndex),
  };
}
