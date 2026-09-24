let _showToast = null;

export function setShowToast(fn) {
  _showToast = fn;
}

const toastEmitter = {
  success: (msg) => _showToast?.(msg, "success"),
  error: (msg) => _showToast?.(msg, "error"),
  info: (msg) => _showToast?.(msg, "info"),
  warning: (msg) => _showToast?.(msg, "warning"),
};

export default toastEmitter;
