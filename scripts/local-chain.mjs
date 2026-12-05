import ganache from 'ganache';
import fs from 'node:fs';
import {JsonRpcProvider,ContractFactory} from 'ethers';
import {compile} from './compile.mjs';
// Disposable local chain; never use these unlocked accounts on a public network.
const server=ganache.server({logging:{quiet:true},chain:{chainId:1337},wallet:{totalAccounts:3},miner:{blockTime:1},server:{ws:false}});
await server.listen(8545,'127.0.0.1');
const provider=new JsonRpcProvider('http://127.0.0.1:8545');provider.pollingInterval=250;
const signer=await provider.getSigner();const a=compile();
const c=await new ContractFactory(a.abi,a.evm.bytecode.object,signer).deploy();await c.waitForDeployment();
const path='.env.local';let env=fs.existsSync(path)?fs.readFileSync(path,'utf8'):'';
for(const [key,value] of Object.entries({VITE_CONTRACT_ADDRESS:await c.getAddress(),VITE_CHAIN_ID:'1337'})){
 const line=key+'='+value;
 env=new RegExp('^'+key+'=.*$','m').test(env)?env.replace(new RegExp('^'+key+'=.*$','m'),line):env+'\n'+line;
}
fs.writeFileSync(path,env+'\n');
console.log('Local TimeCapsule:',await c.getAddress());
console.log('RPC: http://127.0.0.1:8545 | Chain ID: 1337 | Currency: ETH');
console.log('Funded local address:',await signer.getAddress());
console.log('Frontend configuration saved to .env.local. Connect a wallet on this local network.');
console.log('To fund your wallet: npm run fund:local -- YOUR_WALLET_ADDRESS');
console.log('Keep this process open. Restarting creates a fresh chain.');
process.on('SIGINT',async()=>{await server.close();process.exit(0);});
