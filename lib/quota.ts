import {dayKey,digest,LIMITS} from './ai-security';
// Only expiring, HMAC-hashed usage counters are stored remotely. Never diary text.
export function redisConfig(){return {url:process.env.UPSTASH_REDIS_REST_URL||process.env.KV_REST_API_URL,token:process.env.UPSTASH_REDIS_REST_TOKEN||process.env.KV_REST_API_TOKEN};}
export function quotaReady(){const c=redisConfig();return !!c.url&&!!c.token;}
async function command<T>(args:(string|number)[]):Promise<T>{
 const {url,token}=redisConfig();if(!url||!token)throw Error('quota unavailable');
 const res=await fetch(url,{method:'POST',headers:{Authorization:`Bearer ${token}`,'Content-Type':'application/json'},body:JSON.stringify(args),cache:'no-store',signal:AbortSignal.timeout(8000)});
 if(!res.ok)throw Error('quota unavailable');const data=await res.json();if(data.error)throw Error('quota unavailable');return data.result as T;
}
export const RESERVE_SCRIPT=`
for i=1,3 do
 local count=tonumber(redis.call('GET',KEYS[i]) or '0')
 if count>=tonumber(ARGV[i]) then return {-i,0} end
end
local visitor=0
for i=1,3 do
 local count=redis.call('INCR',KEYS[i])
 if count==1 then redis.call('EXPIRE',KEYS[i],172800) end
 if i==1 then visitor=count end
end
return {1,visitor}
`;
async function visitorKey(secret:string,id:string){return 'daily:v1:'+await digest(secret,dayKey()+':visitor:'+id);}
export async function usedQuota(secret:string,id:string){return Number(await command<string|null>(['GET',await visitorKey(secret,id)]))||0;}
export async function reserveQuota(secret:string,id:string,network:string){
 const day=dayKey();const keys=[await visitorKey(secret,id),'daily:v1:'+await digest(secret,day+':network:'+network),'daily:v1:global:'+day];
 const [status,count]=await command<[number,number]>(['EVAL',RESERVE_SCRIPT,3,...keys,LIMITS.visitor,LIMITS.network,LIMITS.global]);
 if(![1,-1,-2,-3].includes(status))throw Error('quota invalid');return {status,count};
}
