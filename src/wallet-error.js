export function isUnauthorized(error) {
 const seen=new Set();
 function check(e){if(!e||typeof e!=='object'||seen.has(e))return false;seen.add(e);return Number(e.code)===4100||/not been authorized|unauthorized/i.test(e.message||'')||[e.error,e.info?.error,e.data?.originalError,e.cause].some(check);}
 return check(error);
}
export function walletError(error) {
 if(isUnauthorized(error))return 'MetaMask has not authorized this account for this site. Click Connect wallet and approve the account you want to use.';
 const nodes=[];const seen=new Set();
 function visit(e){if(!e||typeof e!=='object'||seen.has(e))return;seen.add(e);for(const child of [e.error,e.info?.error,e.data?.originalError,e.data?.cause,e.cause])visit(child);nodes.push(e);}
 visit(error);
 const codes=nodes.map(e=>Number(e.code));
 if(codes.includes(-32002))return 'A wallet request is already pending. Open your wallet extension and approve or dismiss it, then try again.';
 if(codes.includes(4001)||error?.code==='ACTION_REJECTED')return 'The wallet request was declined. You can try again when ready.';
 if(codes.includes(4902))return 'Add the local network in your wallet: RPC http://127.0.0.1:8545, chain ID 1337, currency ETH. Then reconnect.';
 if(codes.includes(4900)||codes.includes(4901))return 'Your wallet is disconnected from the requested network. Open the wallet, select the capsule network, and reconnect.';
 const messages=nodes.flatMap(e=>[e.reason,e.message,e.shortMessage]).filter(x=>typeof x==='string'&&!/could not coalesce|unknown error/i.test(x));
 if(error?.code==='INSUFFICIENT_FUNDS'||messages.some(m=>/insufficient funds/i.test(m)))return 'Your wallet needs ETH on this network for the deposit and gas. For local test ETH, run: npm run fund:local -- YOUR_WALLET_ADDRESS';
 return messages[0]||'The wallet returned an unspecified error. Open your wallet to check pending requests, then reconnect.';
}
