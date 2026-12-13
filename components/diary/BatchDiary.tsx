"use client";
import {useEffect,useRef,useState} from 'react';
import {Check,X} from 'lucide-react';
import DatePicker from './DatePicker';
import {splitDays,resolveDays,validateBatch,readScore,type BatchRow} from '../../lib/batch-diary';
import {localDate} from '../../shared/diary';

type Props={text:string;existingDates:string[];aiReady:boolean;publicMode?:boolean;consent?:boolean;remaining?:number;onClose:()=>void;onSave:(rows:BatchRow[],organize:boolean,progress:(id:string)=>void)=>Promise<void>};
export default function BatchDiary({text,existingDates,aiReady,publicMode=false,consent=false,remaining=5,onClose,onSave}:Props){
 const [sections]=useState(()=>splitDays(text));
 const [first,setFirst]=useState(sections[0]?.exact||'');
 const [ids]=useState(()=>sections.map(()=>crypto.randomUUID()));
 const [edits,setEdits]=useState<Record<number,Partial<BatchRow>>>({});
 const [completed,setCompleted]=useState<string[]>([]),[busy,setBusy]=useState(false),[started,setStarted]=useState(false),[error,setError]=useState('');
 const [organize,setOrganize]=useState(aiReady&&(!publicMode||consent));
 const ref=useRef<HTMLDialogElement>(null),saving=useRef(false);
 useEffect(()=>{const node=ref.current!,previous=document.activeElement as HTMLElement,overflow=document.body.style.overflow;node.showModal();document.body.style.overflow='hidden';return()=>{node.close();document.body.style.overflow=overflow;previous?.focus();};},[]);
 let dates:string[]=[],dateError='';try{dates=resolveDays(sections,first);}catch(e){dateError=(e as Error).message;}
 const rows=sections.map((s,i)=>({id:ids[i],text:s.text,score:s.score,date:dates[i]||'',...edits[i]}));
 const locked=busy||started;
 function edit(i:number,value:Partial<BatchRow>){setError('');setEdits(all=>({...all,[i]:{...all[i],...value}}));}
 async function save(){
  if(saving.current)return;
  try{if(dateError)throw Error(dateError);validateBatch(rows,publicMode?2000:12000);}catch(e){setError((e as Error).message);return;}
  saving.current=true;setBusy(true);setStarted(true);setError('');
  try{await onSave(rows.filter(r=>!completed.includes(r.id)),organize,id=>setCompleted(all=>all.includes(id)?all:[...all,id]));onClose();}
  catch(e){setError((e as Error).message);}
  finally{saving.current=false;setBusy(false);}
 }
 return <dialog ref={ref} className="batch-dialog" aria-labelledby="batch-title" onCancel={e=>{e.preventDefault();if(!busy)onClose();}}>
  <header><div><h2 id="batch-title">一起补记 {sections.length} 天</h2><p>核对日期，原话会分别存到每一天。</p></div><button type="button" className="icon-button" aria-label="返回输入" disabled={busy} onClick={onClose}><X size={20}/></button></header>
  <div className="batch-scroll">
   <div className="batch-start"><span>第一天 · {sections[0]?.label}</span><DatePicker value={first} onChange={value=>{setFirst(value);setEdits(all=>Object.fromEntries(Object.entries(all).map(([k,v])=>[k,{text:v.text??sections[Number(k)].text,score:v.score===undefined?sections[Number(k)].score:v.score}])));setError('');}} label="选择第一天日期" disabled={locked}/></div>
   {!first?<p className="batch-hint">选一次日期，后面的星期会顺着排。</p>:dateError?<p role="alert" className="batch-error">{dateError}</p>:null}
   <div className="batch-list">{rows.map((row,i)=><section key={row.id} className="batch-day">
    <div className="batch-day-heading"><div>{row.date?<><DatePicker compact value={row.date} onChange={date=>edit(i,{date})} label={`修改第${i+1}天日期`} disabled={locked}/><span>{new Date(row.date+'T12:00:00').toLocaleDateString('zh-CN',{weekday:'short'})}</span></>:<strong>{sections[i].label}</strong>}{completed.includes(row.id)?<span className="batch-saved"><Check size={14}/>已保存</span>:existingDates.includes(row.date)?<span>追加到已有记录</span>:null}</div>
     <label className="batch-score">心情<input aria-label={`第${i+1}天心情分数`} type="number" min="0" max="10" step="0.5" placeholder="—" value={row.score??''} disabled={locked} onChange={e=>edit(i,{score:e.target.value===''?null:Number(e.target.value)})}/></label>
    </div>
    <textarea aria-label={`第${i+1}天原话`} rows={Math.min(5,Math.max(2,Math.ceil(row.text.length/35)))} value={row.text} disabled={locked} onChange={e=>edit(i,{text:e.target.value,score:readScore(e.target.value)})}/>
    {row.date>localDate()&&<p className="batch-hint">这是未来的日期，请核对。</p>}
   </section>)}</div>
  </div>
  <footer>
   {aiReady&&publicMode&&<label className="batch-ai"><input type="checkbox" checked={organize} disabled={locked} onChange={e=>setOrganize(e.target.checked)}/>{publicMode?'将这些天的原话交给 DeepSeek 整理':'保存后自动整理'}</label>}
   {publicMode&&organize&&<p className="batch-hint">每一天计 1 次 AI 体验，今天最多整理 {remaining} 天，其余原话照常保存。</p>}
   {error&&<p className="batch-error" role="alert">{completed.length?`已保存 ${completed.length}/${rows.length} 天。`:''}{error}</p>}
   <button type="button" className="primary batch-save" disabled={busy||!first||!!dateError} onClick={()=>void save()}>{busy?`正在保存 ${completed.length}/${rows.length} 天…`:started?'继续保存未完成的记录':`保存这 ${rows.length} 天`}</button>
  </footer>
 </dialog>;
}
