import {test} from 'node:test';
import assert from 'node:assert/strict';
import {walletError} from '../src/wallet-error.js';
test('wallet errors expose underlying reasons instead of generic ethers summaries',()=>{
 assert.match(walletError({shortMessage:'could not coalesce error',info:{error:{code:-32002,message:'Request pending'}}}),/already pending/);
 assert.match(walletError({shortMessage:'could not coalesce error',error:{message:'RPC endpoint unavailable'}}),/RPC endpoint unavailable/);
 assert.match(walletError({code:'INSUFFICIENT_FUNDS',shortMessage:'insufficient funds'}),/fund:local/);
 assert.match(walletError({info:{error:{code:4100,message:'The requested account and/or method has not been authorized by the user.'}}}),/Click Connect wallet/);
 assert.match(walletError({code:4001}),/declined/);
 assert.match(walletError({shortMessage:'could not coalesce error'}),/unspecified error/);
});
