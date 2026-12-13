import DatePicker from "./DatePicker";
import TimePicker from "./TimePicker";
import type { Task } from "../../shared/diary";
export default function TaskSchedule({
  value,
  onChange,
  disabled,
}: {
  value: Task;
  onChange: (task: Task) => void;
  disabled: boolean;
}) {
  return (
    <>
      <div className="task-schedule-fields">
        <div>
          <span className="task-field-label">日期</span>
          <fieldset disabled={disabled}>
            <DatePicker
              label="选择完成日期"
              value={value.dueDate || ""}
              onChange={dueDate => onChange({ ...value, dueDate })}
            />
          </fieldset>
        </div>
        <div>
          <span className="task-field-label">时间</span>
          <TimePicker
            value={value.dueTime || null}
            disabled={disabled || !value.dueDate}
            onChange={dueTime => onChange({ ...value, dueTime })}
          />
        </div>
      </div>
      {value.dueDate && (
        <div className="task-row-editor-actions">
          <button
            type="button"
            className="text-button"
            disabled={disabled}
            onClick={() => onChange({ ...value, dueDate: null, dueTime: null })}
          >
            不设时间
          </button>
        </div>
      )}
    </>
  );
}
