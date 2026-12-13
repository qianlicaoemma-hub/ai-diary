// Coalesce repeated work for a date; mutations never await this queue.
export class WorkQueue {
 private pending=new Set<string>();private active:string|null=null;private stopped=false;
 constructor(private work:(key:string)=>Promise<void>,private changed:(keys:string[])=>void,private failed:(error:unknown)=>void){}
 enqueue(...keys:string[]){if(this.stopped)return;for(const key of keys)this.pending.add(key);this.emit();void this.pump();}
 stop(){this.stopped=true;this.pending.clear();}
 private emit(){if(!this.stopped)this.changed([...new Set([...(this.active?[this.active]:[]),...this.pending])]);}
 private async pump(){if(this.active||this.stopped)return;const key=this.pending.values().next().value;if(!key)return;this.pending.delete(key);this.active=key;this.emit();try{await this.work(key);}catch(error){if(!this.stopped)this.failed(error);}finally{this.active=null;this.emit();void this.pump();}}
}
