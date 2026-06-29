import type {
  DragEvent,
  PointerEvent as ReactPointerEvent,
  RefObject,
} from "react";
import type { Task, TaskStatus, WeekDay } from "./types";
import { formatCount } from "./date-utils";
import { PRIORITY_LABELS, STATUS_LABELS, STATUS_OPTIONS } from "./constants";

type BoardZoneProps = {
  boardScrollRef: RefObject<HTMLDivElement | null>;
  dragOverDay: string | null;
  isBoardPanning: boolean;
  tasksByDay: Map<string, Task[]>;
  todayIso: string;
  weekDays: WeekDay[];
  weekRangeLabel: string;
  onBoardPointerDown: (event: ReactPointerEvent<HTMLDivElement>) => void;
  onBoardPointerMove: (event: ReactPointerEvent<HTMLDivElement>) => void;
  onDayDragLeave: () => void;
  onDayDragOver: (event: DragEvent<HTMLElement>, dayIso: string) => void;
  onDayDrop: (dayIso: string) => void;
  onEditTask: (task: Task) => void;
  onEmptyDayClick: (dayIso: string) => void;
  onNextWeek: () => void;
  onPreviousWeek: () => void;
  onResetToToday: () => void;
  onSelectDay: (dayIso: string) => void;
  onSelectTask: (taskId: string) => void;
  onStopBoardPanning: (event: ReactPointerEvent<HTMLDivElement>) => void;
  onTaskDelete: (taskId: string) => void;
  onTaskDragEnd: () => void;
  onTaskDragStart: (event: DragEvent<HTMLElement>, taskId: string) => void;
  onTaskStatusChange: (taskId: string, status: TaskStatus) => void;
};

export function BoardZone({
  boardScrollRef,
  dragOverDay,
  isBoardPanning,
  tasksByDay,
  todayIso,
  weekDays,
  weekRangeLabel,
  onBoardPointerDown,
  onBoardPointerMove,
  onDayDragLeave,
  onDayDragOver,
  onDayDrop,
  onEditTask,
  onEmptyDayClick,
  onNextWeek,
  onPreviousWeek,
  onResetToToday,
  onSelectDay,
  onSelectTask,
  onStopBoardPanning,
  onTaskDelete,
  onTaskDragEnd,
  onTaskDragStart,
  onTaskStatusChange,
}: BoardZoneProps) {
  return (
    <section className="board-zone" aria-label="برد هفتگی">
      <div className="calendar-toolbar">
        <div>
          <p>تقویم شمسی هفته</p>
          <strong>{weekRangeLabel}</strong>
        </div>
        <div className="week-controls">
          <button type="button" onClick={onPreviousWeek}>
            هفته قبل
          </button>
          <button type="button" onClick={onResetToToday}>
            امروز
          </button>
          <button type="button" onClick={onNextWeek}>
            هفته بعد
          </button>
        </div>
      </div>

      <div className="calendar-strip" aria-label="انتخاب روز هفته">
        {weekDays.map((day) => (
          <button
            key={day.iso}
            className={day.iso === todayIso ? "today" : ""}
            type="button"
            onClick={() => onSelectDay(day.iso)}>
            <span>{day.label}</span>
            <strong>{day.jalali}</strong>
          </button>
        ))}
      </div>

      <div
        className={`board-scroll ${isBoardPanning ? "is-panning" : ""}`}
        ref={boardScrollRef}
        onPointerDown={onBoardPointerDown}
        onPointerMove={onBoardPointerMove}
        onPointerUp={onStopBoardPanning}
        onPointerCancel={onStopBoardPanning}
        onPointerLeave={(event) => {
          if (isBoardPanning) onStopBoardPanning(event);
        }}>
        <div className="week-board">
          {weekDays.map((day) => {
            const dayTasks = tasksByDay.get(day.iso) ?? [];
            const isDropTarget = dragOverDay === day.iso;

            return (
              <section
                key={day.iso}
                className={`day-column ${
                  day.iso === todayIso ? "is-today" : ""
                } ${isDropTarget ? "is-drop-target" : ""}`}
                onDragOver={(event) => onDayDragOver(event, day.iso)}
                onDragLeave={onDayDragLeave}
                onDrop={() => onDayDrop(day.iso)}>
                <header>
                  <div>
                    <p>{day.label}</p>
                    <strong>{day.jalali}</strong>
                  </div>
                  <span>{formatCount(dayTasks.length)}</span>
                </header>

                <div className="task-stack">
                  {dayTasks.length ? (
                    dayTasks.map((task) => (
                      <article
                        key={task.id}
                        className={`task-card priority-${task.priority} status-${task.status}`}
                        draggable
                        role="button"
                        tabIndex={0}
                        aria-label={task.title}
                        onClick={() => onSelectTask(task.id)}
                        onKeyDown={(event) => {
                          if (event.key !== "Enter" && event.key !== " ") {
                            return;
                          }

                          event.preventDefault();
                          onSelectTask(task.id);
                        }}
                        onDragStart={(event: DragEvent<HTMLElement>) =>
                          onTaskDragStart(event, task.id)
                        }
                        onDragEnd={onTaskDragEnd}>
                        <div className="task-card-top">
                          <span className="priority-dot" />
                          <time>{task.time || "بدون ساعت"}</time>
                        </div>

                        <h2>{task.title}</h2>
                        {task.description ? <p>{task.description}</p> : null}

                        <div className="task-meta">
                          <span>{STATUS_LABELS[task.status]}</span>
                          <span>{PRIORITY_LABELS[task.priority]}</span>
                        </div>

                        <div className="card-actions">
                          <select
                            aria-label="تغییر وضعیت"
                            value={task.status}
                            onChange={(event) =>
                              onTaskStatusChange(
                                task.id,
                                event.target.value as TaskStatus,
                              )
                            }>
                            {STATUS_OPTIONS.map((status) => (
                              <option key={status} value={status}>
                                {STATUS_LABELS[status]}
                              </option>
                            ))}
                          </select>
                          <button type="button" onClick={() => onEditTask(task)}>
                            ویرایش
                          </button>
                          <button
                            type="button"
                            onClick={() => onTaskDelete(task.id)}>
                            حذف
                          </button>
                        </div>
                      </article>
                    ))
                  ) : (
                    <button
                      className="empty-day"
                      type="button"
                      onClick={() => onEmptyDayClick(day.iso)}>
                      افزودن کار برای {day.label}
                    </button>
                  )}
                </div>
              </section>
            );
          })}
        </div>
      </div>
    </section>
  );
}
