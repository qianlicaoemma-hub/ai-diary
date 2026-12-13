import assert from 'node:assert/strict';
import {test} from 'node:test';
import {POST} from '../app/api/organize/route';
import {GET} from '../app/api/status/route';
import {mintVisitor,COOKIE} from '../lib/ai-security';
import {emptyContent} from '../shared/diary';
test('Vercel API: auth, quotas, storage outage and AI validation',async()=>{
 const originalFetch=globalThis.fetch;
 process.env.AI_API_KEY='fixture-only';process.env.AI_SESSION_SECRET='fixture-secret';process.env.UPSTASH_REDIS_REST_URL='https://redis.test.invalid';process.env.UPSTASH_REDIS_REST_TOKEN='fixture-token';
 const token=await mintVisitor(process.env.AI_SESSION_SECRET);let quotaStatus=1,storageDown=false,upstreamCalls=0,quotaCalls=0,lastInput:any;
 globalThis.fetch=async(url,options)=>{
  if(String(url)==='https://redis.test.invalid'){
   if(storageDown)throw Error('storage offline');
   const command=JSON.parse(String(options?.body));
   if(command[0]==='GET')return Response.json({result:'2'});
   quotaCalls++;assert.equal(command[0],'EVAL');assert.equal(command[2],3);
   assert.ok(!JSON.stringify(command).includes('fixture diary'));
   return Response.json({result:[quotaStatus,3]});
  }
  assert.equal(String(url),'https://api.deepseek.com/chat/completions');upstreamCalls++;lastInput=JSON.parse(JSON.parse(String(options?.body)).messages[1].content);
  return Response.json({choices:[{finish_reason:'stop',message:{content:JSON.stringify({...emptyContent(),reply:"散步回来感觉怎么样？"})}}]});
 };
 const request=(origin='https://diary.test',cookie=COOKIE+'='+token)=>new Request('https://diary.test/api/organize',{method:'POST',headers:{origin,'content-type':'application/json',cookie,'x-vercel-forwarded-for':'192.0.2.1'},body:JSON.stringify({date:'2026-10-23',existing:emptyContent(),pendingMessages:[{text:'fixture diary'}]})});
 try{
  assert.equal((await POST(request('https://evil.test'))).status,403);
  assert.equal((await POST(request('https://diary.test',''))).status,401);
  const ok=await POST(request());assert.equal(ok.status,200);assert.equal((await ok.json()).remaining,2);
  for(const status of [-1,-2,-3]){quotaStatus=status;assert.equal((await POST(request())).status,429);}
  assert.equal(upstreamCalls,1);
  quotaStatus=1;
  for(const score of [7.5,null]){
   const batchRequest=new Request('https://diary.test/api/organize',{method:'POST',headers:{origin:'https://diary.test','content-type':'application/json',cookie:COOKIE+'='+token},body:JSON.stringify({date:'2026-11-16',existing:emptyContent(),pendingMessages:[{text:'周一 虚构记录',batchScore:score}]})});
   const batchResponse=await POST(batchRequest);assert.equal(batchResponse.status,200);const batchResult=await batchResponse.json();assert.equal(batchResult.content.moodScore,score);assert.equal(batchResult.content.moodSource,score===null?'unknown':'self');
  }

  const retryRequest=new Request('https://diary.test/api/organize',{method:'POST',headers:{origin:'https://diary.test','content-type':'application/json',cookie:COOKIE+'='+token},body:JSON.stringify({date:'2026-10-23',existing:{...emptyContent(),events:['完成访谈']},pendingMessages:[]})});
  const retryResult=await POST(retryRequest);assert.equal(retryResult.status,200);assert.equal((await retryResult.json()).content.mainEvent,'完成访谈');
  const status=await GET(new Request('https://diary.test/api/status'));assert.equal(status.status,200);assert.ok(status.headers.get('set-cookie')?.includes('Secure'));assert.equal((await status.json()).remaining,3);
  const priorCalls=upstreamCalls,priorQuota=quotaCalls;
  const chatRequest=new Request('https://diary.test/api/organize',{method:'POST',headers:{origin:'https://diary.test','content-type':'application/json',cookie:COOKIE+'='+token},body:JSON.stringify({date:'2026-11-29',existing:emptyContent(),pendingMessages:[{text:'散步半小时'}],wantsReply:true,conversation:[{role:'assistant',text:'今天有什么想留下的？'}]})});
  const chatResponse=await POST(chatRequest),chatResult=await chatResponse.json();assert.equal(chatResponse.status,200);
  assert.equal(chatResult.reply,'散步回来感觉怎么样？');assert.equal(chatResult.content.reply,undefined);
  assert.equal(upstreamCalls,priorCalls+1);assert.equal(quotaCalls,priorQuota+1);
  assert.deepEqual(lastInput.pendingMessages,[{text:'散步半小时'}]);assert.equal(lastInput.conversation[0].role,'assistant');
  storageDown=true;assert.equal((await POST(request())).status,502);assert.equal(upstreamCalls,5);assert.equal((await GET(new Request('https://diary.test/api/status'))).status,503);
 }finally{globalThis.fetch=originalFetch;for(const key of ['AI_API_KEY','AI_SESSION_SECRET','UPSTASH_REDIS_REST_URL','UPSTASH_REDIS_REST_TOKEN'])delete process.env[key];}
});
