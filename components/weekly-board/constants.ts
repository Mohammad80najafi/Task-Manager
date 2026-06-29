import type { TaskPriority, TaskStatus } from "./types";

export const STORAGE_KEY = "haftehnegar.tasks.v1";
export const THEME_KEY = "haftehnegar.theme";

export const WEEK_DAYS = [
  "شنبه",
  "یکشنبه",
  "دوشنبه",
  "سه شنبه",
  "چهارشنبه",
  "پنجشنبه",
  "جمعه",
];

export const WEEK_DAYS_SHORT = ["ش", "ی", "د", "س", "چ", "پ", "ج"];

export const PERSIAN_MONTH_NAMES = [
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

export const STATUS_LABELS: Record<TaskStatus, string> = {
  todo: "انجام نشده",
  doing: "در حال انجام",
  done: "انجام شده",
};

export const PRIORITY_LABELS: Record<TaskPriority, string> = {
  low: "کم",
  normal: "معمولی",
  high: "زیاد",
};

export const STATUS_OPTIONS = Object.keys(STATUS_LABELS) as TaskStatus[];
export const PRIORITY_OPTIONS = Object.keys(PRIORITY_LABELS) as TaskPriority[];

export const STORAGE_LABEL: Record<
  "checking" | "local" | "mongo" | "saving" | "error",
  string
> = {
  checking: "بررسی ذخیره سازی",
  local: "ذخیره محلی",
  mongo: "MongoDB فعال",
  saving: "در حال ذخیره",
  error: "ذخیره محلی فعال",
};
