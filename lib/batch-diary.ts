import {dateSchema, emptyContent, type Entry, type DiaryContent, type Message} from '../shared/diary';

export type DaySection = { label: string; text: string; weekday?: number; exact?: string; monthDay?: [number,number]; score: number | null };
export type BatchRow = {id:string;date:string;text:string;score:number|null};
const weekdays = '日一二三四五六';
const heading = /^(?:[-*•]\s*)?(?:(周|星期|礼拜)([一二三四五六日天])|(?:(\d{4})[-/.年])?(\d{1,2})[-/.月](\d{1,2})日?)(?=$|[\s:：、，,。])/;
const iso = (year:number,month:number,day:number) => `${year}-${String(month).padStart(2,'0')}-${String(day).padStart(2,'0')}`;
export function shiftDay(date:string,days:number){const d=new Date(date+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+days);return d.toISOString().slice(0,10);}
export function weekdayOf(date:string){return new Date(date+'T12:00:00Z').getUTCDay();}
export function readScore(text:string):number|null {
 // A separated final number is the shorthand shown in the preview. Do not read
 // salaries, dates, times, quantities or numbers embedded in ordinary prose.
 const match=text.match(/(?:^|[\s，,；;。]|(?:心情|情绪|能量)(?:值|评分)?\s*[:：]?\s*)(10(?:\.0+)?|[0-9](?:\.\d+)?)(?:\s*分)?\s*[。！!]?$/);
 return match ? Number(match[1]) : null;
}
export function splitDays(text:string):DaySection[]{
 const sections:DaySection[]=[];let prefix='';
 for(const line of text.replace(/\r\n?/g,'\n').split('\n')){
  const m=line.trim().match(heading);
  if(m){
   const section:DaySection={label:m[0].replace(/^[-*•]\s*/,''),text:line.trim(),score:null};
   if(m[1])section.weekday=weekdays.indexOf(m[2]==='天'?'日':m[2]);
   else if(m[3])section.exact=iso(Number(m[3]),Number(m[4]),Number(m[5]));
   else section.monthDay=[Number(m[4]),Number(m[5])];
   sections.push(section);
  }else if(sections.length)sections[sections.length-1].text+='\n'+line;
  else prefix+=line+'\n';
 }
 // Never silently discard an introductory paragraph or instructions pasted with it.
 if(prefix.trim())return [];
 for(const section of sections){section.text=section.text.trim();section.score=readScore(section.text);}
 return sections;
}
export function resolveDays(sections:DaySection[],first:string):string[]{
 if(!dateSchema.safeParse(first).success)throw Error('先选第一天的日期。');
 const dates:string[]=[];
 for(const [i,s] of sections.entries()){
  let date=first;
  if(i){
   const previous=dates[i-1];
   if(s.exact)date=s.exact;
   else if(s.monthDay){let year=Number(previous.slice(0,4));date=iso(year,...s.monthDay);if(date<previous)date=iso(year+1,...s.monthDay);}
   else if(s.weekday!==undefined)date=shiftDay(previous,(s.weekday-weekdayOf(previous)+7)%7||7);
  }
  if(!dateSchema.safeParse(date).success)throw Error(`${s.label}不是有效日期，请返回修改原文。`);
  if(i===0&&s.exact&&date!==s.exact)throw Error(`第一天应为 ${s.exact}，请核对日期。`);
  if(i===0&&s.monthDay&&(Number(date.slice(5,7))!==s.monthDay[0]||Number(date.slice(8))!==s.monthDay[1]))throw Error(`第一天应为 ${s.label}，请选择对应日期。`);
  if(s.weekday!==undefined&&weekdayOf(date)!==s.weekday)throw Error(`第一段写的是${s.label}，请选对应的星期。`);
  if(i&&date<=dates[i-1])throw Error('日期没有按顺序排列，请返回检查原文。');
  dates.push(date);
 }
 return dates;
}
export function validateBatch(rows:BatchRow[],maxText=12000){
 if(rows.length<2||rows.length>31)throw Error('一次可以补记 2—31 天。');
 for(const row of rows){
  if(!dateSchema.safeParse(row.date).success)throw Error('请检查每一天的日期。');
  if(!row.text.trim()||row.text.length>maxText)throw Error(`每一天的原话需在 1—${maxText} 字以内。`);
  if(row.score!==null&&(!Number.isFinite(row.score)||row.score<0||row.score>10))throw Error('心情分数需在 0—10 之间，也可以留空。');
 }
 if(new Set(rows.map(r=>r.date)).size!==rows.length)throw Error('有两段选了同一天，请核对日期。');
}
export function importedScore(result:DiaryContent,existing:DiaryContent,messages:Pick<Message,'batchScore'>[]):DiaryContent{
 const last=messages.at(-1);
 if(!last||last.batchScore===undefined)return result;
 // The preview is the explicit user assessment. Missing assessments stay blank,
 // while a previous self assessment remains intact when adding an unscored note.
 if(last.batchScore!==null)return {...result,moodScore:last.batchScore,moodSource:'self'};
 return {...result,moodScore:existing.moodSource==='self'?existing.moodScore:null,moodSource:existing.moodSource==='self'?'self':'unknown'};
}

export function withBatchScore<T extends Entry>(entry:T,score:number|null):T{
 if(score===null&&entry.moodSource==='self')return entry;
 const mood={moodScore:score,moodSource:score===null?'unknown' as const:'self' as const};
 return {...entry,...mood,aiSnapshot:{...(entry.aiSnapshot||emptyContent()),...mood}};
}
