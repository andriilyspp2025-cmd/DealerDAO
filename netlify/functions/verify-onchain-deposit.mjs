import { adminClient,response,verifyTransfer } from './lib/deposits.mjs';
export function createVerifyHandler({env=process.env,clientFactory=adminClient,verify=verifyTransfer}={}) {
 return async event=>{
  if(event.httpMethod!=='POST') return response(405,{error:'Method not allowed'});
  const token=/^Bearer (\S+)$/i.exec(event.headers?.authorization || event.headers?.Authorization || '')?.[1];
  if(!token) return response(401,{error:'Authentication required'});
  try {
   const admin=clientFactory(env);
   const {data:auth,error}=await admin.auth.getUser(token);
   if(error || !auth?.user) return response(401,{error:'Invalid session'});
   let body;try{body=JSON.parse(event.body || '{}');}catch{return response(400,{error:'Invalid JSON'});}
   const {data:wallet,error:readError}=await admin.from('wallets').select('*').eq('user_id',auth.user.id).single();
   if(readError || !wallet?.is_hd_derived) return response(409,{error:'Your deposit wallet is not ready yet'});
   const transfer=await verify(body.txHash,wallet.wallet_address,env);
   const {data,error:creditError}=await admin.rpc('credit_verified_onchain_deposit',{p_user_id:auth.user.id,p_tx_hash:body.txHash,p_crypto_amount:transfer.amount,p_crypto_currency:transfer.currency});
   if(creditError) throw new Error('Deposit settlement unavailable');
   return response(200,{status:'completed',...data});
  }catch(error){return response(422,{error:error.message.startsWith('Invalid') || /Polygon|confirmed|transfer|Mixed-token/.test(error.message)?error.message:'Unable to verify deposit. Please retry later.'});}
 };
}
export const handler=createVerifyHandler();
