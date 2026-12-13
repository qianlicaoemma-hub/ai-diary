import assert from 'node:assert/strict';
import {RESERVE_SCRIPT} from '../lib/quota';
const url=process.env.KV_REST_API_URL||process.env.UPSTASH_REDIS_REST_URL;
const token=process.env.KV_REST_API_TOKEN||process.env.UPSTASH_REDIS_REST_TOKEN;
if(!url||!token)throw Error('Redis configuration missing');
async function call(args:(string|number)[]){const res=await fetch(url!,{method:'POST',headers:{Authorization:`Bearer ${token}`,'Content-Type':'application/json'},body:JSON.stringify(args),signal:AbortSignal.timeout(10000)});const data=await res.json();if(!res.ok||data.error)throw Error('Redis check failed');return data.result;}
const keys=['visitor','network','global'].map(x=>'daily:verification:'+crypto.randomUUID()+':'+x);
try{const results=await Promise.all(Array.from({length:20},()=>call(['EVAL',RESERVE_SCRIPT,3,...keys,5,20,100])));assert.equal(results.filter(x=>x[0]===1).length,5);assert.equal(results.filter(x=>x[0]===-1).length,15);for(const k of keys){assert.equal(Number(await call(['GET',k])),5);assert.ok(Number(await call(['TTL',k]))>0);}console.log('PASS: 20 concurrent requests, exactly 5 accepted; all three counters agree and expire.');}finally{await call(['DEL',...keys]);}
