import { Link, Navigate, Route, Routes } from 'react-router-dom';
import { SearchX } from 'lucide-react';
import { AuthProvider, useAuth } from './context/AuthContext.jsx';
import { DataProvider } from './context/DataContext.jsx';
import { ToastProvider } from './context/ToastContext.jsx';
import AppShell from './components/AppShell.jsx';
import ProtectedRoute, { PageLoading } from './components/ProtectedRoute.jsx';
import RoleGuard from './components/RoleGuard.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Foods from './pages/Foods.jsx';
import Hospital from './pages/Hospital.jsx';
import Login from './pages/Login.jsx';
import MBG from './pages/MBG.jsx';
import Monitoring from './pages/Monitoring.jsx';
import Recipes from './pages/Recipes.jsx';
import Reports from './pages/Reports.jsx';
import Setup from './pages/Setup.jsx';
import Unauthorized from './pages/Unauthorized.jsx';
import Users from './pages/Users.jsx';

function RootRedirect() {
    const { configured, loading, session, profile } = useAuth();
    if (configured && loading) return <PageLoading label="Memuat CALORA..." />;
    if (session && profile) return <Navigate to="/dashboard" replace />;
    return <Navigate to="/login" replace />;
}

function NotFound() {
    return (
        <div className="standalone-center">
            <div className="card page-state">
                <SearchX size={44} />
                <h2>Halaman tidak ditemukan</h2>
                <p className="muted">URL yang Anda buka tidak tersedia di CALORA.</p>
                <div className="state-actions">
                    <Link className="btn primary" to="/login">Masuk</Link>
                </div>
            </div>
        </div>
    );
}

function AppRoutes() {
    return (
        <Routes>
            <Route path="/" element={<RootRedirect />} />
            <Route path="/login" element={<Login />} />
            <Route path="/setup" element={<Setup />} />

            <Route element={<ProtectedRoute />}>
                <Route element={<DataProvider><AppShell /></DataProvider>}>
                    <Route path="/dashboard" element={<Dashboard />} />
                    <Route path="/hospital" element={<RoleGuard roles={['admin', 'hospital']}><Hospital /></RoleGuard>} />
                    <Route path="/mbg" element={<RoleGuard roles={['admin', 'mbg']}><MBG /></RoleGuard>} />
                    <Route path="/recipes" element={<RoleGuard roles={['admin']}><Recipes /></RoleGuard>} />
                    <Route path="/foods" element={<RoleGuard roles={['admin']}><Foods /></RoleGuard>} />
                    <Route path="/reports" element={<RoleGuard roles={['admin', 'hospital', 'mbg']}><Reports /></RoleGuard>} />
                    <Route path="/monitoring" element={<RoleGuard roles={['admin']}><Monitoring /></RoleGuard>} />
                    <Route path="/users" element={<RoleGuard roles={['admin']}><Users /></RoleGuard>} />
                    <Route path="/unauthorized" element={<Unauthorized />} />
                </Route>
            </Route>

            <Route path="*" element={<NotFound />} />
        </Routes>
    );
}

export default function App() {
    return (
        <ToastProvider>
            <AuthProvider>
                <AppRoutes />
            </AuthProvider>
        </ToastProvider>
    );
}
