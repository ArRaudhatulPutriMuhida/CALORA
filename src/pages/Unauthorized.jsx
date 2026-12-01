import { Link } from 'react-router-dom';
import { ArrowRight, ShieldX } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { roleLabel } from '../utils/format.js';

export default function Unauthorized() {
    const { role } = useAuth();

    return (
        <div className="page-state page-state-error">
            <ShieldX size={44} />
            <h2>Akses ditolak</h2>
            <p>
                Role <b>{roleLabel(role)}</b> tidak memiliki izin untuk membuka halaman ini.
                Hak akses juga diperiksa di database melalui Row Level Security, sehingga mengubah
                URL tidak akan membuka data yang bukan hak Anda.
            </p>
            <div className="state-actions">
                <Link className="btn primary" to="/dashboard">
                    Ke Dashboard <ArrowRight size={16} />
                </Link>
            </div>
        </div>
    );
}
