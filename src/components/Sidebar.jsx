import { NavLink } from 'react-router-dom';
import {
    BookOpen,
    Calculator,
    ChevronRight,
    HeartPulse,
    LayoutDashboard,
    Leaf,
    LogOut,
    PieChart,
    ScrollText,
    Users,
    UtensilsCrossed,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { roleLabel } from '../utils/format.js';

const NAV_ITEMS = [
    { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard', roles: ['admin', 'hospital', 'mbg'] },
    { to: '/hospital',  icon: HeartPulse,       label: 'Hospital Nutrition',    roles: ['admin', 'hospital'] },
    { to: '/mbg',       icon: Calculator,        label: 'MBG Planner',           roles: ['admin', 'mbg'] },
    { to: '/recipes',   icon: BookOpen,           label: 'Recipe Management',     roles: ['admin'] },
    { to: '/foods',     icon: UtensilsCrossed,    label: 'Food Management',       roles: ['admin'] },
    { to: '/reports',   icon: ScrollText,         label: 'Laporan & Export',      roles: ['admin', 'hospital', 'mbg'] },
    { to: '/monitoring',icon: PieChart,           label: 'Monitoring',            roles: ['admin'] },
    { to: '/users',     icon: Users,              label: 'Manajemen Pengguna',    roles: ['admin'] },
];

export default function Sidebar({ open, close }) {
    const { profile, role, signOut } = useAuth();
    const items = NAV_ITEMS.filter((item) => role && item.roles.includes(role));

    return (
        <>
            <div className={`scrim ${open ? 'show' : ''}`} onClick={close} />
            <aside className={`sidebar ${open ? 'open' : ''}`}>
                <div className="brand">
                    <span className="brandmark"><Leaf size={23} /></span>
                    <span>CALORA<small>SMART NUTRITION</small></span>
                </div>

                <nav>
                    {items.map(({ to, icon: Icon, label }) => (
                        <NavLink
                            key={to}
                            to={to}
                            onClick={close}
                            className={({ isActive }) => `navlink ${isActive ? 'active' : ''}`}
                        >
                            <Icon size={19} />
                            {label}
                            <ChevronRight className="chevron" size={15} />
                        </NavLink>
                    ))}
                </nav>

                <div className="sidebar-bottom">
                    <span className="sidebar-user-avatar">
                        {(profile?.fullName || 'C').split(/\s+/).slice(0, 2).map((x) => x[0]).join('')}
                    </span>
                    <b>{profile?.fullName || 'Pengguna CALORA'}</b>
                    <p>{roleLabel(role)}</p>
                    <button type="button" className="sidebar-logout" onClick={signOut}>
                        <LogOut size={15} /> Keluar
                    </button>
                </div>
            </aside>
        </>
    );
}
