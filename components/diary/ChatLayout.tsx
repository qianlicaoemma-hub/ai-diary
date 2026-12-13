import {useLayoutEffect,useRef,type ReactNode} from 'react';
import {BookOpen,X} from 'lucide-react';

export function ChatLayout({children,composer,readingPanel}:{children:ReactNode;composer:ReactNode;readingPanel?:ReactNode}) {
  const frame=useRef<HTMLDivElement>(null);
  const list=useRef<HTMLDivElement>(null);
  const content=useRef<HTMLDivElement>(null);
  const follow=useRef(true);
  const reading = !!readingPanel;
  const savedPosition = useRef({top: 0, follow: true});
  const isReading = useRef(false);
  useLayoutEffect(() => {
    const scroll = list.current!;
    if (isReading.current && !reading) {
      scroll.scrollTop = savedPosition.current.top;
      follow.current = savedPosition.current.follow;
    }
    isReading.current = reading;
  }, [reading]);
  useLayoutEffect(()=>{
    const shell=frame.current!.closest<HTMLElement>('.app-shell')!;
    const viewport=window.visualViewport;
    let restingHeight = 0;
    let width = viewport?.width;
    function resize(){
      if(!viewport||viewport.scale!==1)return;
      shell.style.setProperty('--chat-height',viewport.height+'px');
      shell.style.setProperty('--chat-top',viewport.offsetTop+'px');
      // Safari can shrink innerHeight alongside the keyboard. Compare with
      // the unobstructed viewport at the same orientation and zoom level.
      if (width !== viewport.width) {
        restingHeight = 0;
        width = viewport.width;
      }
      restingHeight = Math.max(restingHeight, viewport.height, window.innerHeight);
      shell.toggleAttribute('data-keyboard', restingHeight - viewport.height > 120);
    }
    resize();
    viewport?.addEventListener('resize',resize);
    viewport?.addEventListener('scroll',resize);
    const scroll=list.current!;
    function align(){if (!isReading.current && follow.current) {
      scroll.scrollTop = scroll.scrollHeight;
      savedPosition.current = {top: scroll.scrollTop, follow: true};
    }}
    align();
    const observer=new ResizeObserver(align);
    observer.observe(content.current!);
    observer.observe(scroll);
    return ()=>{
      observer.disconnect();
      viewport?.removeEventListener('resize',resize);
      viewport?.removeEventListener('scroll',resize);
      shell.style.removeProperty('--chat-height');
      shell.style.removeProperty('--chat-top');
      shell.removeAttribute('data-keyboard');
    };
  },[]);
  return <div className="chat-frame" ref={frame}>
    <div className="chat-scroll" hidden={reading} ref={list} aria-label="聊天内容" role="region" tabIndex={0}
      onScroll={e=>{if (reading) return; const el=e.currentTarget;follow.current=el.scrollHeight-el.clientHeight-el.scrollTop<48; savedPosition.current={top:el.scrollTop,follow:follow.current};}}>
      <div ref={content}>{children}</div>
    </div>
    {reading && <section className="day-reading" aria-label="当天日记">{readingPanel}</section>}
    <div className="chat-dock" hidden={reading} onSubmitCapture={()=>{
      follow.current = true;
      requestAnimationFrame(()=>{const el=list.current;if(el)el.scrollTop=el.scrollHeight;});
    }}>{composer}</div>
  </div>;
}

export function DayNotes({children}:{children:ReactNode}){
  const dialog=useRef<HTMLDialogElement>(null);
  return <>
    <button className="icon-button" aria-label="查看当天整理和原话" title="当天整理和原话" onClick={()=>dialog.current?.showModal()}><BookOpen size={19}/></button>
    <dialog className="day-notes" ref={dialog} aria-label="当天记录">
      <header><strong>当天记录</strong><button className="icon-button" aria-label="关闭当天记录" onClick={()=>dialog.current?.close()}><X size={20}/></button></header>
      <div className="write-grid">{children}</div>
    </dialog>
  </>;
}
