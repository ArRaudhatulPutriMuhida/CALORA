import { useMemo, useState } from 'react';
import {
    AlertTriangle, Loader2, Save, Trash2,
} from 'lucide-react';
import Card from '../components/Card.jsx';
import Heading from '../components/Heading.jsx';
import Tag from '../components/Tag.jsx';
import { DataError, DataLoading, EmptyState } from '../components/PageState.jsx';
import { useCaloraData } from '../context/DataContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { formatDate, rupiah, toIsoDate } from '../utils/format.js';
import { compareNutrition, generateMealRecommendations } from '../utils/nutrition.js';
import { AGE_GROUPS, TARGET_BASIS_META } from '../data/nutrition.js';

export default function MBG() {
    const { foods, recipes, mbgPlans, targetData, loading, error, reload, addMbgPlan, removeMbgPlan } = useCaloraData();
    const toast = useToast();

    const [group,  setGroup]  = useState('SD');
    const [basis,  setBasis]  = useState('simulasi');
    const [title,  setTitle]  = useState('Menu Bergizi Harian');
    const [saving, setSaving] = useState(false);
    const [deletingId, setDeletingId] = useState(null);

    const target   = targetData.targets[basis]?.[group] || targetData.targets.simulasi[group];
    const basisMeta = TARGET_BASIS_META[basis];

    /* Komposisi menu dihitung otomatis dari bahan yang tersedia */
    const recommendation = useMemo(
        () => generateMealRecommendations(foods, target, 0, { recipes, targetBasis: basis, limit: 5 }),
        [foods, target, recipes, basis]
    );

    const rec = recommendation.candidates[0] || null;

    const totals = rec ? rec.totals : { calories: 0, protein: 0, carbs: 0, fat: 0, price: 0 };
    const comparison = useMemo(() => compareNutrition(totals, target), [totals, target]);

    async function handleSave() {
        if (!rec) { toast.error('Tidak ada rekomendasi untuk disimpan.'); return; }
        setSaving(true);
        try {
            const items = [
                ...Object.entries(rec.foodQuantities||{})
                    .filter(([,q])=>q>0)
                    .map(([id,qty])=>{
                        const f=foods.find((x)=>String(x.id)===String(id));
                        if (!f) return null;
                        return { itemType:'bahan', foodId:f.id, recipeId:null, itemName:f.name, qty, calories:f.calories, protein:f.protein, carbs:f.carbs, fat:f.fat, price:f.price };
                    }).filter(Boolean),
            ];
            await addMbgPlan({
                title: title.trim() || `Paket ${group}`,
                ageGroup: group, targetBasis: basis, budget: 0,
                calories: Math.round(totals.calories), protein: totals.protein,
                carbs: totals.carbs, fat: totals.fat, price: Math.round(totals.price),
                planDate: toIsoDate(), items,
            });
            toast.success('Rencana MBG disimpan.');
        } catch(e) { toast.error(e.message); }
        finally { setSaving(false); }
    }

    async function handleDelete(id) {
        if (!window.confirm('Hapus rencana ini?')) return;
        setDeletingId(id);
        try { await removeMbgPlan(id); toast.success('Rencana dihapus.'); }
        catch(e) { toast.error(e.message); }
        finally { setDeletingId(null); }
    }

    if (loading) return <DataLoading label="Memuat MBG Planner..." />;
    if (error)   return <DataError message={error} onRetry={reload} />;

    return (
        <>
            <Heading eyebrow="MBG MODULE" title="MBG Nutrition Planner"
                description="Susun menu bergizi untuk program Makan Bergizi Gratis (MBG) berdasarkan kelompok usia." />

            <div className="planner-grid">
                {/* Pengaturan */}
                <Card className="planner-card">
                    <div className="card-title"><h3>Pengaturan</h3></div>
                    <label>Nama rencana
                        <input value={title} maxLength={120} onChange={(e)=>setTitle(e.target.value)}/>
                    </label>
                    <div className="form-row">
                        <label>Kelompok usia
                            <select value={group} onChange={(e)=>setGroup(e.target.value)}>
                                {AGE_GROUPS.map((g)=><option key={g}>{g}</option>)}
                            </select>
                        </label>
                        <label>Basis target gizi
                            <select value={basis} onChange={(e)=>setBasis(e.target.value)}>
                                {Object.entries(TARGET_BASIS_META).map(([v,m])=>(
                                    <option key={v} value={v}>{m.label}</option>
                                ))}
                            </select>
                        </label>
                    </div>
                    <div className={`target-source ${basis}`}>
                        <b>{basisMeta.short}</b>
                        <p>{basisMeta.description}</p>
                    </div>
                    {!targetData.fromDatabase && (
                        <div className="notice warning compact">
                            <AlertTriangle size={16}/>
                            Target dari database belum termuat; memakai nilai fallback.
                        </div>
                    )}
                </Card>

                {/* Ringkasan nutrisi */}
                <Card className="planner-card">
                    <div className="card-title">
                        <h3>Ringkasan Nutrisi</h3>
                        <Tag>{basis==='resmi'?'AKG 2019':'Simulasi'}</Tag>
                    </div>

                    {rec ? (
                        <>
                            <div className="result-big">
                                <span>Total Energi</span>
                                <strong>{Math.round(totals.calories)} <small>kkal</small></strong>
                                <p>Target: {target?.calories||'-'} kkal ({target ? Math.round((totals.calories/target.calories)*100) : 0}%)</p>
                            </div>
                            {comparison.map((item)=>(
                                <div className="progress-row" key={item.key}>
                                    <div>
                                        <span>{item.label}</span>
                                        <b>{Math.round(item.actual*10)/10} / {item.target} {item.unit}
                                            <em className={`nutrient-status ${item.status}`}>{item.status}</em>
                                        </b>
                                    </div>
                                    <div className="progress-track">
                                        <span style={{width:`${Math.min(100,item.percent)}%`}}/>
                                    </div>
                                </div>
                            ))}
                        </>
                    ) : (
                        <p className="muted empty-note">
                            Belum ada bahan makanan untuk dihitung. Tambahkan bahan melalui Food Management.
                        </p>
                    )}

                    <button type="button" className="btn primary full planner-save" disabled={!rec||saving} onClick={handleSave}>
                        {saving?<Loader2 className="spin" size={17}/>:<Save size={17}/>}
                        {saving?'Menyimpan...':'Simpan Rencana MBG'}
                    </button>
                </Card>
            </div>

            {/* Rencana tersimpan */}
            <Card className="saved-plans-card">
                <div className="card-title">
                    <h3>Rencana Tersimpan</h3>
                    <Tag>{mbgPlans.length} rencana</Tag>
                </div>
                {mbgPlans.length ? (
                    <div className="saved-plans">
                        {mbgPlans.map((plan)=>(
                            <div className="saved-plan" key={plan.id}>
                                <div className="saved-plan-main">
                                    <b>{plan.title}</b>
                                    <small>{plan.ageGroup} · {formatDate(plan.planDate)}</small>
                                </div>
                                <div className="saved-plan-stats">
                                    <span>Energi <b>{Math.round(plan.calories)} kkal</b></span>
                                    <span>Protein <b>{Math.round(plan.protein)} g</b></span>
                                    <span>Biaya <b>{rupiah(plan.price)}</b></span>
                                </div>
                                <button type="button" className="icon-button danger" onClick={()=>handleDelete(plan.id)} disabled={deletingId===plan.id}>
                                    {deletingId===plan.id?<Loader2 className="spin" size={17}/>:<Trash2 size={17}/>}
                                </button>
                            </div>
                        ))}
                    </div>
                ) : (
                    <EmptyState icon={Save} title="Belum ada rencana" description="Simpan rencana untuk melihat rekap."/>
                )}
            </Card>
        </>
    );
}
