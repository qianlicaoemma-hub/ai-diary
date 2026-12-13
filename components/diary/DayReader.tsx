import {useEffect, useRef, useState, useSyncExternalStore} from 'react';
import {ArrowLeft} from 'lucide-react';

const narrow = () => window.matchMedia('(max-width: 800px)');
function subscribe(listener: () => void) {
  const media = narrow();
  media.addEventListener('change', listener);
  return () => media.removeEventListener('change', listener);
}

export function useDayReader(key: string, onRecordPage: boolean) {
  const mobile = useSyncExternalStore(subscribe, () => narrow().matches, () => false);
  const [openKey, setOpenKey] = useState<string | null>(null);
  const [unread, setUnread] = useState(new Set<string>());
  const finish = useRef<(() => Promise<boolean>) | null>(null);
  const reading = mobile && onRecordPage && openKey === key;
  const visibleDay = useRef<string | null>(null);
  visibleDay.current = reading ? key : null;
  function markUpdated(day: string) {
    if (visibleDay.current !== day) setUnread(old => new Set(old).add(day));
  }
  useEffect(() => { if (!onRecordPage || !mobile) setOpenKey(null); }, [mobile, onRecordPage]);
  function open() {
    setUnread(old => { const next = new Set(old); next.delete(key); return next; });
    setOpenKey(key);
  }
  async function close() {
    if (!finish.current || await finish.current()) setOpenKey(null);
  }
  return {mobile, reading, open, close, finish, markUpdated, updated: unread.has(key)};
}

export function ReaderBack({date, onClick}: {date:string; onClick:()=>void}) {
  return <button className="reader-back" onClick={onClick}>
    <ArrowLeft size={17} aria-hidden="true"/> 返回对话
    <time dateTime={date}>{Number(date.slice(5,7))}月{Number(date.slice(8))}日</time>
  </button>;
}
