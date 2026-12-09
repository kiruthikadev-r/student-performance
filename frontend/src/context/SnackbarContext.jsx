import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { CheckCircle2, XCircle, Info, X } from "lucide-react";
import { subscribeErrors } from "../utils/errorBus";

const SnackbarContext = createContext(null);

const STYLES = {
  success: { bg: "bg-emerald-600", icon: CheckCircle2 },
  error: { bg: "bg-red-600", icon: XCircle },
  info: { bg: "bg-brand-600", icon: Info },
};

export function SnackbarProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const show = useCallback((message, severity = "success") => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t, { id, message, severity }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4000);
  }, []);

  useEffect(() => subscribeErrors((message) => show(message, "error")), [show]);

  return (
    <SnackbarContext.Provider value={{ show }}>
      {children}
      <div className="fixed top-4 right-4 z-[100] space-y-2 w-80">
        {toasts.map((t) => {
          const { bg, icon: Icon } = STYLES[t.severity] || STYLES.info;
          return (
            <div key={t.id} className={`${bg} text-white rounded-lg shadow-lg px-4 py-3 flex items-start gap-2 text-sm`}>
              <Icon size={18} className="shrink-0 mt-0.5" />
              <span className="flex-1">{t.message}</span>
              <button onClick={() => setToasts((ts) => ts.filter((x) => x.id !== t.id))}>
                <X size={15} />
              </button>
            </div>
          );
        })}
      </div>
    </SnackbarContext.Provider>
  );
}

export function useSnackbar() {
  return useContext(SnackbarContext);
}
