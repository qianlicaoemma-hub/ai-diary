import MessageBubble, {type MessageActions} from './MessageBubble';
import {type Entry} from '../../shared/diary';
import {greeting} from '../../shared/chat';

export default function DiaryConversation({date,entry,actions,pending=false,onRetry}: {actions?:MessageActions;date:string;entry?:Entry;pending?:boolean;onRetry?:()=>void}) {
 const messages=entry?.messages||[];
 return <section className="diary-chat" aria-label="这一天的对话">
  {!messages.some(m=>m.chat||m.reply)&&<p className="chat-greeting">{greeting(date,messages.length>0)}</p>}
  <div role="log" aria-label="对话记录" aria-live="polite" aria-relevant="additions text">
   {messages.map(m=><div className="chat-turn" key={m.id}>
    <MessageBubble id={m.id} text={m.text} date={date} actions={actions}/>
    {m.reply&&<div className="chat-reply" aria-label="AI 回复"><p>{m.reply}</p></div>}
   </div>)}
   {pending&&<div className="chat-pending" role="status" aria-label="正在回复"><i aria-hidden="true"/><i aria-hidden="true"/><i aria-hidden="true"/></div>}
  </div>
  {!pending&&entry?.aiState!=='ready'&&messages.at(-1)?.chat&&!messages.at(-1)?.reply&&<p className="chat-wait"><span>原话已留下，回复还没完成。</span>{onRetry&&<button className="text-button" onClick={onRetry}>重试</button>}</p>}
 </section>;
}
