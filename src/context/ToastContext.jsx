import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { AlertCircle, CheckCircle2, Info } from 'lucide-react';

const ToastContext = createContext(null);

let toastId = 0;

export function ToastProvider({ children }) {
    const [toast, setToast] = useState(null);

    useEffect(() => {
        if (!toast) return undefined;
        const timer = setTimeout(() => setToast(null), toast.type === 'error' ? 5200 : 3600);
        return () => clearTimeout(timer);
    }, [toast]);

    const notify = useCallback((message, type = 'success') => {
        toastId += 1;
        setToast({ id: toastId, message, type });
    }, []);

    const value = useMemo(
        () => ({
            notify,
            success: (message) => notify(message, 'success'),
            error: (message) => notify(message, 'error'),
            info: (message) => notify(message, 'info'),
        }),
        [notify]
    );

    const Icon = toast?.type === 'error' ? AlertCircle : toast?.type === 'info' ? Info : CheckCircle2;

    return (
        <ToastContext.Provider value={value}>
            {children}
            {toast && (
                <div role="status" className={`toast toast-${toast.type}`} aria-live="polite">
                    <Icon size={19} /> {toast.message}
                </div>
            )}
        </ToastContext.Provider>
    );
}

export function useToast() {
    const context = useContext(ToastContext);
    if (!context) throw new Error('useToast harus dipakai di dalam ToastProvider');
    return context;
}
