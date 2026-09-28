import { useEffect } from "react";
import type { ToastItem as ToastItemData } from "../../context/ToastContext";

const TOAST_STYLES = {
  success: {
    bg: "border-[var(--color-success-border)]",
    text: "text-[var(--color-success-text)]",
    bgFill: "var(--color-success-bg)",
    icon: "✓",
  },
  error: {
    bg: "border-[var(--color-error-border)]",
    text: "text-[var(--color-error-text)]",
    bgFill: "var(--color-error-bg)",
    icon: "✕",
  },
  warning: {
    bg: "border-[var(--color-warning-border)]",
    text: "text-[var(--color-warning-text)]",
    bgFill: "var(--color-warning-bg)",
    icon: "⚠",
  },
  info: {
    bg: "border-[var(--color-info-border)]",
    text: "text-[var(--color-info-text)]",
    bgFill: "var(--color-info-bg)",
    icon: "ℹ",
  },
};

const ToastItem = ({
  toast,
  onRemove,
}: {
  toast: ToastItemData;
  onRemove: (id: number) => void;
}) => {
  const style = TOAST_STYLES[toast.type] || TOAST_STYLES.info;

  useEffect(() => {
    const timer = setTimeout(() => onRemove(toast.id), toast.duration || 4000);
    return () => clearTimeout(timer);
  }, [toast.id, toast.duration, onRemove]);

  return (
    <div
      className={`flex items-center gap-2 px-4 py-3 rounded-lg border shadow-lg ${style.bg} ${style.text} text-sm animate-slide-in`}
      style={{ background: style.bgFill }}
      role="alert"
    >
      <span className="text-base font-bold">{style.icon}</span>
      <span className="flex-1">{toast.message}</span>
      <button
        onClick={() => onRemove(toast.id)}
        className="ml-2 text-current opacity-50 hover:opacity-100 cursor-pointer bg-transparent border-none text-sm"
      >
        ✕
      </button>
    </div>
  );
};

const ToastContainer = ({
  toasts,
  onRemove,
}: {
  toasts: ToastItemData[];
  onRemove: (id: number) => void;
}) => {
  return (
    <div className="fixed top-4 right-4 z-50 flex flex-col gap-2 max-w-sm">
      {toasts.map((toast) => (
        <ToastItem key={toast.id} toast={toast} onRemove={onRemove} />
      ))}
    </div>
  );
};

export default ToastContainer;
