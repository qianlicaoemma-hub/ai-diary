import { useEffect, useRef, useState } from "react";
import { Clock3, X } from "lucide-react";
const two = (n: number) => String(n).padStart(2, "0");
export default function TimePicker({
  value,
  onChange,
  disabled = false,
}: {
  value: string | null;
  onChange: (value: string | null) => void;
  disabled?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  return (
    <>
      <button
        ref={trigger}
        type="button"
        className="date-picker-trigger"
        aria-label="选择完成时间"
        aria-haspopup="dialog"
        aria-expanded={open}
        disabled={disabled}
        onClick={() => setOpen(true)}
      >
        <Clock3 size={19} />
        <span>{value || "不设时间"}</span>
      </button>
      {open && (
        <TimeDialog
          value={value}
          returnFocus={trigger.current}
          onDismiss={() => setOpen(false)}
          onSelect={time => {
            onChange(time);
            setOpen(false);
          }}
        />
      )}
    </>
  );
}
function TimeDialog({
  value,
  returnFocus,
  onDismiss,
  onSelect,
}: {
  value: string | null;
  returnFocus: HTMLElement | null;
  onDismiss: () => void;
  onSelect: (time: string | null) => void;
}) {
  const [hour, setHour] = useState(value ? Number(value.slice(0, 2)) : 9);
  const minute = value ? Number(value.slice(3)) : 0;
  const [part, setPart] = useState<"hour" | "minute">("hour");
  const [cursor, setCursor] = useState(hour);
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const node = dialog.current!,
      overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    node.showModal();
    return () => {
      node.close();
      document.body.style.overflow = overflow;
      returnFocus?.isConnected && returnFocus.focus({ preventScroll: true });
    };
  }, []);
  useEffect(() => {
    const button = dialog.current?.querySelector<HTMLButtonElement>(
      `[data-time="${cursor}"]`
    );
    button?.focus({ preventScroll: true });
    button?.scrollIntoView({ block: "nearest" });
  }, [cursor, part]);
  function switchPart(next: "hour" | "minute") {
    setPart(next);
    setCursor(next === "hour" ? hour : minute);
  }
  return (
    <dialog
      ref={dialog}
      className="date-picker-dialog time-picker-dialog"
      aria-label="选择完成时间"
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
        <span>选择时间 · 24 小时制</span>
        <button
          type="button"
          className="icon-button"
          aria-label="关闭时间选择"
          onClick={onDismiss}
        >
          <X size={19} />
        </button>
      </div>
      <div className="time-picker-display">
        <button
          type="button"
          aria-label="选择小时"
          aria-pressed={part === "hour"}
          onClick={() => switchPart("hour")}
        >
          {two(hour)}
        </button>
        <span>:</span>
        <button
          type="button"
          aria-label="选择分钟"
          aria-pressed={part === "minute"}
          onClick={() => switchPart("minute")}
        >
          {two(minute)}
        </button>
      </div>
      <p className="time-picker-caption" aria-live="polite">
        {part === "hour" ? "小时" : "分钟"}
      </p>
      <div
        className="time-picker-grid"
        role="group"
        aria-label={part === "hour" ? "小时" : "分钟"}
      >
        {Array.from({ length: part === "hour" ? 24 : 60 }, (_, n) => (
          <button
            key={`${part}-${n}`}
            type="button"
            data-time={n}
            tabIndex={cursor === n ? 0 : -1}
            aria-label={`${two(n)}${part === "hour" ? "时" : "分"}`}
            aria-pressed={n === (part === "hour" ? hour : minute)}
            onKeyDown={e => {
              const delta: Record<string, number> = {
                ArrowLeft: -1,
                ArrowRight: 1,
                ArrowUp: -6,
                ArrowDown: 6,
              };
              if (e.key in delta) {
                e.preventDefault();
                setCursor(
                  Math.max(
                    0,
                    Math.min((part === "hour" ? 24 : 60) - 1, n + delta[e.key])
                  )
                );
              }
            }}
            onClick={() => {
              if (part === "hour") {
                setHour(n);
                switchPart("minute");
              } else onSelect(`${two(hour)}:${two(n)}`);
            }}
          >
            {two(n)}
          </button>
        ))}
      </div>
      <div className="date-picker-footer">
        <button type="button" onClick={() => onSelect(null)}>
          不设时间
        </button>
      </div>
    </dialog>
  );
}
