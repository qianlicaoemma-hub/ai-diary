import assert from 'node:assert/strict';
import {blankState,writeStore,readStore} from '../lib/browser-store';
import {mintVisitor,visitor,COOKIE,digest} from '../lib/ai-security';
import {parseResult} from '../lib/organizer';
import {emptyContent} from '../shared/diary';
let raw:string|null=null;const storage={getItem:()=>raw,setItem:(_key:string,value:string)=>{raw=value;}};
const first=writeStore({...blankState(),drafts:{'2026-10-23':'test draft'}},storage);assert.equal(readStore(storage).drafts['2026-10-23'],'test draft');
assert.throws(()=>writeStore(blankState(),storage),/另一标签页/);
assert.throws(()=>readStore({getItem:()=>'{broken'}));
assert.throws(()=>writeStore(first,{getItem:()=>raw,setItem:()=>{throw new Error('quota');}}),/未能保存/);
const secret='test-only-signing-secret';const token=await mintVisitor(secret);const request=new Request('https://test.invalid',{headers:{cookie:COOKIE+'='+token}});assert.ok(await visitor(request,secret));assert.equal(await visitor(request,'wrong'),null);assert.equal(await visitor(new Request('https://test.invalid',{headers:{cookie:COOKIE+'='+token.slice(0,-1)+'x'}}),secret),null);assert.notEqual(await digest(secret,'day1:network:test'),await digest(secret,'day2:network:test'));
const existing={...emptyContent(),moodScore:8,moodSource:'self' as const,tasks:[{id:'old',text:'保留任务',done:true,dueDate:null}]};const parsed=parseResult(JSON.stringify({...emptyContent(),moodScore:3,moodSource:'ai'}),existing);assert.equal(parsed.moodScore,8);assert.equal(parsed.tasks[0].id,'old');assert.equal(parsed.tasks[0].done,true);
assert.throws(()=>parseResult('{"moodScore":99}',existing));
console.log('PASS: browser persistence, signed sessions, AI validation');

// A skipped focus is recovered from recorded events, never from plans alone.
assert.equal(parseResult(JSON.stringify({...emptyContent(),events:['  定下搜索方案  ']}),emptyContent()).mainEvent,'定下搜索方案');
assert.equal(parseResult(JSON.stringify(emptyContent()),{...emptyContent(),mainEvent:'用户手动写的重点'}).mainEvent,'用户手动写的重点');
assert.equal(parseResult(JSON.stringify(emptyContent()),{...emptyContent(),events:['完成访谈']}).mainEvent,'完成访谈');
assert.equal(parseResult(JSON.stringify({...emptyContent(),mood:'紧张',tasks:[{id:'future',text:'明天交方案',done:false,dueDate:'2026-10-24'}]}),emptyContent()).mainEvent,'');
console.log('PASS: missing focus recovery, existing focus preservation, no invented event from future plans');
