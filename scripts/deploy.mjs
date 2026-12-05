import { ContractFactory, JsonRpcProvider, Wallet } from 'ethers';
import { compile } from './compile.mjs';
if(!process.env.RPC_URL || !process.env.PRIVATE_KEY) throw new Error('Set RPC_URL and PRIVATE_KEY in your shell. Use a testnet wallet.');
const provider=new JsonRpcProvider(process.env.RPC_URL);
const artifact=compile();
const contract=await new ContractFactory(artifact.abi,artifact.evm.bytecode.object,new Wallet(process.env.PRIVATE_KEY,provider)).deploy();
await contract.waitForDeployment();
console.log('Contract:',await contract.getAddress());
console.log('Chain ID:',(await provider.getNetwork()).chainId.toString());
