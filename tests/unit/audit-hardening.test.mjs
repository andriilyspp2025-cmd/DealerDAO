import {test} from 'node:test';
import assert from 'node:assert/strict';
import {serverConfig} from '../../src/lib/server/walletConfig.ts';
import {postEndpoint,response,redactError} from '../../netlify/functions/lib/http.mjs';
import {createProvisionWalletHandler} from '../../netlify/functions/provision-wallet.mjs';
import {createWebhookHandler} from '../../netlify/functions/onramp-webhook.mjs';
import {createVerifyHandler} from '../../netlify/functions/verify-onchain-deposit.mjs';
import {createWithdrawalHandler,settleSignedWithdrawal} from '../../netlify/functions/process-withdrawal.mjs';
import {adminClient,rpcRequest} from '../../netlify/functions/lib/deposits.mjs';
import {createServerSupabaseClient} from '../../netlify/functions/lib/supabase-server.mjs';
import {translatePlayerText} from '../../src/i18n/player.ts';
import {EN_UK} from '../../src/i18n/static.ts';
import {translations} from '../../src/stores/langStore.ts';
import {bets} from '../../src/lib/games/liveGames.ts';
import {parse} from 'svelte/compiler';
import {readFileSync} from 'node:fs';

const env={PUBLIC_SUPABASE_URL:' "https://example.supabase.co" ',SUPABASE_SERVICE_ROLE_KEY:" 'service-\nsecret-key' ",WALLET_MASTER_MNEMONIC:' "custom\n  master secret" ',POLYGON_RPC_URL:" 'https://polygon.example/rpc?token=private' "};
test('one sanitized environment contract feeds deposits, withdrawals and provisioning',()=>{
 assert.deepEqual(serverConfig(env),{supabaseUrl:'https://example.supabase.co',serviceKey:'service-secret-key',master:'custom master secret',polygonRpc:'https://polygon.example/rpc?token=private',polygonRpcUrls:['https://polygon.example/rpc?token=private','https://polygon-bor-rpc.publicnode.com','https://1rpc.io/matic','https://polygon.drpc.org','https://polygon-rpc.com']});
 const descriptor=Object.getOwnPropertyDescriptor(globalThis,'WebSocket');
 try{delete globalThis.WebSocket;const client=adminClient(env);assert.equal(client.supabaseUrl,'https://example.supabase.co');assert.ok(client.auth);assert.equal(typeof globalThis.WebSocket,'function');}
 finally{delete globalThis.WebSocket;if(descriptor)Object.defineProperty(globalThis,'WebSocket',descriptor);}
});
test('all public HTTP endpoints reject non-POST methods consistently before clients initialize',async()=>{
 const {createNicknameSignInHandler}=await import('../../netlify/functions/sign-in-with-nickname.mjs');
 for(const create of [createProvisionWalletHandler,createWebhookHandler,createVerifyHandler,createWithdrawalHandler,createNicknameSignInHandler]){
  const run=create({clientFactory:()=>{throw Error('must not initialize');}});
  for(const method of ['GET','PUT','DELETE','PATCH']){
   const result=await run({httpMethod:method});assert.equal(result.statusCode,405);assert.equal(result.headers['Content-Type'],'application/json');assert.match(result.headers.Allow,/POST/);assert.equal(JSON.parse(result.body).reason,'Method not allowed');
  }
 }
});
test('same-origin preflight works and top-level failures never become rejected promises',async()=>{
 const run=postEndpoint(async()=>{throw new Error('sensitive diagnostic');},{URL:'https://dealer.example'});
 assert.equal((await run({httpMethod:'POST',headers:{origin:'https://evil.example'}})).statusCode,403);
 const preflight=await run({httpMethod:'OPTIONS',headers:{origin:'https://dealer.example'}});assert.equal(preflight.statusCode,204);assert.equal(preflight.headers['Access-Control-Allow-Origin'],'https://dealer.example');
 const failed=await run({httpMethod:'POST'});assert.equal(failed.statusCode,503);assert.ok(!failed.body.includes('sensitive'));
});
test('redaction removes raw/normalized custody secrets, JWTs, bearer tokens and RPC URLs',async()=>{
 const event={httpMethod:'POST',headers:{authorization:'Bearer access-secret'}};
 const error='Polygon '+Object.values(serverConfig(env)).join(' ')+' '+env.SUPABASE_SERVICE_ROLE_KEY+' access-secret Bearer abc123 https://provider.example/?token=hidden';
 const run=postEndpoint(async()=>response(409,{error}),env);const result=await run(event);
 for(const value of ['service-secret-key','custom master secret','access-secret','private','abc123','hidden'])assert.ok(!result.body.includes(value),result.body);
 assert.match(redactError(error,env,event),/REDACTED/);
});
test('Polygon RPC uses the sanitized URL and bounded HTTP transport',async()=>{
 const original=globalThis.fetch;
 try{globalThis.fetch=async(url,init)=>{assert.equal(url,serverConfig(env).polygonRpc);assert.ok(init.signal);return Response.json({result:'0x89'});};assert.equal(await rpcRequest('eth_chainId',[],env),'0x89');}
 finally{globalThis.fetch=original;}
});
test('withdrawal initializes real SDK without WebSocket and limits are POST-only',async()=>{
 const descriptor=Object.getOwnPropertyDescriptor(globalThis,'WebSocket');
 try{
  delete globalThis.WebSocket;
  const handler=createWithdrawalHandler({env,clientFactory:(url,key)=>createServerSupabaseClient(url,key,{global:{fetch:async input=>{
   const path=new URL(typeof input==='string'?input:input.url).pathname;
   return Response.json(path.endsWith('/user')?{id:'user',email:'player@example.com'}:{daily_limit:100,used_today:0});
  }}})});
  const result=await handler({httpMethod:'POST',headers:{authorization:'Bearer access-token'},body:JSON.stringify({action:'limits'})});
  assert.equal(result.statusCode,200,result.body);assert.equal(JSON.parse(result.body).daily_limit,100);
 }finally{delete globalThis.WebSocket;if(descriptor)Object.defineProperty(globalThis,'WebSocket',descriptor);}
});
test('mismatched receipt hash cannot trigger a signed-withdrawal refund',async()=>{
 const calls=[];const result=await settleSignedWithdrawal({rpc:async(name)=>{calls.push(name);return{};}},{getTransactionReceipt:async()=>({status:'reverted',transactionHash:'wrong-hash'})},{sendRawTransaction:async()=>{}},{transaction_id:'job'},{signed_transaction:'0x01',tx_hash:'expected-hash'});
 assert.equal(result.status,'processing');assert.deepEqual(calls,[]);
});
test('player copy, dynamic amounts and server outcomes translate without stale language state',()=>{
 for(const [en,uk]of [['Deposit $50','Депозит $50'],['Player 18 / Dealer 18','Гравець 18 / Дилер 18'],['Pocket 4 black','Сектор 4 чорний'],['Knockout won / position 1 · Prize $450.00 USDT','Нокаут виграно / місце 1 · Приз $450.00 USDT']]){
  assert.equal(translatePlayerText(en,'uk'),uk);assert.equal(translatePlayerText(en,'en'),en);
 }
 assert.deepEqual(Object.keys(translations.en).sort(),Object.keys(translations.uk).sort(),'EN/UK language-store parity');
 for(const label of ['Completed','Processing','Pending','Failed','Status'])assert.ok(EN_UK[label],label);
 for(const bet of Object.values(bets).flat())assert.ok(EN_UK[bet.label],bet.label);
});
test('every literal UI label in audited player components has an EN/UK dictionary entry',()=>{
 const technical=new Set(['deposit','withdraw','fiat','crypto','card','completed','cashed','eliminated','google_pay','heads','tails','leaderboard_race','elimination','Polygon','en-US','USDT']);
 for(const name of ['DepositModal','WithdrawalPanel','LiveRoomTable','TournamentsArena','HeaderNav']){
  const ast=parse(readFileSync(new URL('../../src/components/'+name+'.svelte',import.meta.url),'utf8'),{modern:true});
  function literal(node){if(!node||typeof node!=='object')return;if(node.type==='Literal'&&typeof node.value==='string'&&/[A-Za-z]{2}/.test(node.value))assert.ok(technical.has(node.value.trim())||EN_UK[node.value.trim()],`${name}: ${node.value}`);
   for(const [key,value]of Object.entries(node))if(!['test','left','loc'].includes(key))Array.isArray(value)?value.forEach(literal):literal(value);
  }
  function visit(node){if(!node||typeof node!=='object')return;if(node.type==='CallExpression'&&node.callee.name==='$playerText')literal(node.arguments[0]);for(const[key,value]of Object.entries(node))if(key!=='loc')Array.isArray(value)?value.forEach(visit):visit(value);}
  visit(ast.fragment);
 }
});

test('nickname login authenticates before exposing email and never reflects passwords or lookup errors',async()=>{
 const {createNicknameSignInHandler}=await import('../../netlify/functions/sign-in-with-nickname.mjs');
 const attempts=[],keys=[];const config={...env,PUBLIC_SUPABASE_ANON_KEY:'public-key'};
 const factory=(email,error,settings=config)=>createNicknameSignInHandler({env:settings,clientFactory:()=>({rpc:async()=>({data:email,error})}),authFactory:(url,key)=>{keys.push(key);return {auth:{signInWithPassword:async input=>{attempts.push(input);return input.password==='correct'?{data:{session:{access_token:'token',refresh_token:'refresh'}}}:{error:{message:'private provider error'}};}}};}});
 const event=password=>({httpMethod:'POST',body:JSON.stringify({nickname:'Player',password})});
 const ok=await factory('player@example.com')(event('correct'));assert.equal(ok.statusCode,200);
 const wrong=await factory('player@example.com')(event('wrong'));assert.equal(wrong.statusCode,401);assert.ok(!wrong.body.includes('player@example.com'));
 const missing=await factory(null)(event('correct'));assert.equal(missing.statusCode,401);assert.match(attempts.at(-1).email,/@example.invalid$/);
 const fallback=await factory('player@example.com',null,{...config,PUBLIC_SUPABASE_ANON_KEY:''})(event('correct'));assert.equal(fallback.statusCode,200);assert.equal(keys.at(-1),'service-secret-key');
 const failed=await factory(null,{message:'credential secret'})(event('correct'));assert.equal(failed.statusCode,503);assert.ok(!failed.body.includes('credential'));
});
