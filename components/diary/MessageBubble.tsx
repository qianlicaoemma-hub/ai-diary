import {useEffect, useRef, useState} from 'react';
import {X} from 'lucide-react';
import DatePicker from './DatePicker';

export type MessageActions = {
  busy: boolean;
  onMove: (id: string, date: string) => void;
  onDelete: (id: string) => void;
};

export default function MessageBubble({id, text, date, actions}: {
  id: string; text: string; date: string; actions?: MessageActions;
}) {
  const [open, setOpen] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (!open) return;
    const node = dialog.current!;
    node.showModal();
    return () => node.close();
  }, [open]);
  if (!actions) return <div className="chat-user" aria-label="你说"><p>{text}</p></div>;
  return <>
    <button type="button" className="chat-user bubble-button" aria-haspopup="dialog"
      onClick={() => setOpen(true)}>{text}</button>
    {open && <dialog ref={dialog} className="bubble-actions" aria-label="原话操作"
      onCancel={() => setOpen(false)} onClick={e => {if (e.target === dialog.current) setOpen(false);}}>
      <div>
        <header><strong>原话操作</strong><button className="icon-button" aria-label="关闭" onClick={() => setOpen(false)}><X size={18}/></button></header>
        <DatePicker value={date} triggerText="修改日期" label="修改这条原话的日期" disabled={actions.busy}
          onChange={target => {setOpen(false); if (target !== date) actions.onMove(id, target);}}/>
        <button className="text-button" disabled={actions.busy} onClick={() => {setOpen(false);actions.onDelete(id);}}>删除原话</button>
      </div>
    </dialog>}
  </>;
}
