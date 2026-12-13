import {test} from 'node:test';import assert from 'node:assert/strict';import {WorkQueue} from '../lib/work-queue';
test('background queue coalesces changes and returns immediately while AI is pending',async()=>{
 let release!:()=>void,done!:()=>void;const waiting=new Promise<void>(r=>release=r),finished=new Promise<void>(r=>done=r),calls:string[]=[];let current=1;
 const q=new WorkQueue(async key=>{calls.push(key+':'+current);if(calls.length===1)await waiting;},keys=>{if(!keys.length&&calls.length===3)done();},e=>{throw e;});
 q.enqueue('a');assert.deepEqual(calls,['a:1']);current=2;q.enqueue('a','a','b');assert.deepEqual(calls,['a:1']);release();await finished;assert.deepEqual(calls,['a:1','a:2','b:2']);q.stop();q.enqueue('c');assert.equal(calls.length,3);
});
