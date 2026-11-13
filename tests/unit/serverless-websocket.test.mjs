import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { createServerSupabaseClient } from '../../netlify/functions/lib/supabase-server.mjs';
import { createProvisionWalletHandler } from '../../netlify/functions/provision-wallet.mjs';
import { createWebhookHandler } from '../../netlify/functions/onramp-webhook.mjs';
import { createVerifyHandler } from '../../netlify/functions/verify-onchain-deposit.mjs';

const env = { SUPABASE_URL: 'https://example.supabase.co', SUPABASE_SERVICE_ROLE_KEY: 'service-test-key',
  WALLET_MASTER_MNEMONIC: 'test test test test test test test test test test test junk', ONRAMP_WEBHOOK_SECRET: 'signing-test-key' };
const user = { id: '11111111-1111-4111-8111-111111111111', email: 'player@example.com' };
const wallet = { id: 'wallet-id', user_id: user.id, derivation_index: 1, is_hd_derived: true, wallet_address: '0x'+'1'.repeat(40) };
const txHash = '0x'+'a'.repeat(64);
const event = { httpMethod: 'POST', headers: { authorization: 'Bearer user-test-token' }, body: JSON.stringify({txHash}) };
const transfer = async () => ({amount:'10.000000', currency:'USDT'});

test('all three endpoints execute real Supabase Auth/PostgREST without native WebSocket', async () => {
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, 'WebSocket');
  const originalFetch = globalThis.fetch;
  const calls = [];
  globalThis.fetch = async (input, init) => {
    const url = new URL(typeof input === 'string' ? input : input.url || input.toString());
    calls.push(url.pathname);
    let data;
    if (url.pathname === '/auth/v1/user') data = user;
    else if (url.pathname === '/rest/v1/wallets') data = wallet;
    else if (url.pathname === '/rest/v1/transactions') data = {id:user.id, wallet_id:wallet.id,provider:'onramper',type:'deposit'};
    else if (url.pathname.endsWith('/upgrade_wallet_to_hd')) data = wallet;
    else if (url.pathname.endsWith('/ensure_user_wallet')) data = wallet.id;
    else if (url.pathname.endsWith('/upgrade_house_to_hd')) data = null;
    else if (/credit_verified_onchain_deposit|settle_verified_deposit/.test(url.pathname)) data = {credited:true,amount:10};
    else throw new Error('Unexpected Supabase URL '+url.pathname);
    return new Response(JSON.stringify(data), {status:200,headers:{'Content-Type':'application/json'}});
  };
  try {
    delete globalThis.WebSocket;
    const provision = await createProvisionWalletHandler({env})(event);
    assert.equal(provision.statusCode,200,provision.body);
    assert.equal(JSON.parse(provision.body).status,'ready');
    assert.equal(typeof globalThis.WebSocket,'function');

    delete globalThis.WebSocket;
    const verify = await createVerifyHandler({env,verify:transfer})(event);
    assert.equal(verify.statusCode,200,verify.body);
    assert.equal(JSON.parse(verify.body).credited,true);

    delete globalThis.WebSocket;
    const body=JSON.stringify({partnerContext:user.id,txHash,status:'completed'});
    const signature=createHmac('sha256',env.ONRAMP_WEBHOOK_SECRET).update(body).digest('hex');
    const webhook=await createWebhookHandler({env,verify:transfer})({httpMethod:'POST',body,headers:{'x-webhook-signature':signature}});
    assert.equal(webhook.statusCode,200,webhook.body);
    assert.ok(calls.includes('/rest/v1/rpc/upgrade_wallet_to_hd'));
    assert.ok(calls.includes('/rest/v1/rpc/credit_verified_onchain_deposit'));
    assert.ok(calls.includes('/rest/v1/rpc/settle_verified_deposit'));
    assert.equal(calls.filter(path=>path==='/auth/v1/user').length,2);
    assert.ok(!calls.some(path=>path.includes('realtime')));
  } finally {
    globalThis.fetch = originalFetch;
    delete globalThis.WebSocket;
    if (descriptor) Object.defineProperty(globalThis,'WebSocket',descriptor);
  }
});

test('an existing WebSocket implementation is preserved', () => {
  const descriptor=Object.getOwnPropertyDescriptor(globalThis,'WebSocket');
  class ExistingWebSocket { constructor(){throw new Error('Realtime must not connect');} }
  try {
    globalThis.WebSocket=ExistingWebSocket;
    const client=createServerSupabaseClient(env.SUPABASE_URL,env.SUPABASE_SERVICE_ROLE_KEY);
    assert.equal(globalThis.WebSocket,ExistingWebSocket);
    assert.ok(client.auth);
  } finally {
    delete globalThis.WebSocket;
    if(descriptor)Object.defineProperty(globalThis,'WebSocket',descriptor);
  }
});
