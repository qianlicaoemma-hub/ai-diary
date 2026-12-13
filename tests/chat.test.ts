import assert from 'node:assert/strict';
import {test} from 'node:test';
import {attachReply,chatContext,userFacts,wantsChatReply,clearReplies,greeting} from '../shared/chat';
import {localDate,type Message} from '../shared/diary';
test('chat keeps AI out of diary facts, limits history and clears dependent replies',()=>{
 const old={id:'a',text:'散步了',at:'2026-11-28T10:00:00Z',chat:true,reply:'走了多久？'};
 const current:Message={id:'b',text:'半小时',at:'2026-11-28T10:01:00Z',chat:true};
 assert.deepEqual(userFacts([old,current]),[{text:'散步了'},{text:'半小时'}]);
 assert.deepEqual(chatContext([old,current],[current]),[{role:'user',text:'散步了'},{role:'assistant',text:'走了多久？'}]);
 assert.equal(wantsChatReply([current]),true);assert.equal(wantsChatReply([old]),false);
 const replied=attachReply([old,current],'听起来这半小时让你缓了缓。');
 assert.equal(replied[0].reply,old.reply);assert.equal(replied[1].reply,'听起来这半小时让你缓了缓。');
 assert.equal(wantsChatReply(replied),false);
 assert.deepEqual(clearReplies(replied),[old,current].map(({chat,reply,...m})=>m));
 assert.equal(attachReply([{...current,chat:false}],'不该写入')[0].reply,undefined);
 const long=Array.from({length:10},(_,i)=>({...old,id:String(i),text:'字'.repeat(1200)}));
 assert.equal(chatContext(long,[]).length,6);assert.equal(chatContext(long,[])[0].text.length,600);
 assert.equal(greeting(localDate(),false),'今天有什么想留下的？');
 assert.equal(greeting('2000-01-01',false),'这一天发生了什么？慢慢说就好。');
});

import {blankState,writeStore,readStore} from '../lib/browser-store';
import {emptyContent} from '../shared/diary';
test('public chat persists only in visitor storage, legacy records stay readable',()=>{
 let data:string|null=null;const storage={getItem:()=>data,setItem:(_key:string,value:string)=>{data=value;}};
 const entry={...emptyContent(),date:'2026-11-29',version:1,updatedAt:'',aiState:'ready' as const,syncState:'synced' as const,messages:[{id:'1',text:'虚构散步',at:'',chat:true,reply:'感觉怎么样？'}]};
 writeStore({...blankState(),entries:[entry]},storage);
 assert.equal(readStore(storage).entries[0].messages[0].reply,'感觉怎么样？');
});
