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

type TaskStatus = "todo" | "doing" | "done";
type TaskPriority = "low" | "normal" | "high";

type Task = {
  id: string;
  title: string;
  description: string;
  dueDate: string;
  time: string;
  status: TaskStatus;
  priority: TaskPriority;
  createdAt: string;
};

type TaskDraft = {
  title: string;
  description: string;
  dueDate: string;
  time: string;
  status: TaskStatus;
  priority: TaskPriority;
};

type StorageState = "checking" | "local" | "mongo" | "saving" | "error";

type PersianCalendarDay = {
  date: Date;
  iso: string;
  persianYear: number;
  persianMonth: number;
  persianDay: number;
};

type PersianCalendarMonth = {
  month: number;
  name: string;
  firstOffset: number;
  days: PersianCalendarDay[];
};

const STORAGE_KEY = "haftehnegar.tasks.v1";
const THEME_KEY = "haftehnegar.theme";
const WEEK_DAYS = [
  "شنبه",
  "یکشنبه",
  "دوشنبه",
  "سه شنبه",
  "چهارشنبه",
  "پنجشنبه",
  "جمعه",
];
const WEEK_DAYS_SHORT = ["ش", "ی", "د", "س", "چ", "پ", "ج"];
const PERSIAN_MONTH_NAMES = [
  "فروردین",
  "اردیبهشت",
  "خرداد",
  "تیر",
  "مرداد",
  "شهریور",
  "مهر",
  "آبان",
  "آذر",
  "دی",
  "بهمن",
  "اسفند",
];

const STATUS_LABELS: Record<TaskStatus, string> = {
  todo: "انجام نشده",
  doing: "در حال انجام",
  done: "انجام شده",
};

const PRIORITY_LABELS: Record<TaskPriority, string> = {
  low: "کم",
  normal: "معمولی",
  high: "زیاد",
};

const STATUS_OPTIONS = Object.keys(STATUS_LABELS) as TaskStatus[];
const PRIORITY_OPTIONS = Object.keys(PRIORITY_LABELS) as TaskPriority[];

const dateFormatter = new Intl.DateTimeFormat("fa-IR-u-ca-persian", {
  day: "numeric",
  month: "long",
});

const fullDateFormatter = new Intl.DateTimeFormat("fa-IR-u-ca-persian", {
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
});

const numberFormatter = new Intl.NumberFormat("fa-IR");
const persianPartsFormatter = new Intl.DateTimeFormat("fa-IR-u-ca-persian", {
  year: "numeric",
  month: "numeric",
  day: "numeric",
});

function normalizeDigits(value: string) {
  const persianDigits = "۰۱۲۳۴۵۶۷۸۹";
  const arabicDigits = "٠١٢٣٤٥٦٧٨٩";

  return value.replace(/[۰-۹٠-٩]/g, (digit) => {
    const persianIndex = persianDigits.indexOf(digit);
    if (persianIndex >= 0) return String(persianIndex);

    return String(arabicDigits.indexOf(digit));
  });
}

function getPersianDateParts(date: Date) {
  const parts = persianPartsFormatter.formatToParts(date);
  const getPart = (type: Intl.DateTimeFormatPartTypes) =>
    Number(
      normalizeDigits(parts.find((part) => part.type === type)?.value ?? "0"),
    );

  return {
    year: getPart("year"),
    month: getPart("month"),
    day: getPart("day"),
  };
}

function toLocalIso(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function addDays(date: Date, amount: number) {
  const next = new Date(date);
  next.setDate(next.getDate() + amount);
  return next;
}

function getSaturdayStart(date: Date) {
  const start = new Date(date);
  start.setHours(0, 0, 0, 0);
  const diffFromSaturday = (start.getDay() + 1) % 7;
  start.setDate(start.getDate() - diffFromSaturday);
  return start;
}

function makePersianYearMonths(year: number): PersianCalendarMonth[] {
  const months = PERSIAN_MONTH_NAMES.map((name, index) => ({
    month: index + 1,
    name,
    firstOffset: 0,
    days: [] as PersianCalendarDay[],
  }));
  const firstPossibleGregorianDay = new Date(year + 621, 2, 15);
  let foundYear = false;

  for (let offset = 0; offset < 390; offset += 1) {
    const date = addDays(firstPossibleGregorianDay, offset);
    const parts = getPersianDateParts(date);

    if (parts.year === year) {
      foundYear = true;
      months[parts.month - 1].days.push({
        date,
        iso: toLocalIso(date),
        persianYear: parts.year,
        persianMonth: parts.month,
        persianDay: parts.day,
      });
      continue;
    }

    if (foundYear && parts.year > year) break;
  }

  return months.map((month) => ({
    ...month,
    firstOffset: month.days[0] ? (month.days[0].date.getDay() + 1) % 7 : 0,
  }));
}

function makeId() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }

  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function makeInitialTasks(weekStart: Date): Task[] {
  const now = new Date().toISOString();

  return [
    {
      id: makeId(),
      title: "مرور برنامه هفته",
      description: "کارهای مهم را مرتب کن و اولویت هر روز را مشخص کن.",
      dueDate: toLocalIso(weekStart),
      time: "09:00",
      status: "doing",
      priority: "high",
      createdAt: now,
    },
    {
      id: makeId(),
      title: "پیگیری کارهای عقب افتاده",
      description: "سه کار کوچک را انتخاب کن و تا پایان روز ببند.",
      dueDate: toLocalIso(addDays(weekStart, 2)),
      time: "14:30",
      status: "todo",
      priority: "normal",
      createdAt: now,
    },
    {
      id: makeId(),
      title: "جمع بندی هفته",
      description: "یادداشت کوتاه از کارهای انجام شده و برنامه هفته بعد.",
      dueDate: toLocalIso(addDays(weekStart, 6)),
      time: "17:00",
      status: "todo",
      priority: "low",
      createdAt: now,
    },
  ];
}

function emptyDraft(dueDate: string): TaskDraft {
  return {
    title: "",
    description: "",
    dueDate,
    time: "09:00",
    status: "todo",
    priority: "normal",
  };
}

function sortTasks(tasks: Task[]) {
  const statusOrder: Record<TaskStatus, number> = {
    doing: 0,
    todo: 1,
    done: 2,
  };

  return [...tasks].sort((a, b) => {
    const timeCompare = a.time.localeCompare(b.time);
    if (timeCompare !== 0) return timeCompare;
    return statusOrder[a.status] - statusOrder[b.status];
  });
}

function parseStoredTasks(value: string | null) {
  if (!value) return null;

  try {
    const parsed = JSON.parse(value) as Task[];
    if (!Array.isArray(parsed)) return null;
    return parsed.filter((task) => task && typeof task.title === "string");
  } catch {
    return null;
  }
}

function formatCount(value: number) {
  return numberFormatter.format(value);
}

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
    if (!isDateModalOpen && !selectedTask) return;

    const previousOverflow = document.body.style.overflow;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;

      if (selectedTask) {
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
  }, [isDateModalOpen, selectedTask]);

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

  const storageLabel: Record<StorageState, string> = {
    checking: "بررسی ذخیره سازی",
    local: "ذخیره محلی",
    mongo: "MongoDB فعال",
    saving: "در حال ذخیره",
    error: "ذخیره محلی فعال",
  };

  return (
    <main className="app-shell">
      <section className="topbar" aria-label="خلاصه برنامه هفته">
        <div className="brand-block">
          <span className="brand-mark" aria-hidden="true" />
          <div>
            <p className="eyebrow">مدیریت کارهای هفتگی</p>
            <h1>هفته نگار</h1>
          </div>
        </div>

        <div className="top-actions">
          <span
            className={`storage-pill storage-${storageState}`}
            tabIndex={0}
            data-tooltip="داده ها در localstorage مرورگر ذخیره میشود">
            {storageLabel[storageState]}
          </span>
          <button
            className="icon-button"
            type="button"
            onClick={() =>
              setTheme((currentTheme) =>
                currentTheme === "dark" ? "light" : "dark",
              )
            }
            aria-label="تغییر حالت روشن و تاریک"
            title="تغییر حالت روشن و تاریک">
            {theme === "dark" ? "☾" : "☼"}
          </button>
        </div>
      </section>

      <section className="hero-panel">
        <button
          className="date-summary date-summary-button"
          type="button"
          onClick={() => setIsDateModalOpen(true)}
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

          <form className="free-work-form" onSubmit={handleFreeWorkSubmit}>
            <input
              value={freeWorkTitle}
              onChange={(event) => setFreeWorkTitle(event.target.value)}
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
                  onDragStart={(event: DragEvent<HTMLElement>) => {
                    event.dataTransfer.effectAllowed = "move";
                    setDraggedId(task.id);
                  }}
                  onDragEnd={() => {
                    setDraggedId(null);
                    setDragOverDay(null);
                  }}>
                  <span aria-hidden="true" />
                  <strong>{task.title}</strong>
                  <button type="button" onClick={() => deleteTask(task.id)}>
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

      <section className="workspace">
        <aside className="side-panel" aria-label="فرم و فیلترها">
          <form className="task-form" onSubmit={handleSubmit}>
            <div className="panel-heading">
              <p>{editingId ? "ویرایش کار" : "کار جدید"}</p>
              {editingId ? (
                <button
                  className="text-button"
                  type="button"
                  onClick={() => resetDraft()}>
                  انصراف
                </button>
              ) : null}
            </div>

            <label>
              عنوان
              <input
                value={draft.title}
                onChange={(event) =>
                  setDraft((current) => ({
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
                  setDraft((current) => ({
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
                    setDraft((current) => ({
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
                    setDraft((current) => ({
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
                  onClick={() =>
                    setDraft((current) => ({ ...current, status }))
                  }>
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
                    setDraft((current) => ({ ...current, priority }))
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

        <section className="board-zone" aria-label="برد هفتگی">
          <div className="calendar-toolbar">
            <div>
              <p>تقویم شمسی هفته</p>
              <strong>{weekRangeLabel}</strong>
            </div>
            <div className="week-controls">
              <button
                type="button"
                onClick={() => setWeekStart((date) => addDays(date, -7))}>
                هفته قبل
              </button>
              <button
                type="button"
                onClick={() => {
                  const today = new Date();
                  setWeekStart(getSaturdayStart(today));
                  setDraft((current) => ({
                    ...current,
                    dueDate: toLocalIso(today),
                  }));
                }}>
                امروز
              </button>
              <button
                type="button"
                onClick={() => setWeekStart((date) => addDays(date, 7))}>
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
                onClick={() =>
                  setDraft((current) => ({ ...current, dueDate: day.iso }))
                }>
                <span>{day.label}</span>
                <strong>{day.jalali}</strong>
              </button>
            ))}
          </div>

          <div
            className={`board-scroll ${isBoardPanning ? "is-panning" : ""}`}
            ref={boardScrollRef}
            onPointerDown={handleBoardPointerDown}
            onPointerMove={handleBoardPointerMove}
            onPointerUp={stopBoardPanning}
            onPointerCancel={stopBoardPanning}
            onPointerLeave={(event) => {
              if (isBoardPanning) stopBoardPanning(event);
            }}>
            <div className="week-board">
              {weekDays.map((day) => {
                const dayTasks = tasksByDay.get(day.iso) ?? [];
                const isDropTarget = dragOverDay === day.iso;

                return (
                  <section
                    key={day.iso}
                    className={`day-column ${day.iso === todayIso ? "is-today" : ""} ${
                      isDropTarget ? "is-drop-target" : ""
                    }`}
                    onDragOver={(event) => {
                      event.preventDefault();
                      setDragOverDay(day.iso);
                    }}
                    onDragLeave={() => setDragOverDay(null)}
                    onDrop={() => handleDrop(day.iso)}>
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
                            onClick={() => setSelectedTaskId(task.id)}
                            onKeyDown={(event) => {
                              if (event.key !== "Enter" && event.key !== " ") {
                                return;
                              }

                              event.preventDefault();
                              setSelectedTaskId(task.id);
                            }}
                            onDragStart={(event: DragEvent<HTMLElement>) => {
                              event.dataTransfer.effectAllowed = "move";
                              setDraggedId(task.id);
                            }}
                            onDragEnd={() => {
                              setDraggedId(null);
                              setDragOverDay(null);
                            }}>
                            <div className="task-card-top">
                              <span className="priority-dot" />
                              <time>{task.time || "بدون ساعت"}</time>
                            </div>

                            <h2>{task.title}</h2>
                            {task.description ? (
                              <p>{task.description}</p>
                            ) : null}

                            <div className="task-meta">
                              <span>{STATUS_LABELS[task.status]}</span>
                              <span>{PRIORITY_LABELS[task.priority]}</span>
                            </div>

                            <div className="card-actions">
                              <select
                                aria-label="تغییر وضعیت"
                                value={task.status}
                                onChange={(event) =>
                                  updateTask(task.id, {
                                    status: event.target.value as TaskStatus,
                                  })
                                }>
                                {STATUS_OPTIONS.map((status) => (
                                  <option key={status} value={status}>
                                    {STATUS_LABELS[status]}
                                  </option>
                                ))}
                              </select>
                              <button
                                type="button"
                                onClick={() => editTask(task)}>
                                ویرایش
                              </button>
                              <button
                                type="button"
                                onClick={() => deleteTask(task.id)}>
                                حذف
                              </button>
                            </div>
                          </article>
                        ))
                      ) : (
                        <button
                          className="empty-day"
                          type="button"
                          onClick={() =>
                            setDraft((current) => ({
                              ...current,
                              dueDate: day.iso,
                            }))
                          }>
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
      </section>

      {isDateModalOpen ? (
        <div
          className="modal-backdrop"
          role="presentation"
          onMouseDown={() => setIsDateModalOpen(false)}>
          <section
            className="date-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="date-modal-title"
            onMouseDown={(event) => event.stopPropagation()}>
            <header className="date-modal-header">
              <div>
                <p>نمای سال کامل</p>
                <h2 id="date-modal-title">
                  تقویم سال {numberFormatter.format(calendarYear)}
                </h2>
              </div>

              <div className="date-modal-actions">
                <button
                  type="button"
                  onClick={() => setCalendarYear((year) => year - 1)}>
                  سال قبل
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setCalendarYear(getPersianDateParts(new Date()).year)
                  }>
                  امسال
                </button>
                <button
                  type="button"
                  onClick={() => setCalendarYear((year) => year + 1)}>
                  سال بعد
                </button>
                <button
                  className="close-button"
                  type="button"
                  onClick={() => setIsDateModalOpen(false)}
                  aria-label="بستن تقویم"
                  title="بستن تقویم">
                  ×
                </button>
              </div>
            </header>

            <div className="year-calendar" aria-label="همه ماه های سال">
              {yearMonths.map((month) => {
                const monthTaskCount = month.days.reduce(
                  (total, day) => total + (taskCountByDate.get(day.iso) ?? 0),
                  0,
                );

                return (
                  <section className="year-month" key={month.month}>
                    <header>
                      <div>
                        <p>ماه {numberFormatter.format(month.month)}</p>
                        <strong>{month.name}</strong>
                      </div>
                      <span>{formatCount(monthTaskCount)}</span>
                    </header>

                    <div className="month-weekdays" aria-hidden="true">
                      {WEEK_DAYS_SHORT.map((day) => (
                        <span key={day}>{day}</span>
                      ))}
                    </div>

                    <div className="month-grid">
                      {Array.from({ length: month.firstOffset }, (_, index) => (
                        <span
                          className="month-empty"
                          key={`empty-${month.month}-${index}`}
                        />
                      ))}
                      {month.days.map((day) => {
                        const count = taskCountByDate.get(day.iso) ?? 0;
                        const isToday = day.iso === todayIso;
                        const isSelectedWeek = selectedWeekIsoSet.has(day.iso);
                        const isDraftDate = draft.dueDate === day.iso;

                        return (
                          <button
                            key={day.iso}
                            className={`${isToday ? "is-today" : ""} ${
                              isSelectedWeek ? "is-selected-week" : ""
                            } ${isDraftDate ? "is-draft-date" : ""}`}
                            type="button"
                            onClick={() => selectCalendarDate(day)}
                            aria-label={`${day.persianDay} ${month.name} ${day.persianYear}`}>
                            <span>
                              {numberFormatter.format(day.persianDay)}
                            </span>
                            {count ? <small>{formatCount(count)}</small> : null}
                          </button>
                        );
                      })}
                    </div>
                  </section>
                );
              })}
            </div>
          </section>
        </div>
      ) : null}

      {selectedTask ? (
        <div
          className="modal-backdrop"
          role="presentation"
          onMouseDown={() => setSelectedTaskId(null)}>
          <section
            className="task-detail-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="task-detail-title"
            onMouseDown={(event) => event.stopPropagation()}>
            <header
              className={`task-detail-header task-detail-priority-${selectedTask.priority}`}>
              <div>
                <p>{STATUS_LABELS[selectedTask.status]}</p>
                <h2 id="task-detail-title">{selectedTask.title}</h2>
              </div>
              <button
                className="close-button"
                type="button"
                onClick={() => setSelectedTaskId(null)}
                aria-label="بستن جزئیات کار"
                title="بستن جزئیات کار">
                ×
              </button>
            </header>

            <div className="task-detail-body">
              <dl className="task-detail-grid">
                <div>
                  <dt>زمان</dt>
                  <dd>{selectedTask.time || "بدون ساعت"}</dd>
                </div>
                <div>
                  <dt>روز</dt>
                  <dd>
                    {weekDays.find((day) => day.iso === selectedTask.dueDate)
                      ?.label ?? "بدون روز"}
                  </dd>
                </div>
                <div>
                  <dt>تاریخ</dt>
                  <dd>
                    {weekDays.find((day) => day.iso === selectedTask.dueDate)
                      ?.jalali ?? "مشخص نشده"}
                  </dd>
                </div>
                <div>
                  <dt>اولویت</dt>
                  <dd>{PRIORITY_LABELS[selectedTask.priority]}</dd>
                </div>
              </dl>

              <section className="task-detail-description">
                <p>شرح کار</p>
                <strong>
                  {selectedTask.description || "برای این کار توضیحی ثبت نشده است."}
                </strong>
              </section>
            </div>

            <footer className="task-detail-actions">
              <button type="button" onClick={() => editTask(selectedTask)}>
                ویرایش
              </button>
              <button
                type="button"
                onClick={() => deleteTask(selectedTask.id)}>
                حذف
              </button>
            </footer>
          </section>
        </div>
      ) : null}
    </main>
  );
}
