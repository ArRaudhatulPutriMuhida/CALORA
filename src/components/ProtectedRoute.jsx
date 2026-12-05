import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { Loader2, ShieldAlert } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

export function PageLoading({ label = 'Memuat data CALORA...' }) {
    return (
        <div className="page-state">
            <Loader2 className="spin" size={34} />
            <p>{label}</p>
        </div>
    );
}

export default function ProtectedRoute() {
    const { configured, loading, session, profile, authError, signOut } = useAuth();
    const location = useLocation();

    if (!configured) return <Navigate to="/setup" replace />;
    if (loading) return <PageLoading label="Memeriksa sesi dan hak akses..." />;
    if (!session) {
        return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
    }

    if (!profile) {
        return (
            <div className="standalone-center">
                <div className="card auth-problem">
                    <ShieldAlert size={40} />
                    <h2>Profil tidak dapat dimuat</h2>
                    <p className="muted">
                        {authError || 'Akun belum memiliki profil CALORA. Hubungi admin untuk melengkapi data akun.'}
                    </p>
                    <button type="button" className="btn primary" onClick={signOut}>
                        Keluar
                    </button>
                </div>
            </div>
        );
    }

    return <Outlet />;
}
