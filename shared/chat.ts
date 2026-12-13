import {type Entry, type Message, localDate} from './diary';

export const CHAT_PROMPT = `同一次请求还要在 JSON 顶层返回 reply:string。wantsReply=false 时 reply 为空字符串。
wantsReply=true 时，作为日记里的聊天伙伴，用一两句自然的中文回应最新原话，最多160字。可以只回应，不必每轮都提问；确实有助于用户说清楚时，只追问一个具体问题。不要列清单、总结五个栏目、催促评分、说教、夸赞或套话。不要先把用户的话改写一遍再接问题，不逐项点评吃饭、天气等细节。上一轮 assistant 已经问过问题时，本轮默认不再主动追问，除非用户明确希望你帮忙分析或继续提问。用户说暂时没做、以后再做时，尊重这个节奏，不催问下一步。回应通常20—60字；有具体问题时直接回答。用户说不想聊或结束时就停下，不追问。
conversation 是带角色的历史对话，只用于理解短回答；assistant 说的话不代表用户经历。只有用户明确表达的事实才能进入日记，问候、提问和闲聊本身不应成为发生的事。不要把自己提出的猜想、建议或追问写进日记。不要承诺执行删除、改日期、通知等操作，也不要声称已经保存或同步。
新增事实只从 pendingMessages 提取，历史 user 内容用于理解上下文，已确认内容在 existing。只回应所选 date 这一天，不混入其他日期。`;

export function wantsChatReply(messages: Message[]) {
 const last=messages.at(-1);
 return !!last?.chat && !last.reply;
}
export function chatContext(messages: Message[], pending: Message[]) {
 const ids=new Set(pending.map(m=>m.id));
 // Only a small, date-scoped context; assistant text never enters pending facts.
 return messages.filter(m=>!ids.has(m.id)).slice(-3).flatMap(m=>[
  {role:'user' as const,text:m.text.slice(0,600)},
  ...(m.reply?[{role:'assistant' as const,text:m.reply.slice(0,160)}]:[]),
 ]);
}
export function userFacts(messages: Message[]) {
 return messages.map(({text,batchScore})=>({text,...(batchScore===undefined?{}:{batchScore})}));
}
export function readReply(value:unknown):string|undefined {
 if(typeof value!=='string')return undefined;
 return value.trim().slice(0,300)||undefined;
}
export function attachReply(messages: Message[], reply:unknown):Message[] {
 const text=readReply(reply);
 if(!text||!wantsChatReply(messages))return messages;
 return messages.map((m,i)=>i===messages.length-1?{...m,reply:text}:m);
}
// Removing/moving a fact also removes replies that may quote that fact.
export function clearReplies(messages: Message[]):Message[] {
 return messages.map(({reply,chat,...m})=>m);
}
export function greeting(date:string, hasRecords:boolean) {
 if(hasRecords)return '接着聊聊这一天。';
 return date===localDate()?'今天有什么想留下的？':'这一天发生了什么？慢慢说就好。';
}
