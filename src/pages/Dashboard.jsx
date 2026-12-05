import { useMemo, useState } from 'react';
import {
    BookOpen,
    ClipboardList,
    GraduationCap,
    HeartPulse,
    Info,
    Users,
    UtensilsCrossed,
    Wallet,
} from 'lucide-react';
import {
    ResponsiveContainer,
    BarChart,
    Bar,
    XAxis,
    YAxis,
    Tooltip,
    CartesianGrid,
} from 'recharts';
import Card from '../components/Card.jsx';
import Heading from '../components/Heading.jsx';
import Stat from '../components/Stat.jsx';
import Tag from '../components/Tag.jsx';
import { DataError, DataLoading } from '../components/PageState.jsx';
import { useCaloraData } from '../context/DataContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { rupiah, formatRelative } from '../utils/format.js';
import { latestPlansByPatient } from '../utils/reports.js';

export default function Dashboard() {
    const { role } = useAuth();
    const {
        foods,
        recipes,
        patients,
        hospitalPlans,
        mbgPlans,
        activities,
        targetData,
        loading,
        error,
        reload,
    } = useCaloraData();

    const canHospital = role === 'admin' || role === 'hospital';
    const canMbg = role === 'admin' || role === 'mbg';
    const [chartMode, setChartMode] = useState(canHospital ? 'diet' : 'foods');

    const latestHospital = useMemo(() => latestPlansByPatient(hospitalPlans), [hospitalPlans]);
    const distributedCount = useMemo(
        () => [...latestHospital.values()].filter((plan) => plan.distributed).length,
        [latestHospital]
    );

    const dietCounts = useMemo(() => {
        const counts = {};
        patients.forEach((patient) => {
            counts[patient.diet] = (counts[patient.diet] || 0) + 1;
        });
        return Object.entries(counts).map(([name, jumlah]) => ({ name, jumlah }));
    }, [patients]);

    const foodCounts = useMemo(
        () => [
            { name: 'Karbo', jumlah: foods.filter((food) => food.category === 'Karbohidrat').length },
            { name: 'Protein', jumlah: foods.filter((food) => food.category === 'Protein').length },
            { name: 'Sayur', jumlah: foods.filter((food) => food.category === 'Sayuran').length },
            { name: 'Buah', jumlah: foods.filter((food) => food.category === 'Buah').length },
            { name: 'Lainnya', jumlah: foods.filter((food) => food.category === 'Lainnya').length },
        ],
        [foods]
    );

    const mbgCost = useMemo(
        () => mbgPlans.reduce((sum, plan) => sum + plan.price, 0),
        [mbgPlans]
    );
    const mbgAvg = mbgPlans.length ? Math.round(mbgCost / mbgPlans.length) : 0;
    const targetSource = targetData?.sources?.simulasi;

    const recentActivities = activities.slice(0, 5);

    if (loading) return <DataLoading label="Memuat ringkasan dashboard..." />;
    if (error) return <DataError message={error} onRetry={reload} />;

    return (
        <>
            <Heading
                eyebrow="OVERVIEW"
                title={`Dashboard ${role === 'hospital' ? 'Rumah Sakit' : role === 'mbg' ? 'MBG' : ''}`.trim()}
                description="Ringkasan perencanaan gizi yang tersinkron dari database CALORA."
            />

            <div className="stats dashboard-stats">
                {canHospital && (
                    <>
                        <Stat icon={Users} label="Pasien Terdata" value={patients.length} foot="Rawat inap aktif" />
                        <Stat
                            icon={HeartPulse}
                            label="Rencana Diet"
                            value={latestHospital.size}
                            foot={`${distributedCount} sudah terdistribusi`}
                        />
                    </>
                )}
                {canMbg && (
                    <>
                        <Stat icon={ClipboardList} label="Rencana MBG" value={mbgPlans.length} foot="Menu tersimpan" />
                    </>
                )}
                <Stat icon={UtensilsCrossed} label="Bahan Makanan" value={foods.length} foot="Dalam katalog" />
                <Stat icon={BookOpen} label="Resep Tersedia" value={recipes.length} foot="Koleksi menu resep" />
                {canMbg && <Stat icon={GraduationCap} label="Rata-rata / Porsi" value={rupiah(mbgAvg)} foot="Rencana MBG" />}
                {canMbg && <Stat icon={Wallet} label="Estimasi Biaya" value={rupiah(mbgCost)} foot="Total biaya seluruh rencana MBG" />}
            </div>

            <div className="two-col dashboard-grid">
                <Card>
                    <div className="card-title">
                        <h3>
                            {chartMode === 'diet' ? 'Sebaran Kategori Diet Pasien' : 'Komposisi Bahan Makanan'}
                        </h3>
                        {canHospital && (
                            <div style={{ display: 'flex', gap: '6px' }}>
                                <button
                                    type="button"
                                    className={`filter-pill ${chartMode === 'diet' ? 'active' : ''}`}
                                    onClick={() => setChartMode('diet')}
                                >
                                    Diet Pasien
                                </button>
                                <button
                                    type="button"
                                    className={`filter-pill ${chartMode === 'foods' ? 'active' : ''}`}
                                    onClick={() => setChartMode('foods')}
                                >
                                    Bahan Makanan
                                </button>
                            </div>
                        )}
                    </div>
                    <p className="muted">
                        {chartMode === 'diet'
                            ? 'Jumlah pasien aktif berdasarkan klasifikasi instruksi diet medis'
                            : 'Jumlah bahan makanan berdasarkan kategori nutrisi utama'}
                    </p>
                    <div className="chart">
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart
                                data={chartMode === 'diet' ? dietCounts : foodCounts}
                                margin={{ top: 20, right: 8, bottom: 25, left: -25 }}
                            >
                                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e8efeb" />
                                <XAxis dataKey="name" tickLine={false} axisLine={false} tick={{ fontSize: 11 }} />
                                <YAxis allowDecimals={false} tickLine={false} axisLine={false} />
                                <Tooltip />
                                <Bar
                                    dataKey="jumlah"
                                    fill={chartMode === 'diet' ? '#4A90D9' : '#FFB800'}
                                    radius={[8, 8, 0, 0]}
                                    barSize={38}
                                />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </Card>

                <div className="stack">
                    <Card>
                        <div className="card-title">
                            <h3>Aktivitas Perencanaan Terbaru</h3>
                            <Tag>{recentActivities.length} aktivitas</Tag>
                        </div>
                        {recentActivities.length > 0 ? (
                            <div className="activity-list">
                                {recentActivities.map((activity) => (
                                    <div className="activity-item" key={activity.id}>
                                        <div className="activity-icon">
                                            {activity.entityType === 'hospital_plan' || activity.entityType === 'patient'
                                                ? <HeartPulse size={16} />
                                                : <GraduationCap size={16} />}
                                        </div>
                                        <div className="activity-info">
                                            <b>{activity.description}</b>
                                            <small>{activity.actorName}</small>
                                        </div>
                                        <span className="activity-time">{formatRelative(activity.createdAt)}</span>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <p className="muted">Belum ada aktivitas perencanaan tersimpan.</p>
                        )}
                    </Card>
                </div>
            </div>

            <div className="notice">
                <Info size={18} />
                Data difilter oleh Row Level Security sesuai role.
                {targetSource && (
                    <span> Target gizi default: {targetSource.name}.</span>
                )}
            </div>
        </>
    );
}
