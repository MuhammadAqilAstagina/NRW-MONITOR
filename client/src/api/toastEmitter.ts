export type ToastType = "success" | "error" | "info" | "warning";

type ShowToastFn = (message: string, type?: ToastType, duration?: number) => void;

let _showToast: ShowToastFn | null = null;

export function setShowToast(fn: ShowToastFn): void {
  _showToast = fn;
}

const toastEmitter = {
  success: (msg: string) => _showToast?.(msg, "success"),
  error: (msg: string) => _showToast?.(msg, "error"),
  info: (msg: string) => _showToast?.(msg, "info"),
  warning: (msg: string) => _showToast?.(msg, "warning"),
};

export default toastEmitter;
