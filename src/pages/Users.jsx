import { useEffect, useMemo, useState } from 'react';
import {
    CheckCircle2,
    HeartPulse,
    Info,
    KeyRound,
    Loader2,
    LockKeyhole,
    Plus,
    RefreshCcw,
    Search,
    ShieldCheck,
    Trash2,
    UserCog,
    UserX,
    X,
} from 'lucide-react';
import Card from '../components/Card.jsx';
import Heading from '../components/Heading.jsx';
import Tag from '../components/Tag.jsx';
import Stat from '../components/Stat.jsx';
import { DataError, DataLoading, EmptyState } from '../components/PageState.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { formatDate, initials, roleLabel } from '../utils/format.js';
import { invokeAdminUsers, listProfiles, updateProfileAdmin } from '../services/profileService.js';

const ROLES = ['admin', 'hospital', 'mbg'];

const emptyCreateForm = {
    full_name: '',
    email: '',
    password: '',
    role: 'mbg',
};

export default function Users() {
    const { profile: currentProfile } = useAuth();
    const toast = useToast();

    const [profiles, setProfiles] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [search, setSearch] = useState('');
    const [roleFilter, setRoleFilter] = useState('Semua');
    const [busyId, setBusyId] = useState('');
    const [showCreate, setShowCreate] = useState(false);
    const [createForm, setCreateForm] = useState(emptyCreateForm);
    const [creating, setCreating] = useState(false);
    const [showFailure, setShowFailure] = useState(null);

    async function loadProfiles({ silent = false } = {}) {
        if (!silent) setLoading(true);
        setError('');
        try {
            setProfiles(await listProfiles());
        } catch (loadError) {
            setError(loadError.message);
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        loadProfiles();
    }, []);

    const filtered = useMemo(
        () =>
            profiles.filter((profile) => {
                const matchSearch = `${profile.fullName} ${profile.email}`
                    .toLowerCase()
                    .includes(search.toLowerCase());
                const matchRole = roleFilter === 'Semua' || profile.role === roleFilter;
                return matchSearch && matchRole;
            }),
        [profiles, search, roleFilter]
    );

    const stats = useMemo(
        () => ({
            total: profiles.length,
            active: profiles.filter((profile) => profile.isActive).length,
            admins: profiles.filter((profile) => profile.role === 'admin').length,
            hospital: profiles.filter((profile) => profile.role === 'hospital').length,
            mbg: profiles.filter((profile) => profile.role === 'mbg').length,
        }),
        [profiles]
    );

    async function handleRoleChange(profile, nextRole) {
        if (profile.role === nextRole) return;
        if (profile.id === currentProfile.id && nextRole !== 'admin') {
            toast.error('Anda tidak dapat menurunkan role akun sendiri.');
            return;
        }
        if (!window.confirm(`Ubah role ${profile.fullName} menjadi ${roleLabel(nextRole)}?`)) return;

        setBusyId(profile.id);
        try {
            await updateProfileAdmin(profile.id, {
                fullName: profile.fullName,
                role: nextRole,
                isActive: profile.isActive,
            });
            await loadProfiles({ silent: true });
            toast.success(`Role ${profile.fullName} diperbarui.`);
        } catch (updateError) {
            toast.error(updateError.message);
        } finally {
            setBusyId('');
        }
    }

    async function handleToggleActive(profile) {
        if (profile.id === currentProfile.id) {
            toast.error('Anda tidak dapat menonaktifkan akun sendiri.');
            return;
        }
        if (!window.confirm(
            `${profile.isActive ? 'Nonaktifkan' : 'Aktifkan'} akun ${profile.fullName}?`
        )) return;

        setBusyId(profile.id);
        try {
            await updateProfileAdmin(profile.id, {
                fullName: profile.fullName,
                role: profile.role,
                isActive: !profile.isActive,
            });
            await loadProfiles({ silent: true });
            toast.success(`Akun ${profile.fullName} ${profile.isActive ? 'dinonaktifkan' : 'diaktifkan'}.`);
        } catch (updateError) {
            toast.error(updateError.message);
        } finally {
            setBusyId('');
        }
    }

    async function handleDelete(profile) {
        if (profile.id === currentProfile.id) {
            toast.error('Anda tidak dapat menghapus akun sendiri.');
            return;
        }
        if (!window.confirm(
            `Hapus akun ${profile.fullName} (${profile.email}) secara permanen? Tindakan ini memerlukan Edge Function admin-users.`
        )) return;

        setBusyId(profile.id);
        try {
            await invokeAdminUsers({ action: 'delete', user_id: profile.id });
            await loadProfiles({ silent: true });
            toast.success(`Akun ${profile.fullName} dihapus.`);
        } catch (deleteError) {
            toast.error(deleteError.message);
        } finally {
            setBusyId('');
        }
    }

    async function handleCreate(event) {
        event.preventDefault();
        if (!createForm.full_name.trim()) {
            toast.error('Nama lengkap wajib diisi.');
            return;
        }
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(createForm.email.trim())) {
            toast.error('Format email tidak valid.');
            return;
        }
        if (createForm.password.length < 8) {
            toast.error('Password minimal 8 karakter.');
            return;
        }

        setCreating(true);
        try {
            await invokeAdminUsers({
                action: 'create',
                email: createForm.email.trim(),
                password: createForm.password,
                full_name: createForm.full_name.trim(),
                role: createForm.role,
            });
            setShowCreate(false);
            setCreateForm(emptyCreateForm);
            await loadProfiles({ silent: true });
            toast.success('Akun pengguna berhasil dibuat.');
        } catch (createError) {
            toast.error(createError.message);
        } finally {
            setCreating(false);
        }
    }

    async function handleResetPassword(event) {
        event.preventDefault();
        if (!showFailure) return;
        if (showFailure.password.length < 8) {
            toast.error('Password baru minimal 8 karakter.');
            return;
        }

        setCreating(true);
        try {
            await invokeAdminUsers({
                action: 'reset-password',
                user_id: showFailure.id,
                password: showFailure.password,
            });
            toast.success(`Password ${showFailure.fullName} berhasil direset.`);
            setShowFailure(null);
        } catch (resetError) {
            toast.error(resetError.message);
        } finally {
            setCreating(false);
        }
    }

    if (loading) return <DataLoading label="Memuat akun pengguna..." />;
    if (error) return <DataError message={error} onRetry={() => loadProfiles()} />;

    return (
        <>
            <Heading
                eyebrow="ADMINISTRATION"
                title="Manajemen Pengguna"
                description="Kelola akun, role, status aktif, serta reset password pengguna CALORA."
            />

            <div className="stats report-stats">
                <Stat icon={UserCog} label="Total Pengguna" value={stats.total} foot={`${stats.active} aktif`} />
                <Stat icon={ShieldCheck} label="Admin" value={stats.admins} foot="Akses penuh" />
                <Stat icon={HeartPulse} label="Pengelola RS" value={stats.hospital} foot="Hospital Nutrition" />
                <Stat icon={LockKeyhole} label="Pengelola MBG" value={stats.mbg} foot="MBG Planner" />
            </div>

            <Card>
                <div className="table-actions">
                    <div className="search">
                        <Search size={18} />
                        <input
                            placeholder="Cari nama atau email..."
                            value={search}
                            onChange={(event) => setSearch(event.target.value)}
                        />
                    </div>
                    <div className="action-group">
                        <button type="button" className="btn outline" onClick={() => loadProfiles({ silent: true })}>
                            <RefreshCcw size={16} /> Muat Ulang
                        </button>
                        <button type="button" className="btn primary" onClick={() => setShowCreate(true)}>
                            <Plus size={16} /> Tambah Pengguna
                        </button>
                    </div>
                </div>

                <div className="filter-pills">
                    {['Semua', ...ROLES].map((role) => (
                        <button
                            key={role}
                            type="button"
                            className={`filter-pill ${roleFilter === role ? 'active' : ''}`}
                            onClick={() => setRoleFilter(role)}
                        >
                            {role === 'Semua' ? 'Semua' : roleLabel(role)}
                        </button>
                    ))}
                </div>

                <div className="notice compact">
                    <Info size={16} />
                    Role dan status aktif berlaku langsung pada RLS database. Membuat/menghapus akun auth
                    memakai Edge Function <code>admin-users</code>; service role key tidak pernah dimuat di browser.
                </div>

                <div className="table-wrap">
                    <table>
                        <thead>
                            <tr>
                                <th>Pengguna</th>
                                <th>Role</th>
                                <th>Status</th>
                                <th>Dibuat</th>
                                <th>Aksi</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filtered.map((profile) => {
                                const isSelf = profile.id === currentProfile.id;
                                const busy = busyId === profile.id;
                                return (
                                    <tr key={profile.id}>
                                        <td>
                                            <div className="user-cell">
                                                <span className="user-avatar">{initials(profile.fullName || profile.email)}</span>
                                                <div>
                                                    <b>{profile.fullName || 'Tanpa nama'} {isSelf && <Tag>Anda</Tag>}</b>
                                                    <small className="table-sub">{profile.email || '-'}</small>
                                                </div>
                                            </div>
                                        </td>
                                        <td>
                                            <select
                                                className="inline-select"
                                                value={profile.role}
                                                onChange={(event) => handleRoleChange(profile, event.target.value)}
                                                disabled={busy || (isSelf && profile.role === 'admin')}
                                            >
                                                {ROLES.map((role) => (
                                                    <option key={role} value={role}>{roleLabel(role)}</option>
                                                ))}
                                            </select>
                                        </td>
                                        <td>
                                            <span className={`verify-badge ${profile.isActive ? 'terverifikasi' : 'inactive'}`}>
                                                {profile.isActive ? 'Aktif' : 'Nonaktif'}
                                            </span>
                                        </td>
                                        <td>{formatDate(profile.createdAt)}</td>
                                        <td>
                                            <div className="table-buttons">
                                                <button
                                                    type="button"
                                                    className="icon-button"
                                                    title="Reset password"
                                                    onClick={() => setShowFailure({ ...profile, password: '' })}
                                                    disabled={busy}
                                                >
                                                    <KeyRound size={16} />
                                                </button>
                                                <button
                                                    type="button"
                                                    className="icon-button"
                                                    title={profile.isActive ? 'Nonaktifkan akun' : 'Aktifkan akun'}
                                                    onClick={() => handleToggleActive(profile)}
                                                    disabled={busy || isSelf}
                                                >
                                                    {busy ? <Loader2 className="spin" size={16} /> : profile.isActive ? <UserX size={16} /> : <CheckCircle2 size={16} />}
                                                </button>
                                                <button
                                                    type="button"
                                                    className="icon-button danger"
                                                    title="Hapus akun"
                                                    onClick={() => handleDelete(profile)}
                                                    disabled={busy || isSelf}
                                                >
                                                    <Trash2 size={16} />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                    {!filtered.length && (
                        <EmptyState
                            icon={UserCog}
                            title="Pengguna tidak ditemukan"
                            description="Ubah filter atau tambah pengguna baru."
                            action={
                                <button type="button" className="btn primary" onClick={() => setShowCreate(true)}>
                                    <Plus size={16} /> Tambah Pengguna
                                </button>
                            }
                        />
                    )}
                </div>
            </Card>

            {showCreate && (
                <div className="modal-backdrop" onClick={() => !creating && setShowCreate(false)}>
                    <div className="modal" onClick={(event) => event.stopPropagation()}>
                        <div className="card-title">
                            <h3>Tambah Pengguna</h3>
                            <button type="button" className="icon-button" onClick={() => setShowCreate(false)} disabled={creating}>
                                <X size={20} />
                            </button>
                        </div>

                        <form onSubmit={handleCreate}>
                            <label>
                                Nama lengkap
                                <input
                                    required
                                    maxLength={100}
                                    value={createForm.full_name}
                                    onChange={(event) => setCreateForm((prev) => ({ ...prev, full_name: event.target.value }))}
                                />
                            </label>
                            <label>
                                Email
                                <input
                                    type="email"
                                    required
                                    autoComplete="off"
                                    value={createForm.email}
                                    onChange={(event) => setCreateForm((prev) => ({ ...prev, email: event.target.value }))}
                                />
                            </label>
                            <div className="form-row">
                                <label>
                                    Password awal
                                    <input
                                        type="password"
                                        required
                                        minLength={8}
                                        autoComplete="new-password"
                                        value={createForm.password}
                                        onChange={(event) => setCreateForm((prev) => ({ ...prev, password: event.target.value }))}
                                    />
                                </label>
                                <label>
                                    Role
                                    <select
                                        value={createForm.role}
                                        onChange={(event) => setCreateForm((prev) => ({ ...prev, role: event.target.value }))}
                                    >
                                        {ROLES.map((role) => <option key={role} value={role}>{roleLabel(role)}</option>)}
                                    </select>
                                </label>
                            </div>
                            <div className="notice compact">
                                <Info size={16} />
                                Password minimal 8 karakter. Bagikan melalui saluran aman; pengguna dapat memintanya direset admin.
                            </div>
                            <div className="modal-actions">
                                <button type="button" className="btn outline" onClick={() => setShowCreate(false)} disabled={creating}>
                                    Batal
                                </button>
                                <button type="submit" className="btn primary" disabled={creating}>
                                    {creating ? <Loader2 className="spin" size={16} /> : <Plus size={16} />}
                                    {creating ? 'Membuat...' : 'Buat Akun'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {showFailure && (
                <div className="modal-backdrop" onClick={() => !creating && setShowFailure(null)}>
                    <div className="modal" onClick={(event) => event.stopPropagation()}>
                        <div className="card-title">
                            <h3>Reset Password</h3>
                            <button type="button" className="icon-button" onClick={() => setShowFailure(null)} disabled={creating}>
                                <X size={20} />
                            </button>
                        </div>
                        <p className="muted">
                            Reset password untuk <b>{showFailure.fullName || showFailure.email}</b>.
                        </p>
                        <form onSubmit={handleResetPassword}>
                            <label>
                                Password baru
                                <input
                                    type="password"
                                    required
                                    minLength={8}
                                    autoComplete="new-password"
                                    value={showFailure.password}
                                    onChange={(event) => setShowFailure((prev) => ({ ...prev, password: event.target.value }))}
                                />
                            </label>
                            <div className="modal-actions">
                                <button type="button" className="btn outline" onClick={() => setShowFailure(null)} disabled={creating}>
                                    Batal
                                </button>
                                <button type="submit" className="btn primary" disabled={creating}>
                                    {creating ? <Loader2 className="spin" size={16} /> : <KeyRound size={16} />}
                                    {creating ? 'Menyimpan...' : 'Reset Password'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </>
    );
}
