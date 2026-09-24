import { createContext, useContext, useState, useCallback, useMemo, useEffect } from "react";
import ToastContainer from "../components/ui/Toast";
import { setShowToast } from "../api/toastEmitter";

const ToastContext = createContext(null);

export { ToastContext };

let toastId = 0;

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const showToast = useCallback((message, type = "info", duration = 4000) => {
    const id = ++toastId;
    setToasts((prev) => [...prev, { id, message, type, duration }]);
  }, []);

  useEffect(() => {
    setShowToast(showToast);
  }, [showToast]);

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const ctxValue = useMemo(() => ({ showToast }), [showToast]);

  return (
    <ToastContext.Provider value={ctxValue}>
      {children}
      <ToastContainer toasts={toasts} onRemove={removeToast} />
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be used within ToastProvider");
  return ctx;
}
