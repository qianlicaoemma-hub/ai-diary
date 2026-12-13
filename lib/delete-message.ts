import {type Entry} from '../shared/diary';
import {resetEntry} from './move-message';
export function deleteMessage(entry:Entry,id:string):Entry{
 if(!entry.messages.some(m=>m.id===id))return entry;
 return resetEntry(entry,entry.messages.filter(m=>m.id!==id));
}
