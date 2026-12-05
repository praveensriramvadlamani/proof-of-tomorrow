import {test} from 'node:test';
import assert from 'node:assert/strict';
import ganache from 'ganache';
import {BrowserProvider,ContractFactory} from 'ethers';
import {compile} from '../scripts/compile.mjs';
test('timed reports, proportional payout, streak bonus, cooldown, and custody',async()=>{
 const rpc=ganache.provider({logging:{quiet:true}});
 try{
 const provider=new BrowserProvider(rpc);provider.pollingInterval=10;
 const owner=await provider.getSigner(),other=await provider.getSigner(1);
 const a=compile();const c=await new ContractFactory(a.abi,a.evm.bytecode.object,owner).deploy();await c.waitForDeployment();
 async function moveTo(t){const b=await rpc.request({method:'eth_getBlockByNumber',params:['latest',false]});await rpc.request({method:'evm_increaseTime',params:[t-Number(b.timestamp)]});await rpc.request({method:'evm_mine',params:[]});}
 await assert.rejects(c.createCapsule('Habit',14,4,10,{value:1000n}));
 await(await c.createCapsule('Habit',15,4,10,{value:1000n})).wait();
 await assert.rejects(c.createCapsule('Another',15,1,10,{value:1000n}));
 const p=await c.getCapsule(0);const start=Number(p.start);
 await assert.rejects(c.checkIn.staticCall(0,0,true));
 await moveTo(start+15);
 await assert.rejects(c.connect(other).checkIn.staticCall(0,0,true));
 await(await c.checkIn(0,0,true)).wait();await assert.rejects(c.checkIn.staticCall(0,0,true));
 await moveTo(start+30);await(await c.checkIn(0,1,true)).wait();
 await moveTo(start+45);await(await c.checkIn(0,2,false)).wait();
 await moveTo(start+70);await assert.rejects(c.checkIn.staticCall(0,3,true));
 await(await c.connect(other).openCapsule(0)).wait();
 assert.equal(await c.available(await owner.getAddress()),500n);assert.equal(await c.reserve(await owner.getAddress()),500n);
 const deadline=await c.reserveUnlockAt(await owner.getAddress());
 await assert.rejects(c.openCapsule.staticCall(0));await assert.rejects(c.releaseReserve.staticCall());await assert.rejects(c.connect(other).withdraw.staticCall());
 await(await c.createCapsule('Comeback',15,1,10,{value:1000n})).wait();const p2=await c.getCapsule(1);
 await moveTo(Number(p2.start)+15);await(await c.checkIn(1,0,true)).wait();
 await assert.rejects(c.openCapsule.staticCall(1));
 await moveTo(Number(p2.start)+25);await(await c.openCapsule(1)).wait();
 assert.equal(await c.available(await owner.getAddress()),1600n);assert.equal(await c.reserve(await owner.getAddress()),400n);assert.equal(await c.streak(await owner.getAddress()),1n);
 await(await c.createCapsule('Missed',15,1,10,{value:1000n})).wait();const p3=await c.getCapsule(2);await moveTo(Number(p3.start)+25);await(await c.openCapsule(2)).wait();
 assert.equal(await c.reserveUnlockAt(await owner.getAddress()),deadline);assert.equal(await c.streak(await owner.getAddress()),0n);
 await moveTo(Number(deadline));await(await c.releaseReserve()).wait();assert.equal(await c.available(await owner.getAddress()),3000n);
 await(await c.withdraw()).wait();assert.equal(await c.available(await owner.getAddress()),0n);
 assert.equal(BigInt(await rpc.request({method:'eth_getBalance',params:[await c.getAddress(),'latest']})),0n);
 await assert.rejects(c.withdraw.staticCall());
 }finally{await rpc.disconnect();}
});
