import {z} from 'zod';
import {contentSchema,dateSchema,type Entry} from '../shared/diary';
export const STORAGE_KEY='daily-notes-public:v1';
const entrySchema=contentSchema.extend({date:dateSchema,aiSnapshot:contentSchema.optional(),processedMessages:z.number().int().nonnegative().optional(),version:z.number().int().nonnegative(),messages:z.array(z.object({id:z.string(),text:z.string().max(12000),at:z.string(),chat:z.boolean().optional(),reply:z.string().max(300).optional(),batchScore:z.number().min(0).max(10).nullable().optional()})),updatedAt:z.string(),aiState:z.enum(['pending','ready','failed']),syncState:z.enum(['pending','synced','failed']),aiError:z.string().optional()});
const schema=z.object({format:z.literal(1),revision:z.number().int().nonnegative(),entries:z.array(entrySchema),drafts:z.record(z.string()),consent:z.boolean()});
export type SavedState=z.infer<typeof schema>;
export const blankState=():SavedState=>({format:1,revision:0,entries:[],drafts:{},consent:false});
export function readStore(storage:Pick<Storage,'getItem'>=localStorage):SavedState {
 const raw=storage.getItem(STORAGE_KEY);if(raw===null)return blankState();
 const parsed=schema.safeParse(JSON.parse(raw));if(!parsed.success)throw new Error('浏览器中的记录无法读取。请先导出备份，不要清空浏览器数据。');return parsed.data;
}
export function writeStore(next:SavedState,storage:Pick<Storage,'getItem'|'setItem'>=localStorage):SavedState {
 const current=readStore(storage);if(current.revision!==next.revision)throw new Error('另一标签页已更新记录，请重新打开本页后再修改。');
 const saved=schema.parse({...next,revision:next.revision+1});
 try{storage.setItem(STORAGE_KEY,JSON.stringify(saved));}catch{throw new Error('浏览器未能保存，可能空间不足或存储被禁用。请导出备份后重试。');}
 return saved;
}
export function upsertEntry(state:SavedState,entry:Entry):SavedState{return {...state,entries:[...state.entries.filter(e=>e.date!==entry.date),entry].sort((a,b)=>b.date.localeCompare(a.date))};}
