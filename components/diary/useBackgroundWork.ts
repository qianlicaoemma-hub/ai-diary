import {useEffect,useRef,useState} from 'react';
import {WorkQueue} from '../../lib/work-queue';
export function useBackgroundWork(work:(key:string)=>Promise<void>,failed:(error:unknown)=>void){
 const callbacks=useRef({work,failed});callbacks.current={work,failed};
 const [working,setWorking]=useState<string[]>([]);const queue=useRef<WorkQueue|null>(null);
 function current(){return queue.current??(queue.current=new WorkQueue(key=>callbacks.current.work(key),setWorking,error=>callbacks.current.failed(error)));}
 useEffect(()=>()=>{queue.current?.stop();queue.current=null;},[]);
 return {working,enqueue:(...keys:string[])=>current().enqueue(...keys)};
}
