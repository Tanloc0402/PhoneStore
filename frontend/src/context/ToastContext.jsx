import { createContext, useCallback, useMemo, useRef, useState } from 'react';
import { FiCheckCircle, FiAlertTriangle, FiInfo, FiXCircle, FiX } from 'react-icons/fi';

export const ToastContext = createContext(null);

const ICONS = {
  success: <FiCheckCircle />,
  error: <FiXCircle />,
  warning: <FiAlertTriangle />,
  info: <FiInfo />,
};

/** Thong bao nho goc phai man hinh, tu an sau vai giay. */
export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const idRef = useRef(0);

  const remove = useCallback((id) => setToasts((list) => list.filter((t) => t.id !== id)), []);

  const show = useCallback((type, message, duration = 3500) => {
    const id = ++idRef.current;
    setToasts((list) => [...list.slice(-4), { id, type, message }]);
    setTimeout(() => remove(id), duration);
  }, [remove]);

  const value = useMemo(() => ({
    success: (m) => show('success', m),
    error: (m) => show('error', m, 5000),
    warning: (m) => show('warning', m, 4500),
    info: (m) => show('info', m),
  }), [show]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="ps-toast-container" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={`ps-toast ps-toast-${t.type}`} role="alert">
            <span className="ps-toast-icon">{ICONS[t.type]}</span>
            <span className="flex-grow-1">{t.message}</span>
            <button type="button" className="btn btn-sm p-0 border-0 text-reset" onClick={() => remove(t.id)} aria-label="Đóng">
              <FiX />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}
