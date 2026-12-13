import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { CalendarDays, ChevronDown, ChevronLeft, ChevronRight, X } from "lucide-react";
import { localDate } from "../../shared/diary";

function fromDate(value: string) {
  return new Date(`${value}T12:00:00`);
}
function moveMonth(value: string, delta: number) {
  const d = fromDate(value),
    day = d.getDate();
  d.setDate(1);
  d.setMonth(d.getMonth() + delta);
  d.setDate(
    Math.min(day, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate())
  );
  return localDate(d);
}
export default function DatePicker({
  value,
  onChange,
  label = "选择记录日期",
  recordedDates,
  triggerText,
  compact = false,
  recordTitle = false,
  disabled = false,
}: {
  value: string;
  label?: string;
  recordedDates?: string[];
  triggerText?: string;
  compact?: boolean;
  recordTitle?: boolean;
  disabled?: boolean;
  onChange: (date: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  return (
    <>
      <button
        type="button"
        ref={trigger}
        className={compact ? "date-picker-trigger message-date" : "date-picker-trigger"}
        disabled={disabled}
        aria-label={label}
        aria-haspopup="dialog"
        aria-expanded={open}
        data-date={value}
        onClick={() => setOpen(true)}
      >
        {!compact && <CalendarDays size={19} />}
        <span>
          {recordTitle && value===localDate() && <span className="record-mobile">今天 · </span>}
          {triggerText ?? (value
            ? `${Number(value.slice(5, 7))}月${Number(value.slice(8))}日`
            : "不设日期")}
        </span>
        {recordTitle && <ChevronDown className="record-mobile" size={15} aria-hidden="true"/>}
        {compact && <ChevronDown size={12} className="raw-date-chevron" aria-hidden="true"/>}
      </button>
      {open && (
        <Calendar
          value={value}
          recordedDates={recordedDates}
          onSelect={date => {
            onChange(date);
            setOpen(false);
          }}
          onDismiss={() => setOpen(false)}
          returnFocus={trigger.current}
        />
      )}
    </>
  );
}
function Calendar({
  value,
  recordedDates,
  onSelect,
  onDismiss,
  returnFocus,
}: {
  value: string;
  recordedDates?: string[];
  onSelect: (date: string) => void;
  onDismiss: () => void;
  returnFocus: HTMLElement | null;
}) {
  const [focused, setFocused] = useState(value || localDate());
  const dialog = useRef<HTMLDialogElement>(null);
  const focusDay = useRef(true);
  const today = localDate(),
    d = fromDate(focused),
    year = d.getFullYear(),
    month = d.getMonth();
  const offset = (new Date(year, month, 1).getDay() + 6) % 7;
  const count = new Date(year, month + 1, 0).getDate();
  useEffect(() => {
    const node = dialog.current!,
      overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    node.showModal();
    return () => {
      node.close();
      document.body.style.overflow = overflow;
      if (returnFocus?.isConnected) returnFocus.focus({ preventScroll: true });
    };
  }, []);
  useEffect(() => {
    if (focusDay.current)
      dialog.current
        ?.querySelector<HTMLButtonElement>(`[data-day="${focused}"]`)
        ?.focus({ preventScroll: true });
  }, [focused]);
  function keyboard(event: KeyboardEvent<HTMLButtonElement>) {
    const next = fromDate(focused);
    const step: Record<string, number> = {
      ArrowLeft: -1,
      ArrowRight: 1,
      ArrowUp: -7,
      ArrowDown: 7,
    };
    let target: string;
    if (event.key in step) {
      next.setDate(next.getDate() + step[event.key]);
      target = localDate(next);
    } else if (event.key === "Home" || event.key === "End") {
      const weekday = (next.getDay() + 6) % 7;
      next.setDate(
        next.getDate() + (event.key === "Home" ? -weekday : 6 - weekday)
      );
      target = localDate(next);
    } else if (event.key === "PageUp" || event.key === "PageDown")
      target = moveMonth(focused, event.key === "PageUp" ? -1 : 1);
    else return;
    event.preventDefault();
    focusDay.current = true;
    setFocused(target);
  }
  return (
    <dialog
      ref={dialog}
      className="date-picker-dialog"
      aria-label="选择记录日期"
      onCancel={e => {
        e.preventDefault();
        onDismiss();
      }}
      onClick={e => {
        if (e.target !== e.currentTarget) return;
        const r = e.currentTarget.getBoundingClientRect();
        if (
          e.clientX < r.left ||
          e.clientX > r.right ||
          e.clientY < r.top ||
          e.clientY > r.bottom
        )
          onDismiss();
      }}
    >
      <div className="date-picker-top">
        <span>选择日期</span>
        <button
          type="button"
          className="icon-button"
          aria-label="关闭日历"
          onClick={onDismiss}
        >
          <X size={19} />
        </button>
      </div>
      <div className="date-picker-month">
        <button
          type="button"
          className="icon-button"
          aria-label="上个月"
          onClick={() => {
            focusDay.current = false;
            setFocused(moveMonth(focused, -1));
          }}
        >
          <ChevronLeft size={20} />
        </button>
        <h2 aria-live="polite">
          {year}年 {month + 1}月
        </h2>
        <button
          type="button"
          className="icon-button"
          aria-label="下个月"
          onClick={() => {
            focusDay.current = false;
            setFocused(moveMonth(focused, 1));
          }}
        >
          <ChevronRight size={20} />
        </button>
      </div>
      <div className="date-picker-week" aria-hidden="true">
        {["一", "二", "三", "四", "五", "六", "日"].map(day => (
          <span key={day}>{day}</span>
        ))}
      </div>
      <div
        className="date-picker-days"
        role="group"
        aria-label={`${year}年${month + 1}月`}
      >
        {Array.from({ length: offset }, (_, i) => (
          <span key={`blank-${i}`} />
        ))}
        {Array.from({ length: count }, (_, i) => {
          const date = localDate(new Date(year, month, i + 1, 12));
          return (
            <button
              type="button"
              key={date}
              data-day={date}
              aria-label={date+(recordedDates ? (recordedDates.includes(date)?"，有原话记录":"，无原话记录") : "")}
              data-recorded={recordedDates?.includes(date) || undefined}
              aria-pressed={date === value}
              aria-current={date === today ? "date" : undefined}
              tabIndex={date === focused ? 0 : -1}
              onFocus={() => {
                if (focused !== date) {
                  focusDay.current = false;
                  setFocused(date);
                }
              }}
              onKeyDown={keyboard}
              onClick={() => onSelect(date)}
            >
              {i + 1}
              {recordedDates?.includes(date)&&<span className="record-dot" aria-hidden="true"/>}
            </button>
          );
        })}
      </div>
      {recordedDates&&<p className="date-picker-legend"><span/>有原话记录</p>}
      <div className="date-picker-footer">
        <button type="button" onClick={() => onSelect(today)}>
          回到今天
        </button>
      </div>
    </dialog>
  );
}
