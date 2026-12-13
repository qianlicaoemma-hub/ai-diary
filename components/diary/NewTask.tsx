import { useEffect, useRef, useState } from "react";
import { useAutosave, AutosaveStatus } from "./useAutosave";
import TaskSchedule from "./TaskSchedule";
import { taskSchema, type Task } from "../../shared/diary";
export default function NewTask({
  id,
  onSave,
  onFinish,
  disabled,
}: {
  id: string;
  onSave: (task: Task, previous: Task | null) => Promise<void>;
  onFinish: () => void;
  disabled: boolean;
}) {
  const [draft, setDraft] = useState<Task>({
    id,
    text: "",
    done: false,
    dueDate: null,
    dueTime: null,
  });
  const previous = useRef<Task | null>(null);
  const auto = useAutosave({
    active: true,
    value: draft,
    normalize: value => ({ ...value, text: value.text.trim() }),
    onSave: async next => {
      // A blank composer never creates a diary or a task.
      if (!next.text && !previous.current) return;
      const result = taskSchema.safeParse(next);
      if (!result.success)
        throw new Error("请填写待办内容，日期和时间可以不填。");
      await onSave(result.data, previous.current);
      previous.current = result.data;
    },
    onFinish,
  });
  useEffect(() => {
    auto.reset(draft, 0);
  }, []);
  return (
    <div className="new-task-card">
      <form
        ref={auto.root}
        className="task-row-editor"
        aria-label="添加待办"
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
          aria-label="新待办内容"
          placeholder="要做什么？"
          maxLength={500}
          value={draft.text}
          disabled={disabled}
          onChange={e => setDraft({ ...draft, text: e.target.value })}
        />
        <TaskSchedule value={draft} onChange={setDraft} disabled={disabled} />
        <AutosaveStatus
          status={auto.status}
          error={auto.error}
          retry={() => void auto.flush()}
        />
      </form>
    </div>
  );
}
