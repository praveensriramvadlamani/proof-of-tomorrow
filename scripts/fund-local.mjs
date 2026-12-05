import {JsonRpcProvider,isAddress,parseEther} from 'ethers';
const address=process.argv[2];if(!isAddress(address||''))throw Error('Pass your wallet address.');
const p=new JsonRpcProvider('http://127.0.0.1:8545');if((await p.getNetwork()).chainId!==1337n)throw Error('Expected local chain 1337.');
const signer=await p.getSigner();await(await signer.sendTransaction({to:address,value:parseEther('10')})).wait();console.log('Sent 10 local test ETH to',address);
