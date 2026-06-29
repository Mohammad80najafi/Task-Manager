import type { Task, TaskDraft, TaskStatus } from "./types";
import { addDays, toLocalIso } from "./date-utils";

export function makeId() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }

  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

export function makeInitialTasks(weekStart: Date): Task[] {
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

export function emptyDraft(dueDate: string): TaskDraft {
  return {
    title: "",
    description: "",
    dueDate,
    time: "09:00",
    status: "todo",
    priority: "normal",
  };
}

export function sortTasks(tasks: Task[]) {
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

export function parseStoredTasks(value: string | null) {
  if (!value) return null;

  try {
    const parsed = JSON.parse(value) as Task[];
    if (!Array.isArray(parsed)) return null;
    return parsed.filter((task) => task && typeof task.title === "string");
  } catch {
    return null;
  }
}
