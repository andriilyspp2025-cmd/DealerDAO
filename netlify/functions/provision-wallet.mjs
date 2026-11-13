import { createClient } from '@supabase/supabase-js';
import { deriveWalletAddresses } from '../../src/lib/server/hdWallet.ts';

// Dependency injection keeps authentication and secret handling testable offline.
export function createProvisionWalletHandler({ env = process.env, clientFactory = createClient } = {}) {
  return async (event) => {
    const respond = (statusCode, body) => ({ statusCode,
      headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }, body: JSON.stringify(body) });
    if (event.httpMethod !== 'POST') return respond(405, { status: 'error', error: 'Method not allowed' });
    const authorization = event.headers?.authorization ?? event.headers?.Authorization ?? '';
    const token = /^Bearer (\S+)$/i.exec(authorization)?.[1];
    if (!token) return respond(401, { status: 'error', error: 'Authentication required' });
    const url = env.SUPABASE_URL || env.PUBLIC_SUPABASE_URL;
    if (!url || !env.SUPABASE_SERVICE_ROLE_KEY) return respond(200, { status: 'unavailable', wallet: null });
    try {
      const admin = clientFactory(url, env.SUPABASE_SERVICE_ROLE_KEY, {
        auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
      });
      const { data: auth, error: authError } = await admin.auth.getUser(token);
      if (authError || !auth?.user) return respond(401, { status: 'error', error: 'Invalid session' });
      // Use only the verified token's user ID, never a request-body user ID.
      const userId = auth.user.id;
      const { error: ensureError } = await admin.rpc('ensure_user_wallet', { p_user_id: userId });
      if (ensureError) throw ensureError;
      const { data: wallet, error: readError } = await admin.from('wallets').select('*').eq('user_id', userId).single();
      if (readError || !wallet) throw new Error('Wallet read failed');
      if (!env.WALLET_MASTER_MNEMONIC) return respond(200, { status: 'unavailable', wallet });
      const addresses = deriveWalletAddresses(env.WALLET_MASTER_MNEMONIC, wallet.derivation_index);
      // Validate even established wallets against the configured master; never re-key.
      const { error: houseError } = await admin.rpc('upgrade_house_to_hd', { p_wallet_address: addresses.house_wallet_address });
      if (houseError) throw houseError;
      const { data: upgraded, error: upgradeError } = await admin.rpc('upgrade_wallet_to_hd', {
        p_user_id: userId, p_wallet_address: addresses.wallet_address, p_loss_wallet_address: addresses.loss_wallet_address,
      });
      const updatedWallet = Array.isArray(upgraded) ? upgraded[0] : upgraded;
      if (upgradeError || !updatedWallet || updatedWallet.user_id !== userId || !updatedWallet.is_hd_derived) throw new Error('Wallet upgrade failed');
      return respond(200, { status: 'ready', wallet: updatedWallet });
    } catch {
      // Neither provider errors nor signing material are reflected or logged.
      return respond(503, { status: 'unavailable', wallet: null });
    }
  };
}
export const handler = createProvisionWalletHandler();
