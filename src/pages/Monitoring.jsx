import { useMemo, useState } from 'react';
import {
    Activity,
    BookOpen,
    CalendarRange,
    ClipboardList,
    HeartPulse,
    Info,
    Loader2,
    RefreshCcw,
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
    Legend,
    LineChart,
    Line,
} from 'recharts';
import Card from '../components/Card.jsx';
import Heading from '../components/Heading.jsx';
import Tag from '../components/Tag.jsx';
import Stat from '../components/Stat.jsx';
import { DataError, DataLoading, EmptyState } from '../components/PageState.jsx';
import { useCaloraData } from '../context/DataContext.jsx';
import { formatDate, formatRelative, monthStartIso, numberId, rupiah, toIsoDate } from '../utils/format.js';
import { buildMonitoringData } from '../utils/reports.js';

export default function Monitoring() {
    const {
        foods,
        recipes,
        patients,
        hospitalPlans,
        mbgPlans,
        activities,
        loading,
        error,
        reload,
        refresh,
        refreshing,
    } = useCaloraData();

    const [from, setFrom] = useState(monthStartIso());
    const [to, setTo] = useState(toIsoDate());

    const periodError = from && to && from > to ? 'Tanggal awal tidak boleh melebihi tanggal akhir.' : '';

    const monitoring = useMemo(
        () =>
            buildMonitoringData(
                { foods, recipes, patients, hospitalPlans, mbgPlans, activities },
                from,
                to
            ),
        [foods, recipes, patients, hospitalPlans, mbgPlans, activities, from, to]
    );

    if (loading) return <DataLoading label="Menyiapkan monitoring..." />;
    if (error) return <DataError message={error} onRetry={reload} />;

    return (
        <>
            <Heading
                eyebrow="MONITORING"
                title="Monitoring Perencanaan"
                description="Pantau perkembangan rencana menu, penggunaan bahan/resep, aktivitas, dan estimasi biaya."
            />

            <Card className="report-toolbar-card">
                <div className="report-toolbar">
                    <div className="report-filters">
                        <label>
                            <CalendarRange size={15} /> Dari
                            <input type="date" value={from} max={to || undefined} onChange={(event) => setFrom(event.target.value)} />
                        </label>
                        <label>
                            Sampai
                            <input type="date" value={to} min={from || undefined} onChange={(event) => setTo(event.target.value)} />
                        </label>
                    </div>
                    <div className="report-actions">
                        <button type="button" className="btn outline btn-sm" onClick={refresh} disabled={refreshing}>
                            {refreshing ? <Loader2 className="spin" size={15} /> : <RefreshCcw size={15} />}
                            Muat Ulang Data
                        </button>
                    </div>
                </div>
                {periodError && <div className="alert-banner error">{periodError}</div>}
                <p className="muted report-period">
                    Periode: <b>{formatDate(from)} – {formatDate(to)}</b>
                </p>
            </Card>

            <div className="stats report-stats">
                <Stat icon={ClipboardList} label="Total Rencana" value={monitoring.totals.totalPlans} foot="MBG + Hospital" />
                <Stat icon={HeartPulse} label="Rencana Hospital" value={monitoring.totals.hospitalPlans} foot="Periode aktif" />
                <Stat icon={UtensilsCrossed} label="Bahan Digunakan" value={monitoring.foodUsage.length} foot="Jenis bahan pada MBG" />
                <Stat icon={Wallet} label="Estimasi Biaya" value={rupiah(monitoring.totals.totalCost)} foot={`Rata-rata ${rupiah(monitoring.totals.avgCost)}`} />
            </div>

            <div className="two-col">
                <Card>
                    <div className="card-title">
                        <h3>Perkembangan Rencana Menu</h3>
                        <Tag>{monitoring.timeline.length} tanggal</Tag>
                    </div>
                    {monitoring.timeline.length ? (
                        <div className="chart" style={{ height: 260 }}>
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={monitoring.timeline} margin={{ top: 10, right: 8, bottom: 20, left: -25 }}>
                                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e8efeb" />
                                    <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fontSize: 10 }} />
                                    <YAxis allowDecimals={false} tickLine={false} axisLine={false} />
                                    <Tooltip />
                                    <Legend />
                                    <Bar dataKey="mbg" name="MBG" stackId="a" fill="#FFB800" radius={[0, 0, 0, 0]} />
                                    <Bar dataKey="hospital" name="Hospital" stackId="a" fill="#4A90D9" radius={[6, 6, 0, 0]} />
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                    ) : (
                        <EmptyState
                            icon={ClipboardList}
                            title="Belum ada rencana pada periode ini"
                            description="Ubah rentang tanggal atau simpan rencana baru."
                        />
                    )}
                </Card>

                <Card>
                    <div className="card-title">
                        <h3>Tren Estimasi Biaya Harian</h3>
                        <Tag>Rupiah</Tag>
                    </div>
                    {monitoring.timeline.length ? (
                        <div className="chart" style={{ height: 260 }}>
                            <ResponsiveContainer width="100%" height="100%">
                                <LineChart data={monitoring.timeline} margin={{ top: 10, right: 8, bottom: 20, left: -8 }}>
                                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e8efeb" />
                                    <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fontSize: 10 }} />
                                    <YAxis allowDecimals={false} tickLine={false} axisLine={false} tickFormatter={(value) => value.toLocaleString('id-ID', { notation: 'compact' })} />
                                    <Tooltip formatter={(value) => rupiah(value)} />
                                    <Line type="monotone" dataKey="cost" name="Estimasi biaya" stroke="#2ECC71" strokeWidth={3} dot={{ r: 3 }} />
                                </LineChart>
                            </ResponsiveContainer>
                        </div>
                    ) : (
                        <EmptyState icon={Wallet} title="Belum ada data biaya" description="Data mengikuti rencana yang tersimpan." />
                    )}
                </Card>
            </div>

            <div className="two-col">
                <Card>
                    <div className="card-title">
                        <h3>Distribusi Kelompok Usia MBG</h3>
                        <Tag>Periode</Tag>
                    </div>
                    <div className="chart" style={{ height: 220 }}>
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={monitoring.groupDistribution} margin={{ top: 10, right: 8, bottom: 20, left: -25 }}>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e8efeb" />
                                <XAxis dataKey="name" tickLine={false} axisLine={false} />
                                <YAxis allowDecimals={false} tickLine={false} axisLine={false} />
                                <Tooltip />
                                <Bar dataKey="jumlah" name="Rencana" fill="#9B59B6" radius={[8, 8, 0, 0]} barSize={34} />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </Card>

                <Card>
                    <div className="card-title">
                        <h3>Sebaran Diet Pasien</h3>
                        <Tag>{patients.length} pasien</Tag>
                    </div>
                    <div className="chart" style={{ height: 220 }}>
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={monitoring.dietDistribution} margin={{ top: 10, right: 8, bottom: 30, left: -25 }}>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e8efeb" />
                                <XAxis dataKey="name" tickLine={false} axisLine={false} tick={{ fontSize: 9 }} />
                                <YAxis allowDecimals={false} tickLine={false} axisLine={false} />
                                <Tooltip />
                                <Bar dataKey="jumlah" name="Pasien" fill="#4A90D9" radius={[8, 8, 0, 0]} barSize={34} />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </Card>
            </div>

            <div className="two-col">
                <Card>
                    <div className="card-title">
                        <h3>Bahan Makanan Paling Sering Digunakan</h3>
                        <Tag>MBG</Tag>
                    </div>
                    {monitoring.foodUsage.length ? (
                        <div className="table-wrap compact-table">
                            <table>
                                <thead>
                                    <tr>
                                        <th>Bahan</th>
                                        <th>Total Porsi</th>
                                        <th>Frekuensi</th>
                                        <th>Estimasi Biaya</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {monitoring.foodUsage.map((food) => (
                                        <tr key={food.name}>
                                            <td><b>{food.name}</b></td>
                                            <td>{numberId(food.qty)}</td>
                                            <td>{food.occurrences}×</td>
                                            <td>{rupiah(food.cost)}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    ) : (
                        <EmptyState icon={UtensilsCrossed} title="Belum ada penggunaan bahan" description="Rencana MBG dengan bahan tunggal akan muncul di sini." />
                    )}
                </Card>

                <Card>
                    <div className="card-title">
                        <h3>Statistik Penggunaan Resep</h3>
                        <Tag>MBG + Hospital</Tag>
                    </div>
                    {monitoring.recipeUsage.length ? (
                        <div className="table-wrap compact-table">
                            <table>
                                <thead>
                                    <tr>
                                        <th>Resep</th>
                                        <th>Digunakan</th>
                                        <th>Estimasi Biaya</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {monitoring.recipeUsage.map((recipe) => (
                                        <tr key={recipe.name}>
                                            <td><b>{recipe.name}</b></td>
                                            <td>{numberId(recipe.count)}×</td>
                                            <td>{rupiah(recipe.cost)}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    ) : (
                        <EmptyState icon={BookOpen} title="Belum ada penggunaan resep" description="Pilih menu resep pada MBG atau rencana pasien." />
                    )}
                </Card>
            </div>

            <Card>
                <div className="card-title">
                    <h3>Ringkasan Aktivitas Perencanaan</h3>
                    <Tag>{activities.length} log terbaru</Tag>
                </div>
                {monitoring.recentActivities.length ? (
                    <div className="activity-list">
                        {monitoring.recentActivities.map((activity) => (
                            <div className="activity-item" key={activity.id}>
                                <div className="activity-icon">
                                    <Activity size={16} />
                                </div>
                                <div className="activity-info">
                                    <b>{activity.description}</b>
                                    <small>
                                        {activity.actorName} · {activity.entityType} · {activity.action}
                                    </small>
                                </div>
                                <span className="activity-time">{formatRelative(activity.createdAt)}</span>
                            </div>
                        ))}
                    </div>
                ) : (
                    <EmptyState icon={Activity} title="Belum ada aktivitas" description="Aktivitas CRUD akan tercatat otomatis." />
                )}
            </Card>

            <div className="notice">
                <Info size={18} />
                Monitoring hanya dapat diakses admin. Statistik mengikuti periode dan visibilitas data pada RLS.
            </div>
        </>
    );
}
