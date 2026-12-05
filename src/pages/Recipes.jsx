import { useMemo, useState } from 'react';
import {
    BookOpen,
    Loader2,
    Pencil,
    Plus,
    RefreshCcw,
    Save,
    Search,
    Trash2,
    X,
} from 'lucide-react';
import Card from '../components/Card.jsx';
import Heading from '../components/Heading.jsx';
import Tag from '../components/Tag.jsx';
import { DataError, DataLoading, EmptyState } from '../components/PageState.jsx';
import { useCaloraData } from '../context/DataContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { rupiah } from '../utils/format.js';
import { getRecipeNutrition } from '../utils/nutrition.js';

const RECIPE_CATEGORIES = ['Menu Utama', 'Diet Medis', 'Pascaoperasi', 'Menu Umum', 'Kudapan Sehat'];

export default function Recipes() {
    const { recipes, foods, loading, error, reload, refresh, refreshing, addRecipe, editRecipe, removeRecipe } =
        useCaloraData();
    const toast = useToast();

    const [search, setSearch] = useState('');
    const [categoryFilter, setCategoryFilter] = useState('Semua');
    const [editing, setEditing] = useState(null);
    const [showModal, setShowModal] = useState(false);
    const [saving, setSaving] = useState(false);
    const [deletingId, setDeletingId] = useState(null);

    const [formName, setFormName] = useState('');
    const [formCategory, setFormCategory] = useState('Menu Utama');
    const [formServings, setFormServings] = useState(1);
    const [formItems, setFormItems] = useState([]);

    function nextAvailableFoodId(excludeIndex = -1) {
        const used = new Set(
            formItems
                .filter((_, index) => index !== excludeIndex)
                .map((item) => String(item.foodId))
        );
        return foods.find((food) => !used.has(String(food.id)))?.id || null;
    }

    function openModal(recipe = null) {
        if (recipe) {
            setEditing(recipe.id);
            setFormName(recipe.name);
            setFormCategory(recipe.category);
            setFormServings(recipe.servings || 1);
            setFormItems((recipe.items || []).map((item) => ({ foodId: item.foodId, qty: item.qty })));
        } else {
            setEditing(null);
            setFormName('');
            setFormCategory('Menu Utama');
            setFormServings(1);
            setFormItems(foods[0] ? [{ foodId: foods[0].id, qty: 1 }] : []);
        }
        setShowModal(true);
    }

    function handleAddItem() {
        if (!foods.length) {
            toast.error('Tambahkan bahan makanan terlebih dahulu.');
            return;
        }
        const foodId = nextAvailableFoodId();
        if (!foodId) {
            toast.error('Semua bahan sudah dipakai dalam resep ini.');
            return;
        }
        setFormItems((prev) => [...prev, { foodId, qty: 1 }]);
    }

    function handleRemoveItem(index) {
        setFormItems((prev) => prev.filter((_, i) => i !== index));
    }

    function handleItemChange(index, field, value) {
        setFormItems((prev) =>
            prev.map((item, i) => {
                if (i !== index) return item;
                if (field === 'foodId') return { ...item, foodId: Number(value) };
                return { ...item, qty: Math.max(0.1, Number(value) || 0.1) };
            })
        );
    }

    const currentNutri = useMemo(
        () => getRecipeNutrition({ servings: formServings, items: formItems }, foods),
        [formServings, formItems, foods]
    );

    function validate() {
        if (!formName.trim()) return 'Nama resep wajib diisi.';
        if (!formItems.length) return 'Resep minimal memiliki satu bahan.';
        const ids = formItems.map((item) => String(item.foodId));
        if (new Set(ids).size !== ids.length) return 'Bahan yang sama tidak boleh dipilih dua kali.';
        if (formItems.some((item) => !item.foodId || Number(item.qty) <= 0)) {
            return 'Komposisi bahan dan takaran harus valid.';
        }
        if (Number(formServings) < 1) return 'Jumlah porsi minimal 1.';
        return '';
    }

    async function handleSave(event) {
        event.preventDefault();
        const validationError = validate();
        if (validationError) {
            toast.error(validationError);
            return;
        }

        setSaving(true);
        try {
            const payload = {
                name: formName.trim(),
                category: formCategory,
                servings: Math.max(1, Number(formServings)),
                items: formItems,
            };
            if (editing) {
                await editRecipe({ ...payload, id: editing });
                toast.success('Resep berhasil diperbarui.');
            } else {
                await addRecipe(payload);
                toast.success('Resep baru berhasil ditambahkan.');
            }
            setShowModal(false);
        } catch (saveError) {
            toast.error(saveError.message);
        } finally {
            setSaving(false);
        }
    }

    async function handleDelete(recipe) {
        if (!window.confirm(`Hapus resep "${recipe.name}"?`)) return;
        setDeletingId(recipe.id);
        try {
            await removeRecipe(recipe.id);
            toast.success('Resep berhasil dihapus.');
        } catch (deleteError) {
            toast.error(deleteError.message);
        } finally {
            setDeletingId(null);
        }
    }

    const filtered = recipes.filter((recipe) => {
        const matchSearch = `${recipe.name} ${recipe.category}`
            .toLowerCase()
            .includes(search.toLowerCase());
        const matchCategory = categoryFilter === 'Semua' || recipe.category === categoryFilter;
        return matchSearch && matchCategory;
    });

    if (loading) return <DataLoading label="Memuat resep..." />;
    if (error) return <DataError message={error} onRetry={reload} />;

    return (
        <>
            <Heading
                eyebrow="RECIPE MODULE"
                title="Recipe Management"
                description="Kelola komposisi menu resep, takaran bahan, serta kalkulasi otomatis nutrisi dan biaya per porsi."
            />

            <Card>
                <div className="table-actions">
                    <div className="search">
                        <Search size={18} />
                        <input
                            placeholder="Cari resep..."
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
                            <Plus size={17} /> Tambah Resep
                        </button>
                    </div>
                </div>

                <div className="filter-pills">
                    {['Semua', ...RECIPE_CATEGORIES].map((category) => (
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

                <div className="recipe-grid">
                    {filtered.map((recipe) => {
                        const nutri = getRecipeNutrition(recipe, foods);
                        return (
                            <Card className="recipe-card" key={recipe.id}>
                                <div>
                                    <div className="recipe-header">
                                        <div>
                                            <Tag tone="joy">{recipe.category}</Tag>
                                            <h3 style={{ marginTop: '8px' }}>{recipe.name}</h3>
                                        </div>
                                        <div className="table-buttons">
                                            <button
                                                type="button"
                                                className="icon-button"
                                                title="Edit"
                                                onClick={() => openModal(recipe)}
                                            >
                                                <Pencil size={16} />
                                            </button>
                                            <button
                                                type="button"
                                                className="icon-button danger"
                                                title="Hapus"
                                                onClick={() => handleDelete(recipe)}
                                                disabled={deletingId === recipe.id}
                                            >
                                                {deletingId === recipe.id ? (
                                                    <Loader2 className="spin" size={16} />
                                                ) : (
                                                    <Trash2 size={16} />
                                                )}
                                            </button>
                                        </div>
                                    </div>

                                    <div className="recipe-ingredients-box">
                                        <small>Komposisi Bahan ({recipe.servings || 1} Porsi):</small>
                                        <div className="recipe-ingredients-tags">
                                            {(recipe.items || []).map((item) => {
                                                const food = item.food || foods.find((f) => String(f.id) === String(item.foodId));
                                                return (
                                                    <span className="recipe-ing-chip" key={item.id || item.foodId}>
                                                        {food?.name || 'Bahan'} × {item.qty}
                                                    </span>
                                                );
                                            })}
                                        </div>
                                    </div>

                                    <div className="recipe-nutri-grid">
                                        <div className="recipe-nutri-item">
                                            <small>ENERGI</small>
                                            <b>{nutri.calories} kkal</b>
                                        </div>
                                        <div className="recipe-nutri-item">
                                            <small>PROTEIN</small>
                                            <b>{nutri.protein} g</b>
                                        </div>
                                        <div className="recipe-nutri-item">
                                            <small>KARBO</small>
                                            <b>{nutri.carbs} g</b>
                                        </div>
                                        <div className="recipe-nutri-item">
                                            <small>LEMAK</small>
                                            <b>{nutri.fat} g</b>
                                        </div>
                                    </div>
                                </div>

                                <div className="recipe-card-footer">
                                    <span style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: 700 }}>
                                        Biaya per porsi:
                                    </span>
                                    <span className="recipe-price-tag">{rupiah(nutri.price)}</span>
                                </div>
                            </Card>
                        );
                    })}
                </div>

                {!filtered.length && (
                    <EmptyState
                        icon={BookOpen}
                        title="Tidak ada resep yang sesuai"
                        description={recipes.length ? 'Ubah kata kunci atau filter kategori.' : 'Tambahkan resep pertama dari bahan makanan yang tersedia.'}
                        action={
                            recipes.length ? (
                                <button
                                    type="button"
                                    className="btn outline btn-sm"
                                    onClick={() => { setSearch(''); setCategoryFilter('Semua'); }}
                                >
                                    Reset Filter
                                </button>
                            ) : (
                                <button
                                    type="button"
                                    className="btn primary"
                                    onClick={() => openModal()}
                                    disabled={!foods.length}
                                >
                                    <Plus size={16} /> Tambah Resep
                                </button>
                            )
                        }
                    />
                )}
            </Card>

            {showModal && (
                <div className="modal-backdrop" onClick={() => !saving && setShowModal(false)}>
                    <div className="modal recipe-dialog" role="dialog" aria-modal="true" aria-labelledby="recipe-dialog-title" onClick={(event) => event.stopPropagation()}>
                        <div className="card-title">
                            <h3 id="recipe-dialog-title">{editing ? 'Edit Resep' : 'Tambah Resep Baru'}</h3>
                            <button
                                type="button"
                                className="icon-button"
                                onClick={() => setShowModal(false)}
                                disabled={saving}
                                aria-label="Tutup"
                            >
                                <X size={20} />
                            </button>
                        </div>

                        <form onSubmit={handleSave}>
                            <label>
                                Nama resep
                                <input
                                    required
                                    maxLength={120}
                                    value={formName}
                                    onChange={(event) => setFormName(event.target.value)}
                                    placeholder="Contoh: Paket Nasi Tim Ikan Kukus"
                                />
                            </label>

                            <div className="form-row">
                                <label>
                                    Kategori resep
                                    <select value={formCategory} onChange={(event) => setFormCategory(event.target.value)}>
                                        {RECIPE_CATEGORIES.map((category) => <option key={category}>{category}</option>)}
                                    </select>
                                </label>
                                <label>
                                    Hasil porsi (servings)
                                    <input
                                        type="number"
                                        min="1"
                                        required
                                        value={formServings}
                                        onChange={(event) => setFormServings(event.target.value)}
                                    />
                                </label>
                            </div>

                            <div className="recipe-item-header">
                                <b>Bahan Penyusun Resep</b>
                                <button type="button" className="btn outline btn-sm" onClick={handleAddItem}>
                                    <Plus size={14} /> Tambah Bahan
                                </button>
                            </div>

                            <div className="recipe-item-editor">
                                {formItems.map((item, index) => (
                                    <div key={index} className="recipe-item-row">
                                        <label>Bahan makanan<select
                                            value={item.foodId}
                                            onChange={(event) => handleItemChange(index, 'foodId', event.target.value)}
                                        >
                                            {foods.map((food) => (
                                                <option key={food.id} value={food.id}>
                                                    {food.name} ({food.calories} kkal · {rupiah(food.price)})
                                                </option>
                                            ))}
                                        </select></label>
                                        <label>Jumlah<input
                                            type="number"
                                            step="0.5"
                                            min="0.1"
                                            value={item.qty}
                                            onChange={(event) => handleItemChange(index, 'qty', event.target.value)}
                                            title="Porsi / kuantitas bahan"
                                        /></label>
                                        <button
                                            type="button"
                                            className="icon-button danger"
                                            onClick={() => handleRemoveItem(index)}
                                            disabled={formItems.length <= 1}
                                            aria-label="Hapus bahan"
                                        >
                                            <Trash2 size={16} />
                                        </button>
                                    </div>
                                ))}
                                {!formItems.length && (
                                    <p className="muted">Belum ada bahan. Klik “Tambah Bahan”.</p>
                                )}
                            </div>

                            <div className="recipe-nutri-grid">
                                <div className="recipe-nutri-item">
                                    <small>EST. ENERGI</small>
                                    <b>{currentNutri.calories} kkal</b>
                                </div>
                                <div className="recipe-nutri-item">
                                    <small>PROTEIN</small>
                                    <b>{currentNutri.protein} g</b>
                                </div>
                                <div className="recipe-nutri-item">
                                    <small>EST. BIAYA</small>
                                    <b>{rupiah(currentNutri.price)}</b>
                                </div>
                                <div className="recipe-nutri-item">
                                    <small>STATUS</small>
                                    <b style={{ color: 'var(--accent)' }}>Otomatis</b>
                                </div>
                            </div>

                            <div className="modal-actions">
                                <button type="button" className="btn outline" onClick={() => setShowModal(false)} disabled={saving}>
                                    Batal
                                </button>
                                <button type="submit" className="btn primary" disabled={saving || !foods.length}>
                                    {saving ? <Loader2 className="spin" size={16} /> : <Save size={16} />}
                                    {saving ? 'Menyimpan...' : 'Simpan Resep'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </>
    );
}
