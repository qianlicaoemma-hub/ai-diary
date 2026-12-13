import {test} from 'node:test';import assert from 'node:assert/strict';
import {deleteMessage} from '../lib/delete-message';import {emptyContent,type Entry} from '../shared/diary';import {writeStore,readStore,blankState} from '../lib/browser-store';
test('permanent deletion removes only selected duplicate, preserves manual fields, persists no trash',()=>{
 const content={...emptyContent(),events:['散步'],mainEvent:'散步'};
 const a={id:'a',text:'散步',at:'2026-10-25T01:00:00Z'},b={...a,id:'b'};
 const e:Entry={...content,date:'2026-10-25',version:1,messages:[a,b],updatedAt:'',aiState:'ready',syncState:'synced',aiSnapshot:content,gains:'手动收获'};
 const removed=deleteMessage(e,'a');assert.deepEqual(removed.messages,[b]);assert.equal('deletedMessages' in removed,false);assert.equal(removed.gains,'手动收获');assert.equal(removed.mainEvent,'');
 assert.equal(deleteMessage(removed,'a'),removed);
 const map=new Map<string,string>(),storage={getItem:(k:string)=>map.get(k)||null,setItem:(k:string,v:string)=>{map.set(k,v);}};
 writeStore({...blankState(),entries:[removed]},storage);const saved=readStore(storage).entries[0];assert.deepEqual(saved.messages,[b]);assert.equal('deletedMessages' in saved,false);
 const allDeleted=deleteMessage(removed,'b');assert.equal(allDeleted.messages.length,0);assert.equal(allDeleted.aiState,'ready');
 writeStore({...readStore(storage),entries:[{...allDeleted,deletedMessages:[a]} as Entry]},storage);
 assert.ok(![...map.values()].join('').includes('散步'));assert.ok(![...map.values()].join('').includes('deletedMessages'));
});
