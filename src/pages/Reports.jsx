import { useMemo, useState } from 'react';
import {
    AlertTriangle,
    CalendarRange,
    CheckCircle2,
    ClipboardList,
    Download,
    FileSpreadsheet,
    FileText,
    HeartPulse,
    Info,
    Loader2,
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
import Tag from '../components/Tag.jsx';
import Stat from '../components/Stat.jsx';
import { DataError, DataLoading } from '../components/PageState.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useCaloraData } from '../context/DataContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { formatDate, monthStartIso, rupiah, toIsoDate, numberId } from '../utils/format.js';
import { buildHospitalReport, buildMbgReport } from '../utils/reports.js';
import { downloadCsv, safeFilename, toCsv } from '../utils/csv.js';
import { downloadPdfReport } from '../utils/pdf.js';
import { TARGET_BASIS_META } from '../data/nutrition.js';

const HOSPITAL_CSV_COLUMNS = [
    { key: 'date', label: 'Tanggal' },
    { key: 'code', label: 'Kode Pasien' },
    { key: 'name', label: 'Nama Pasien' },
    { key: 'room', label: 'Kamar' },
    { key: 'diet', label: 'Kategori Diet' },
    { key: 'slot', label: 'Jadwal' },
    { key: 'menu', label: 'Menu' },
    { key: 'calories', label: 'Energi (kkal)' },
    { key: 'protein', label: 'Protein (g)' },
    { key: 'carbs', label: 'Karbohidrat (g)' },
    { key: 'fat', label: 'Lemak (g)' },
    { key: 'price', label: 'Biaya (Rp)' },
    { key: 'status', label: 'Status Distribusi' },
];

const MBG_CSV_COLUMNS = [
    { key: 'date', label: 'Tanggal' },
    { key: 'title', label: 'Nama Rencana' },
    { key: 'group', label: 'Kelompok Usia' },
    { key: 'basis', label: 'Basis Target' },
    { key: 'calories', label: 'Energi (kkal)' },
    { key: 'targetCalories', label: 'Target Energi (kkal)' },
    { key: 'caloriePercent', label: 'Capaian Energi (%)' },
    { key: 'protein', label: 'Protein (g)' },
    { key: 'carbs', label: 'Karbohidrat (g)' },
    { key: 'fat', label: 'Lemak (g)' },
    { key: 'price', label: 'Biaya (Rp)' },
    { key: 'budget', label: 'Anggaran (Rp)' },
    { key: 'budgetStatus', label: 'Status Anggaran' },
];

export default function Reports() {
    const { role } = useAuth();
    const { patients, hospitalPlans, mbgPlans, targetData, loading, error, reload } = useCaloraData();
    const toast = useToast();

    const canHospital = role === 'admin' || role === 'hospital';
    const canMbg = role === 'admin' || role === 'mbg';

    const [activeTab, setActiveTab] = useState(canHospital ? 'hospital' : 'mbg');
    const [from, setFrom] = useState(monthStartIso());
    const [to, setTo] = useState(toIsoDate());
    const [basis, setBasis] = useState('simulasi');
    const [exporting, setExporting] = useState('');

    const periodError = from && to && from > to ? 'Tanggal awal tidak boleh melebihi tanggal akhir.' : '';
    const rangeLabel = `${formatDate(from)} – ${formatDate(to)}`;

    const hospitalReport = useMemo(
        () => buildHospitalReport({ patients, plans: hospitalPlans, from, to }),
        [patients, hospitalPlans, from, to]
    );

    const mbgReport = useMemo(
        () =>
            buildMbgReport({
                plans: mbgPlans,
                targetMap: targetData.targets,
                targetBasis: basis,
                from,
                to,
            }),
        [mbgPlans, targetData, basis, from, to]
    );

    const targetSource = targetData.sources[basis];

    function ensureRange() {
        if (periodError) {
            toast.error(periodError);
            return false;
        }
        return true;
    }

    function handleExportHospitalCsv() {
        if (!ensureRange()) return;
        const rows = hospitalReport.planRows.map((plan) => ({
            date: plan.planDate,
            code: plan.patientCode,
            name: plan.patientName,
            room: plan.room,
            diet: plan.diet,
            slot: plan.slot,
            menu: plan.menuName,
            calories: plan.calories,
            protein: plan.protein,
            carbs: plan.carbs,
            fat: plan.fat,
            price: plan.price,
            status: plan.statusLabel,
        }));
        downloadCsv(
            safeFilename(`calora-hospital-${from}-${to}.csv`),
            toCsv(HOSPITAL_CSV_COLUMNS, rows)
        );
        toast.success('CSV laporan Hospital Nutrition berhasil diunduh.');
    }

    function handleExportMbgCsv() {
        if (!ensureRange()) return;
        const rows = mbgReport.planRows.map((plan) => ({
            date: plan.planDate,
            title: plan.title,
            group: plan.ageGroup,
            basis: TARGET_BASIS_META[plan.targetBasis]?.label || plan.targetBasis,
            calories: plan.calories,
            targetCalories: plan.targetCalories,
            caloriePercent: plan.caloriePercent,
            protein: plan.protein,
            carbs: plan.carbs,
            fat: plan.fat,
            price: plan.price,
            budget: plan.budget,
            budgetStatus: plan.budgetStatus,
        }));
        downloadCsv(safeFilename(`calora-mbg-${from}-${to}.csv`), toCsv(MBG_CSV_COLUMNS, rows));
        toast.success('CSV laporan MBG berhasil diunduh.');
    }

    async function handleExportPdf() {
        if (!ensureRange()) return;
        setExporting('pdf');
        try {
            if (activeTab === 'hospital') {
                const r = hospitalReport;
                await downloadPdfReport({
                    title: 'Laporan Hospital Nutrition',
                    subtitle: `Periode ${rangeLabel} · Role: ${role}`,
                    summary: [
                        `Total pasien terdata: ${r.totals.patients}`,
                        `Rencana menu periode ini: ${r.totals.plans} (${r.totals.distributed} terdistribusi, ${r.totals.pending} menunggu)`,
                        `Total estimasi biaya rencana: ${rupiah(r.totals.cost)} · rata-rata ${rupiah(r.totals.avgCost)}`,
                        `Rata-rata energi per rencana: ${numberId(r.totals.avgCalories)} kkal`,
                    ],
                    sections: [
                        {
                            heading: '1. Rekap Pasien per Kategori Diet',
                            columns: ['Kategori Diet', 'Jumlah Pasien', 'Rencana', 'Terdistribusi', 'Menunggu'],
                            rows: r.dietSummary.map((item) => [
                                item.diet,
                                item.patientCount,
                                item.planCount,
                                item.distributed,
                                item.pending,
                            ]),
                        },
                        {
                            heading: '2. Rekap Nutrisi per Kategori Diet (rata-rata per rencana)',
                            columns: ['Kategori Diet', 'Energi (kkal)', 'Protein (g)', 'Karbo (g)', 'Lemak (g)', 'Biaya (Rp)'],
                            rows: r.dietSummary.map((item) => [
                                item.diet,
                                numberId(item.avgCalories),
                                numberId(item.avgProtein),
                                numberId(item.planCount ? item.carbs / item.planCount : 0),
                                numberId(item.planCount ? item.fat / item.planCount : 0),
                                rupiah(item.avgCost),
                            ]),
                        },
                        {
                            heading: '3. Rincian Rencana Makanan Pasien',
                            columns: ['Tanggal', 'Kode', 'Pasien', 'Diet', 'Jadwal', 'Menu', 'Energi', 'Biaya', 'Status'],
                            rows: r.planRows.map((plan) => [
                                plan.planDate,
                                plan.patientCode,
                                plan.patientName,
                                plan.diet,
                                plan.slot,
                                plan.menuName,
                                `${numberId(plan.calories)} kkal`,
                                rupiah(plan.price),
                                plan.statusLabel,
                            ]),
                        },
                    ],
                    filename: safeFilename(`calora-hospital-${from}-${to}.pdf`),
                });
            } else {
                const r = mbgReport;
                await downloadPdfReport({
                    title: 'Laporan MBG Nutrition Planner',
                    subtitle: `Periode ${rangeLabel} · Basis target: ${TARGET_BASIS_META[basis].label}`,
                    summary: [
                        `Rencana menu: ${r.totals.plans} · kelompok usia aktif: ${r.totals.groups}`,
                        `Total estimasi biaya: ${rupiah(r.totals.totalCost)} · rata-rata biaya per porsi: ${rupiah(r.totals.avgCost)}`,
                        `Status anggaran: ${r.budgets.status}`,
                        `Rata-rata capaian energi terhadap target: ${r.totals.avgCoverage}%`,
                        `Sumber target: ${targetSource?.name || '-'}`,
                    ],
                    sections: [
                        {
                            heading: '1. Rekap Rencana per Kelompok Usia',
                            columns: ['Kelompok', 'Rencana', 'Total Biaya', 'Rata-rata', 'Sesuai', 'Over', 'Energi', 'Target'],
                            rows: r.groupSummary.map((group) => [
                                group.group,
                                group.planCount,
                                rupiah(group.totalCost),
                                rupiah(group.avgCost),
                                group.withinBudget,
                                group.overBudget,
                                `${numberId(group.avgCalories)} kkal`,
                                `${numberId(group.targetCalories)} kkal`,
                            ]),
                        },
                        {
                            heading: '2. Perbandingan Target dan Hasil Nutrisi',
                            columns: ['Kelompok', 'Zat Gizi', 'Target', 'Rata-rata Hasil', 'Capaian', 'Status'],
                            rows: r.nutritionRows.map((item) => [
                                item.group,
                                item.nutrient,
                                item.target,
                                item.actual,
                                `${item.percent}%`,
                                item.status,
                            ]),
                        },
                        {
                            heading: '3. Rincian Rencana Menu MBG',
                            columns: ['Tanggal', 'Nama Rencana', 'Kelompok', 'Energi', 'Target', '%', 'Biaya', 'Anggaran', 'Status'],
                            rows: r.planRows.map((plan) => [
                                plan.planDate,
                                plan.title,
                                plan.ageGroup,
                                `${numberId(plan.calories)} kkal`,
                                `${numberId(plan.targetCalories)} kkal`,
                                `${plan.caloriePercent}%`,
                                rupiah(plan.price),
                                rupiah(plan.budget),
                                plan.budgetStatus,
                            ]),
                        },
                    ],
                    filename: safeFilename(`calora-mbg-${basis}-${from}-${to}.pdf`),
                    note: `Target ${TARGET_BASIS_META[basis].label}. ${targetSource?.name || ''} — target per porsi adalah asumsi perencanaan, bukan acuan klinis.`,
                });
            }
            toast.success('PDF laporan berhasil diunduh.');
        } catch (exportError) {
            toast.error(exportError.message || 'Gagal membuat PDF.');
        } finally {
            setExporting('');
        }
    }

    if (loading) return <DataLoading label="Menghitung laporan..." />;
    if (error) return <DataError message={error} onRetry={reload} />;

    return (
        <>
            <Heading
                eyebrow="REPORTING & EXPORT"
                title="Laporan & Export"
                description="Rekap data terfilter, perbandingan gizi, status anggaran, serta unduhan PDF dan CSV."
            />

            <Card className="report-toolbar-card">
                <div className="report-toolbar">
                    {canHospital && canMbg && (
                        <div className="filter-pills" style={{ margin: 0 }}>
                            <button
                                type="button"
                                className={`filter-pill ${activeTab === 'hospital' ? 'active' : ''}`}
                                onClick={() => setActiveTab('hospital')}
                            >
                                Hospital Nutrition
                            </button>
                            <button
                                type="button"
                                className={`filter-pill ${activeTab === 'mbg' ? 'active' : ''}`}
                                onClick={() => setActiveTab('mbg')}
                            >
                                MBG
                            </button>
                        </div>
                    )}

                    <div className="report-filters">
                        <label>
                            <CalendarRange size={15} /> Dari
                            <input type="date" value={from} max={to || undefined} onChange={(event) => setFrom(event.target.value)} />
                        </label>
                        <label>
                            Sampai
                            <input type="date" value={to} min={from || undefined} onChange={(event) => setTo(event.target.value)} />
                        </label>
                        {activeTab === 'mbg' && (
                            <label>
                                Basis target
                                <select value={basis} onChange={(event) => setBasis(event.target.value)}>
                                    {Object.entries(TARGET_BASIS_META).map(([value, meta]) => (
                                        <option key={value} value={value}>{meta.label}</option>
                                    ))}
                                </select>
                            </label>
                        )}
                    </div>

                    <div className="report-actions">
                        <button
                            type="button"
                            className="btn outline btn-sm"
                            onClick={activeTab === 'hospital' ? handleExportHospitalCsv : handleExportMbgCsv}
                            disabled={Boolean(periodError)}
                        >
                            <FileSpreadsheet size={15} /> CSV
                        </button>
                        <button
                            type="button"
                            className="btn primary btn-sm"
                            onClick={handleExportPdf}
                            disabled={Boolean(periodError) || exporting === 'pdf'}
                        >
                            {exporting === 'pdf' ? <Loader2 className="spin" size={15} /> : <FileText size={15} />}
                            PDF
                        </button>
                    </div>
                </div>

                {periodError && (
                    <div className="alert-banner error">
                        <AlertTriangle size={17} /> {periodError}
                    </div>
                )}
                <p className="muted report-period">Periode aktif: <b>{rangeLabel}</b></p>
            </Card>

            {activeTab === 'hospital' ? (
                <>
                    <div className="stats report-stats">
                        <Stat icon={HeartPulse} label="Pasien Terdata" value={hospitalReport.totals.patients} foot="Seluruh kategori diet" />
                        <Stat icon={ClipboardList} label="Rencana Periode" value={hospitalReport.totals.plans} foot={`${hospitalReport.totals.pending} menunggu distribusi`} />
                        <Stat icon={CheckCircle2} label="Terdistribusi" value={hospitalReport.totals.distributed} foot="Status terkirim" />
                        <Stat icon={Wallet} label="Estimasi Biaya" value={rupiah(hospitalReport.totals.cost)} foot={`Rata-rata ${rupiah(hospitalReport.totals.avgCost)}`} />
                    </div>

                    <div className="two-col">
                        <Card>
                            <div className="card-title">
                                <h3>Pasien per Kategori Diet</h3>
                                <Tag>Ringkasan</Tag>
                            </div>
                            <div className="chart" style={{ height: 240 }}>
                                <ResponsiveContainer width="100%" height="100%">
                                    <BarChart data={hospitalReport.dietSummary} margin={{ top: 10, right: 8, bottom: 25, left: -25 }}>
                                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e8efeb" />
                                        <XAxis dataKey="diet" tickLine={false} axisLine={false} tick={{ fontSize: 10 }} />
                                        <YAxis allowDecimals={false} tickLine={false} axisLine={false} />
                                        <Tooltip />
                                        <Bar dataKey="patientCount" name="Pasien" fill="#4A90D9" radius={[8, 8, 0, 0]} barSize={36} />
                                    </BarChart>
                                </ResponsiveContainer>
                            </div>
                        </Card>

                        <Card>
                            <div className="card-title">
                                <h3>Rekap Rencana per Diet</h3>
                                <Tag>Periode</Tag>
                            </div>
                            <div className="table-wrap compact-table">
                                <table>
                                    <thead>
                                        <tr>
                                            <th>Diet</th>
                                            <th>Pasien</th>
                                            <th>Rencana</th>
                                            <th>Kirim</th>
                                            <th>Menunggu</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {hospitalReport.dietSummary.map((item) => (
                                            <tr key={item.diet}>
                                                <td><b>{item.diet}</b></td>
                                                <td>{item.patientCount}</td>
                                                <td>{item.planCount}</td>
                                                <td>{item.distributed}</td>
                                                <td>{item.pending}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </Card>
                    </div>

                    <Card>
                        <div className="card-title">
                            <h3>Rekap Nutrisi Rencana per Kategori Diet</h3>
                            <Tag>Rata-rata / rencana</Tag>
                        </div>
                        <div className="table-wrap">
                            <table>
                                <thead>
                                    <tr>
                                        <th>Kategori Diet</th>
                                        <th>Rencana</th>
                                        <th>Energi</th>
                                        <th>Protein</th>
                                        <th>Karbohidrat</th>
                                        <th>Lemak</th>
                                        <th>Rata-rata Biaya</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {hospitalReport.dietSummary.map((item) => (
                                        <tr key={item.diet}>
                                            <td><b>{item.diet}</b></td>
                                            <td>{item.planCount}</td>
                                            <td>{numberId(item.avgCalories)} kkal</td>
                                            <td>{numberId(item.avgProtein)} g</td>
                                            <td>{numberId(item.planCount ? item.carbs / item.planCount : 0)} g</td>
                                            <td>{numberId(item.planCount ? item.fat / item.planCount : 0)} g</td>
                                            <td>{rupiah(item.avgCost)}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </Card>

                    <Card>
                        <div className="card-title">
                            <h3>Rincian Rencana Makanan Pasien</h3>
                            <Tag>{hospitalReport.planRows.length} baris</Tag>
                        </div>
                        {hospitalReport.planRows.length ? (
                            <div className="table-wrap">
                                <table>
                                    <thead>
                                        <tr>
                                            <th>Tanggal</th>
                                            <th>Pasien</th>
                                            <th>Diet</th>
                                            <th>Jadwal</th>
                                            <th>Menu</th>
                                            <th>Energi</th>
                                            <th>Biaya</th>
                                            <th>Status</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {hospitalReport.planRows.map((plan) => (
                                            <tr key={plan.id}>
                                                <td>{formatDate(plan.planDate)}</td>
                                                <td>
                                                    <b>{plan.patientName}</b>
                                                    <small className="table-sub">{plan.patientCode} · {plan.room}</small>
                                                </td>
                                                <td><Tag>{plan.diet}</Tag></td>
                                                <td>{plan.slot}</td>
                                                <td>{plan.menuName}</td>
                                                <td>{numberId(plan.calories)} kkal</td>
                                                <td>{rupiah(plan.price)}</td>
                                                <td>
                                                    <span className={`verify-badge ${plan.distributed ? 'terverifikasi' : 'simulasi'}`}>
                                                        {plan.statusLabel}
                                                    </span>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        ) : (
                            <p className="muted">Tidak ada rencana pada periode ini.</p>
                        )}
                    </Card>
                </>
            ) : (
                <>
                    <div className="stats report-stats">
                        <Stat icon={ClipboardList} label="Rencana MBG" value={mbgReport.totals.plans} foot={`${mbgReport.totals.groups} kelompok usia`} />
                        <Stat icon={Wallet} label="Total Biaya" value={rupiah(mbgReport.totals.totalCost)} foot="Seluruh rencana periode" />
                        <Stat icon={Wallet} label="Rata-rata / Porsi" value={rupiah(mbgReport.totals.avgCost)} foot="Estimasi biaya" />
                        <Stat icon={CheckCircle2} label="Sesuai Anggaran" value={`${mbgReport.totals.withinBudget}/${mbgReport.totals.plans}`} foot={`${mbgReport.totals.overBudget} melebihi`} />
                    </div>

                    <div className="notice">
                        <Info size={18} />
                        <span>
                            Basis target <b>{TARGET_BASIS_META[basis].label}</b>. {TARGET_BASIS_META[basis].description}
                        </span>
                        {targetSource?.url && (
                            <a href={targetSource.url} target="_blank" rel="noreferrer">Sumber</a>
                        )}
                    </div>

                    <div className="two-col">
                        <Card>
                            <div className="card-title">
                                <h3>Biaya Rata-rata per Kelompok</h3>
                                <Tag>Periode</Tag>
                            </div>
                            <div className="chart" style={{ height: 240 }}>
                                <ResponsiveContainer width="100%" height="100%">
                                    <BarChart data={mbgReport.groupSummary} margin={{ top: 10, right: 8, bottom: 25, left: -15 }}>
                                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e8efeb" />
                                        <XAxis dataKey="group" tickLine={false} axisLine={false} />
                                        <YAxis tickLine={false} axisLine={false} tickFormatter={(value) => `${value / 1000}k`} />
                                        <Tooltip formatter={(value) => rupiah(value)} />
                                        <Bar dataKey="avgCost" name="Rata-rata biaya" fill="#FFB800" radius={[8, 8, 0, 0]} barSize={38} />
                                    </BarChart>
                                </ResponsiveContainer>
                            </div>
                        </Card>

                        <Card>
                            <div className="card-title">
                                <h3>Status Anggaran</h3>
                                <Tag>{mbgReport.totals.overBudget ? 'Perlu perhatian' : 'Baik'}</Tag>
                            </div>
                            <div className={`budget-status ${mbgReport.totals.overBudget ? 'over' : 'ok'}`}>
                                {mbgReport.totals.overBudget ? <AlertTriangle size={18} /> : <CheckCircle2 size={18} />}
                                {mbgReport.budgets.status}
                            </div>
                            <div className="budget-numbers">
                                <div>
                                    <small>Total anggaran</small>
                                    <strong>{rupiah(mbgReport.totals.totalBudget)}</strong>
                                </div>
                                <div>
                                    <small>Total estimasi biaya</small>
                                    <strong>{rupiah(mbgReport.totals.totalCost)}</strong>
                                </div>
                            </div>
                            <p className="muted" style={{ marginTop: 12 }}>
                                Rata-rata capaian energi terhadap target: <b>{mbgReport.totals.avgCoverage}%</b>.
                            </p>
                        </Card>
                    </div>

                    <Card>
                        <div className="card-title">
                            <h3>Rekap Rencana per Kelompok Usia</h3>
                            <Tag>MBG</Tag>
                        </div>
                        <div className="table-wrap">
                            <table>
                                <thead>
                                    <tr>
                                        <th>Kelompok</th>
                                        <th>Rencana</th>
                                        <th>Total Biaya</th>
                                        <th>Rata-rata</th>
                                        <th>Sesuai</th>
                                        <th>Over</th>
                                        <th>Rata-rata Energi</th>
                                        <th>Target</th>
                                        <th>Capaian</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {mbgReport.groupSummary.map((group) => (
                                        <tr key={group.group}>
                                            <td><b>{group.group}</b></td>
                                            <td>{group.planCount}</td>
                                            <td>{rupiah(group.totalCost)}</td>
                                            <td>{rupiah(group.avgCost)}</td>
                                            <td>{group.withinBudget}</td>
                                            <td>{group.overBudget}</td>
                                            <td>{numberId(group.avgCalories)} kkal</td>
                                            <td>{numberId(group.targetCalories)} kkal</td>
                                            <td>
                                                <span className={`verify-badge ${group.calorieAchievement >= 85 && group.calorieAchievement <= 115 ? 'terverifikasi' : 'simulasi'}`}>
                                                    {group.calorieAchievement}%
                                                </span>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </Card>

                    <Card>
                        <div className="card-title">
                            <h3>Perbandingan Target dan Hasil Nutrisi</h3>
                            <Tag>{TARGET_BASIS_META[basis].label}</Tag>
                        </div>
                        <div className="table-wrap">
                            <table>
                                <thead>
                                    <tr>
                                        <th>Kelompok</th>
                                        <th>Zat Gizi</th>
                                        <th>Target</th>
                                        <th>Rata-rata Hasil</th>
                                        <th>Capaian</th>
                                        <th>Status</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {mbgReport.nutritionRows.map((row) => (
                                        <tr key={`${row.group}-${row.nutrient}`}>
                                            <td><b>{row.group}</b></td>
                                            <td>{row.nutrient}</td>
                                            <td>{row.target}</td>
                                            <td>{row.actual}</td>
                                            <td>{row.percent}%</td>
                                            <td>
                                                <span className={`verify-badge ${row.status === 'Sesuai' ? 'terverifikasi' : 'simulasi'}`}>
                                                    {row.status}
                                                </span>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </Card>

                    <Card>
                        <div className="card-title">
                            <h3>Rincian Rencana Menu MBG</h3>
                            <Tag>{mbgReport.planRows.length} baris</Tag>
                        </div>
                        {mbgReport.planRows.length ? (
                            <div className="table-wrap">
                                <table>
                                    <thead>
                                        <tr>
                                            <th>Tanggal</th>
                                            <th>Nama Rencana</th>
                                            <th>Kelompok</th>
                                            <th>Energi</th>
                                            <th>Target</th>
                                            <th>Capaian</th>
                                            <th>Biaya</th>
                                            <th>Anggaran</th>
                                            <th>Status</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {mbgReport.planRows.map((plan) => (
                                            <tr key={plan.id}>
                                                <td>{formatDate(plan.planDate)}</td>
                                                <td><b>{plan.title}</b></td>
                                                <td>{plan.ageGroup}</td>
                                                <td>{numberId(plan.calories)} kkal</td>
                                                <td>{numberId(plan.targetCalories)} kkal</td>
                                                <td>{plan.caloriePercent}%</td>
                                                <td>{rupiah(plan.price)}</td>
                                                <td>{rupiah(plan.budget)}</td>
                                                <td>
                                                    <span className={`verify-badge ${plan.budgetStatus === 'Sesuai' ? 'terverifikasi' : 'simulasi'}`}>
                                                        {plan.budgetStatus}
                                                    </span>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        ) : (
                            <p className="muted">Tidak ada rencana MBG pada periode ini.</p>
                        )}
                    </Card>
                </>
            )}

            <div className="notice">
                <Download size={18} />
                Tombol CSV dan PDF mengekspor data yang sedang ditampilkan sesuai tab, periode, dan basis target aktif.
            </div>
        </>
    );
}
