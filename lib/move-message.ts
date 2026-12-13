import {clearReplies} from '../shared/chat';
import {contentSchema,dateSchema,emptyContent,type DiaryContent,type Entry} from '../shared/diary';
export const contentKeys=Object.keys(emptyContent()) as (keyof DiaryContent)[];
export function manualContent(entry:Entry):Partial<DiaryContent>{
 const kept:Partial<DiaryContent>={};
 for(const key of contentKeys){
  const value=entry[key];
  // Older records have no AI provenance: never erase a possibly hand-edited field.
  const manual=entry.aiSnapshot?JSON.stringify(value)!==JSON.stringify(entry.aiSnapshot[key]):JSON.stringify(value)!==JSON.stringify(emptyContent()[key]);
  if(manual)(kept as any)[key]=value;
 }
 return kept;
}
export function refreshedContent(entry:Entry,generated:DiaryContent):DiaryContent{
 const manual=manualContent(entry),result={...generated,...manual};
 if(manual.events?.length)result.events=[...new Set([...manual.events,...generated.events])];
 if(manual.tasks?.length)result.tasks=[...manual.tasks,...generated.tasks.filter(t=>!manual.tasks!.some(m=>m.id===t.id||m.text===t.text))];
 return contentSchema.parse(result);
}
export const resetEntry=(entry:Entry,messages:Entry['messages']):Entry=>{
  const manual=manualContent(entry),baseline=emptyContent();
  // Keep the prior AI value behind manual overrides (including an explicit []).
  // Other AI fields reset to blank so their previous day summary is not retained.
  if(entry.aiSnapshot)for(const key of contentKeys){if(key in manual)(baseline as any)[key]=entry.aiSnapshot[key];}
  return {...entry,...emptyContent(),...manual,messages:clearReplies(messages),processedMessages:0,aiSnapshot:baseline,version:entry.version+1,updatedAt:new Date().toISOString(),aiState:messages.length?'pending':'ready'};
 };

export function moveMessage(entries:Entry[],from:string,id:string,to:string):Entry[]{
 dateSchema.parse(to);if(from===to)return entries;
 const source=entries.find(e=>e.date===from);if(!source||!source.messages.some(m=>m.id===id))throw new Error('这条原话已更新，请重新打开。');
 const message=source.messages.find(m=>m.id===id)!;
 const target=entries.find(e=>e.date===to)||{...emptyContent(),date:to,version:0,messages:[],updatedAt:'',aiState:'pending' as const,syncState:'synced' as const,aiSnapshot:emptyContent()};
 if(target.messages.some(m=>m.id===id))throw new Error('这条原话已经在目标日期。');
 const nextSource=resetEntry(source,source.messages.filter(m=>m.id!==id));
 const nextTarget=resetEntry(target,[...target.messages,message]);
 return [...entries.filter(e=>e.date!==from&&e.date!==to),nextSource,nextTarget].sort((a,b)=>b.date.localeCompare(a.date));
}
export function undoMove(current:Entry[],before:Entry[],after:Entry[],dates:string[]):Entry[]{
 for(const date of dates){if(JSON.stringify(current.find(e=>e.date===date))!==JSON.stringify(after.find(e=>e.date===date)))throw new Error('这两天有了新修改，为避免覆盖，不能撤销；可以再次点日期移回。');}
 return [...current.filter(e=>!dates.includes(e.date)),...before.filter(e=>dates.includes(e.date)).map(e=>({...e,version:(current.find(n=>n.date===e.date)?.version||0)+1}))].sort((a,b)=>b.date.localeCompare(a.date));
}
