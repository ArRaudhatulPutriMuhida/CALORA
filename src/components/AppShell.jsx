import { useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { AlertCircle, Menu, RefreshCcw, LogOut } from 'lucide-react';
import Sidebar from './Sidebar.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useCaloraData } from '../context/DataContext.jsx';
import { initials, roleLabel } from '../utils/format.js';

const PAGE_LABELS = {
    '/dashboard':  'Dashboard',
    '/hospital':   'Hospital Nutrition',
    '/mbg':        'MBG Planner',
    '/recipes':    'Recipe Management',
    '/foods':      'Food Management',
    '/reports':    'Laporan & Export',
    '/monitoring': 'Monitoring',
    '/users':      'Manajemen Pengguna',
    '/unauthorized': 'Akses Ditolak',
};

export default function AppShell() {
    const { profile, role, signOut } = useAuth();
    const { error, refresh, refreshing } = useCaloraData();
    const location = useLocation();
    const [menuOpen, setMenuOpen] = useState(false);

    const pageLabel = PAGE_LABELS[location.pathname] || location.pathname.replace('/', '');

    return (
        <div className="app">
            <Sidebar open={menuOpen} close={() => setMenuOpen(false)} />

            <main className="main">
                <header className="topbar">
                    <button className="mobile-menu icon-button" onClick={() => setMenuOpen(true)} aria-label="Buka menu">
                        <Menu size={23} />
                    </button>

                    <div className="breadcrumb">
                        <span className="breadcrumb-brand">CALORA</span>
                        <span>/</span>
                        <b>{pageLabel}</b>
                    </div>

                    <div className="top-right">
                        {refreshing && (
                            <span className="sync-badge">
                                <RefreshCcw size={14} className="spin" /> Sinkronisasi
                            </span>
                        )}
                        <span className="top-role-tag">{roleLabel(role)}</span>
                        <span className="top-avatar" title={profile?.fullName || 'Pengguna'}>
                            {initials(profile?.fullName || 'CALORA')}
                        </span>
                        <button type="button" className="icon-button" title="Keluar" onClick={signOut}>
                            <LogOut size={18} />
                        </button>
                    </div>
                </header>

                <div className="content">
                    {error && (
                        <div className="alert-banner" role="alert">
                            <AlertCircle size={18} />
                            <span>{error}</span>
                            <button type="button" className="btn outline btn-sm" onClick={refresh}>
                                <RefreshCcw size={14} /> Muat ulang
                            </button>
                        </div>
                    )}
                    <Outlet />
                </div>

                <footer>© 2026 CALORA · Smart Nutrition System</footer>
            </main>
        </div>
    );
}
