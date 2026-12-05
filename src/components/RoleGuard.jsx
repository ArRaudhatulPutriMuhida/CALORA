import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export default function RoleGuard({ roles, children }) {
    const { role } = useAuth();
    if (!role) return <Navigate to="/login" replace />;
    if (!roles.includes(role)) return <Navigate to="/unauthorized" replace />;
    return children;
}
