import { AlertTriangle, Loader2, RefreshCcw } from 'lucide-react';

export function DataLoading({ label = 'Memuat data...' }) {
    return (
        <div className="page-state">
            <Loader2 className="spin" size={32} />
            <p>{label}</p>
        </div>
    );
}

export function DataError({ message, onRetry }) {
    return (
        <div className="page-state page-state-error">
            <AlertTriangle size={34} />
            <h3>Data gagal dimuat</h3>
            <p>{message || 'Terjadi kesalahan saat menghubungi database.'}</p>
            {onRetry && (
                <button type="button" className="btn primary" onClick={onRetry}>
                    <RefreshCcw size={16} /> Coba lagi
                </button>
            )}
        </div>
    );
}

export function EmptyState({ icon: Icon, title, description, action }) {
    return (
        <div className="empty-state">
            {Icon && <Icon size={34} />}
            <b>{title}</b>
            {description && <p className="muted">{description}</p>}
            {action}
        </div>
    );
}
