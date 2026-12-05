import React,{useState,useEffect,useRef} from 'react';
import {BrowserProvider,JsonRpcProvider,Contract,parseEther,formatEther,isAddress} from 'ethers';
import abi from './capsule-abi.json';
import {walletError,isUnauthorized} from './wallet-error.js';
const address=import.meta.env.VITE_CONTRACT_ADDRESS;
const chain=Number(import.meta.env.VITE_CHAIN_ID||11155111);
const seconds=n=>`${Math.floor(Math.max(0,n)/60)}:${String(Math.max(0,n)%60).padStart(2,'0')}`;
export default function CapsuleFlow(){
 const [session,setSession]=useState(null),[data,setData]=useState(null),[now,setNow]=useState(0),[busy,setBusy]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState(''),[selected,setSelected]=useState('');
 useEffect(()=>{const changed=()=>{setSession(null);setData(null);setSelected('');setNotice('Wallet network changed. Connect to load your capsules.');};window.ethereum?.on?.('chainChanged',changed);return()=>window.ethereum?.removeListener?.('chainChanged',changed);},[]);
 const clock=useRef({timestamp:0,wall:Date.now()});
 async function refresh(s=session){
  if(!s)return;
  const reader=s.reader||s.c;
  const [ids,balance,reserve,unlock,streak,block,walletBalance]=await Promise.all([reader.getOwnedIds(s.account),reader.available(s.account),reader.reserve(s.account),reader.reserveUnlockAt(s.account),reader.streak(s.account),s.readProvider.getBlock('latest'),s.readProvider.getBalance(s.account)]);
  const promises=await Promise.all(ids.map(async id=>{const p=await reader.getCapsule(id);const reports=await Promise.all(Array.from({length:Number(p.count)},(_,i)=>reader.reports(id,i).then(Number)));return {id:String(id),title:p.title,deposit:p.deposit,start:Number(p.start),interval:Number(p.interval),window:Number(p.window),count:Number(p.count),settled:p.settled,reports};}));
  clock.current={timestamp:Number(block.timestamp),wall:Date.now()};setNow(Number(block.timestamp));setData({promises:promises.reverse(),walletBalance,balance,reserve,unlock:Number(unlock),streak:Number(streak)});
 }
 useEffect(()=>{const tick=setInterval(()=>{setNow(clock.current.timestamp+Math.floor((Date.now()-clock.current.wall)/1000));},250);return()=>clearInterval(tick);},[]);
 useEffect(()=>{if(!session)return;let running=false;const timer=setInterval(async()=>{if(running)return;running=true;try{await refresh(session);}catch(e){if(isUnauthorized(e)){setSession(null);setData(null);}setError(walletError(e));}finally{running=false;}},4000);return()=>clearInterval(timer);},[session]);
 async function run(fn){setBusy(true);setError('');setNotice('');try{await fn();}catch(e){if(isUnauthorized(e)){setSession(null);setData(null);}setError(walletError(e));}finally{setBusy(false);}}
 function connect(){run(async()=>{
  if(!window.ethereum)throw Error('Install an Ethereum browser wallet to connect.');
  if(!isAddress(address||''))throw Error('TimeCapsule needs to be deployed. Set VITE_CONTRACT_ADDRESS to its address and restart the app.');
  // A deliberate connection click reopens account selection and repairs stale grants.
  try{await window.ethereum.request({method:'wallet_requestPermissions',params:[{eth_accounts:{}}]});}
  catch(e){if(![4200,-32601].includes(Number(e.code)))throw e;}
  await window.ethereum.request({method:'eth_requestAccounts'});
  const chainHex='0x'+chain.toString(16);
  if(Number(await window.ethereum.request({method:'eth_chainId'}))!==chain){
   try{await window.ethereum.request({method:'wallet_switchEthereumChain',params:[{chainId:chainHex}]});}
   catch(e){
    const code=e.code??e.data?.originalError?.code;
    if(code===4902&&chain===1337){
     await window.ethereum.request({method:'wallet_addEthereumChain',params:[{chainId:chainHex,chainName:'Time Capsule Local',nativeCurrency:{name:'Local test ETH',symbol:'ETH',decimals:18},rpcUrls:['http://127.0.0.1:8545']}]});
     await window.ethereum.request({method:'wallet_switchEthereumChain',params:[{chainId:chainHex}]});
    }else if(code===4001){throw Error('Network switch declined. Click Connect wallet to try again.');}
    else throw e;
   }
  }
  const provider=new BrowserProvider(window.ethereum);
  if(Number((await provider.getNetwork()).chainId)!==chain)throw Error(`Select chain ${chain} in your wallet and reconnect.`);
  if(await (chain===1337?new JsonRpcProvider('http://127.0.0.1:8545'):provider).getCode(address)==='0x')throw Error('No contract exists at the configured TimeCapsule address on this network.');
  const authorized=await window.ethereum.request({method:'eth_accounts'});
  if(!authorized.length)throw Error('No account authorized. Open MetaMask and connect an account to this site.');
  const signer=await provider.getSigner(authorized[0]);
  const readProvider=chain===1337?new JsonRpcProvider('http://127.0.0.1:8545'):provider;
  if(Number((await readProvider.getNetwork()).chainId)!==chain)throw Error('The configured RPC and wallet networks do not match.');
  const s={provider,readProvider,reader:new Contract(address,abi,readProvider),account:await signer.getAddress(),c:new Contract(address,abi,signer)};
  await refresh(s);setSession(s);
 });}
 async function transaction(fn,message){await run(async()=>{
 const accounts=await window.ethereum.request({method:'eth_requestAccounts'});
 if(!session||!accounts.some(a=>a.toLowerCase()===session.account.toLowerCase())){setSession(null);setData(null);throw Error('The connected account changed. Click Connect wallet and authorize your selected account.');}
 const tx=await fn();setNotice('Transaction submitted. Waiting for confirmation…');await tx.wait();await refresh();setSelected('');setNotice(message);});}
 function create(e){e.preventDefault();const f=new FormData(e.currentTarget);const interval=Number(f.get('interval')),duration=Number(f.get('duration')),window=Number(f.get('window')),title=f.get('title').trim();
  if(!title||new TextEncoder().encode(title).length>160){setError('Enter a title within 160 UTF-8 bytes.');return;}
  if(!Number.isInteger(duration)||!Number.isInteger(interval)||!Number.isInteger(window)||duration%interval!==0||duration/interval>100||window>interval){setError('Duration must divide evenly into 1–100 intervals. The response window cannot exceed the interval.');return;}
  transaction(async()=>{const value=parseEther(f.get('deposit'));const balance=await session.readProvider.getBalance(session.account);if(value>=balance)throw Error(`Your wallet holds ${formatEther(balance)} ETH. Choose a smaller deposit to leave ETH for gas.`);return session.c.createCapsule(title,interval,duration/interval,window,{value});},'Capsule sealed onchain. The timer began when your transaction was mined.');
 }
 const promises=data?.promises||[];
 const p=promises.find(x=>x.id===selected)||promises.find(x=>!x.settled)||promises[0];
 const end=p?p.start+p.interval*p.count+p.window:0;
 const due=p?Array.from({length:p.count},(_,i)=>i).find(i=>now>=p.start+(i+1)*p.interval&&now<p.start+(i+1)*p.interval+p.window&&p.reports[i]===0):undefined;
 const yes=p?p.reports.filter(x=>x===1).length:0;
 const earned=p?p.deposit*BigInt(yes)/BigInt(p.count):0n;
 const eth=n=>formatEther(n)+' ETH';
 return <section id="collection" className="promise-section"><div className="section-top"><div><div className="eyebrow">YOUR WORD. YOUR TIMELINE.</div><h2>Your time capsules.</h2></div><button className="wallet" disabled={busy} onClick={connect}>{session?session.account.slice(0,6)+'…'+session.account.slice(-4):'Connect wallet'}</button></div>
 <p className="promise-intro">Choose how long to commit and how often to check in. Every timely “Yes” earns back an equal share of your ETH. The rest stays in your personal reserve.</p>
 <div className="promise-disclosure">Onchain ETH deposits and check-ins · Each action requires a wallet transaction and gas · Completion is self-reported</div>
 {!address&&<p className="helper">Deploy the current TimeCapsule contract and configure its address to start creating capsules.</p>}
 {error&&<p className="promise-error" role="alert">{error}</p>}{notice&&<p role="status">{notice}</p>}
 {session&&data&&<><div className="vault-balances"><div><small>AVAILABLE</small><strong>{eth(data.balance)}</strong><button className="text-button" disabled={busy||data.balance===0n} onClick={()=>transaction(()=>session.c.withdraw(),'ETH withdrawn to your wallet.')}>Withdraw →</button></div><div><small>PERSONAL RESERVE</small><strong>{eth(data.reserve)}</strong>{data.reserve>0n&&<><p className="helper">Cooldown ends {new Date(data.unlock*1000).toLocaleString()}</p><button className="text-button" disabled={busy||now<data.unlock} onClick={()=>transaction(()=>session.c.releaseReserve(),'Reserve moved to your available balance.')}>Release reserve →</button></>}</div><div><small>PERFECT PROMISE STREAK</small><strong>{data.streak}</strong><p className="helper">Next perfect promise can unlock {Math.min(data.streak+1,5)*10}% of its deposit from your reserve, up to your reserve balance.</p></div></div>
 {!promises.some(x=>!x.settled)&&<form className="promise-setup" onSubmit={create}><label>My capsule promise<input name="title" required maxLength={160} defaultValue="I promise to tidy my room."/></label><div className="form-row"><label>Duration (seconds)<input name="duration" type="number" min="15" max="31536000" defaultValue="60" required/></label><label>Check-in interval (seconds)<input name="interval" type="number" min="15" defaultValue="15" required/></label></div><div className="form-row"><label>Response window (seconds)<input name="window" type="number" min="1" defaultValue="10" required/></label><label>ETH deposit · wallet: {eth(data.walletBalance)}<input name="deposit" type="number" min="0.000001" step="any" defaultValue="0.001" required/></label></div><p className="helper">The first check-in opens after one interval. A 60-second promise with 15-second intervals has four check-ins; the final 10-second response window ends at 70 seconds. Short windows require fast wallet approvals and block confirmations. Use longer windows on slower networks.</p><button className="primary" disabled={busy}>Seal my time capsule →</button></form>}
 {promises.length>0&&<label>Your capsules<select value={p?.id||''} onChange={e=>setSelected(e.target.value)}>{promises.map(x=><option key={x.id} value={x.id}>#{x.id} · {x.title}{x.settled?' · Settled':''}</option>)}</select></label>}
 {p&&<div className="promise-dashboard"><aside className="promise-summary"><div className="eyebrow">MY COMMITMENT</div><h3>{p.title}</h3><strong className="commitment-amount">{formatEther(p.deposit)}</strong><p>ETH deposited</p><div className="promise-count"><strong>{yes} / {p.count}</strong><span>check-ins completed</span></div><progress value={yes} max={p.count} aria-label="Successful check-ins"/><p>Earned: {eth(earned)}</p><p className="helper">Only timely, confirmed “Yes” reports count. Unanswered intervals expire automatically by the contract's timestamp rules.</p></aside><div className="promise-workspace"><div className="day-heading"><span className="eyebrow">{p.settled?'CAPSULE OPENED':now>=end?'READY TO OPEN':'CAPSULE SEALED'}</span><strong aria-live="off">{seconds(end-now)} remaining</strong></div><ol className="day-timeline">{p.reports.map((r,i)=>{const opens=p.start+(i+1)*p.interval;const status=r===1?'complete':r===2?'incomplete':now>=opens+p.window?'missed':now>=opens?'current':'upcoming';return <li className={'day-dot '+status} key={i} title={status}><span>{r===1?'✓':status==='missed'||r===2?'−':i+1}</span><small>{status}</small></li>;})}</ol>
 {now>=end?<div className="promise-result"><h3>{yes===p.count?'You kept showing up.':'Every honest answer counts.'}</h3><p>{eth(earned)} earned from your deposit. {eth(p.deposit-earned)} allocated to your reserve.</p>{!p.settled?<button className="primary" disabled={busy} onClick={()=>transaction(()=>session.c.openCapsule(p.id),'Capsule opened. Earned ETH and any reserve bonus are available to withdraw.')}>Open capsule →</button>:<p>Settlement is recorded onchain. See your available balance and reserve above.</p>}</div>:<p className="helper">{due!==undefined?'Your check-in is open below.':`Next unanswered check-in opens at ${(()=>{const i=p.reports.findIndex((r,i)=>r===0&&p.start+(i+1)*p.interval>now);return i<0?'the end of this promise':new Date((p.start+(i+1)*p.interval)*1000).toLocaleTimeString();})()}`}</p>}
 <p className="helper">Reserve rules: a perfect promise unlocks a bonus from your own reserve, starting at 10% of the new deposit and rising with consecutive perfect promises to 50%. A non-perfect promise resets the streak. Your reserve can also be released after its 30-day cooldown; new additions do not extend an existing deadline.</p></div></div>}
 {p&&!p.settled&&due!==undefined&&<div key={p.id+'-'+due} className="checkin-toast" style={{opacity:Math.max(.45,Math.min(1,(p.start+(due+1)*p.interval+p.window-now)/3))}} role="region" aria-label="Timed check-in"><div className="eyebrow">CHECK-IN {due+1} OF {p.count} · {seconds(p.start+(due+1)*p.interval+p.window-now)} LEFT</div><h3>Did you carry out your promise?</h3><p>{p.title}</p><div className="day-actions"><button className="primary" disabled={busy} onClick={()=>transaction(()=>session.c.checkIn(p.id,due,true),'Yes recorded onchain.')}>Yes, I did</button><button className="wallet" disabled={busy} onClick={()=>transaction(()=>session.c.checkIn(p.id,due,false),'No recorded onchain.')}>Not this time</button></div><p className="helper">Must be mined before expiry. No response counts as missed.</p><div className="expiry-track"><div style={{width:Math.max(0,100*(p.start+(due+1)*p.interval+p.window-now)/p.window)+'%'}}/></div></div>}
 </>}
 </section>;
}
