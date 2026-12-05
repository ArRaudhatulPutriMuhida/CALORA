import { useState } from 'react';
import {
    CheckCircle2,
    Info,
    Loader2,
    Pencil,
    Plus,
    RefreshCcw,
    Save,
    Search,
    Trash2,
    UtensilsCrossed,
    X,
} from 'lucide-react';
import Card from '../components/Card.jsx';
import Heading from '../components/Heading.jsx';
import Tag from '../components/Tag.jsx';
import { DataError, DataLoading, EmptyState } from '../components/PageState.jsx';
import { useCaloraData } from '../context/DataContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { rupiah } from '../utils/format.js';

const FOOD_CATEGORIES = ['Karbohidrat', 'Protein', 'Sayuran', 'Buah', 'Lainnya'];

const emptyForm = {
    name: '',
    category: 'Protein',
    calories: '',
    protein: '',
    carbs: '',
    fat: '',
    price: '',
    servingUnit: 'porsi',
    sourceName: 'TKPI 2017 (estimasi porsi)',
    sourceUrl: 'https://www.kemkes.go.id/',
    verificationStatus: 'simulasi',
    notes: '',
};

const FORM_FIELDS = [
    ['calories', 'Kalori (kkal)', '0.1'],
    ['protein', 'Protein (g)', '0.1'],
    ['carbs', 'Karbohidrat (g)', '0.1'],
    ['fat', 'Lemak (g)', '0.1'],
    ['price', 'Harga (Rp)', '1'],
];

export default function Foods() {
    const { foods, loading, error, reload, refresh, refreshing, addFood, editFood, removeFood } =
        useCaloraData();
    const toast = useToast();

    const [search, setSearch] = useState('');
    const [categoryFilter, setCategoryFilter] = useState('Semua');
    const [editing, setEditing] = useState(null);
    const [form, setForm] = useState(emptyForm);
    const [show, setShow] = useState(false);
    const [saving, setSaving] = useState(false);
    const [deletingId, setDeletingId] = useState(null);

    const filtered = foods.filter((food) => {
        const matchSearch = `${food.name} ${food.category} ${food.sourceName}`
            .toLowerCase()
            .includes(search.toLowerCase());
        const matchCat = categoryFilter === 'Semua' || food.category === categoryFilter;
        return matchSearch && matchCat;
    });

    function openModal(food = null) {
        setEditing(food?.id || null);
        setForm(
            food
                ? {
                    name: food.name,
                    category: food.category,
                    calories: food.calories,
                    protein: food.protein,
                    carbs: food.carbs,
                    fat: food.fat,
                    price: food.price,
                    servingUnit: food.servingUnit || 'porsi',
                    sourceName: food.sourceName || '',
                    sourceUrl: food.sourceUrl || '',
                    verificationStatus: food.verificationStatus || 'simulasi',
                    notes: food.notes || '',
                }
                : emptyForm
        );
        setShow(true);
    }

    function validate() {
        if (!form.name.trim()) return 'Nama bahan wajib diisi.';
        const numericKeys = ['calories', 'protein', 'carbs', 'fat', 'price'];
        for (const key of numericKeys) {
            const value = Number(form[key]);
            if (!Number.isFinite(value) || value < 0) return 'Nilai gizi dan harga tidak boleh negatif.';
        }
        if (!form.sourceName.trim()) return 'Sumber data wajib diisi agar nilai gizi dapat dipertanggungjawabkan.';
        return '';
    }

    async function handleSave(event) {
        event.preventDefault();
        const validationError = validate();
        if (validationError) {
            toast.error(validationError);
            return;
        }

        const payload = {
            ...form,
            name: form.name.trim(),
            calories: Number(form.calories),
            protein: Number(form.protein),
            carbs: Number(form.carbs),
            fat: Number(form.fat),
            price: Number(form.price),
            sourceName: form.sourceName.trim(),
            sourceUrl: form.sourceUrl.trim(),
        };

        setSaving(true);
        try {
            if (editing) {
                await editFood(editing, payload);
                toast.success('Bahan makanan berhasil diperbarui.');
            } else {
                await addFood(payload);
                toast.success('Bahan makanan berhasil ditambahkan.');
            }
            setShow(false);
        } catch (saveError) {
            toast.error(saveError.message);
        } finally {
            setSaving(false);
        }
    }

    async function handleDelete(food) {
        if (!window.confirm(`Hapus bahan "${food.name}"? Bahan yang masih dipakai resep tidak dapat dihapus.`)) {
            return;
        }
        setDeletingId(food.id);
        try {
            await removeFood(food.id);
            toast.success('Bahan makanan berhasil dihapus.');
        } catch (deleteError) {
            toast.error(deleteError.message);
        } finally {
            setDeletingId(null);
        }
    }

    if (loading) return <DataLoading label="Memuat bahan makanan..." />;
    if (error) return <DataError message={error} onRetry={reload} />;

    return (
        <>
            <Heading
                eyebrow="DATA MANAGEMENT"
                title="Food Management"
                description="Kelola database bahan makanan, nilai makronutrien, sumber data, serta estimasi harga per porsi."
            />

            <Card>
                <div className="table-actions">
                    <div className="search">
                        <Search size={18} />
                        <input
                            placeholder="Cari bahan makanan..."
                            value={search}
                            onChange={(event) => setSearch(event.target.value)}
                        />
                    </div>
                    <div className="action-group">
                        <button type="button" className="btn outline" onClick={refresh} disabled={refreshing}>
                            {refreshing ? <Loader2 className="spin" size={16} /> : <RefreshCcw size={16} />}
                            Muat Ulang
                        </button>
                        <button type="button" className="btn primary" onClick={() => openModal()}>
                            <Plus size={17} /> Tambah Bahan
                        </button>
                    </div>
                </div>

                <div className="filter-pills">
                    {['Semua', ...FOOD_CATEGORIES].map((category) => (
                        <button
                            key={category}
                            type="button"
                            className={`filter-pill ${categoryFilter === category ? 'active' : ''}`}
                            onClick={() => setCategoryFilter(category)}
                        >
                            {category}
                        </button>
                    ))}
                </div>

                <div className="notice compact">
                    <Info size={17} />
                    Nilai gizi harus mencantumkan sumber. Status <b>simulasi</b> berarti belum diverifikasi
                    ahli gizi; ubah ke <b>terverifikasi</b> hanya setelah data diperiksa.
                </div>

                <div className="table-wrap">
                    <table>
                        <thead>
                            <tr>
                                <th>Nama Bahan</th>
                                <th>Kategori</th>
                                <th>Kalori</th>
                                <th>Protein</th>
                                <th>Karbo</th>
                                <th>Lemak</th>
                                <th>Harga / Porsi</th>
                                <th>Validasi</th>
                                <th>Aksi</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filtered.map((food) => (
                                <tr key={food.id}>
                                    <td>
                                        <b>{food.name}</b>
                                        <small className="table-sub">{food.sourceName || 'Sumber belum diisi'}</small>
                                    </td>
                                    <td><Tag>{food.category}</Tag></td>
                                    <td>{food.calories} kkal</td>
                                    <td>{food.protein} g</td>
                                    <td>{food.carbs} g</td>
                                    <td>{food.fat} g</td>
                                    <td>{rupiah(food.price)}</td>
                                    <td>
                                        <span className={`verify-badge ${food.verificationStatus}`}>
                                            {food.verificationStatus === 'terverifikasi' ? (
                                                <><CheckCircle2 size={12} /> Terverifikasi</>
                                            ) : (
                                                'Simulasi'
                                            )}
                                        </span>
                                    </td>
                                    <td>
                                        <div className="table-buttons">
                                            <button
                                                type="button"
                                                className="icon-button"
                                                title="Edit"
                                                onClick={() => openModal(food)}
                                            >
                                                <Pencil size={17} />
                                            </button>
                                            <button
                                                type="button"
                                                className="icon-button danger"
                                                title="Hapus"
                                                onClick={() => handleDelete(food)}
                                                disabled={deletingId === food.id}
                                            >
                                                {deletingId === food.id ? (
                                                    <Loader2 className="spin" size={17} />
                                                ) : (
                                                    <Trash2 size={17} />
                                                )}
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                    {!filtered.length && (
                        <EmptyState
                            icon={UtensilsCrossed}
                            title="Tidak ada bahan yang cocok"
                            description={foods.length ? 'Ubah kata kunci atau filter kategori.' : 'Tambahkan bahan makanan pertama untuk memulai.'}
                            action={
                                foods.length ? (
                                    <button
                                        type="button"
                                        className="btn outline btn-sm"
                                        onClick={() => { setSearch(''); setCategoryFilter('Semua'); }}
                                    >
                                        Reset Filter
                                    </button>
                                ) : (
                                    <button type="button" className="btn primary" onClick={() => openModal()}>
                                        <Plus size={16} /> Tambah Bahan
                                    </button>
                                )
                            }
                        />
                    )}
                </div>
            </Card>

            {show && (
                <div className="modal-backdrop" onClick={() => !saving && setShow(false)}>
                    <div className="modal" onClick={(event) => event.stopPropagation()}>
                        <div className="card-title">
                            <h3>{editing ? 'Edit Bahan Makanan' : 'Tambah Bahan Makanan'}</h3>
                            <button
                                type="button"
                                className="icon-button"
                                onClick={() => setShow(false)}
                                disabled={saving}
                                aria-label="Tutup"
                            >
                                <X size={20} />
                            </button>
                        </div>

                        <form onSubmit={handleSave}>
                            <label>
                                Nama bahan
                                <input
                                    required
                                    maxLength={100}
                                    value={form.name}
                                    onChange={(event) => setForm((prev) => ({ ...prev, name: event.target.value }))}
                                />
                            </label>

                            <div className="form-row">
                                <label>
                                    Kategori
                                    <select
                                        value={form.category}
                                        onChange={(event) => setForm((prev) => ({ ...prev, category: event.target.value }))}
                                    >
                                        {FOOD_CATEGORIES.map((category) => <option key={category}>{category}</option>)}
                                    </select>
                                </label>
                                <label>
                                    Satuan sajian
                                    <input
                                        maxLength={30}
                                        value={form.servingUnit}
                                        onChange={(event) => setForm((prev) => ({ ...prev, servingUnit: event.target.value }))}
                                    />
                                </label>
                            </div>

                            <div className="form-row">
                                {FORM_FIELDS.map(([key, label, step]) => (
                                    <label key={key}>
                                        {label}
                                        <input
                                            type="number"
                                            required
                                            min="0"
                                            step={step}
                                            value={form[key]}
                                            onChange={(event) => setForm((prev) => ({ ...prev, [key]: event.target.value }))}
                                        />
                                    </label>
                                ))}
                            </div>

                            <div className="form-row">
                                <label>
                                    Sumber data
                                    <input
                                        required
                                        maxLength={160}
                                        placeholder="Contoh: TKPI 2017 (estimasi 100 g)"
                                        value={form.sourceName}
                                        onChange={(event) => setForm((prev) => ({ ...prev, sourceName: event.target.value }))}
                                    />
                                </label>
                                <label>
                                    Status validasi
                                    <select
                                        value={form.verificationStatus}
                                        onChange={(event) => setForm((prev) => ({ ...prev, verificationStatus: event.target.value }))}
                                    >
                                        <option value="simulasi">Simulasi (belum tervalidasi)</option>
                                        <option value="terverifikasi">Terverifikasi</option>
                                    </select>
                                </label>
                            </div>

                            <label>
                                URL referensi (opsional)
                                <input
                                    type="url"
                                    maxLength={300}
                                    placeholder="https://..."
                                    value={form.sourceUrl}
                                    onChange={(event) => setForm((prev) => ({ ...prev, sourceUrl: event.target.value }))}
                                />
                            </label>

                            <label>
                                Catatan (opsional)
                                <input
                                    maxLength={200}
                                    value={form.notes}
                                    onChange={(event) => setForm((prev) => ({ ...prev, notes: event.target.value }))}
                                />
                            </label>

                            <div className="modal-actions">
                                <button type="button" className="btn outline" onClick={() => setShow(false)} disabled={saving}>
                                    Batal
                                </button>
                                <button type="submit" className="btn primary" disabled={saving}>
                                    {saving ? <Loader2 className="spin" size={16} /> : <Save size={16} />}
                                    {saving ? 'Menyimpan...' : 'Simpan'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </>
    );
}
