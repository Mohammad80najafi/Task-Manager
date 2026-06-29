import type { PersianCalendarDay, PersianCalendarMonth } from "./types";
import { WEEK_DAYS_SHORT } from "./constants";
import { formatCount, numberFormatter } from "./date-utils";

type DateModalProps = {
  calendarYear: number;
  draftDueDate: string;
  selectedWeekIsoSet: Set<string>;
  taskCountByDate: Map<string, number>;
  todayIso: string;
  yearMonths: PersianCalendarMonth[];
  onClose: () => void;
  onSelectDate: (day: PersianCalendarDay) => void;
  onSetCalendarYear: (updater: (year: number) => number) => void;
  onSetCurrentYear: () => void;
};

export function DateModal({
  calendarYear,
  draftDueDate,
  selectedWeekIsoSet,
  taskCountByDate,
  todayIso,
  yearMonths,
  onClose,
  onSelectDate,
  onSetCalendarYear,
  onSetCurrentYear,
}: DateModalProps) {
  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={onClose}>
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
            <button type="button" onClick={() => onSetCalendarYear((year) => year - 1)}>
              سال قبل
            </button>
            <button type="button" onClick={onSetCurrentYear}>
              امسال
            </button>
            <button type="button" onClick={() => onSetCalendarYear((year) => year + 1)}>
              سال بعد
            </button>
            <button
              className="close-button"
              type="button"
              onClick={onClose}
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
                    const isDraftDate = draftDueDate === day.iso;

                    return (
                      <button
                        key={day.iso}
                        className={`${isToday ? "is-today" : ""} ${
                          isSelectedWeek ? "is-selected-week" : ""
                        } ${isDraftDate ? "is-draft-date" : ""}`}
                        type="button"
                        onClick={() => onSelectDate(day)}
                        aria-label={`${day.persianDay} ${month.name} ${day.persianYear}`}>
                        <span>{numberFormatter.format(day.persianDay)}</span>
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
  );
}
