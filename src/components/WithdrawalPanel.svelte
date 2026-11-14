<script lang="ts">
 import {untrack} from 'svelte';
 import {session,balance,wallet} from '../stores/authStore';
 import {get} from 'svelte/store';
 import {isAddress} from 'viem';
 import {refreshWalletData} from '../lib/api/auth';
 import {buildOfframpUrl} from '../lib/api/wallet';
 import {getSupabase} from '../lib/supabase';
 let method=$state<'crypto'|'fiat'>('crypto');
 let destination=$state(''); let amount=$state(1); let busy=$state(false);
 let error=$state(''); let message=$state(''); let txHash=$state('');
 let request=$state<{destinationAddress:string;amount:number;requestId:string}|null>(null);
 let limits=$state({daily_limit:100,used_today:0,offrampEnabled:false});
 let limitsReady=$state(false);let sellUrl=$state('');
 const money=(value:number)=>'$'+Number(value).toFixed(2);
 let valid=$derived(isAddress(destination,{strict:true})&&!/^0x0{40}$/i.test(destination)&&Number.isFinite(amount)&&amount>=1&&Math.abs(amount*100-Math.round(amount*100))<1e-7);
 $effect(()=>{const id=$session?.id;if(id)untrack(()=>{void load(id);});});
 async function api(method:string,body?:unknown){
  const {data}=await getSupabase().auth.getSession();
  if(!data.session)throw new Error('Sign in to withdraw.');
  const result=await fetch('/.netlify/functions/process-withdrawal',{method,headers:{Authorization:`Bearer ${data.session.access_token}`,'Content-Type':'application/json'},...(body?{body:JSON.stringify(body)}:{}),signal:AbortSignal.timeout(25000)});
  const json=await result.json();if(!result.ok)throw Object.assign(new Error(json.error||'Withdrawal failed'),{terminal:json.status==='failed'});return json;
 }
 async function load(id:string){
  try{const saved=sessionStorage.getItem('withdrawal:'+id);if(saved){request=JSON.parse(saved);destination=request!.destinationAddress;amount=request!.amount;message='A withdrawal request is pending. Check its status before starting another.';}}catch{error='Could not restore the previous request.';}
  try{const data=await api('GET');if(get(session)?.id===id){limits=data;limitsReady=true;}}catch{error='Withdrawal limits unavailable. Please reopen this tab.';}
 }
 async function withdraw(){
  if(busy||!valid||!$session)return;
  const id=$session.id;busy=true;error='';message='';
  try{
   if(!request){const proposed={destinationAddress:destination,amount,requestId:crypto.randomUUID()};sessionStorage.setItem('withdrawal:'+id,JSON.stringify(proposed));request=proposed;}
   const result=await api('POST',request);
   if(get(session)?.id!==id)return;
   txHash=result.txHash||'';
   if(result.status==='completed'){message='Withdrawal completed.';request=null;sessionStorage.removeItem('withdrawal:'+id);}
   else message=result.message||'Withdrawal processing. Check status to continue.';
   await refreshWalletData(id,true);
   limits=await api('GET');
  }catch(err){
   if(get(session)?.id===id){error=err instanceof Error?err.message:'Unable to confirm withdrawal. Check status before retrying.';
    if((err as {terminal?:boolean}).terminal){request=null;sessionStorage.removeItem('withdrawal:'+id);await refreshWalletData(id,true).catch(()=>{});}
   }
  }finally{busy=false;}
 }
 async function connectedAddress(){
  try{const provider=(window as unknown as {ethereum?:{request:(args:{method:string})=>Promise<string[]>}}).ethereum;
   if(!provider)throw new Error('MetaMask is not available in this browser.');
   const accounts=await provider.request({method:'eth_requestAccounts'});destination=accounts[0]||'';
  }catch(err){error=err instanceof Error?err.message:'Could not connect MetaMask.';}
 }
 function openSell(){
  const url=buildOfframpUrl(amount);
  if(!url||!limits.offrampEnabled){error='Card payouts are not yet enabled on this merchant account. Use Crypto (USDT) instead.';return;}
  sellUrl=url;
 }
</script>
<section aria-label="Withdraw funds" class="space-y-4">
 <div class="text-sm text-gray-300">Available withdrawal balance: <strong class="text-gold">{money($balance)} USDT</strong></div>
 <p class="text-xs text-gray-400">Used today: {money(limits.used_today)} / {money(limits.daily_limit)} USDT · rolling 24 hours</p>
 <progress aria-label="Daily withdrawal usage" class="w-full h-1 accent-gold" max={limits.daily_limit} value={limits.used_today}></progress>
 <div class="flex gap-2">
  <button type="button" class="btn-secondary flex-1 text-xs" aria-pressed={method==='crypto'} onclick={()=>method='crypto'}>Crypto (USDT)</button>
  <button type="button" class="btn-secondary flex-1 text-xs" aria-pressed={method==='fiat'} onclick={()=>method='fiat'}>Fiat / Card (Off-Ramp)</button>
 </div>
 {#if $session && !$wallet?.is_hd_derived}<p class="text-xs text-yellow-400">Your HD wallet is not ready yet. Withdrawals become available after wallet setup.</p>{/if}
 {#if !$session}<p class="text-sm">Sign in to withdraw.</p>{:else}
 <fieldset disabled={busy||!!request} class="space-y-3">
  {#if method==='crypto'}
   <label for="withdraw-address" class="form-label">Destination Polygon Address</label>
   <input id="withdraw-address" class="input-base text-xs font-mono" bind:value={destination} placeholder="0x…" />
   <button type="button" class="text-xs text-gold underline" onclick={connectedAddress}>Use connected MetaMask address</button>
  {/if}
  <label for="withdraw-amount" class="form-label">Withdraw Amount (USDT)</label>
  <input id="withdraw-amount" type="number" min="1" step="0.01" class="input-base" bind:value={amount}/>
  <div class="flex gap-2">{#each [25,50,100] as percent}<button type="button" class="btn-secondary flex-1 text-xs" onclick={()=>amount=Math.floor($balance*percent)/100}>{percent===100?'MAX':percent+'%'}</button>{/each}</div>
 </fieldset>
 {#if method==='crypto'}
  <button type="button" class="btn-gold w-full" onclick={withdraw} disabled={busy||!valid||!limitsReady||!$wallet?.is_hd_derived||(!request&&amount>$balance)}>{#if busy}<span class="animate-spin motion-reduce:animate-none" aria-hidden="true">↻</span> Processing…{:else}{request?'Check withdrawal status':'Withdraw USDT (Polygon)'}{/if}</button>
 {:else}
  <p class="text-xs text-gray-400">Card payouts execute through the Onramper off-ramp provider flow and require merchant approval. No tokens are sent automatically to the provider by this widget. Follow its payout instructions; your withdrawal remains subject to the same balance and KYC limits.</p>
  <button type="button" class="btn-gold w-full" onclick={openSell} disabled={!limitsReady||!Number.isFinite(amount)||amount<1||amount>$balance}>Open card payout checkout</button>
  {#if !limits.offrampEnabled}<p role="status" class="text-xs text-yellow-400">Off-ramp is not yet enabled on this merchant API key. Crypto withdrawals remain available.</p>{/if}
  {#if sellUrl}<iframe title="Onramper card payout checkout" src={sellUrl} class="w-full h-[620px] rounded-lg" allow="payment; camera"></iframe><a href={sellUrl} target="_blank" rel="noopener noreferrer" class="text-xs text-gold">Open in secure popup</a>{/if}
 {/if}
 {/if}
 {#if message}<p role="status" class="text-xs text-green-400">{message}</p>{/if}
 {#if txHash}<a href={'https://polygonscan.com/tx/'+txHash} target="_blank" rel="noopener noreferrer" class="text-xs text-gold break-all">View transaction on Polygonscan</a>{/if}
 {#if error}<p role="alert" class="alert-error text-xs">{error}</p>{/if}
</section>
