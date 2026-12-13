import {useState,useRef,useEffect} from 'react';
import {ChevronLeft,ChevronRight,BookOpen,X} from 'lucide-react';
import {localDate,type Entry,type DiaryContent} from '../../shared/diary';
import EntryCard from './EntryCard';
import RawRecords from './RawRecords';
function dayLabel(date:string){return new Date(date+'T12:00:00').toLocaleDateString('zh-CN',{month:'long',day:'numeric',weekday:'long'});}
function color(score:number|null){return score===null?'#dce0e8':score<=3?'#9daed4':score<=6?'#c8c6b8':'#91b8a5';}
type HistorySave = (
  entry: Entry,
  content: DiaryContent,
  version: number
) => Promise<boolean>;
export default function History({
  entries,
  open,
  busy,
  onSave,
  onMove,
  onDelete,
}: {
  entries: Entry[];
  open: (date: string) => void;
  busy: boolean;
  onSave: HistorySave;
  onMove: (source:Entry,id:string,target:string)=>Promise<void>;
  onDelete: (source:Entry,id:string)=>Promise<void>;
}) {
  const [month, setMonth] = useState(localDate().slice(0, 7)),
    [search, setSearch] = useState(""),
    [selectedDate, setSelectedDate] = useState<string | null>(null);
  const opener = useRef<HTMLElement | null>(null);
  const monthEntries = entries.filter(e => e.date.startsWith(month));
  const filtered = monthEntries.filter(e =>
    [e.mainEvent, e.gains, e.mood, ...e.events, ...e.messages.map(m => m.text)]
      .join(" ")
      .toLowerCase()
      .includes(search.toLowerCase())
  );
  const [year, mon] = month.split("-").map(Number),
    count = new Date(year, mon, 0).getDate(),
    offset = (new Date(year, mon - 1, 1).getDay() + 6) % 7;
  const scores = monthEntries
    .filter(e => e.moodScore !== null)
    .sort((a, b) => a.date.localeCompare(b.date));
  const average = scores.length
    ? (scores.reduce((s, e) => s + e.moodScore!, 0) / scores.length).toFixed(1)
    : "—";
  function shift(by: number) {
    setMonth(localDate(new Date(year, mon - 1 + by, 1)).slice(0, 7));
  }
  return (
    <section className="history-page">
      <div className="page-heading">
        <div>
          <h1>回看</h1>
        </div>
      </div>
      <div className="history-grid">
        <div className="calendar-panel">
          <div className="calendar-title">
            <button
              className="icon-button"
              aria-label="上个月"
              onClick={() => shift(-1)}
            >
              <ChevronLeft size={18} />
            </button>
            <h2>
              {year} 年 {mon} 月
            </h2>
            <button
              className="icon-button"
              aria-label="下个月"
              onClick={() => shift(1)}
            >
              <ChevronRight size={18} />
            </button>
          </div>
          <div className="calendar-grid">
            {["一", "二", "三", "四", "五", "六", "日"].map(x => (
              <span className="weekday" key={x}>
                {x}
              </span>
            ))}
            {Array.from({ length: offset }, (_, i) => (
              <span key={`pad${i}`} />
            ))}
            {Array.from({ length: count }, (_, i) => {
              const date = `${month}-${String(i + 1).padStart(2, "0")}`,
                entry = monthEntries.find(e => e.date === date);
              return (
                <button
                  key={date}
                  className={date === localDate() ? "today" : ""}
                  style={{
                    background: entry ? color(entry.moodScore) : undefined,
                  }}
                  aria-label={`${date}${entry ? ` 情绪值 ${entry.moodScore ?? "未评分"}` : " 暂无记录"}`}
                  onClick={e => {
                    opener.current = e.currentTarget;
                    setSelectedDate(date);
                  }}
                >
                  {i + 1}
                  {entry && <i />}
                </button>
              );
            })}
          </div>
          <div className="calendar-legend">
            <span>低落</span>
            <i style={{ background: color(2) }} />
            <i style={{ background: color(5) }} />
            <i style={{ background: color(9) }} />
            <span>愉快</span>
            <small>空白表示未记录</small>
          </div>
        </div>
        <div className="mood-panel">
          <div className="mood-stats">
            <div>
              <b>{monthEntries.length}</b>
              <span>天有记录</span>
            </div>
            <div>
              <b>{average}</b>
              <span>平均情绪值</span>
            </div>
          </div>
          <h3>这个月的情绪起伏</h3>
          <svg
            className="mood-chart"
            viewBox="0 0 360 130"
            role="img"
            aria-label={`${month}的情绪趋势，仅显示已评分日期`}
          >
            {[0, 5, 10].map(n => (
              <g key={n}>
                <line
                  x1="25"
                  x2="350"
                  y1={110 - n * 9}
                  y2={110 - n * 9}
                  stroke="#e7e8ef"
                />
                <text x="0" y={114 - n * 9}>
                  {n}
                </text>
              </g>
            ))}
            {scores.map((e, i) => {
              const x =
                  25 + ((Number(e.date.slice(-2)) - 1) / (count - 1)) * 325,
                y = 110 - e.moodScore! * 9,
                prev = scores[i - 1];
              return (
                <g key={e.date}>
                  {prev &&
                    Number(e.date.slice(-2)) - Number(prev.date.slice(-2)) ===
                      1 && (
                      <line
                        x1={
                          25 +
                          ((Number(prev.date.slice(-2)) - 1) / (count - 1)) *
                            325
                        }
                        y1={110 - prev.moodScore! * 9}
                        x2={x}
                        y2={y}
                        stroke="#829c8c"
                        strokeWidth="2"
                      />
                    )}
                  <circle cx={x} cy={y} r="4" fill={color(e.moodScore)}>
                    <title>
                      {e.date}：{e.moodScore}
                    </title>
                  </circle>
                </g>
              );
            })}
            <text x="25" y="129">
              1 日
            </text>
            <text x="320" y="129">
              {count} 日
            </text>
          </svg>
          {!scores.length && <p className="muted">暂无情绪记录</p>}
        </div>
      </div>
      <label className="search-field">
        
        <input
          type="search"
          aria-label="搜索本月记录"
          placeholder="搜索本月记录"
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
      </label>
      <div className="history-list">
        {filtered.map(entry => (
          <button
            className="history-row"
            key={entry.date}
            onClick={e => {
              opener.current = e.currentTarget;
              setSelectedDate(entry.date);
            }}
          >
            <div className="history-date">
              <b>{Number(entry.date.slice(-2))}</b>
              <span>
                {new Date(`${entry.date}T12:00:00`).toLocaleDateString(
                  "zh-CN",
                  { weekday: "short" }
                )}
              </span>
            </div>
            <div>
              <h3>{entry.mainEvent || "未整理"}</h3>
              <p>{entry.events[0] || entry.messages[0]?.text || entry.gains}</p>
            </div>
            <span
              className="score-pill"
              style={{ background: color(entry.moodScore) }}
            >
              {entry.moodScore ?? "—"}
            </span>
            <ChevronRight size={17} />
          </button>
        ))}
      </div>
      {!filtered.length && (
        <div className="empty-panel">
          <BookOpen size={28} />
          <p>{search ? "这个月没有找到匹配的记录。" : "这个月还没有记录。"}</p>
        </div>
      )}
      {selectedDate && (
        <HistoryDetail
          returnFocus={opener.current}
          busy={busy}
          onSave={onSave}
          onDelete={async(source,id)=>{await onDelete(source,id);setSelectedDate(null);}}
          onMove={async(source,id,target)=>{await onMove(source,id,target);if(source.date!==target)setSelectedDate(null);}}
          date={selectedDate}
          entry={entries.find(entry => entry.date === selectedDate)}
          onDismiss={() => setSelectedDate(null)}
          onWrite={() => open(selectedDate)}
        />
      )}
    </section>
  );
}

function HistoryDetail({
  date,
  entry,
  onDismiss,
  onWrite,
  returnFocus,
  busy,
  onSave,
  onMove,
  onDelete,
}: {
  busy: boolean;
  onSave: HistorySave;
  onMove: (source:Entry,id:string,target:string)=>Promise<void>;
  onDelete: (source:Entry,id:string)=>Promise<void>;
  returnFocus: HTMLElement | null;
  date: string;
  entry?: Entry;
  onDismiss: () => void;
  onWrite: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const node = dialog.current!;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    node.showModal();
    return () => {
      node.close();
      document.body.style.overflow = previousOverflow;
      if (returnFocus?.isConnected) returnFocus.focus({ preventScroll: true });
    };
  }, []);
  return (
    <dialog
      ref={dialog}
      className="history-detail"
      aria-labelledby="history-detail-title"
      onCancel={e => {
        e.preventDefault();
        if (!busy) onDismiss();
      }}
      onClick={e => {
        if (e.target !== e.currentTarget) return;
        const rect = e.currentTarget.getBoundingClientRect();
        if (
          e.clientX < rect.left ||
          e.clientX > rect.right ||
          e.clientY < rect.top ||
          e.clientY > rect.bottom
        )
          if (!busy) onDismiss();
      }}
    >
      <header className="detail-header">
        <div>
          <p>{date.slice(0, 4)} 年</p>
          <h2 id="history-detail-title">{dayLabel(date)}</h2>
        </div>
        <button
          className="icon-button"
          aria-label="关闭日记详情"
          disabled={busy}
          onClick={onDismiss}
        >
          <X size={20} />
        </button>
      </header>
      <div className="detail-content">
        {entry ? (
          <>
            <EntryCard
              key={date}
              entry={entry}
              busy={busy}
              onSave={(content, version) => onSave(entry, content, version)}
            />
            <RawRecords entry={entry} busy={busy} onMove={(date,id,to)=>void onMove(entry,id,to)} onDelete={(date,id)=>void onDelete(entry,id)}/>

          </>
        ) : (
          <div className="empty-panel">
            <BookOpen size={28} />
            <h3>这一天还没有记录</h3>
          </div>
        )}
      </div>
      <footer className="detail-footer">
        <button className="text-button" disabled={busy} onClick={onWrite}>
          {entry ? "补充记录" : "记下这一天"}
        </button>
      </footer>
    </dialog>
  );
}
