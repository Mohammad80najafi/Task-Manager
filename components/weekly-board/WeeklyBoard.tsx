"use client";

import {
  DragEvent,
  FormEvent,
  PointerEvent as ReactPointerEvent,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { BoardZone } from "./BoardZone";
import { DateModal } from "./DateModal";
import { DesktopNoticeModal } from "./DesktopNoticeModal";
import { HeroPanel } from "./HeroPanel";
import { TaskDetailModal } from "./TaskDetailModal";
import { TaskFormPanel } from "./TaskFormPanel";
import { TopBar } from "./TopBar";
import { STORAGE_KEY, THEME_KEY, WEEK_DAYS } from "./constants";
import {
  addDays,
  dateFormatter,
  getPersianDateParts,
  getSaturdayStart,
  makePersianYearMonths,
  toLocalIso,
} from "./date-utils";
import {
  emptyDraft,
  makeId,
  makeInitialTasks,
  parseStoredTasks,
  sortTasks,
} from "./task-utils";
import type {
  PersianCalendarDay,
  Task,
  TaskStatus,
  StorageState,
} from "./types";

export function WeeklyBoard() {
  const [weekStart, setWeekStart] = useState(() =>
    getSaturdayStart(new Date()),
  );
  const [tasks, setTasks] = useState<Task[]>([]);
  const [draft, setDraft] = useState(() => emptyDraft(toLocalIso(new Date())));
  const [freeWorkTitle, setFreeWorkTitle] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [dragOverDay, setDragOverDay] = useState<string | null>(null);
  const [isBoardPanning, setIsBoardPanning] = useState(false);
  const [theme, setTheme] = useState<"dark" | "light">("dark");
  const [storageState, setStorageState] = useState<StorageState>("checking");
  const [hasHydrated, setHasHydrated] = useState(false);
  const [isDateModalOpen, setIsDateModalOpen] = useState(false);
  const [isDesktopNoticeOpen, setIsDesktopNoticeOpen] = useState(false);
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [calendarYear, setCalendarYear] = useState(
    () => getPersianDateParts(new Date()).year,
  );
  const lastSyncedTasks = useRef("");
  const boardScrollRef = useRef<HTMLDivElement | null>(null);
  const boardPanRef = useRef({
    pointerId: -1,
    startX: 0,
    scrollLeft: 0,
  });

  const weekDays = useMemo(
    () =>
      Array.from({ length: 7 }, (_, index) => {
        const date = addDays(weekStart, index);

        return {
          date,
          iso: toLocalIso(date),
          label: WEEK_DAYS[index],
          jalali: dateFormatter.format(date),
        };
      }),
    [weekStart],
  );

  const weekRangeLabel = useMemo(() => {
    const start = dateFormatter.format(weekStart);
    const end = dateFormatter.format(addDays(weekStart, 6));
    return `${start} تا ${end}`;
  }, [weekStart]);

  const todayIso = toLocalIso(new Date());
  const selectedWeekIsoSet = useMemo(
    () => new Set(weekDays.map((day) => day.iso)),
    [weekDays],
  );
  const yearMonths = useMemo(
    () => makePersianYearMonths(calendarYear),
    [calendarYear],
  );
  const taskCountByDate = useMemo(() => {
    const map = new Map<string, number>();

    tasks.forEach((task) => {
      map.set(task.dueDate, (map.get(task.dueDate) ?? 0) + 1);
    });

    return map;
  }, [tasks]);

  const weekTasks = useMemo(
    () => tasks.filter((task) => selectedWeekIsoSet.has(task.dueDate)),
    [selectedWeekIsoSet, tasks],
  );
  const freeWorks = useMemo(
    () => tasks.filter((task) => !task.dueDate),
    [tasks],
  );
  const tasksByDay = useMemo(() => {
    const map = new Map<string, Task[]>();
    weekDays.forEach((day) => map.set(day.iso, []));

    weekTasks.forEach((task) => {
      const dayTasks = map.get(task.dueDate);
      if (dayTasks) dayTasks.push(task);
    });

    weekDays.forEach((day) => {
      map.set(day.iso, sortTasks(map.get(day.iso) ?? []));
    });

    return map;
  }, [weekDays, weekTasks]);
  const selectedTask = useMemo(
    () => tasks.find((task) => task.id === selectedTaskId) ?? null,
    [selectedTaskId, tasks],
  );

  useEffect(() => {
    let cancelled = false;

    queueMicrotask(() => {
      if (cancelled) return;

      const savedTheme = localStorage.getItem(THEME_KEY);
      const nextTheme = savedTheme === "light" ? "light" : "dark";
      const storedTasks = parseStoredTasks(localStorage.getItem(STORAGE_KEY));
      const initialTasks =
        storedTasks ?? makeInitialTasks(getSaturdayStart(new Date()));

      setTheme(nextTheme);
      document.documentElement.dataset.theme = nextTheme;
      setTasks(initialTasks);
      setDraft(emptyDraft(toLocalIso(new Date())));
      setHasHydrated(true);

      fetch("/api/tasks", { cache: "no-store" })
        .then(async (response) => {
          if (!response.ok) throw new Error("MongoDB is not configured");
          const payload = (await response.json()) as { tasks?: Task[] };
          if (!cancelled && Array.isArray(payload.tasks)) {
            const nextTasks = payload.tasks.length
              ? payload.tasks
              : initialTasks;
            lastSyncedTasks.current = JSON.stringify(nextTasks);
            setTasks(nextTasks);
            setStorageState("mongo");
          }
        })
        .catch(() => {
          if (!cancelled) setStorageState("local");
        });
    });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      setIsDesktopNoticeOpen(true);
    }, 0);

    return () => window.clearTimeout(timeoutId);
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    if (hasHydrated) {
      localStorage.setItem(THEME_KEY, theme);
    }
  }, [hasHydrated, theme]);

  useEffect(() => {
    if (!hasHydrated) return;

    const serializedTasks = JSON.stringify(tasks);
    localStorage.setItem(STORAGE_KEY, serializedTasks);

    if (storageState !== "mongo") return;
    if (lastSyncedTasks.current === serializedTasks) return;

    const timeoutId = window.setTimeout(() => {
      lastSyncedTasks.current = serializedTasks;
      setStorageState("saving");

      fetch("/api/tasks", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tasks }),
      })
        .then((response) => {
          if (!response.ok) throw new Error("Save failed");
          setStorageState("mongo");
        })
        .catch(() => setStorageState("error"));
    }, 500);

    return () => window.clearTimeout(timeoutId);
  }, [hasHydrated, storageState, tasks]);

  useEffect(() => {
    if (!isDateModalOpen && !selectedTask && !isDesktopNoticeOpen) return;

    const previousOverflow = document.body.style.overflow;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;

      if (isDesktopNoticeOpen) {
        setIsDesktopNoticeOpen(false);
      } else if (selectedTask) {
        setSelectedTaskId(null);
      } else {
        setIsDateModalOpen(false);
      }
    };

    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isDateModalOpen, isDesktopNoticeOpen, selectedTask]);

  const resetDraft = useCallback(
    (dueDate = draft.dueDate) => {
      setDraft(emptyDraft(dueDate));
      setEditingId(null);
    },
    [draft.dueDate],
  );

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const title = draft.title.trim();
    if (!title) return;

    if (editingId) {
      setTasks((currentTasks) =>
        currentTasks.map((task) =>
          task.id === editingId
            ? {
                ...task,
                ...draft,
                title,
                description: draft.description.trim(),
              }
            : task,
        ),
      );
    } else {
      setTasks((currentTasks) => [
        {
          id: makeId(),
          ...draft,
          title,
          description: draft.description.trim(),
          createdAt: new Date().toISOString(),
        },
        ...currentTasks,
      ]);
    }

    resetDraft(draft.dueDate);
  };

  const handleFreeWorkSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const title = freeWorkTitle.trim();
    if (!title) return;

    setTasks((currentTasks) => [
      {
        id: makeId(),
        title,
        description: "",
        dueDate: "",
        time: "",
        status: "todo",
        priority: "normal",
        createdAt: new Date().toISOString(),
      },
      ...currentTasks,
    ]);
    setFreeWorkTitle("");
  };

  const updateTask = (taskId: string, changes: Partial<Task>) => {
    setTasks((currentTasks) =>
      currentTasks.map((task) =>
        task.id === taskId ? { ...task, ...changes } : task,
      ),
    );
  };

  const deleteTask = (taskId: string) => {
    setTasks((currentTasks) =>
      currentTasks.filter((task) => task.id !== taskId),
    );
    if (selectedTaskId === taskId) setSelectedTaskId(null);
    if (editingId === taskId) resetDraft();
  };

  const editTask = (task: Task) => {
    setEditingId(task.id);
    setSelectedTaskId(null);
    setDraft({
      title: task.title,
      description: task.description,
      dueDate: task.dueDate,
      time: task.time,
      status: task.status,
      priority: task.priority,
    });
  };

  const startTaskDrag = (event: DragEvent<HTMLElement>, taskId: string) => {
    event.dataTransfer.effectAllowed = "move";
    setDraggedId(taskId);
  };

  const finishTaskDrag = () => {
    setDraggedId(null);
    setDragOverDay(null);
  };

  const handleDrop = (dayIso: string) => {
    if (!draggedId) return;
    updateTask(draggedId, { dueDate: dayIso });
    setDraggedId(null);
    setDragOverDay(null);
  };

  const handleBoardPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;

    const target = event.target as HTMLElement;
    if (target.closest("article, button, input, textarea, select, a")) return;

    const scroller = boardScrollRef.current;
    if (!scroller) return;

    boardPanRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      scrollLeft: scroller.scrollLeft,
    };
    setIsBoardPanning(true);
    scroller.setPointerCapture(event.pointerId);
  };

  const handleBoardPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const scroller = boardScrollRef.current;
    if (!scroller || boardPanRef.current.pointerId !== event.pointerId) return;

    const deltaX = event.clientX - boardPanRef.current.startX;
    scroller.scrollLeft = boardPanRef.current.scrollLeft - deltaX;
  };

  const stopBoardPanning = (event: ReactPointerEvent<HTMLDivElement>) => {
    const scroller = boardScrollRef.current;
    if (scroller?.hasPointerCapture(event.pointerId)) {
      scroller.releasePointerCapture(event.pointerId);
    }

    boardPanRef.current.pointerId = -1;
    setIsBoardPanning(false);
  };

  const selectCalendarDate = (day: PersianCalendarDay) => {
    setWeekStart(getSaturdayStart(day.date));
    setDraft((current) => ({ ...current, dueDate: day.iso }));
    setIsDateModalOpen(false);
  };

  return (
    <main className="app-shell">
      <TopBar
        storageState={storageState}
        theme={theme}
        onToggleTheme={() =>
          setTheme((currentTheme) =>
            currentTheme === "dark" ? "light" : "dark",
          )
        }
      />

      <HeroPanel
        freeWorks={freeWorks}
        freeWorkTitle={freeWorkTitle}
        isDateModalOpen={isDateModalOpen}
        weekRangeLabel={weekRangeLabel}
        onDateOpen={() => setIsDateModalOpen(true)}
        onDeleteTask={deleteTask}
        onFreeWorkDragEnd={finishTaskDrag}
        onFreeWorkDragStart={startTaskDrag}
        onFreeWorkSubmit={handleFreeWorkSubmit}
        onFreeWorkTitleChange={setFreeWorkTitle}
      />

      <section className="workspace">
        <TaskFormPanel
          draft={draft}
          editingId={editingId}
          weekDays={weekDays}
          onDraftChange={setDraft}
          onReset={() => resetDraft()}
          onSubmit={handleSubmit}
        />

        <BoardZone
          boardScrollRef={boardScrollRef}
          dragOverDay={dragOverDay}
          isBoardPanning={isBoardPanning}
          tasksByDay={tasksByDay}
          todayIso={todayIso}
          weekDays={weekDays}
          weekRangeLabel={weekRangeLabel}
          onBoardPointerDown={handleBoardPointerDown}
          onBoardPointerMove={handleBoardPointerMove}
          onDayDragLeave={() => setDragOverDay(null)}
          onDayDragOver={(event, dayIso) => {
            event.preventDefault();
            setDragOverDay(dayIso);
          }}
          onDayDrop={handleDrop}
          onEditTask={editTask}
          onEmptyDayClick={(dayIso) =>
            setDraft((current) => ({ ...current, dueDate: dayIso }))
          }
          onNextWeek={() => setWeekStart((date) => addDays(date, 7))}
          onPreviousWeek={() => setWeekStart((date) => addDays(date, -7))}
          onResetToToday={() => {
            const today = new Date();
            setWeekStart(getSaturdayStart(today));
            setDraft((current) => ({
              ...current,
              dueDate: toLocalIso(today),
            }));
          }}
          onSelectDay={(dayIso) =>
            setDraft((current) => ({ ...current, dueDate: dayIso }))
          }
          onSelectTask={setSelectedTaskId}
          onStopBoardPanning={stopBoardPanning}
          onTaskDelete={deleteTask}
          onTaskDragEnd={finishTaskDrag}
          onTaskDragStart={startTaskDrag}
          onTaskStatusChange={(taskId, status: TaskStatus) =>
            updateTask(taskId, { status })
          }
        />
      </section>

      {isDateModalOpen ? (
        <DateModal
          calendarYear={calendarYear}
          draftDueDate={draft.dueDate}
          selectedWeekIsoSet={selectedWeekIsoSet}
          taskCountByDate={taskCountByDate}
          todayIso={todayIso}
          yearMonths={yearMonths}
          onClose={() => setIsDateModalOpen(false)}
          onSelectDate={selectCalendarDate}
          onSetCalendarYear={setCalendarYear}
          onSetCurrentYear={() =>
            setCalendarYear(getPersianDateParts(new Date()).year)
          }
        />
      ) : null}

      {selectedTask ? (
        <TaskDetailModal
          task={selectedTask}
          weekDays={weekDays}
          onClose={() => setSelectedTaskId(null)}
          onDelete={deleteTask}
          onEdit={editTask}
        />
      ) : null}

      {isDesktopNoticeOpen ? (
        <DesktopNoticeModal onClose={() => setIsDesktopNoticeOpen(false)} />
      ) : null}
    </main>
  );
}
