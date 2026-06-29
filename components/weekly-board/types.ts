export type TaskStatus = "todo" | "doing" | "done";
export type TaskPriority = "low" | "normal" | "high";

export type Task = {
  id: string;
  title: string;
  description: string;
  dueDate: string;
  time: string;
  status: TaskStatus;
  priority: TaskPriority;
  createdAt: string;
};

export type TaskDraft = {
  title: string;
  description: string;
  dueDate: string;
  time: string;
  status: TaskStatus;
  priority: TaskPriority;
};

export type StorageState = "checking" | "local" | "mongo" | "saving" | "error";

export type PersianCalendarDay = {
  date: Date;
  iso: string;
  persianYear: number;
  persianMonth: number;
  persianDay: number;
};

export type PersianCalendarMonth = {
  month: number;
  name: string;
  firstOffset: number;
  days: PersianCalendarDay[];
};

export type WeekDay = {
  date: Date;
  iso: string;
  label: string;
  jalali: string;
};
