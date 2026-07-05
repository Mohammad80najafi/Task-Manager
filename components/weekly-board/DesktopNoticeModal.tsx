type DesktopNoticeModalProps = {
  onClose: () => void;
};

export function DesktopNoticeModal({ onClose }: DesktopNoticeModalProps) {
  return (
    <div
      className="desktop-notice-backdrop"
      role="presentation"
      onMouseDown={onClose}>
      <section
        className="desktop-notice-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="desktop-notice-title"
        onMouseDown={(event) => event.stopPropagation()}>
        <p id="desktop-notice-title">
          برای تجربه بهتر لطفا از نسخه دسکتاپ استفاده کنید
        </p>
        <p>with ❤️ Mohammad Najafi - 2026</p>
        <button type="button" onClick={onClose}>
          متوجه شدم
        </button>
      </section>
    </div>
  );
}
