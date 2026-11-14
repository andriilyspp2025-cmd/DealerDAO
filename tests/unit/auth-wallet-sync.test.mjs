import { test } from 'node:test';
import assert from 'node:assert/strict';
import { get } from 'svelte/store';
import { authStore, session } from '../../src/stores/authStore.ts';

test('wallet load and later profile refresh retain the active address in the session', () => {
  authStore.setSession({ id: 'user-a', wallet: '', nickname: 'TEast' });
  authStore.setWalletData({ user_id: 'user-a', wallet_address: '0x123456789012345678901234567890123456abcd' });
  assert.equal(get(session).wallet, '0x123456789012345678901234567890123456abcd');
  authStore.setSession({ id: 'user-a', wallet: '', nickname: 'TEast' });
  assert.equal(get(session).wallet, '0x123456789012345678901234567890123456abcd');
  authStore.setSession({ id: 'user-b', wallet: '', nickname: 'Other' });
  assert.equal(get(session).wallet, '');
  authStore.logout();
});

test('late wallet data from a previous account cannot replace the visible balance',()=>{
 authStore.setSession({id:'user-b',wallet:'',nickname:'Other'});
 authStore.setWalletData({user_id:'user-b',wallet_address:'active-b',balance_usdt:12});
 authStore.setWalletData({user_id:'user-a',wallet_address:'active-a',balance_usdt:999});
 assert.equal(get(session).wallet,'active-b');
 authStore.logout();
});
