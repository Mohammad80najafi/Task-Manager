import type {
  DragEvent,
  FormEventHandler,
  SetStateAction,
  Dispatch,
} from "react";
import type { Task } from "./types";
import { formatCount, fullDateFormatter } from "./date-utils";

type HeroPanelProps = {
  freeWorks: Task[];
  freeWorkTitle: string;
  isDateModalOpen: boolean;
  weekRangeLabel: string;
  onDateOpen: () => void;
  onFreeWorkSubmit: FormEventHandler<HTMLFormElement>;
  onFreeWorkTitleChange: Dispatch<SetStateAction<string>>;
  onFreeWorkDragStart: (
    event: DragEvent<HTMLElement>,
    taskId: string,
  ) => void;
  onFreeWorkDragEnd: () => void;
  onDeleteTask: (taskId: string) => void;
};

export function HeroPanel({
  freeWorks,
  freeWorkTitle,
  isDateModalOpen,
  weekRangeLabel,
  onDateOpen,
  onFreeWorkSubmit,
  onFreeWorkTitleChange,
  onFreeWorkDragStart,
  onFreeWorkDragEnd,
  onDeleteTask,
}: HeroPanelProps) {
  return (
    <section className="hero-panel">
      <button
        className="date-summary date-summary-button"
        type="button"
        onClick={onDateOpen}
        aria-haspopup="dialog"
        aria-expanded={isDateModalOpen}>
        <p>امروز</p>
        <strong>{fullDateFormatter.format(new Date())}</strong>
        <span>{weekRangeLabel}</span>
      </button>

      <section className="free-works-panel" aria-label="کارهای آزاد">
        <header>
          <div className="flex items-center gap-2">
            <p>کارهای آزاد</p>
            <strong>بدون روز و ساعت مشخص</strong>
          </div>
          <span>{formatCount(freeWorks.length)}</span>
        </header>

        <form className="free-work-form" onSubmit={onFreeWorkSubmit}>
          <input
            value={freeWorkTitle}
            onChange={(event) => onFreeWorkTitleChange(event.target.value)}
            placeholder="کاری را بنویس و بعدا روی یک روز رها کن"
            aria-label="عنوان کار آزاد"
          />
          <button type="submit">افزودن</button>
        </form>

        <div className="free-work-list">
          {freeWorks.length ? (
            freeWorks.map((task) => (
              <article
                className="free-work-card"
                draggable
                key={task.id}
                onDragStart={(event: DragEvent<HTMLElement>) =>
                  onFreeWorkDragStart(event, task.id)
                }
                onDragEnd={onFreeWorkDragEnd}>
                <span aria-hidden="true" />
                <strong>{task.title}</strong>
                <button type="button" onClick={() => onDeleteTask(task.id)}>
                  حذف
                </button>
              </article>
            ))
          ) : (
            <p className="free-work-empty">
              کارهای بدون زمان اینجا می مانند تا به یک روز منتقل شوند.
            </p>
          )}
        </div>
      </section>
    </section>
  );
}
