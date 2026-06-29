import type { StorageState } from "./types";
import { STORAGE_LABEL } from "./constants";

type TopBarProps = {
  storageState: StorageState;
  theme: "dark" | "light";
  onToggleTheme: () => void;
};

export function TopBar({ storageState, theme, onToggleTheme }: TopBarProps) {
  return (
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
          {STORAGE_LABEL[storageState]}
        </span>
        <button
          className="icon-button"
          type="button"
          onClick={onToggleTheme}
          aria-label="تغییر حالت روشن و تاریک"
          title="تغییر حالت روشن و تاریک">
          {theme === "dark" ? "☾" : "☼"}
        </button>
      </div>
    </section>
  );
}
