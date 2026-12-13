import { useAutosave, AutosaveStatus } from "./useAutosave";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Check, X, Plus } from "lucide-react";
import {
  emptyContent,
  contentSchema,
  type DiaryContent,
  type Entry,
} from "../../shared/diary";

type Field = "mainEvent" | "events" | "gains" | "mood" | "tasks";
type ScoreEdit = { content: DiaryContent; version: number };

export default function EntryCard({
  entry,
  busy,
  onSave = async () => false,
  readOnly = false,
  reading = false,
  beforeLeave,
}: {
  entry?: Entry;
  busy: boolean;
  readOnly?: boolean;
  reading?: boolean;
  beforeLeave?: { current: (() => Promise<boolean>) | null };
  onSave?: (content: DiaryContent, version: number) => Promise<boolean>;
}) {
  const [active, setActive] = useState<Field | "score" | null>(null);
  const [form, setForm] = useState<DiaryContent>(entry || emptyContent());
  const [taskFocus, setTaskFocus] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const savingRef = useRef(false);
  const scoreEdit = useRef<ScoreEdit | null>(null);
  useEffect(() => {
    if (!active && !saving) setForm(entry || emptyContent());
  }, [entry, active, saving]);
  const auto = useAutosave({
    active: !!active && active !== "score",
    value: form,
    normalize: value => {
      const result = contentSchema.safeParse({
        ...value,
        events: value.events.map(v => v.trim()).filter(Boolean),
        tasks: value.tasks.filter(
          t => t.text.trim() || entry?.tasks.some(old => old.id === t.id)
        ),
      });
      if (!result.success)
        throw new Error("请补全待办内容，日期和时间可以不填。");
      return result.data;
    },
    onSave: async (content, baseline) => {
      if (!(await onSave(content, baseline)))
        throw new Error("修改尚未保存，请重试。");
    },
    onFinish: () => setActive(null),
  });
  useEffect(() => {
    if (beforeLeave) beforeLeave.current = auto.finish;
    return () => { if (beforeLeave) beforeLeave.current = null; };
  });
  const locked = busy || saving;
  const displayedScore =
    active === "score" ? form.moodScore : (entry?.moodScore ?? null);
  const displayedSource =
    active === "score" ? form.moodSource : entry?.moodSource;

  function cancel() {
    if (savingRef.current) return;
    scoreEdit.current = null;
    setActive(null);
    setError("");
    setForm(entry || emptyContent());
  }
  function begin(field: Field, taskId?: string, addTask = false) {
    if (!entry || readOnly || locked || active) return;
    auto.reset(entry, entry.version);
    if (field === "tasks" && (addTask || !entry.tasks.length)) {
      const task = {
        id: crypto.randomUUID(),
        text: "",
        done: false,
        dueDate: null,
      };
      setForm({ ...entry, tasks: [...entry.tasks, task] });
      setTaskFocus(task.id);
    } else {
      setForm(entry);
      setTaskFocus(taskId || entry.tasks[0]?.id || null);
    }
    setActive(field);
    setError("");
  }
  async function persist(content: DiaryContent, baseline: number) {
    if (savingRef.current || busy || readOnly) return;
    savingRef.current = true;
    setSaving(true);
    setError("");
    try {
      if (await onSave(content, baseline)) {
        scoreEdit.current = null;
        setActive(null);
      } else setError("修改尚未保存，请重试。");
    } catch (error) {
      setError(
        error instanceof Error ? error.message : "修改尚未保存，请重试。"
      );
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  }
  function previewScore(value: number) {
    if (!entry || readOnly || locked || (active && active !== "score"))
      return null;
    const baseline = scoreEdit.current || {
      content: entry,
      version: entry.version,
    };
    const next = {
      content: {
        ...baseline.content,
        moodScore: value,
        moodSource: "self" as const,
      },
      version: baseline.version,
    };
    scoreEdit.current = next;
    setForm(next.content);
    setActive("score");
    setError("");
    return next;
  }
  function commitScore(value?: number) {
    if (savingRef.current || busy) return;
    const edit = value === undefined ? scoreEdit.current : previewScore(value);
    if (!edit) return;
    if (
      edit.version === entry?.version &&
      edit.content.moodScore === entry.moodScore &&
      entry.moodSource === "self"
    ) {
      cancel();
      return;
    }
    void persist(edit.content, edit.version);
  }
  function valueButton(
    field: Field,
    label: string,
    children: ReactNode,
    taskId?: string
  ) {
    return readOnly || !entry ? (
      children
    ) : (
      <button
        type="button"
        className="inline-value"
        aria-label={`修改${label}`}
        disabled={locked}
        onClick={() => begin(field, taskId)}
      >
        {children}
      </button>
    );
  }
  function editor(field: Field) {
    const labels: Record<Field, string> = {
      mainEvent: "最重要的一件事",
      events: "发生了什么（一行一件）",
      gains: "重要收获",
      mood: "心情",
      tasks: "待办事项",
    };
    return (
      <form
        className="inline-editor"
        aria-label={`修改${labels[field]}`}
        ref={auto.root}
        onBlur={auto.onBlur}
        onCompositionStart={auto.onCompositionStart}
        onCompositionEnd={auto.onCompositionEnd}
        onSubmit={e => {
          e.preventDefault();
          void auto.finish();
        }}
        onKeyDown={e => {
          if (
            e.key === "Enter" &&
            (e.metaKey || e.ctrlKey) &&
            !e.nativeEvent.isComposing
          ) {
            e.preventDefault();
            void auto.finish();
          }
        }}
      >
        {field === "mainEvent" || field === "mood" ? (
          <input
            autoFocus
            aria-label={labels[field]}
            maxLength={500}
            value={form[field]}
            disabled={locked}
            onChange={e => setForm({ ...form, [field]: e.target.value })}
          />
        ) : field === "events" || field === "gains" ? (
          <textarea
            autoFocus
            aria-label={labels[field]}
            rows={3}
            maxLength={field === "gains" ? 6000 : 60000}
            value={field === "events" ? form.events.join("\n") : form.gains}
            disabled={locked}
            onChange={e =>
              setForm({
                ...form,
                [field]:
                  field === "events"
                    ? e.target.value.split("\n")
                    : e.target.value,
              })
            }
          />
        ) : (
          <>
            {form.tasks.map((task, i) => (
              <div className="task-edit" key={task.id}>
                <input
                  autoFocus={task.id === taskFocus}
                  aria-label={`待办 ${i + 1}`}
                  value={task.text}
                  maxLength={500}
                  required
                  disabled={locked}
                  onChange={e =>
                    setForm({
                      ...form,
                      tasks: form.tasks.map(t =>
                        t.id === task.id ? { ...t, text: e.target.value } : t
                      ),
                    })
                  }
                />
                <input
                  aria-label={`待办 ${i + 1} 日期`}
                  type="date"
                  value={task.dueDate || ""}
                  disabled={locked}
                  onChange={e =>
                    setForm({
                      ...form,
                      tasks: form.tasks.map(t =>
                        t.id === task.id
                          ? {
                              ...t,
                              dueDate: e.target.value || null,
                              dueTime: e.target.value ? t.dueTime : null,
                            }
                          : t
                      ),
                    })
                  }
                />
                <button
                  type="button"
                  className="icon-button"
                  aria-label={`移除待办 ${i + 1}`}
                  disabled={locked}
                  onClick={() =>
                    setForm({
                      ...form,
                      tasks: form.tasks.filter(t => t.id !== task.id),
                    })
                  }
                >
                  <X size={15} />
                </button>
              </div>
            ))}
            <button
              type="button"
              className="text-button add-task"
              autoFocus={!form.tasks.length}
              disabled={locked || form.tasks.length >= 100}
              onClick={() => {
                const task = {
                  id: crypto.randomUUID(),
                  text: "",
                  done: false,
                  dueDate: null,
                };
                setTaskFocus(task.id);
                setForm({ ...form, tasks: [...form.tasks, task] });
              }}
            >
              <Plus size={14} />
              添加待办
            </button>
          </>
        )}
        <AutosaveStatus
          status={auto.status}
          error={auto.error}
          retry={() => void auto.flush()}
        />
      </form>
    );
  }
  const [adding, setAdding] = useState(false);
  const showEmpty = !reading || adding;
  const hasMissing = !entry?.mainEvent || !entry.events.length || !entry.gains ||
    !entry.mood || entry.moodScore == null || !entry.tasks.length;
  return (
    <article className="entry-card">
      {entry?.aiState !== "ready" && <div className="card-heading">
        <span className="paper-label">
          待整理
        </span>
      </div>}
      {(showEmpty || active === "mainEvent" || !!(entry?.mainEvent)) && <div className="highlight">
        {(!reading || !entry?.mainEvent || active === "mainEvent") && <span>最重要的一件事</span>}
        {active === "mainEvent" ? (
          editor("mainEvent")
        ) : (
          <h2>
            {valueButton(
              "mainEvent",
              "最重要的一件事",
              entry?.mainEvent || "未填写"
            )}
          </h2>
        )}
      </div>}
      {(showEmpty || active === "events" || !!(entry?.events.length)) && <div className="note-section">
        <h3>发生了什么</h3>
        {active === "events"
          ? editor("events")
          : valueButton(
              "events",
              "发生了什么",
              entry?.events.length ? (
                <span className="events-text">
                  {entry.events.map((event, i) => (
                    <span className="event-line" key={i}>
                      {event}
                    </span>
                  ))}
                </span>
              ) : (
                <span className="placeholder">未填写</span>
              )
            )}
      </div>}
      {(showEmpty || active === "gains" || !!(entry?.gains)) && <div className="note-section">
        <h3>重要收获</h3>
        {active === "gains" ? (
          editor("gains")
        ) : (
          <p>
            {valueButton(
              "gains",
              "重要收获",
              <span className={entry?.gains ? "" : "placeholder"}>
                {entry?.gains || "未填写"}
              </span>
            )}
          </p>
        )}
      </div>}
      {(showEmpty || active === "mood" || !!(entry?.mood || displayedScore != null || active === "score")) && <div className="mood-card mood-editable">
        <div className="mood-top">
          <div className="mood-copy">
            <h3>今天的心情</h3>
            {active === "mood" ? (
              editor("mood")
            ) : (
              (showEmpty || entry?.mood) && <p>{valueButton("mood", "心情", entry?.mood || "未填写")}</p>
            )}
            {displayedSource === "ai" && <small>AI 估计</small>}
          </div>
          {(showEmpty || displayedScore != null) && <div className="mood-number" aria-live="polite">
            <output>{displayedScore ?? "—"}</output>
            <span>/ 10</span>
          </div>}
        </div>
        {!readOnly && entry && (showEmpty || displayedScore != null) && (
          <div className="mood-slider">
            <input
              type="range"
              aria-label="心情分数"
              min={0}
              max={10}
              step={0.5}
              value={displayedScore ?? 5}
              aria-valuetext={
                displayedScore === null
                  ? "未评分，拖动或使用方向键评分"
                  : `${displayedScore} 分`
              }
              disabled={locked || (!!active && active !== "score")}
              onPointerDown={() => {
                if (!scoreEdit.current)
                  scoreEdit.current = {
                    content: entry,
                    version: entry.version,
                  };
              }}
              onChange={e => previewScore(Number(e.target.value))}
              onPointerUp={e => commitScore(Number(e.currentTarget.value))}
              onPointerCancel={cancel}
              onKeyUp={e => {
                if (
                  [
                    "ArrowLeft",
                    "ArrowRight",
                    "ArrowUp",
                    "ArrowDown",
                    "Home",
                    "End",
                    "PageUp",
                    "PageDown",
                  ].includes(e.key)
                )
                  commitScore(Number(e.currentTarget.value));
              }}
              onBlur={() => {
                if (!error) commitScore();
              }}
            />
            <div className="slider-caption">
              <span>0</span>
              {displayedScore === null ? (
                <span>拖动评分</span>
              ) : (
                <button
                  type="button"
                  disabled={locked || !!active}
                  onClick={() =>
                    void persist(
                      { ...entry, moodScore: null, moodSource: "unknown" },
                      entry.version
                    )
                  }
                >
                  清除评分
                </button>
              )}
              <span>10</span>
            </div>
            {active === "score" && error && (
              <div className="score-retry">
                <button
                  className="text-button"
                  disabled={locked}
                  onClick={() => commitScore()}
                >
                  重试保存分数
                </button>
              </div>
            )}
          </div>
        )}
      </div>}
      {(showEmpty || active === "tasks" || !!(entry?.tasks.length)) && <div className="note-section">
        <h3>待办事项</h3>
        {active === "tasks" ? (
          editor("tasks")
        ) : entry?.tasks.length ? (
          <ul className="mini-tasks">
            {entry.tasks.map(task => (
              <li key={task.id}>
                {readOnly ? (
                  <span
                    className={task.done ? "mini-check done" : "mini-check"}
                  >
                    {task.done && <Check size={10} />}
                  </span>
                ) : (
                  <button
                    className={`inline-task-check ${task.done ? "done" : ""}`}
                    aria-label={`${task.done ? "标记未完成" : "完成"}：${task.text}`}
                    aria-pressed={task.done}
                    disabled={locked || !!active}
                    onClick={() =>
                      void persist(
                        {
                          ...entry,
                          tasks: entry.tasks.map(t =>
                            t.id === task.id ? { ...t, done: !t.done } : t
                          ),
                        },
                        entry.version
                      )
                    }
                  >
                    <span
                      className={task.done ? "mini-check done" : "mini-check"}
                    >
                      {task.done && <Check size={10} />}
                    </span>
                  </button>
                )}
                {valueButton(
                  "tasks",
                  `待办：${task.text}`,
                  <span>{task.text}</span>,
                  task.id
                )}
                {task.dueDate && (
                  <small>
                    {task.dueDate.slice(5)}
                    {task.dueTime ? ` ${task.dueTime}` : ""}
                  </small>
                )}
              </li>
            ))}
          </ul>
        ) : (
          valueButton(
            "tasks",
            "待办事项",
            <span className="placeholder">无</span>
          )
        )}
        {!readOnly && !active && !!entry?.tasks.length && (
          <button
            className="text-button add-task"
            disabled={locked}
            onClick={() => begin("tasks", undefined, true)}
          >
            <Plus size={14} />
            添加待办
          </button>
        )}
      </div>}
      {reading && entry && !readOnly && hasMissing && !adding &&
        <button className="text-button supplement" onClick={() => setAdding(true)}><Plus size={14}/>补充内容</button>}
      {error && (
        <p className="inline-warning" role="alert">
          {error}
        </p>
      )}
    </article>
  );
}
