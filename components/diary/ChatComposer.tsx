import {useLayoutEffect,useRef,type FormEvent} from 'react';
import {ArrowUp} from 'lucide-react';
export default function ChatComposer({value,onChange,onSend,disabled=false,sending=false,status='',batch=false}:{value:string;onChange:(value:string)=>void;onSend:()=>void;disabled?:boolean;sending?:boolean;status?:string;batch?:boolean}) {
 const ref=useRef<HTMLTextAreaElement>(null);
 useLayoutEffect(()=>{const input=ref.current;if(!input)return;input.style.height='0px';input.style.height=`${Math.min(144,Math.max(28,input.scrollHeight))}px`;},[value]);
 function submit(e:FormEvent){e.preventDefault();if(value.trim()&&!disabled&&!sending)onSend();}
 return <form className="chat-input" onSubmit={submit}>
  <textarea ref={ref} rows={1} title="可以按日期或星期一次补记多天" aria-label="日记输入" placeholder="写点什么…" value={value} maxLength={60000} readOnly={sending} onChange={e=>onChange(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'&&(e.ctrlKey||e.metaKey)&&!e.nativeEvent.isComposing){e.preventDefault();e.currentTarget.form?.requestSubmit();}}}/>
  <button type="submit" onMouseDown={e=>e.preventDefault()} className="chat-send" disabled={disabled||sending||!value.trim()} aria-label={batch?'预览多天记录':'发送'}><ArrowUp size={20} aria-hidden="true"/></button>
  {status?<p className="chat-input-status" role="status">{status}</p>:null}
 </form>;
}
