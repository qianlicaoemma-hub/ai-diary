import { useEffect, useRef, useState } from "react";

// One serialized writer per editor. Typing may continue while a request is in flight.
export function useAutosave<T>({
  active,
  value,
  normalize,
  onSave,
  onFinish,
}: {
  active: boolean;
  value: T;
  normalize: (value: T) => T;
  onSave: (value: T, version: number) => Promise<void>;
  onFinish: () => void;
}) {
  const root = useRef<HTMLFormElement>(null);
  const latest = useRef({ active, value, normalize, onSave, onFinish });
  latest.current = { active, value, normalize, onSave, onFinish };
  const saved = useRef(""),
    version = useRef(0),
    composing = useRef(false);
  const pending = useRef<Promise<boolean> | null>(null),
    mounted = useRef(true);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const [status, setStatus] = useState(""),
    [error, setError] = useState("");
  function reset(initial: T, initialVersion: number) {
    saved.current = JSON.stringify(latest.current.normalize(initial));
    version.current = initialVersion;
    setStatus("");
    setError("");
  }
  function dirty() {
    try {
      return (
        JSON.stringify(latest.current.normalize(latest.current.value)) !==
        saved.current
      );
    } catch {
      return true;
    }
  }
  async function flush(): Promise<boolean> {
    clearTimeout(timer.current);
    if (pending.current) return pending.current;
    if (composing.current) return false;
    if (!dirty()) return true;
    const operation = (async () => {
      try {
        while (dirty()) {
          if (composing.current) return false;
          const next = latest.current.normalize(latest.current.value),
            signature = JSON.stringify(next);
          if (mounted.current) {
            setStatus("正在保存…");
            setError("");
          }
          await latest.current.onSave(next, version.current);
          saved.current = signature;
          version.current++;
        }
        if (mounted.current) setStatus("已保存");
        return true;
      } catch (e) {
        if (mounted.current) {
          setStatus("");
          setError(e instanceof Error ? e.message : "尚未保存，请重试。");
        }
        return false;
      }
    })();
    pending.current = operation;
    try {
      return await operation;
    } finally {
      pending.current = null;
    }
  }
  async function finish() {
    if (!latest.current.active) return true;
    const ok = await flush();
    if (ok && mounted.current) latest.current.onFinish();
    return ok;
  }
  function schedule() {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => void flush(), 800);
  }
  useEffect(() => {
    if (active) {
      if (dirty()) {
        setStatus(pending.current ? "正在保存…" : "等待保存…");
        setError("");
      }
      schedule();
    }
    return () => clearTimeout(timer.current);
  }, [active, value]);
  useEffect(() => {
    mounted.current = true;
    const click = (event: MouseEvent) => {
      if (
        !latest.current.active ||
        root.current?.contains(event.target as Node)
      )
        return;
      const element = event.target as Element;
      const target = (element.closest(
        "button, a, summary, input, textarea, select, label"
      ) || element) as HTMLElement;
      event.preventDefault();
      event.stopImmediatePropagation();
      void finish().then(ok => {
        if (ok)
          setTimeout(() => {
            if (target.isConnected && typeof target.click === "function")
              target.click();
          }, 0);
      });
    };
    const key = (event: KeyboardEvent) => {
      if (!latest.current.active || event.key !== "Escape" || event.isComposing)
        return;
      // Let an inner calendar close first, keeping the editor open.
      if (
        (event.target as HTMLElement)
          ?.closest("dialog")
          ?.classList.contains("date-picker-dialog")
      )
        return;
      event.preventDefault();
      event.stopImmediatePropagation();
      void finish();
    };
    const leave = (event: BeforeUnloadEvent) => {
      if (latest.current.active && (dirty() || pending.current)) {
        event.preventDefault();
        event.returnValue = "";
      }
    };
    document.addEventListener("click", click, true);
    document.addEventListener("keydown", key, true);
    window.addEventListener("beforeunload", leave);
    return () => {
      mounted.current = false;
      clearTimeout(timer.current);
      document.removeEventListener("click", click, true);
      document.removeEventListener("keydown", key, true);
      window.removeEventListener("beforeunload", leave);
    };
  }, []);
  return {
    root,
    reset,
    flush,
    finish,
    status,
    error,
    onBlur: () =>
      setTimeout(() => {
        // A modal calendar temporarily owns focus; keep the task editor mounted.
        if (
          latest.current.active &&
          !composing.current &&
          !root.current?.contains(document.activeElement) &&
          !root.current?.querySelector("dialog[open]")
        )
          void flush().then(ok=>{
            if(ok && mounted.current && latest.current.active && !root.current?.contains(document.activeElement) && !root.current?.querySelector("dialog[open]"))
              latest.current.onFinish();
          });
      }, 0),
    onCompositionStart: () => {
      composing.current = true;
      clearTimeout(timer.current);
    },
    onCompositionEnd: () => {
      composing.current = false;
      schedule();
    },
  };
}
export function AutosaveStatus({
  status,
  error,
  retry,
}: {
  status: string;
  error: string;
  retry: () => void;
}) {
  return error ? (
    <div className="autosave-status has-error" role="alert">
      {error}
      <button type="button" className="text-button" onClick={retry}>
        重试
      </button>
    </div>
  ) : status ? (
    <span className="autosave-status" role="status">
      {status}
    </span>
  ) : null;
}
