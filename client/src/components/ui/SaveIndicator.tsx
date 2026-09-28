export type SaveStatus = "idle" | "dirty" | "saving" | "saved";

const STATUS_STYLES: Record<string, { bgFill: string; text: string; dot: string }> = {
  idle: {
    bgFill: "var(--color-idle-bg)",
    text: "text-[var(--color-idle-text)]",
    dot: "bg-[var(--color-idle-text)]",
  },
  dirty: {
    bgFill: "var(--color-warning-bg)",
    text: "text-[var(--color-warning-text)]",
    dot: "bg-[var(--color-warning-text)]",
  },
  saving: {
    bgFill: "var(--color-info-bg)",
    text: "text-[var(--color-info-text)]",
    dot: "bg-[var(--color-info-text)] animate-pulse",
  },
  saved: {
    bgFill: "var(--color-success-bg)",
    text: "text-[var(--color-success-text)]",
    dot: "bg-[var(--color-success-text)]",
  },
};

const STATUS_LABELS: Record<string, string> = {
  idle: "",
  dirty: "Unsaved changes",
  saving: "Saving...",
  saved: "Saved",
};

const SaveIndicator = ({ status = "idle" }: { status?: SaveStatus }) => {
  if (status === "idle") return null;
  const style = STATUS_STYLES[status] || STATUS_STYLES.idle;

  return (
    <div
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[10px] font-medium ${style.text}`}
      style={{ background: style.bgFill }}
    >
      <div className={`w-1.5 h-1.5 rounded-full ${style.dot}`} />
      <span>{STATUS_LABELS[status]}</span>
    </div>
  );
};

export default SaveIndicator;
