import type {
  Dispatch,
  FormEventHandler,
  SetStateAction,
} from "react";
import type { TaskDraft, WeekDay } from "./types";
import {
  PRIORITY_LABELS,
  PRIORITY_OPTIONS,
  STATUS_LABELS,
  STATUS_OPTIONS,
} from "./constants";

type TaskFormPanelProps = {
  draft: TaskDraft;
  editingId: string | null;
  weekDays: WeekDay[];
  onSubmit: FormEventHandler<HTMLFormElement>;
  onDraftChange: Dispatch<SetStateAction<TaskDraft>>;
  onReset: () => void;
};

export function TaskFormPanel({
  draft,
  editingId,
  weekDays,
  onSubmit,
  onDraftChange,
  onReset,
}: TaskFormPanelProps) {
  return (
    <aside className="side-panel" aria-label="فرم و فیلترها">
      <form className="task-form" onSubmit={onSubmit}>
        <div className="panel-heading">
          <p>{editingId ? "ویرایش کار" : "کار جدید"}</p>
          {editingId ? (
            <button className="text-button" type="button" onClick={onReset}>
              انصراف
            </button>
          ) : null}
        </div>

        <label>
          عنوان
          <input
            value={draft.title}
            onChange={(event) =>
              onDraftChange((current) => ({
                ...current,
                title: event.target.value,
              }))
            }
            placeholder="مثلا جلسه برنامه ریزی"
          />
        </label>

        <label>
          توضیح کوتاه
          <textarea
            value={draft.description}
            onChange={(event) =>
              onDraftChange((current) => ({
                ...current,
                description: event.target.value,
              }))
            }
            placeholder="جزئیات لازم برای انجام کار"
            rows={3}
          />
        </label>

        <div className="form-row">
          <label>
            روز
            <select
              value={draft.dueDate}
              onChange={(event) =>
                onDraftChange((current) => ({
                  ...current,
                  dueDate: event.target.value,
                }))
              }>
              {weekDays.map((day) => (
                <option key={day.iso} value={day.iso}>
                  {day.label}، {day.jalali}
                </option>
              ))}
            </select>
          </label>

          <label>
            ساعت
            <input
              type="time"
              value={draft.time}
              onChange={(event) =>
                onDraftChange((current) => ({
                  ...current,
                  time: event.target.value,
                }))
              }
            />
          </label>
        </div>

        <div className="segmented" aria-label="وضعیت کار">
          {STATUS_OPTIONS.map((status) => (
            <button
              key={status}
              className={draft.status === status ? "active" : ""}
              type="button"
              onClick={() => onDraftChange((current) => ({ ...current, status }))}>
              {STATUS_LABELS[status]}
            </button>
          ))}
        </div>

        <div className="segmented" aria-label="اولویت کار">
          {PRIORITY_OPTIONS.map((priority) => (
            <button
              key={priority}
              className={draft.priority === priority ? "active" : ""}
              type="button"
              onClick={() =>
                onDraftChange((current) => ({ ...current, priority }))
              }>
              {PRIORITY_LABELS[priority]}
            </button>
          ))}
        </div>

        <button className="primary-button" type="submit">
          {editingId ? "ذخیره تغییرات" : "افزودن به هفته"}
        </button>
      </form>
    </aside>
  );
}
