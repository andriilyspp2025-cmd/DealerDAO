import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHmac} from 'node:crypto';
import {validSignature,createWebhookHandler} from '../../netlify/functions/onramp-webhook.mjs';
import {verifyTransfer,TRANSFER,TOKENS} from '../../netlify/functions/lib/deposits.mjs';
const tx='0x'+'a'.repeat(64), to='0x'+'1'.repeat(40);
const raw=JSON.stringify({partnerContext:'11111111-1111-4111-8111-111111111111',status:'completed',txHash:tx,outAmount:'999999'});
const env={ONRAMP_WEBHOOK_SECRET:'test-secret'};
const signature=createHmac('sha256',env.ONRAMP_WEBHOOK_SECRET).update(raw).digest('hex');
test('webhook uses raw-byte HMAC and rejects unsigned/tampered payloads',async()=>{
 assert.ok(validSignature(raw,{'x-onramper-webhook-signature':signature},env));
 assert.ok(!validSignature(raw+' ',{'x-webhook-signature':signature},env));
 assert.ok(!validSignature(raw,{},env));
 assert.equal((await createWebhookHandler({env})({httpMethod:'POST',body:raw,headers:{}})).statusCode,401);
});
function rpc({status='0x1',confirmations=12,recipient=to,contract=Object.keys(TOKENS)[0],chain='0x89',canonical=true}={}){
 return async method=>({eth_chainId:chain,eth_getTransactionReceipt:{transactionHash:tx,status,blockNumber:'0x64',blockHash:'0x'+'b'.repeat(64),logs:[{address:contract,topics:[TRANSFER,'0x'+'0'.repeat(64),'0x'+'0'.repeat(24)+recipient.slice(2)],data:'0x'+(12345678n).toString(16).padStart(64,'0')}]},eth_getBlockByNumber:{hash:'0x'+(canonical?'b':'c').repeat(64)},eth_blockNumber:'0x'+(100+confirmations-1).toString(16)})[method];
}
test('verifies mainnet, canonical receipt, contract, recipient, confirmations and exact six-decimal amounts',async()=>{
 assert.deepEqual(await verifyTransfer(tx,to,{},rpc()),{amount:'12.345678',currency:'USDT'});
 for(const options of [{status:'0x0'},{confirmations:11},{recipient:'0x'+'2'.repeat(40)},{contract:'0x'+'3'.repeat(40)},{chain:'0x1'},{canonical:false}]) await assert.rejects(verifyTransfer(tx,to,{},rpc(options)));
});
test('signed gateway amount is ignored in favor of independently verified chain amount',async()=>{
 let settled;
 const wallet={user_id:'user',id:'wallet',wallet_address:to,is_hd_derived:true};
 const client={from:table=>({select:()=>({eq:()=>({single:async()=>({data:table==='wallets'?wallet:{id:'11111111-1111-4111-8111-111111111111',wallet_id:'wallet',provider:'onramper',type:'deposit'}})})})}),rpc:async(name,args)=>{settled=args;return {data:{},error:null};}};
 const result=await createWebhookHandler({env,clientFactory:()=>client,verify:async()=>({amount:'12.345678',currency:'USDT'})})({httpMethod:'POST',body:raw,headers:{'x-webhook-signature':signature}});
 assert.equal(result.statusCode,200);assert.equal(settled.p_crypto_amount,'12.345678');assert.equal(settled.p_user_id,'user');
});

test('authenticated verifier derives recipient from token owner, never request body',async()=>{
 const {createVerifyHandler}=await import('../../netlify/functions/verify-onchain-deposit.mjs');
 let credited;
 const client={auth:{getUser:async()=>({data:{user:{id:'owner'}}})},from:()=>({select:()=>({eq:(key,id)=>{assert.equal(id,'owner');return {single:async()=>({data:{wallet_address:to,is_hd_derived:true}})};}})}),rpc:async(name,args)=>{credited=args;return {data:{credited:true,amount:12.34}};}};
 const handler=createVerifyHandler({clientFactory:()=>client,verify:async(hash,recipient)=>{assert.equal(hash,tx);assert.equal(recipient,to);return {amount:'12.345678',currency:'USDT'};}});
 assert.equal((await handler({httpMethod:'POST',headers:{},body:'{}'})).statusCode,401);
 const result=await handler({httpMethod:'POST',headers:{authorization:'Bearer token'},body:JSON.stringify({txHash:tx,user_id:'attacker',wallet_address:'attacker'})});
 assert.equal(result.statusCode,200);assert.equal(credited.p_user_id,'owner');
});
