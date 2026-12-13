'use client';
import {useDayReader, ReaderBack} from './DayReader';
import {ChatLayout,DayNotes} from './ChatLayout';
import ChatComposer from './ChatComposer';
import DiaryConversation from './DiaryConversation';
import {chatContext,userFacts,wantsChatReply,attachReply} from '../../shared/chat';
import BatchDiary from './BatchDiary';
import {splitDays,validateBatch,withBatchScore,type BatchRow} from '../../lib/batch-diary';
import {useBackgroundWork} from "./useBackgroundWork";
import {useEffect,useRef,useState,type ReactNode} from 'react';
import {Feather,CalendarDays,ListTodo,Plus,ArrowUp,MoreHorizontal,X,ChevronRight,Download,Trash2,BookOpen,Check,RefreshCw} from 'lucide-react';
import {contentSchema,emptyContent,localDate,type Entry,type DiaryContent} from '../../shared/diary';
import {blankState,readStore,writeStore,upsertEntry,STORAGE_KEY,type SavedState} from '../../lib/browser-store';
import {sampleEntries} from '../../lib/samples';
import EntryCard from './EntryCard';
import {moveMessage,undoMove,refreshedContent} from '../../lib/move-message';
import History from './History';
import RawRecords from './RawRecords';
import {deleteMessage} from '../../lib/delete-message';
import DatePicker from './DatePicker';
import NewTask from './NewTask';
import TaskRow from './TaskRow';
function Logo(){return <span className="brand"><span className="brand-mark"><Feather size={21}/></span><span>日常</span></span>;}
function Modal({title,onClose,children}:{title:string;onClose:()=>void;children:ReactNode}){
 const ref=useRef<HTMLDialogElement>(null);useEffect(()=>{const previous=document.activeElement as HTMLElement;const el=ref.current!;el.showModal();const overflow=document.body.style.overflow;document.body.style.overflow='hidden';return()=>{el.close();document.body.style.overflow=overflow;previous?.focus();};},[]);
 return <dialog ref={ref} className="public-dialog" aria-label={title} onCancel={e=>{e.preventDefault();onClose();}}><header><h2>{title}</h2><button className="icon-button" aria-label="关闭" onClick={onClose}><X size={20}/></button></header>{children}</dialog>;
}
export default function DiaryApp(){
 const [own,setOwn]=useState<SavedState>(blankState),ownRef=useRef(own);
 const [loaded,setLoaded]=useState(false),[example,setExample]=useState(false),[samples,setSamples]=useState<Entry[]>([]);
 const samplesRef=useRef(samples);samplesRef.current=samples;
 const [view,setView]=useState<'write'|'history'|'tasks'>('write'),[date,setDate]=useState('');
 const [drafts,setDrafts]=useState<Record<string,string>>({}),[sampleDraft,setSampleDraft]=useState('');
 const [busy,setBusy]=useState(false),[notice,setNotice]=useState(''),[storageError,setStorageError]=useState('');
 const [about,setAbout]=useState(false),[clear,setClear]=useState(false),[consent,setConsent]=useState(false);
 const [batch,setBatch]=useState<{text:string;sourceDate:string;mode:boolean}|null>(null);
 const [undo,setUndo]=useState<{from:string;to:string;id:string;mode:boolean}|null>(null);
 const [newTask,setNewTask]=useState<{id:string;date:string}|null>(null);
 const [ai,setAI]=useState<{ready:boolean;remaining?:number}|null>(null);
 const {working,enqueue}=useBackgroundWork(async key=>{
  const [kind,target]=key.split('|'),mode=kind==='demo',source=currentEntry(target,mode);
  if(!source?.messages.length||!ownRef.current.consent||!ai?.ready||!navigator.onLine)return;
  if(source.aiState==='ready'&&source.mainEvent.trim())return;
  await organize(source,mode);
 },error=>setNotice((error as Error).message||'原话已保存，整理待重试。'));
 function queueDate(target:string,mode=example){enqueue((mode?'demo':'own')+'|'+target);}
 const [online,setOnline]=useState(true);const rawFile=useRef<HTMLInputElement>(null);
 useEffect(()=>{setDate(localDate());setSamples(sampleEntries());try{const s=readStore();ownRef.current=s;setOwn(s);setDrafts(s.drafts);}catch(e){setStorageError((e as Error).message);}setLoaded(true);
 const on=()=>setOnline(navigator.onLine);on();window.addEventListener('online',on);window.addEventListener('offline',on);
 const sync=(e:StorageEvent)=>{if(e.key!==STORAGE_KEY)return;try{const s=readStore();ownRef.current=s;setOwn(s);setDrafts(s.drafts);setNotice('已更新为另一标签页保存的记录。');}catch(e){setStorageError((e as Error).message);}};
 window.addEventListener('storage',sync);void fetch('/api/status',{cache:'no-store'}).then(r=>r.json()).then(value=>setAI(value as {ready:boolean;remaining?:number})).catch(()=>setAI({ready:false}));
 return()=>{window.removeEventListener('storage',sync);window.removeEventListener('online',on);window.removeEventListener('offline',on);};},[]);
 useEffect(()=>{if(!notice||busy)return;const t=setTimeout(()=>{setNotice('');setUndo(null);},undo?8000:4000);return()=>clearTimeout(t);},[notice,busy,undo]);
 useEffect(()=>{if(loaded&&online&&ai?.ready&&ownRef.current.consent)for(const e of ownRef.current.entries)if(e.aiState==='pending')queueDate(e.date,false);},[loaded,online,ai?.ready]);
 const entries=example?samples:own.entries,entry=entries.find(e=>e.date===date),draft=example?sampleDraft:(drafts[date]||'');
 const reader = useDayReader((example?'demo:':'own:') + date, view === 'write');
  const batchCount=splitDays(draft).length;
 const tasks=entries.flatMap(e=>e.tasks.map(t=>({...t,sourceDate:e.date}))),pending=tasks.filter(t=>!t.done).length;
 function commit(next:SavedState){try{const saved=writeStore(next);ownRef.current=saved;setOwn(saved);setStorageError('');return saved;}catch(e){setStorageError((e as Error).message);throw e;}}
 function changeDraft(text:string){if(example){setSampleDraft(text);return;}const next={...drafts,[date]:text};setDrafts(next);try{commit({...ownRef.current,drafts:next});}catch{/* The visible draft remains available for export. */}}
 function currentEntry(target:string,mode=example){return (mode?samplesRef.current:ownRef.current.entries).find(e=>e.date===target);}
 function put(value:Entry,mode=example){if(mode){const next=[...samplesRef.current.filter(e=>e.date!==value.date),value].sort((a,b)=>b.date.localeCompare(a.date));samplesRef.current=next;setSamples(next);}else commit(upsertEntry(ownRef.current,value));}
 function fresh(target:string):Entry{return {...emptyContent(),date:target,version:0,messages:[],updatedAt:new Date().toISOString(),aiState:'pending',syncState:'synced',processedMessages:0,aiSnapshot:emptyContent()};}
 async function save(content:DiaryContent,source:Entry,mode=example){const now=currentEntry(source.date,mode);if(!now||now.version!==source.version)throw new Error('这一天已更新，请关闭编辑后重新打开。');put({...now,...content,version:now.version+1,updatedAt:new Date().toISOString()},mode);if(now.aiState!=='ready')queueDate(now.date,mode);}
 async function organize(source:Entry,mode:boolean){
  const pending=source.messages.slice(source.processedMessages||0);
  const response=await fetch('/api/organize',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({date:source.date,existing:contentSchema.parse(source),pendingMessages:userFacts(pending),conversation:chatContext(source.messages,pending),wantsReply:wantsChatReply(pending)})});
  const result:any=await response.json();if(!response.ok)throw new Error(result.error||'整理暂时未完成，原话已保存。');
  const now=currentEntry(source.date,mode);if(!now||now.version!==source.version)return;
  put({...now,messages:attachReply(now.messages,result.reply),...(now.aiSnapshot?refreshedContent(now,result.content):result.content),aiSnapshot:result.content,version:now.version+1,aiState:'ready',aiError:undefined,processedMessages:source.messages.length,updatedAt:new Date().toISOString()},mode);
  reader.markUpdated((mode ? 'demo:' : 'own:') + source.date);
  setAI({ready:true,remaining:result.remaining});
 }
 async function send(approved=false,onlyRaw=false){
  if(!draft.trim()||busy)return;
  if(batchCount>1){setBatch({text:draft,sourceDate:date,mode:example});return;}
  if(draft.trim().length>2000){setNotice("单天原话最多 2000 字，多天内容请在每段开头写周几或日期。");return;}
  if(!onlyRaw&&ai?.ready&&!ownRef.current.consent&&!approved){setConsent(true);return;}
  const target=date,mode=example,text=draft.trim();let saved:Entry|undefined;
  setBusy(true);try{
   const previous=currentEntry(target,mode)||fresh(target);
   saved={...previous,version:previous.version+1,messages:[...previous.messages,{id:crypto.randomUUID(),text,at:new Date().toISOString(),chat:!onlyRaw}],updatedAt:new Date().toISOString(),aiState:'pending',aiError:undefined};put(saved,mode);
   if(mode)setSampleDraft('');else{const next={...ownRef.current.drafts};delete next[target];commit({...ownRef.current,drafts:next});setDrafts(next);}
   if(ai?.ready&&!onlyRaw&&online){queueDate(target,mode);setNotice(mode?'示例已保存':'原话已保存');}
   else setNotice('原话已保存在浏览器中，可以直接填写各个区块。');
  }catch(e){setNotice((e as Error).message);if(saved){const now=currentEntry(target,mode);if(now?.version===saved.version)try{put({...now,aiState:'failed',aiError:(e as Error).message},mode);}catch{}}}finally{setBusy(false);}
 }
 async function saveBatch(rows:BatchRow[],organize:boolean,progress:(id:string)=>void){
  if(!batch||busy)throw Error('请稍后重试。');
  validateBatch(rows,2000);setBusy(true);
  try{
   const mode=batch.mode;let all=structuredClone(mode?samplesRef.current:ownRef.current.entries);
   const available=organize&&online&&ai?.ready?Math.max(0,ai.remaining??5):0,queued:string[]=[];
   for(const row of rows){
    const before=all.find(e=>e.date===row.date)||fresh(row.date);
    if(before.messages.some(m=>m.id===row.id||m.text===row.text.trim()))continue;
    if(before.messages.reduce((n,m)=>n+m.text.length,0)+row.text.length>60000)throw Error(`${row.date} 的原话较长，请分次整理。`);
    const canOrganize=queued.length<available;
    const next:Entry={...withBatchScore(before,row.score),version:before.version+1,messages:[...before.messages,{id:row.id,text:row.text.trim(),batchScore:row.score,at:new Date().toISOString()}],updatedAt:new Date().toISOString(),aiState:canOrganize?'pending':'failed',aiError:canOrganize?undefined:'原话已保存，可稍后整理。'};
    all=[...all.filter(e=>e.date!==row.date),next];if(canOrganize)queued.push(row.date);
   }
   all.sort((a,b)=>b.date.localeCompare(a.date));
   if(mode){if(organize&&!ownRef.current.consent)commit({...ownRef.current,consent:true});samplesRef.current=all;setSamples(all);setSampleDraft('');}
   else{
    const nextDrafts={...ownRef.current.drafts};if(nextDrafts[batch.sourceDate]===batch.text)delete nextDrafts[batch.sourceDate];
    const saved=commit({...ownRef.current,entries:all,drafts:nextDrafts,consent:ownRef.current.consent||organize});setDrafts(saved.drafts);
   }
   for(const row of rows)progress(row.id);
   for(const target of queued)queueDate(target,mode);
   setDate(rows.at(-1)!.date);setNotice('这些天的原话已保存');
  }finally{setBusy(false);}
 }
 async function retry(){if(!entry||busy)return;if(!ownRef.current.consent){setConsent(true);return;}queueDate(entry.date);}
 function replaceEntries(all:Entry[],mode:boolean){if(mode){samplesRef.current=all;setSamples(all);}else commit({...ownRef.current,entries:all});}
 async function moveRaw(source:Entry,id:string,target:string,mode=example,reversing=false){
  if(busy||source.date===target)return;
  const before=structuredClone(mode?samplesRef.current:ownRef.current.entries);
  if(before.find(e=>e.date===source.date)?.version!==source.version){setNotice('这一天已更新，请重新打开后再改日期。');return;}
  setBusy(true);setUndo(null);
  try{
   replaceEntries(moveMessage(before,source.date,id,target),mode);
   queueDate(source.date,mode);queueDate(target,mode);
   if(!reversing)setUndo({from:target,to:source.date,id,mode});
   setNotice(reversing?'日期已恢复':`已改到 ${Number(target.slice(5,7))}月${Number(target.slice(8))}日`);
  }catch(e){setNotice((e as Error).message);}finally{setBusy(false);}
 }
 function undoRaw(){if(!undo||busy)return;const source=currentEntry(undo.from,undo.mode);if(source)void moveRaw(source,undo.id,undo.to,undo.mode,true);}
 async function deleteRaw(source:Entry,id:string,mode=example){
  if(busy)return;const now=currentEntry(source.date,mode);if(!now||now.version!==source.version){setNotice('记录已更新，请重新打开。');return;}
  setBusy(true);setUndo(null);
  try{
   const next=deleteMessage(now,id);put(next,mode);queueDate(source.date,mode);
   setNotice('原话已删除');
  }catch(e){setNotice((e as Error).message);}finally{setBusy(false);}
 }
 function download(){const payload={...ownRef.current,drafts};let json:string;try{json=JSON.stringify(storageError?{...payload,recoveryOriginal:localStorage.getItem(STORAGE_KEY)}:payload,null,2);}catch{json=JSON.stringify(payload,null,2);}const url=URL.createObjectURL(new Blob([json],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download=`日常备份-${localDate()}.json`;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
 function toggleExample(){setUndo(null);setExample(!example);setNewTask(null);setDate(!example?(samples[0]?.date||localDate()):localDate());setView('write');}
 const nav=<nav className="main-nav" aria-label="主导航">{([['write',Feather,'记录'],['history',CalendarDays,'回看'],['tasks',ListTodo,'待办']] as const).map(([id,Icon,label])=><button key={id} aria-label={label} onClick={()=>{setView(id);setNewTask(null);}} className={view===id?'active':''} aria-current={view===id?'page':undefined}><Icon size={20}/><span>{label}</span>{id==='tasks'&&pending>0&&<small>{pending}</small>}</button>)}</nav>;
 if(!loaded)return <div className="lock-screen"><Logo/><p className="muted">正在打开日常…</p></div>;
  const dayContent = entry ? <>
    <EntryCard reading={reader.reading} beforeLeave={reader.reading ? reader.finish : undefined} key={date+(example?'sample':'own')} entry={entry} busy={busy} onSave={async(content,version)=>{await save(content,{...entry,version});return true;}}/>{(entry.aiState!=='ready'||(!entry.mainEvent.trim()&&entry.events.some(event=>event.trim())))&&entry.messages.length>0&&!working.includes((example?'demo':'own')+'|'+date)&&<div className="organize-note"><span>{entry.aiState==='failed'?'原话已保留，整理尚未完成。':entry.aiState==='ready'?'还没提炼出重点，可以补全。':'原话已保存，尚未整理。'}</span><button className="text-button" disabled={busy||!online||!ai?.ready||working.includes((example?'demo':'own')+'|'+date)} onClick={()=>void retry()}><RefreshCw size={13}/>{entry.aiState==='ready'?'补全重点':'整理原话'}</button></div>}
  </> : <p className="muted">这一天还没有日记。</p>;
 return <div className={view==="write"?"app-shell chat-shell":"app-shell"}>
  <aside className="sidebar"><Logo/>{nav}<button className="icon-button" aria-label="关于与数据管理" onClick={()=>setAbout(true)}><MoreHorizontal size={22}/></button></aside>
  <main className="workspace">
   {working.length>0&&!(view==='write'&&working.length===1&&working.includes((example?'demo':'own')+'|'+date))&&<p className="background-work" role="status"><span className="spinner"/>正在整理，可继续记录</p>}
   <header className="topbar"><div className="mobile-brand"><Logo/></div><span className="connection"><i/>{example?'Demo · 虚构示例':'仅存于此浏览器'}</span><button className="icon-button mobile-more" aria-label="关于与数据管理" onClick={()=>setAbout(true)}><MoreHorizontal size={22}/></button></header>
   {storageError&&<div className="public-error" role="alert">{storageError}<button className="text-button" onClick={download}>导出备份</button></div>}
   {!online&&<p className="public-error">当前离线，可以记录和编辑；AI 整理需联网。</p>}
   <div className={`demo-strip ${example?'is-demo':''}`}><span>{example?'产品经理的 5 天':''}</span><button className="text-button" disabled={busy} onClick={toggleExample}>{example?'回到我的记录':'看看 Demo'}<ChevronRight size={14}/></button></div>
   {view==='write'&&<>
    <section className="page-heading"><div><h1>{date===localDate()?'今天':new Date(date+'T12:00:00').toLocaleDateString('zh-CN',{month:'long',day:'numeric'})}</h1></div><div className="chat-day-actions">{!reader.mobile && entry && <DayNotes key={date}><details className="disclosure daily-page"><summary><span><small>当天整理</small><strong>{entry.mainEvent||'今天的记录'}</strong></span><span className="entry-save-note">{!example&&<><Check size={13}/>已保存</>}<ChevronRight size={16}/></span></summary>{dayContent}</details>
     <RawRecords entry={entry} busy={busy} onMove={(from,id,to)=>void moveRaw(entry,id,to)} onDelete={(date,id)=>void deleteRaw(entry,id)}/>
</DayNotes>}
{reader.reading ? <ReaderBack date={date} onClick={() => void reader.close()}/> : <><DatePicker recordTitle recordedDates={entries.filter(e=>e.messages.length>0).map(e=>e.date)} value={date} onChange={v=>{if(v)setDate(v);}} label="选择记录日期"/>
  {reader.mobile && <button className="reader-toggle" onClick={reader.open} aria-label={reader.updated ? '日记，已更新' : '日记'}>日记{reader.updated && <i aria-hidden="true"/>}</button>}
</>}
{example&&<button className="record-mobile text-button" onClick={toggleExample} disabled={busy} aria-label="退出虚构 Demo，回到我的记录">退出 Demo</button>}<button className="record-mobile icon-button" aria-label="关于与数据管理" onClick={()=>setAbout(true)}><MoreHorizontal size={21}/></button></div></section>
    <ChatLayout readingPanel={reader.reading ? dayContent : undefined} key={date+(example?'demo':'own')} composer={<ChatComposer value={draft} onChange={changeDraft} onSend={()=>void send()} sending={busy} batch={batchCount>1} status={batchCount>1?`识别到 ${batchCount} 天 · 发送后核对日期`:ai?.ready?'':ai===null?'正在连接…':'可先记录，AI 暂不可用'}/>}>
<DiaryConversation actions={reader.mobile && entry ? {busy, onMove: (id, to) => void moveRaw(entry,id,to), onDelete: id => void deleteRaw(entry,id)} : undefined} date={date} entry={entry} onRetry={online&&ai?.ready?()=>void retry():undefined} pending={working.includes((example?'demo':'own')+'|'+date)&&!!entry?.messages.at(-1)?.chat&&!entry.messages.at(-1)?.reply&&entry.aiState!=='ready'}/>

{!example&&!entry?.messages.length&&<button className="record-mobile text-button empty-demo" disabled={busy} onClick={toggleExample}>看看 Demo</button>}
</ChatLayout>
   </>}
   {view==='history'&&<History entries={entries} busy={busy} onMove={moveRaw} onDelete={deleteRaw} onSave={async(source,content,version)=>{await save(content,{...source,version});return true;}} open={d=>{setDate(d);setView('write');}}/>}
   {view==='tasks'&&<section className="tasks-page"><div className="page-heading"><div><h1>待办</h1></div><button className="secondary" disabled={busy} onClick={()=>setNewTask({id:crypto.randomUUID(),date:localDate()})}><Plus size={16}/>添加待办</button></div>
    {newTask&&<NewTask key={newTask.id} id={newTask.id} disabled={busy} onFinish={()=>setNewTask(null)} onSave={async task=>{const source=currentEntry(newTask.date)||fresh(newTask.date);put({...source,tasks:[...source.tasks.filter(t=>t.id!==task.id),task],version:source.version+1,updatedAt:new Date().toISOString()});}}/>}
    {!tasks.length&&!newTask&&<div className="empty-panel"><ListTodo size={28}/><p>暂无待办</p></div>}
    {[false,true].filter(done=>tasks.some(t=>t.done===done)).map(done=>{const Group=done?'details':'section',Heading=done?'summary':'h2';return <Group className="task-group" key={String(done)}><Heading>{done?'已完成':'待完成'}<span>{tasks.filter(t=>t.done===done).length}</span>{done&&<ChevronRight className="task-group-chevron" size={16} aria-hidden="true"/>}</Heading>{tasks.filter(t=>t.done===done&&t.id!==newTask?.id).sort((a,b)=>(a.dueDate||'9999').localeCompare(b.dueDate||'9999')||(a.dueTime||'23:59').localeCompare(b.dueTime||'23:59')).map(task=><TaskRow key={task.id} task={task} source={entries.find(e=>e.date===task.sourceDate)!} busy={busy} onSave={async(content,version)=>{await save(content,{...entries.find(e=>e.date===task.sourceDate)!,version});}} onOpen={()=>{setDate(task.sourceDate);setView('write');}}/>)}</Group>;})}
   </section>}
  </main><div className="mobile-nav">{nav}</div>
  {notice&&<div className="toast" role="status">{notice}{undo&&<button disabled={busy} onClick={undoRaw}>撤销</button>}<button aria-label="关闭提示" onClick={()=>{setNotice('');setUndo(null);}}><X size={16}/></button></div>}
  {batch&&<BatchDiary text={batch.text} existingDates={(batch.mode?samples:own.entries).map(e=>e.date)} aiReady={!!ai?.ready} publicMode consent={own.consent} remaining={ai?.remaining??5} onClose={()=>setBatch(null)} onSave={saveBatch}/>}
  {about&&<Modal title="关于日常" onClose={()=>setAbout(false)}><p className="about-intro">几句话，留住一天。</p><p>把发生的事、重要收获、心情和待办放在一起。需要修改时，直接点击内容。</p><section><h3>记录保存在你自己的浏览器</h3><p>刷新、关闭后再打开，记录仍会保留。不同浏览器或设备不会同步；无痕模式、清除浏览器数据或系统回收存储，可能让记录丢失。建议定期导出备份。</p></section><section><h3>关于 AI 整理</h3><p>点击整理后，所选日期的原话、最近对话和已有整理内容会发送给 DeepSeek。本站服务器不保存日记正文，只保留用于限制调用次数的匿名计数。AI 可能理解有误，结果可以直接修改。</p><p>AI 对话与整理每天共可体验 5 次，不是只能写 5 篇日记。一次发送的聊天回复与整理合计 1 次；单独重试整理也计 1 次，请求失败也可能占用次数；北京时间每天 0 点重置。查看示例、保存原话和手动编辑不限次数。全站每天最多 100 次；共享网络另有限额。{ai?.remaining!==undefined?`本浏览器今天剩余 ${ai.remaining} 次。`:''}</p></section><section><h3>示例与自己的记录分开</h3><p>示例是一位虚构的大厂产品经理改进知识库搜索的 5 个工作日，不对应真实公司、同事或业务数据。示例中的编辑仅用于体验，不会覆盖你自己的记录。</p></section><div className="data-actions"><button className="secondary" onClick={download}><Download size={15}/>导出记录</button><button className="secondary" onClick={()=>rawFile.current?.click()}>恢复备份</button><button className="text-button danger" onClick={()=>setClear(true)}><Trash2 size={14}/>清空我的记录</button></div><input hidden ref={rawFile} type="file" accept="application/json,.json" onChange={async e=>{const file=e.target.files?.[0];if(!file)return;try{if(file.size>5_000_000)throw new Error('备份文件过大。');const raw=await file.text();const restored=readStore({getItem:()=>raw});if(ownRef.current.entries.length||Object.values(drafts).some(Boolean))throw new Error('为避免覆盖，请先导出现有记录并清空，再恢复备份。');const result=commit({...restored,revision:ownRef.current.revision,consent:ownRef.current.consent});setDrafts(result.drafts);setNotice('备份已恢复。');}catch(err){setNotice((err as Error).message);}e.target.value='';}}/></Modal>}
  {clear&&<Modal title="清空此浏览器的记录？" onClose={()=>setClear(false)}><p>这会删除自己的日记和草稿，无法撤销。可以先导出一份备份。</p><div className="data-actions"><button className="secondary" onClick={download}>先导出备份</button><button className="primary" onClick={()=>{try{commit({...blankState(),revision:ownRef.current.revision});setDrafts({});setClear(false);setNotice('已清空此浏览器的记录。');}catch(e){setNotice((e as Error).message);}}}>确认清空</button></div></Modal>}
  {consent&&<Modal title="开始聊聊这一天？" onClose={()=>setConsent(false)}><p>这一天的原话、最近对话和已有整理内容会发送给 DeepSeek。整理结果保存在你的浏览器，本站服务器不保存日记正文。</p><p className="muted">AI 可能理解有误，你可以直接点击结果修改。AI 对话与整理每天共可体验 5 次；查看示例、保存原话和手动编辑不受限制。</p><div className="data-actions"><button className="secondary" onClick={()=>{setConsent(false);if(draft.trim())void send(false,true);}}>仅保存原话</button><button className="primary" onClick={()=>{try{commit({...ownRef.current,consent:true});setConsent(false);if(draft.trim())void send(true);else void retry();}catch(e){setNotice((e as Error).message);}}}>同意并发送</button></div></Modal>}
 </div>;
}
