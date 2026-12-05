import {
    BookOpen, ChevronRight, HeartPulse, LayoutDashboard,
    Lock, Settings, ShieldCheck, UtensilsCrossed, Users,
} from 'lucide-react';
import Card from '../components/Card.jsx';
import Heading from '../components/Heading.jsx';

const ROLES = [
    {
        key: 'admin',
        label: 'Admin',
        color: '#1e1d2b',
        bg: '#e4e1fa',
        icon: <ShieldCheck size={22} />,
        desc: 'Pengelola sistem penuh. Mengatur pengguna, bahan makanan, resep, dan memantau seluruh aktivitas.',
        access: [
            { label: 'Dashboard', note: 'Semua statistik sistem' },
            { label: 'Hospital Nutrition', note: 'Kelola semua pasien & diet' },
            { label: 'MBG Planner', note: 'Semua fitur perencanaan MBG' },
            { label: 'Recipe Management', note: 'Tambah, ubah, hapus resep' },
            { label: 'Food & Ingredient DB', note: 'Kelola katalog bahan makanan' },
            { label: 'Laporan & Export', note: 'Download rekap semua data' },
            { label: 'Monitoring', note: 'Pantau distribusi & progress' },
            { label: 'Manajemen Pengguna', note: 'Tambah & atur akun user lain' },
        ],
        blocked: [],
    },
    {
        key: 'hospital',
        label: 'Petugas RS',
        color: '#1f5a96',
        bg: '#dcebfa',
        icon: <HeartPulse size={22} />,
        desc: 'Ahli gizi atau petugas rumah sakit. Fokus pada perencanaan dan distribusi menu diet pasien rawat inap.',
        access: [
            { label: 'Dashboard', note: 'Statistik pasien & diet' },
            { label: 'Hospital Nutrition', note: 'Susun menu diet pasien, tandai distribusi' },
            { label: 'Laporan', note: 'Rekap rencana diet & distribusi' },
        ],
        blocked: [
            'Recipe & Food Management',
            'MBG Planner',
            'Monitoring Sistem',
            'Manajemen Pengguna',
        ],
    },
    {
        key: 'mbg',
        label: 'Pengelola MBG',
        color: '#1d6e43',
        bg: '#d9f1e3',
        icon: <UtensilsCrossed size={22} />,
        desc: 'Pengelola program Makan Bergizi Gratis (MBG). Fokus pada perencanaan porsi, gizi, dan budgeting menu harian.',
        access: [
            { label: 'Dashboard', note: 'Statistik MBG & gizi' },
            { label: 'MBG Nutrition Planner', note: 'Susun menu, hitung gizi & biaya, simpan rencana' },
            { label: 'Laporan', note: 'Rekap rencana MBG' },
        ],
        blocked: [
            'Hospital Nutrition',
            'Recipe & Food Management',
            'Monitoring Sistem',
            'Manajemen Pengguna',
        ],
    },
];

const MODULE_OVERVIEW = [
    {
        key: 'hospital',
        icon: <HeartPulse size={20} />,
        color: '#dcebfa',
        title: 'Hospital Nutrition',
        who: 'Admin · Petugas RS',
        flow: [
            'Daftarkan pasien & pilih kategori diet medis (DM, Rendah Garam, Pasca-Op, Umum)',
            'Pilih jadwal makan: Pagi / Siang / Malam',
            'Centang satu atau lebih komponen menu yang sesuai diet',
            'Atur jumlah porsi tiap item — total gizi & biaya dihitung otomatis',
            'Simpan rencana → sistem cegah duplikasi per tanggal & jadwal',
            'Tandai status "Sudah Didistribusikan" setelah makanan diantar ke kamar',
        ],
    },
    {
        key: 'mbg',
        icon: <UtensilsCrossed size={20} />,
        color: '#d9f1e3',
        title: 'MBG Nutrition Planner',
        who: 'Admin · Pengelola MBG',
        flow: [
            'Pilih kelompok usia (PAUD, SD, SMP, SMA)',
            'Pilih target gizi: Simulasi internal atau AKG Kemenkes 2019',
            'Tambah bahan makanan ke rencana porsi, atur gramasi',
            'Sistem rekomendasikan komposisi makanan yang mendekati target gizi',
            'Lihat estimasi biaya total vs. anggaran yang tersedia',
            'Simpan rencana untuk digunakan kembali',
        ],
    },
    {
        key: 'recipes',
        icon: <BookOpen size={20} />,
        color: '#faf0c2',
        title: 'Recipe Management',
        who: 'Admin saja',
        flow: [
            'Buat paket resep dari kombinasi bahan di katalog',
            'Sistem hitung otomatis total gizi paket berdasarkan bahan & gramasi',
            'Resep yang dibuat bisa muncul sebagai pilihan menu di Hospital Nutrition',
            'Edit atau hapus resep sesuai kebutuhan',
        ],
    },
    {
        key: 'foods',
        icon: <Settings size={20} />,
        color: '#fce3d3',
        title: 'Food & Ingredient DB',
        who: 'Admin saja',
        flow: [
            'Tambah bahan makanan baru: nama, kategori, kalori, protein, karbo, lemak, harga',
            'Bahan yang ditambah langsung tersedia di MBG Planner & Recipe Management',
            'Edit atau hapus bahan yang sudah tidak digunakan',
        ],
    },
];

export default function RoleGuide() {
    return (
        <>
            <Heading
                eyebrow="PANDUAN SISTEM"
                title="Hak Akses & Alur Kerja"
                description="Ringkasan siapa bisa mengakses apa di CALORA, dan bagaimana alur kerja tiap modul."
            />

            {/* ── Role cards ── */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '16px', marginBottom: '28px' }}>
                {ROLES.map((role) => (
                    <Card key={role.key} style={{ borderTop: `3px solid ${role.color}` }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '12px' }}>
                            <span style={{ width: '44px', height: '44px', display: 'grid', placeItems: 'center', borderRadius: '14px', background: role.bg, color: role.color, flexShrink: 0 }}>
                                {role.icon}
                            </span>
                            <div>
                                <b style={{ fontSize: '16px', fontWeight: 800 }}>{role.label}</b>
                                <small style={{ display: 'block', color: 'var(--muted)', fontSize: '12px' }}>Role: <code style={{ padding: '1px 6px', borderRadius: '6px', background: 'var(--bg)', fontSize: '11px' }}>{role.key}</code></small>
                            </div>
                        </div>
                        <p style={{ fontSize: '13px', color: 'var(--ink-2)', lineHeight: 1.65, marginBottom: '14px' }}>{role.desc}</p>

                        {/* Yang bisa diakses */}
                        <div style={{ marginBottom: role.blocked.length ? '12px' : 0 }}>
                            <small style={{ display: 'flex', alignItems: 'center', gap: '5px', fontWeight: 700, color: 'var(--ok-fg)', marginBottom: '7px' }}>
                                <svg width="13" height="13" viewBox="0 0 12 12" fill="none"><path d="M2 6l3 3 5-5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/></svg>
                                DAPAT MENGAKSES
                            </small>
                            <div style={{ display: 'grid', gap: '4px' }}>
                                {role.access.map((item) => (
                                    <div key={item.label} style={{ display: 'flex', alignItems: 'baseline', gap: '7px', fontSize: '12.5px' }}>
                                        <ChevronRight size={12} style={{ color: 'var(--muted)', flexShrink: 0, marginTop: '2px' }} />
                                        <span><b style={{ fontWeight: 600 }}>{item.label}</b> <span style={{ color: 'var(--muted)' }}>— {item.note}</span></span>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* Yang tidak bisa diakses */}
                        {role.blocked.length > 0 && (
                            <div style={{ padding: '10px 12px', borderRadius: '14px', background: 'var(--bad-bg)' }}>
                                <small style={{ display: 'flex', alignItems: 'center', gap: '5px', fontWeight: 700, color: 'var(--bad-fg)', marginBottom: '6px' }}>
                                    <Lock size={12} /> TIDAK DAPAT AKSES
                                </small>
                                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '5px' }}>
                                    {role.blocked.map((b) => (
                                        <span key={b} style={{ padding: '2px 9px', borderRadius: '999px', background: 'var(--bad-bg)', border: '1px solid #f5c6c3', color: 'var(--bad-fg)', fontSize: '11.5px', fontWeight: 600 }}>{b}</span>
                                    ))}
                                </div>
                            </div>
                        )}
                    </Card>
                ))}
            </div>

            {/* ── Alur kerja per modul ── */}
            <h2 style={{ fontSize: '20px', fontWeight: 800, letterSpacing: '-0.01em', marginBottom: '16px' }}>Alur Kerja Tiap Modul</h2>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '20px' }}>
                {MODULE_OVERVIEW.map((mod) => (
                    <Card key={mod.key}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '14px' }}>
                            <span style={{ width: '40px', height: '40px', display: 'grid', placeItems: 'center', borderRadius: '14px', background: mod.color, color: 'var(--ink)', flexShrink: 0 }}>
                                {mod.icon}
                            </span>
                            <div>
                                <b style={{ fontSize: '15px', fontWeight: 800 }}>{mod.title}</b>
                                <small style={{ display: 'block', color: 'var(--muted)', fontSize: '12px' }}>Diakses oleh: {mod.who}</small>
                            </div>
                        </div>
                        <div style={{ display: 'grid', gap: '7px' }}>
                            {mod.flow.map((step, idx) => (
                                <div key={idx} style={{ display: 'flex', gap: '10px', alignItems: 'flex-start', fontSize: '13px' }}>
                                    <span style={{
                                        width: '22px', height: '22px', flexShrink: 0,
                                        display: 'grid', placeItems: 'center',
                                        borderRadius: '50%', background: 'var(--ink)',
                                        color: '#fff', fontSize: '11px', fontWeight: 700,
                                    }}>{idx + 1}</span>
                                    <span style={{ color: 'var(--ink-2)', lineHeight: 1.65, paddingTop: '2px' }}>{step}</span>
                                </div>
                            ))}
                        </div>
                    </Card>
                ))}
            </div>

            <div className="notice">
                <ShieldCheck size={18} />
                <span>Hak akses diimplementasikan melalui Supabase Row Level Security (RLS) + Role Guard di React. Pengguna tidak bisa mengakses data atau halaman di luar role-nya meski mengetik URL langsung.</span>
            </div>
        </>
    );
}
