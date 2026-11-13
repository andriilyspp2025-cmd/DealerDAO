import { test } from 'node:test';
import assert from 'node:assert/strict';
import { deriveVaultAccount, deriveWalletAddresses } from '../../src/lib/server/hdWallet.ts';
import { createProvisionWalletHandler } from '../../netlify/functions/provision-wallet.mjs';

// Public Hardhat test vector, NEVER use for real funds. Independently checked with ethers HDNodeWallet.
const mnemonic = 'test test test test test test test test test test test junk';
const addresses = {
  wallet_address: '0x70997970C51812dc3A010C7d01b50e0d17dc79C8',
  loss_wallet_address: '0x40FBBE484b8Ee6139Af08446950B088e10b2306A',
  house_wallet_address: '0x98e503f35D0a019cB0a251aD243a4cCFCF371F46',
};
test('standard BIP-44 Ethereum vectors for both vaults and house', () => {
  const result = deriveWalletAddresses(mnemonic, 1);
  for (const [key, value] of Object.entries(addresses)) assert.equal(result[key], value);
  assert.equal(result.hd_derivation_path, "m/44'/60'/0'/0/1");
  assert.equal(result.loss_derivation_path, "m/44'/60'/1'/0/1");
  assert.equal(Object.keys(result).length, 5);
  const account = deriveVaultAccount(mnemonic, 'loss', 1);
  assert.equal(typeof account.signTransaction, 'function');
  assert.equal(account.address, addresses.loss_wallet_address);
  assert.equal(deriveVaultAccount(mnemonic, 'house', 99).address, addresses.house_wallet_address);
});
test('invalid mnemonic and unsafe indexes fail closed', () => {
  assert.throws(() => deriveWalletAddresses('invalid mnemonic', 1));
  for (const index of [-1, .5, NaN, Infinity, 2 ** 31]) assert.throws(() => deriveWalletAddresses(mnemonic, index));
});
const event = { httpMethod: 'POST', headers: { authorization: 'Bearer valid-token' }, body: '{"user_id":"attacker-selected-id"}' };
const config = { SUPABASE_URL: 'https://example.supabase.co', SUPABASE_SERVICE_ROLE_KEY: 'secret-service-sentinel', WALLET_MASTER_MNEMONIC: mnemonic };
function fixture({ invalidAuth = false, failedRpc = false } = {}) {
  const calls = [];
  const wallet = { id: 'wallet-id', user_id: 'verified-user', derivation_index: 1, balance_usdt: 42, is_hd_derived: false };
  const clientFactory = (url, key, options) => {
    assert.equal(key, config.SUPABASE_SERVICE_ROLE_KEY);
    assert.equal(options.auth.persistSession, false);
    return {
      auth: { getUser: async token => { assert.equal(token, 'valid-token'); return { data: { user: invalidAuth ? null : { id: 'verified-user' } }, error: null }; } },
      from: () => ({ select: () => ({ eq: (_key, userId) => { assert.equal(userId, 'verified-user'); return { single: async () => ({ data: wallet, error: null }) }; } }) }),
      rpc: async (name, args) => {
        calls.push({ name, args });
        if (failedRpc) throw new Error('private provider error secret-service-sentinel');
        return { error: null, data: name === 'upgrade_wallet_to_hd' ? { ...wallet, ...addresses, is_hd_derived: true } : null };
      },
    };
  };
  return { calls, clientFactory };
}
test('provisions only the token owner and returns public wallet data', async () => {
  const f = fixture();
  const response = await createProvisionWalletHandler({ env: config, clientFactory: f.clientFactory })(event);
  assert.equal(response.statusCode, 200);
  assert.equal(response.headers['Cache-Control'], 'no-store');
  const body = JSON.parse(response.body);
  assert.equal(body.status, 'ready');
  assert.equal(body.wallet.wallet_address, addresses.wallet_address);
  assert.deepEqual(f.calls.map(c => c.name), ['ensure_user_wallet', 'upgrade_house_to_hd', 'upgrade_wallet_to_hd']);
  assert.equal(f.calls[2].args.p_user_id, 'verified-user');
  assert.equal(f.calls[2].args.p_loss_wallet_address, addresses.loss_wallet_address);
  assert.ok(!response.body.includes(mnemonic) && !response.body.includes(config.SUPABASE_SERVICE_ROLE_KEY));
});
test('rejects missing/invalid tokens and non-POST methods', async () => {
  const f = fixture({ invalidAuth: true });
  const handler = createProvisionWalletHandler({ env: config, clientFactory: f.clientFactory });
  assert.equal((await handler(event)).statusCode, 401);
  assert.equal((await handler({ ...event, headers: {} })).statusCode, 401);
  assert.equal((await handler({ ...event, httpMethod: 'GET' })).statusCode, 405);
  assert.equal(f.calls.length, 0);
});
test('missing mnemonic provisions deterministically using the service key', async () => {
  const f = fixture();
  const handler = createProvisionWalletHandler({ env: { ...config, WALLET_MASTER_MNEMONIC: '' }, clientFactory: f.clientFactory });
  const body = JSON.parse((await handler(event)).body);
  assert.equal(body.status, 'ready');
  assert.equal(f.calls.length, 3);
  const disabled = createProvisionWalletHandler({ env: {}, clientFactory: () => { throw new Error('must not create a client'); } });
  const failed = JSON.parse((await disabled(event)).body);
  assert.equal(failed.status, 'unavailable');
  assert.equal(failed.reason, 'Missing SUPABASE_URL or PUBLIC_SUPABASE_URL');
});
test('provider failures never reflect secret values', async () => {
  const f = fixture({ failedRpc: true });
  const response = await createProvisionWalletHandler({ env: config, clientFactory: f.clientFactory })(event);
  assert.equal(response.statusCode, 503);
  assert.equal(JSON.parse(response.body).reason, 'private provider error [REDACTED]');
  assert.ok(!response.body.includes(config.SUPABASE_SERVICE_ROLE_KEY));
});


test('normalizes quoted URL/key and multiline mnemonic, with sanitized URL fallback', async () => {
  const f = fixture();
  const result = await createProvisionWalletHandler({ env: {
    SUPABASE_URL: ' "" ', PUBLIC_SUPABASE_URL: ' "https://example.supabase.co" ',
    SUPABASE_SERVICE_ROLE_KEY: " 'secret-\nservice-sentinel' ",
    WALLET_MASTER_MNEMONIC: ' "' + mnemonic.replaceAll(' ', '\n  ') + '" ',
  }, clientFactory: (url, key, opts) => { assert.equal(url, config.SUPABASE_URL); return f.clientFactory(url,key,opts); } })(event);
  assert.equal(JSON.parse(result.body).status, 'ready');
  assert.equal(f.calls[2].args.p_wallet_address, addresses.wallet_address);
});

test('fallback entropy matches SHA256(secret)[0:16] and remains deterministic', async () => {
  const { resolveWalletMnemonic } = await import('../../src/lib/server/walletConfig.ts');
  const { createHash } = await import('node:crypto');
  const { entropyToMnemonic, validateMnemonic } = await import('@scure/bip39');
  const { english } = await import('viem/accounts');
  for (const secret of ['custom passphrase', '0x123456', 'dealerdao-default-hd-seed']) {
    const expected = entropyToMnemonic(createHash('sha256').update(secret).digest().subarray(0,16), english);
    assert.equal(resolveWalletMnemonic(secret), expected);
    assert.ok(validateMnemonic(expected,english));
  }
  assert.equal(resolveWalletMnemonic('', 'service-secret'), resolveWalletMnemonic('service-secret'));
  assert.equal(resolveWalletMnemonic(), resolveWalletMnemonic('dealerdao-default-hd-seed'));
  assert.equal(resolveWalletMnemonic(mnemonic), mnemonic);
});

test('RPC error messages survive, and every error path has a reason', async () => {
  const f = fixture();
  const handler = createProvisionWalletHandler({ env: config, clientFactory: (...args) => {
    const client = f.clientFactory(...args);
    client.rpc = async () => ({ error: { message: 'Could not find function public.ensure_user_wallet' } });
    return client;
  } });
  assert.equal(JSON.parse((await handler(event)).body).reason, 'Could not find function public.ensure_user_wallet');
  for (const req of [{ ...event, httpMethod: 'GET' }, { ...event, headers: {} }]) assert.ok(JSON.parse((await handler(req)).body).reason);
});


test('custom master secret provisions successfully with deterministic derived addresses', async () => {
  const { resolveWalletMnemonic } = await import('../../src/lib/server/walletConfig.ts');
  const f = fixture();
  const master = 'custom operator passphrase';
  const result = await createProvisionWalletHandler({ env: { ...config, WALLET_MASTER_MNEMONIC: master }, clientFactory: f.clientFactory })(event);
  assert.equal(JSON.parse(result.body).status, 'ready');
  assert.equal(f.calls[2].args.p_wallet_address, deriveWalletAddresses(resolveWalletMnemonic(master),1).wallet_address);
});
