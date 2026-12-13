import {ChevronRight,MoreHorizontal} from 'lucide-react';
import {type Entry} from '../../shared/diary';
import DatePicker from './DatePicker';
export default function RawRecords({entry,busy,onMove,onDelete}:{entry:Entry;busy:boolean;onMove:(date:string,id:string,to:string)=>void;onDelete:(date:string,id:string)=>void}){
 if(!entry.messages.length)return null;
 return <details className="disclosure raw-records"><summary><span>当天原话 <small>{entry.messages.length} 条</small></span><ChevronRight size={16}/></summary>
 {entry.messages.slice().sort((a,b)=>a.at.localeCompare(b.at)).map(m=><article className="message" key={m.id}><div className="raw-meta">
 <DatePicker compact disabled={busy} value={entry.date} label="修改这条原话的日期" onChange={to=>onMove(entry.date,m.id,to)}/><time>{new Date(m.at).toLocaleTimeString('zh-CN',{hour:'2-digit',minute:'2-digit'})}</time>
 <details className="raw-menu"><summary aria-label="原话操作"><MoreHorizontal size={17}/></summary><button disabled={busy} onClick={e=>{e.currentTarget.closest('details')?.removeAttribute('open');onDelete(entry.date,m.id);}}>删除原话</button></details></div><p>{m.text}</p></article>)}
 </details>;
}
