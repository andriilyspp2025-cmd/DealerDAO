import {TRANSFER} from '../../netlify/functions/lib/deposits.mjs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {decodeFunctionData,parseAbi} from 'viem';
import {createWithdrawalHandler} from '../../netlify/functions/process-withdrawal.mjs';
import {deriveVaultAccount} from '../../src/lib/server/hdWallet.ts';
const mnemonic='test test test test test test test test test test test junk';
const active=deriveVaultAccount(mnemonic,'active',1),house=deriveVaultAccount(mnemonic,'house',0);
const request={httpMethod:'POST',headers:{authorization:'Bearer token'},body:JSON.stringify({destinationAddress:'0x'+'2'.repeat(40),amount:10,requestId:'11111111-1111-4111-8111-111111111111'})};
function fixture({unauthorized=false,limit=false,liquidity=true,broadcastError=false,signError=false,reverted=false,activeEmpty=false,amount=10}={}){
 const calls=[],writes=[];let signed;
 const job={transaction_id:'id',status:'processing',derivation_index:1,wallet_address:active.address,amount,destination_address:'0x'+'2'.repeat(40)};
 const clientFactory=()=>({auth:{getUser:async()=>({data:{user:unauthorized?null:{id:'user'}}})},
  from:table=>({select:()=>({eq:()=>({single:async()=>({data:table==='withdrawal_jobs'?{}:table==='house_treasury'?{wallet_address:house.address,is_hd_derived:true}:{balance_usdt:90}})})})}),
  rpc:async(name,args)=>{calls.push({name,args});if(name==='prepare_withdrawal_transaction'){if(limit)return {error:{message:'Daily KYC withdrawal limit exceeded'}};return {data:job};}if(name==='claim_withdrawal')return {data:{}};if(name==='save_signed_withdrawal')signed=args;return {data:{}};}});
 const chainFactory=()=>({publicClient:{getChainId:async()=>137,getBalance:async({address})=>liquidity&&(!activeEmpty||address!==active.address)?10n**18n:0n,
 readContract:async()=>100000000n,estimateGas:async()=>50000n,getGasPrice:async()=>1n,getTransactionCount:async()=>0,
 getTransactionReceipt:async()=>{if(broadcastError)throw Error('not found');return {status:reverted?'reverted':'success',blockNumber:1n,blockHash:'block',transactionHash:signed.p_hash,logs:[{address:'0xc2132D05D31c914a87C6611C10748AEb04B58e8F',topics:[TRANSFER,'0x'+'0'.repeat(64),'0x'+'0'.repeat(24)+'2'.repeat(40)],data:'0x'+(BigInt(Math.round(amount*1000000))).toString(16)}]};},getBlockNumber:async()=>12n,getBlock:async()=>({hash:'block'})},
 walletClient:{prepareTransactionRequest:async tx=>{writes.push(tx);if(signError)throw Error('estimate failure');return {...tx,chainId:137,gasPrice:1n,type:'legacy'};},sendRawTransaction:async()=>{if(broadcastError)throw Error('timeout');return signed.p_hash;}}});
 const handler=createWithdrawalHandler({env:{SUPABASE_URL:'https://example.supabase.co',SUPABASE_SERVICE_ROLE_KEY:'key',WALLET_MASTER_MNEMONIC:mnemonic},clientFactory,chainFactory});
 return {handler,calls,writes};
}
test('withdrawal verifies auth, validates destination, and enforces server daily limits',async()=>{
 const f=fixture({unauthorized:true});assert.equal((await f.handler(request)).statusCode,401);
 const bad=fixture();assert.equal((await bad.handler({...request,body:JSON.stringify({destinationAddress:'bad',amount:10})})).statusCode,400);assert.equal(bad.calls.length,0);
 const limited=fixture({limit:true});const result=await limited.handler(request);assert.equal(result.statusCode,409);assert.match(result.body,/Daily KYC/);assert.ok(!limited.calls.some(c=>c.name==='fail_withdrawal_transaction'));
});
test('withdrawal signs ERC20 transfer, saves it before broadcast, and finalizes confirmed receipt',async()=>{
 const f=fixture();const result=await f.handler(request);assert.equal(result.statusCode,200,result.body);
 const decoded=decodeFunctionData({abi:parseAbi(['function transfer(address,uint256) returns (bool)']),data:f.writes[0].data});
 assert.equal(decoded.functionName,'transfer');assert.equal(decoded.args[1],10000000n);
 assert.ok(f.calls.some(c=>c.name==='save_signed_withdrawal'));assert.ok(f.calls.some(c=>c.name==='finalize_withdrawal_transaction'));
});
test('missing liquidity and pre-signing failures refund the reservation',async()=>{
 for(const options of [{liquidity:false},{signError:true}]){const f=fixture(options);assert.equal((await f.handler(request)).statusCode,409);assert.ok(f.calls.some(c=>c.name==='fail_withdrawal_transaction'));}
});
test('uncertain broadcast remains processing and must never refund',async()=>{
 const f=fixture({broadcastError:true});assert.equal((await f.handler(request)).statusCode,202);assert.ok(!f.calls.some(c=>c.name==='fail_withdrawal_transaction'));
});
test('confirmed revert refunds safely',async()=>{
 const f=fixture({reverted:true});assert.equal((await f.handler(request)).statusCode,409);assert.equal(f.calls.find(c=>c.name==='fail_withdrawal_transaction').args.p_confirmed_revert,true);
});


test('uses the verified house signer when the active vault cannot fund gas',async()=>{
 const f=fixture({activeEmpty:true});const result=await f.handler(request);assert.equal(result.statusCode,200,result.body);
 const claim=f.calls.find(call=>call.name==='claim_withdrawal');
 assert.equal(claim.args.p_signer_address,house.address.toLowerCase());assert.equal(claim.args.p_source_active,false);
});


test('micro withdrawal signs exactly 0.05 USDT and rejects sub-minimum/fractional cents before reserving',async()=>{
 const f=fixture({amount:0.05});
 const micro={...request,body:JSON.stringify({...JSON.parse(request.body),amount:0.05})};
 const result=await f.handler(micro);assert.equal(result.statusCode,200,result.body);
 assert.equal(f.calls.find(c=>c.name==='prepare_withdrawal_transaction').args.p_amount,0.05);
 const decoded=decodeFunctionData({abi:parseAbi(['function transfer(address,uint256) returns (bool)']),data:f.writes[0].data});
 assert.equal(decoded.args[1],50000n);
 for(const amount of [0,0.01,0.04,0.049,0.051,-0.05,null]){
  const bad=fixture();const response=await bad.handler({...request,body:JSON.stringify({...JSON.parse(request.body),amount})});
  assert.equal(response.statusCode,400);assert.deepEqual(bad.calls,[]);
 }
});
