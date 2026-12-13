import { useAutosave, AutosaveStatus } from "./useAutosave";
import { useRef, useState } from "react";
import { Check, CalendarDays } from "lucide-react";
import TaskSchedule from "./TaskSchedule";
import {
  localDate,
  taskSchema,
  type DiaryContent,
  type Entry,
  type Task,
} from "../../shared/diary";

export default function TaskRow({
  task,
  source,
  busy,
  onSave,
  onOpen,
}: {
  task: Task;
  source: Entry;
  busy: boolean;
  onSave: (content: DiaryContent, version: number) => Promise<void>;
  onOpen: () => void;
}) {
  const [draft, setDraft] = useState<Task | null>(null);
  const baseline = useRef(source);
  const [saving, setSaving] = useState(false),
    [error, setError] = useState("");
  const inFlight = useRef(false);
  const locked = busy || saving;
  const overdue = !task.done && !!task.dueDate && task.dueDate < localDate();
  const auto = useAutosave({
    active: !!draft,
    value: draft || task,
    normalize: value => {
      const parsed = taskSchema.safeParse(value);
      if (!parsed.success)
        throw new Error("请填写待办内容，日期和时间可以不填。");
      return parsed.data;
    },
    onSave: (next, version) =>
      onSave(
        {
          ...baseline.current,
          tasks: baseline.current.tasks.map(t => (t.id === task.id ? next : t)),
        },
        version
      ),
    onFinish: () => setDraft(null),
  });
  function edit() {
    if (locked) return;
    baseline.current = source;
    auto.reset(task, source.version);
    setDraft({ ...task });
    setError("");
  }
  async function persist(next: Task, snapshot: Entry) {
    if (locked || inFlight.current) return;
    setSaving(true);
    inFlight.current = true;
    setError("");
    try {
      await onSave(
        {
          ...snapshot,
          tasks: snapshot.tasks.map(t => (t.id === task.id ? next : t)),
        },
        snapshot.version
      );
      setDraft(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "修改尚未保存，请重试。");
    } finally {
      setSaving(false);
      inFlight.current = false;
    }
  }
  return (
    <div
      className={`task-row ${task.done ? "done" : ""} ${draft ? "is-editing" : ""}`}
    >
      <button
        className="task-check"
        aria-label={`${task.done ? "标记未完成" : "完成"}：${task.text}`}
        aria-pressed={task.done}
        disabled={locked || !!draft}
        onClick={() => void persist({ ...task, done: !task.done }, source)}
      >
        {task.done && <Check size={15} />}
      </button>
      <div>
        {draft ? (
          <form
            className="task-row-editor"
            aria-label="修改待办"
            ref={auto.root}
            onBlur={auto.onBlur}
            onCompositionStart={auto.onCompositionStart}
            onCompositionEnd={auto.onCompositionEnd}
            onSubmit={e => {
              e.preventDefault();
              void auto.finish();
            }}
          >
            <input
              autoFocus
              aria-label="待办内容"
              required
              maxLength={500}
              value={draft.text}
              disabled={locked}
              onChange={e => setDraft({ ...draft, text: e.target.value })}
            />
            <TaskSchedule value={draft} onChange={setDraft} disabled={locked} />
            <AutosaveStatus
              status={auto.status}
              error={auto.error}
              retry={() => void auto.flush()}
            />
          </form>
        ) : (
          <button
            className="task-row-value"
            aria-label={`修改待办：${task.text}`}
            disabled={locked}
            onClick={edit}
          >
            <p>{task.text}</p>
            {task.dueDate && <span className={overdue ? "overdue" : ""}>
              {task.dueDate
                ? `${task.dueDate}${task.dueTime ? ` ${task.dueTime}` : ""}${overdue ? " · 已过计划日期" : ""}`
                : "不设时间"}
            </span>}
          </button>
        )}
        {error && (
          <p className="inline-warning" role="alert">
            {error}
          </p>
        )}
      </div>
      {!draft && (
        <button className="icon-button task-source" aria-label={`查看 ${source.date} 的日记`} title="查看来源日记" disabled={locked} onClick={onOpen}>
          <CalendarDays size={17}/>
        </button>
      )}
    </div>
  );
}
