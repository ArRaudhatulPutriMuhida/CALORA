import { Link } from 'react-router-dom';
import { AlertTriangle, ArrowRight, Database, FileCode2, KeyRound, ServerCog, TerminalSquare } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

const STEPS = [
    {
        icon: FileCode2,
        title: '1. Buat file .env',
        body: 'Salin .env.example menjadi .env, lalu isi VITE_SUPABASE_URL dan VITE_SUPABASE_ANON_KEY dari Supabase Dashboard → Project Settings → API. Jangan pernah memakai service_role key di frontend.',
        code: 'VITE_SUPABASE_URL=https://PROJECT.supabase.co\nVITE_SUPABASE_ANON_KEY=ANON_KEY',
    },
    {
        icon: Database,
        title: '2. Jalankan migration & seed',
        body: 'Lewat Supabase CLI: supabase link lalu supabase db push, kemudian jalankan supabase/seed.sql. Alternatif: tempel isi supabase/migrations/*.sql dan seed.sql ke SQL Editor secara berurutan.',
        code: 'supabase db push\n# lalu jalankan supabase/seed.sql',
    },
    {
        icon: KeyRound,
        title: '3. Buat akun & role',
        body: 'Jalankan script seed demo di lokal (memakai service role key hanya di terminal, tidak di browser) untuk membuat akun admin pertama. Setelah Edge Function aktif, akun lain dibuat dari halaman Manajemen Pengguna. Jangan membuat user langsung dari Dashboard karena trigger menolak user tanpa app_metadata.role.',
        code: 'npm run seed:demo',
    },
    {
        icon: ServerCog,
        title: '4. Deploy Edge Function admin-users',
        body: 'Diperlukan untuk membuat/menghapus akun dari halaman Manajemen Pengguna. Service role key tersedia otomatis di server Supabase.',
        code: 'supabase functions deploy admin-users',
    },
];

export default function Setup() {
    const { configured } = useAuth();

    return (
        <div className="setup-page">
            <div className="setup-header">
                <span className="brandmark"><TerminalSquare size={26} /></span>
                <div>
                    <span className="eyebrow">KONFIGURASI BACKEND</span>
                    <h1>Supabase belum terhubung</h1>
                    <p className="muted">
                        CALORA memerlukan Supabase sebagai backend, database, dan layanan autentikasi.
                        Ikuti langkah berikut, lalu restart <code>npm run dev</code>.
                    </p>
                </div>
            </div>

            {configured ? (
                <div className="notice success">
                    <AlertTriangle size={18} />
                    Konfigurasi environment sudah terdeteksi. Buka <Link to="/login">halaman login</Link>.
                </div>
            ) : (
                <div className="notice warning">
                    <AlertTriangle size={18} />
                    File <code>.env</code> belum berisi URL dan anon key Supabase yang valid.
                </div>
            )}

            <div className="setup-steps">
                {STEPS.map(({ icon: Icon, title, body, code }) => (
                    <section className="card setup-step" key={title}>
                        <span className="setup-step-icon"><Icon size={21} /></span>
                        <div>
                            <h3>{title}</h3>
                            <p>{body}</p>
                            <pre>{code}</pre>
                        </div>
                    </section>
                ))}
            </div>

            <div className="setup-footer">
                <p className="muted">
                    Dokumentasi lengkap: <code>docs/SUPABASE_SETUP.md</code>,{' '}
                    <code>docs/DATABASE.md</code>, dan <code>docs/TESTING.md</code>.
                </p>
                <Link className="btn primary" to="/login">
                    Saya sudah mengonfigurasi <ArrowRight size={16} />
                </Link>
            </div>
        </div>
    );
}
