import { PERSIAN_MONTH_NAMES } from "./constants";
import type { PersianCalendarDay, PersianCalendarMonth } from "./types";

export const dateFormatter = new Intl.DateTimeFormat("fa-IR-u-ca-persian", {
  day: "numeric",
  month: "long",
});

export const fullDateFormatter = new Intl.DateTimeFormat("fa-IR-u-ca-persian", {
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
});

export const numberFormatter = new Intl.NumberFormat("fa-IR");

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

export function getPersianDateParts(date: Date) {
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

export function toLocalIso(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function addDays(date: Date, amount: number) {
  const next = new Date(date);
  next.setDate(next.getDate() + amount);
  return next;
}

export function getSaturdayStart(date: Date) {
  const start = new Date(date);
  start.setHours(0, 0, 0, 0);
  const diffFromSaturday = (start.getDay() + 1) % 7;
  start.setDate(start.getDate() - diffFromSaturday);
  return start;
}

export function makePersianYearMonths(year: number): PersianCalendarMonth[] {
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

export function formatCount(value: number) {
  return numberFormatter.format(value);
}
