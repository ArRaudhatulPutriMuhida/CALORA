import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import {
    AlertCircle,
    ArrowRight,
    CheckCircle2,
    Eye,
    EyeOff,
    HeartPulse,
    Leaf,
    Loader2,
    LockKeyhole,
    ShieldCheck,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

export default function Login() {
    const { configured, session, profile, signIn, authError } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [formError, setFormError] = useState('');

    if (!configured) return <Navigate to="/setup" replace />;
    if (session && profile) {
        const target = location.state?.from || '/dashboard';
        return <Navigate to={target} replace />;
    }

    async function handleSubmit(event) {
        event.preventDefault();
        setFormError('');

        if (!email.trim() || !password) {
            setFormError('Email dan password wajib diisi.');
            return;
        }
        if (password.length < 6) {
            setFormError('Password minimal 6 karakter.');
            return;
        }

        setSubmitting(true);
        try {
            await signIn(email, password);
            navigate(location.state?.from || '/dashboard', { replace: true });
        } catch (error) {
            setFormError(error.message);
        } finally {
            setSubmitting(false);
        }
    }

    return (
        <div className="login-page">
            <aside className="login-brand-panel">
                <Link to="/" className="login-brand">
                    <span className="brandmark"><Leaf size={26} /></span>
                    CALORA
                </Link>
                <div>
                    <span className="eyebrow">SMART NUTRITION MANAGEMENT</span>
                    <h1>Gizi terencana,<br /><em>akses terkelola.</em></h1>
                    <p>
                        Satu platform untuk perencanaan gizi rumah sakit dan program Makan Bergizi
                        Gratis, dengan data terpusat dan hak akses sesuai peran.
                    </p>
                    <ul className="login-feature-list">
                        <li><ShieldCheck size={18} /> Autentikasi & role-based access</li>
                        <li><HeartPulse size={18} /> Data pasien dan rencana diet terpusat</li>
                        <li><CheckCircle2 size={18} /> Rekomendasi menu berbasis aturan</li>
                    </ul>
                </div>
                <small>© 2026 CALORA</small>
            </aside>

            <main className="login-form-panel">
                <div className="login-card">
                    <span className="login-lock"><LockKeyhole size={22} /></span>
                    <h2>Masuk ke CALORA</h2>
                    <p className="muted">Gunakan akun yang diberikan oleh admin.</p>

                    {(formError || authError) && (
                        <div className="alert-banner error" role="alert">
                            <AlertCircle size={17} />
                            <span>{formError || authError}</span>
                        </div>
                    )}

                    <form onSubmit={handleSubmit} className="login-form" noValidate>
                        <label>
                            Email
                            <input
                                type="email"
                                autoComplete="email"
                                placeholder="nama@instansi.id"
                                value={email}
                                onChange={(event) => setEmail(event.target.value)}
                                disabled={submitting}
                                required
                            />
                        </label>

                        <label>
                            Password
                            <span className="password-input">
                                <input
                                    type={showPassword ? 'text' : 'password'}
                                    autoComplete="current-password"
                                    placeholder="Masukkan password"
                                    value={password}
                                    onChange={(event) => setPassword(event.target.value)}
                                    disabled={submitting}
                                    required
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowPassword((value) => !value)}
                                    aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
                                    title={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
                                >
                                    {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                                </button>
                            </span>
                        </label>

                        <button type="submit" className="btn primary full" disabled={submitting}>
                            {submitting ? <Loader2 className="spin" size={17} /> : <LockKeyhole size={17} />}
                            {submitting ? 'Memeriksa akun...' : 'Masuk'}
                        </button>
                    </form>

                    <div className="login-help">
                        <p>
                            Belum punya akun? Akun dibuat oleh admin melalui menu
                            <b> Manajemen Pengguna</b>. Jika baru pertama kali menyiapkan project, lihat
                            <Link to="/setup"> panduan konfigurasi</Link>.
                        </p>
                        <Link to="/" className="login-back">Kembali ke beranda <ArrowRight size={15} /></Link>
                    </div>
                </div>
            </main>
        </div>
    );
}
