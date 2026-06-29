import type { Task, WeekDay } from "./types";
import { PRIORITY_LABELS, STATUS_LABELS } from "./constants";

type TaskDetailModalProps = {
  task: Task;
  weekDays: WeekDay[];
  onClose: () => void;
  onDelete: (taskId: string) => void;
  onEdit: (task: Task) => void;
};

export function TaskDetailModal({
  task,
  weekDays,
  onClose,
  onDelete,
  onEdit,
}: TaskDetailModalProps) {
  const taskDay = weekDays.find((day) => day.iso === task.dueDate);

  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={onClose}>
      <section
        className="task-detail-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="task-detail-title"
        onMouseDown={(event) => event.stopPropagation()}>
        <header
          className={`task-detail-header task-detail-priority-${task.priority}`}>
          <div>
            <p>{STATUS_LABELS[task.status]}</p>
            <h2 id="task-detail-title">{task.title}</h2>
          </div>
          <button
            className="close-button"
            type="button"
            onClick={onClose}
            aria-label="بستن جزئیات کار"
            title="بستن جزئیات کار">
            ×
          </button>
        </header>

        <div className="task-detail-body">
          <dl className="task-detail-grid">
            <div>
              <dt>زمان</dt>
              <dd>{task.time || "بدون ساعت"}</dd>
            </div>
            <div>
              <dt>روز</dt>
              <dd>{taskDay?.label ?? "بدون روز"}</dd>
            </div>
            <div>
              <dt>تاریخ</dt>
              <dd>{taskDay?.jalali ?? "مشخص نشده"}</dd>
            </div>
            <div>
              <dt>اولویت</dt>
              <dd>{PRIORITY_LABELS[task.priority]}</dd>
            </div>
          </dl>

          <section className="task-detail-description">
            <p>شرح کار</p>
            <strong>
              {task.description || "برای این کار توضیحی ثبت نشده است."}
            </strong>
          </section>
        </div>

        <footer className="task-detail-actions">
          <button type="button" onClick={() => onEdit(task)}>
            ویرایش
          </button>
          <button type="button" onClick={() => onDelete(task.id)}>
            حذف
          </button>
        </footer>
      </section>
    </div>
  );
}
