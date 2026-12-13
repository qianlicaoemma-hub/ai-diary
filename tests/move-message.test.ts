import test from 'node:test';
import assert from 'node:assert/strict';
import {emptyContent,type Entry} from '../shared/diary';
import {moveMessage,undoMove,refreshedContent} from '../lib/move-message';
function entry(date:string,ids:string[]):Entry{return {...emptyContent(),date,messages:ids.map(id=>({id,text:id,at:'2026-10-25T01:00:00Z'})),version:1,updatedAt:'',aiState:'ready',syncState:'synced',aiSnapshot:emptyContent()};}
test('move exactly one original, append to occupied day, invalidate AI content, preserve manual changes',()=>{
 const source=entry('2026-10-25',['a','b']),target=entry('2026-10-23',['c']);
 source.mainEvent='AI focus';source.aiSnapshot!.mainEvent='AI focus';source.gains='hand written';
 const moved=moveMessage([source,target],source.date,'a',target.date);
 assert.deepEqual(moved.find(e=>e.date===source.date)!.messages.map(m=>m.id),['b']);
 const dest=moved.find(e=>e.date===target.date)!;
 assert.deepEqual(dest.messages.map(m=>m.id),['c','a']);
 assert.equal(moved[0].mainEvent,'');assert.equal(moved[0].gains,'hand written');
 assert.equal(refreshedContent(moved[0],{...emptyContent(),gains:'AI replacement'}).gains,'hand written');
 assert.equal(source.messages.length,2);
});
test('legacy hand edited summaries survive move, invalid dates rejected',()=>{
 const source=entry('2026-10-25',['a']);delete source.aiSnapshot;source.mainEvent='my own focus';
 assert.equal(moveMessage([source],source.date,'a','2026-10-23')[0].mainEvent,'my own focus');
 assert.throws(()=>moveMessage([source],source.date,'a','2026-02-31'));
});
test('undo restores both dates, does not overwrite later edits or unrelated days',()=>{
 const before=[entry('2026-10-25',['a','b'])];const after=moveMessage(before,'2026-10-25','a','2026-10-23');
 const restored=undoMove([...after,entry('2026-10-20',['c'])],before,after,['2026-10-25','2026-10-23']);
 assert.equal(restored.length,2);assert.deepEqual(restored[0].messages.map(m=>m.id),['a','b']);
 const changed=structuredClone(after);changed[0].gains='later edit';
 assert.throws(()=>undoMove(changed,before,after,['2026-10-25','2026-10-23']));
});

test('explicitly cleared manual arrays remain empty during reorganization',()=>{
 const source=entry('2026-10-25',['a','b']);
 source.aiSnapshot!.events=['removed event'];
 source.aiSnapshot!.tasks=[{id:'removed',text:'removed task',done:false,dueDate:null}];
 const moved=moveMessage([source],source.date,'a','2026-10-23')[0];
 const result=refreshedContent(moved,{...emptyContent(),events:['removed event'],tasks:[{id:'new',text:'removed task',done:false,dueDate:null}]});
 assert.deepEqual(result.events,[]);assert.deepEqual(result.tasks,[]);
});
