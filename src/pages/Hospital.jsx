import { useEffect, useMemo, useState } from 'react';
import {
    ChevronRight, HeartPulse, Info, Loader2,
    Minus, Pencil, Plus, Save, Search, Trash2, Users, X,
} from 'lucide-react';
import Card from '../components/Card.jsx';
import Heading from '../components/Heading.jsx';
import Tag from '../components/Tag.jsx';
import { DataError, DataLoading } from '../components/PageState.jsx';
import { useCaloraData } from '../context/DataContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { rupiah, toIsoDate } from '../utils/format.js';
import { getRecipeNutrition } from '../utils/nutrition.js';
import { DIET_CATEGORIES, dietMenus } from '../data/nutrition.js';

const DIET_FILTERS = ['Semua', ...DIET_CATEGORIES];

function getDietClass(d) {
    return { 'Diabetes Melitus':'diet-dm','Rendah Garam':'diet-rg','Pascaoperasi':'diet-po','Diet Umum':'diet-umum' }[d] || 'diet-umum';
}
function sumItems(items) {
    return items.reduce((a, s) => ({
        calories: a.calories + (s.calories||0)*s.qty,
        protein:  a.protein  + (s.protein||0)*s.qty,
        carbs:    a.carbs    + (s.carbs||0)*s.qty,
        fat:      a.fat      + (s.fat||0)*s.qty,
        price:    a.price    + (s.price||0)*s.qty,
    }), { calories:0, protein:0, carbs:0, fat:0, price:0 });
}

export default function Hospital() {
    const { foods, recipes, patients, loading, error, reload,
        addPatient, editPatient, removePatient, addHospitalPlan } = useCaloraData();
    const toast = useToast();

    const [search, setSearch]           = useState('');
    const [dietFilter, setDietFilter]   = useState('Semua');
    const [pid, setPid]                 = useState('');
    const [diet, setDiet]               = useState(DIET_CATEGORIES[0]);
    const [slot, setSlot]               = useState('Siang');
    const [planDate, setPlanDate]       = useState(toIsoDate());
    const [selected, setSelected]       = useState([]);   // bahan biasa dipilih
    const [pickedPkg, setPickedPkg]     = useState(null); // paket resep (maks 1)
    const [saving, setSaving]           = useState(false);
    const [showModal, setShowModal]     = useState(false);
    const [editId, setEditId]           = useState(null);
    const [submitting, setSubmitting]   = useState(false);
    const [deletingId, setDeletingId]   = useState(null);
    const [form, setForm]               = useState({ name:'', age:'', room:'', diet:DIET_CATEGORIES[0], status:'Direncanakan' });

    const patient = patients.find((p) => p.id === pid) || null;

    useEffect(() => {
        if (!patients.length) { setPid(''); return; }
        if (!patients.some((p) => p.id === pid)) { setPid(patients[0].id); setDiet(patients[0].diet); }
    }, [patients, pid]);

    useEffect(() => {
        const p = patients.find((p) => p.id === pid);
        if (p) setDiet(p.diet);
        setSelected([]); setPickedPkg(null);
    }, [pid]);

    useEffect(() => { setSelected([]); setPickedPkg(null); }, [diet]);

    /* Pisahkan bahan tunggal vs paket resep */
    const { bahanItems, paketItems } = useMemo(() => {
        const allowed = dietMenus[diet] || [];
        const bahan = foods
            .filter((f) => allowed.includes(f.name))
            .map((f) => ({ key:`b-${f.id}`, type:'bahan', refId:f.id, name:f.name, label:'Bahan', calories:f.calories, protein:f.protein, carbs:f.carbs, fat:f.fat, price:f.price }));
        const paket = recipes
            .filter((r) => allowed.includes(r.name))
            .map((r) => { const n = getRecipeNutrition(r,foods); return { key:`r-${r.id}`, type:'resep', refId:r.id, name:r.name, label:'Paket Resep', ...n }; });
        return { bahanItems:bahan, paketItems:paket };
    }, [diet, foods, recipes]);

    function toggleBahan(item) {
        setSelected((prev) => prev.find((s)=>s.key===item.key)
            ? prev.filter((s)=>s.key!==item.key)
            : [...prev, {...item, qty:1}]);
    }
    function changeQty(key, delta) {
        setSelected((prev) => prev.map((s)=>s.key===key ? {...s, qty:Math.max(1,s.qty+delta)} : s));
    }

    const totals = useMemo(() => {
        const base = sumItems(selected);
        if (pickedPkg) return {
            calories: base.calories + (pickedPkg.calories||0),
            protein:  base.protein  + (pickedPkg.protein||0),
            carbs:    base.carbs    + (pickedPkg.carbs||0),
            fat:      base.fat      + (pickedPkg.fat||0),
            price:    base.price    + (pickedPkg.price||0),
        };
        return base;
    }, [selected, pickedPkg]);

    const hasMenu = selected.length > 0 || pickedPkg;

    async function handleSave() {
        if (!patient) { toast.error('Pilih pasien.'); return; }
        if (!hasMenu) { toast.error('Pilih minimal satu item menu.'); return; }
        const allItems = [...selected.map((s)=>({...s})), ...(pickedPkg ? [{...pickedPkg, qty:1}] : [])];
        const menuName = allItems.map((s)=>`${s.qty>1?s.qty+'× ':''}${s.name}`).join(' + ');
        setSaving(true);
        try {
            await addHospitalPlan({
                patientId:patient.id, diet, slot, planDate,
                menuType: allItems.length===1 ? allItems[0].type : 'kombinasi',
                foodId:   allItems.length===1 && allItems[0].type==='bahan' ? allItems[0].refId : null,
                recipeId: allItems.length===1 && allItems[0].type==='resep' ? allItems[0].refId : null,
                menuName,
                calories: Math.round(totals.calories), protein: Math.round(totals.protein*10)/10,
                carbs: Math.round(totals.carbs*10)/10,  fat: Math.round(totals.fat*10)/10,
                price: Math.round(totals.price),
            });
            toast.success(`Menu ${slot} untuk ${patient.name} disimpan.`);
            setSelected([]); setPickedPkg(null);
        } catch(e) { toast.error(e.message); }
        finally { setSaving(false); }
    }

    function openModal(p=null) {
        setEditId(p?.id||null);
        setForm(p ? { name:p.name, age:p.age, room:p.room, diet:p.diet, status:p.status||'Direncanakan' }
                  : { name:'', age:'', room:'', diet:DIET_CATEGORIES[0], status:'Direncanakan' });
        setShowModal(true);
    }
    function closeModal() { if (submitting) return; setShowModal(false); setEditId(null); }

    async function handleSavePatient(e) {
        e.preventDefault();
        const name=form.name.trim(), room=form.room.trim(), age=Number(form.age);
        if (!name||!room||!Number.isFinite(age)||age<=0||age>130) { toast.error('Lengkapi nama, usia, dan kamar.'); return; }
        const payload={name,age,room,diet:form.diet,status:form.status};
        setSubmitting(true);
        try {
            if (editId) { await editPatient(editId,payload); setPid(editId); setDiet(payload.diet); toast.success('Data pasien diperbarui.'); }
            else { const c=await addPatient(payload); setPid(c.id); setDiet(c.diet); toast.success(`Pasien ${c.name} didaftarkan.`); }
            closeModal();
        } catch(e) { toast.error(e.message); }
        finally { setSubmitting(false); }
    }

    async function handleDeletePatient(e, p) {
        e.stopPropagation();
        if (!window.confirm(`Hapus pasien "${p.name}"? Rencana dietnya juga akan terhapus.`)) return;
        setDeletingId(p.id);
        try { await removePatient(p.id); toast.success(`Pasien ${p.name} dihapus.`); }
        catch(e) { toast.error(e.message); }
        finally { setDeletingId(null); }
    }

    const dietCounts = useMemo(() => {
        const c={Semua:patients.length}; DIET_CATEGORIES.forEach((d)=>{c[d]=0;});
        patients.forEach((p)=>{if(c[p.diet]!==undefined)c[p.diet]++;});
        return c;
    }, [patients]);

    const filtered = patients.filter((p) => {
        const ms=`${p.name} ${p.room} ${p.code}`.toLowerCase().includes(search.toLowerCase());
        const md=dietFilter==='Semua'||p.diet===dietFilter;
        return ms&&md;
    });

    if (loading) return <DataLoading label="Memuat data pasien..." />;
    if (error)   return <DataError message={error} onRetry={reload} />;

    return (
        <>
            <Heading eyebrow="HOSPITAL MODULE" title="Hospital Nutrition"
                description="Susun menu diet pasien sesuai kategori klinis." />

            <div className="hospital-grid">
                {/* ── KIRI: daftar pasien ── */}
                <Card className="patient-list-card">
                    <div className="card-title">
                        <div><h3>Daftar Pasien</h3><small className="card-subtitle">Klik untuk susun menu</small></div>
                        <div style={{display:'flex',gap:'8px',alignItems:'center'}}>
                            <Tag>{patients.length} pasien</Tag>
                            <button type="button" className="btn primary btn-sm" onClick={()=>openModal()}><Plus size={15}/> Tambah</button>
                        </div>
                    </div>

                    <div className="search">
                        <Search size={18}/>
                        <input placeholder="Cari nama, ID, kamar..." value={search} onChange={(e)=>setSearch(e.target.value)}/>
                    </div>

                    <div className="diet-summary-strip">
                        {DIET_FILTERS.map((c)=>(
                            <button key={c} type="button"
                                className={`diet-summary-chip ${dietFilter===c?'active':''}`}
                                onClick={()=>setDietFilter(c)}>
                                <span className={`chip-dot ${c==='Semua'?'dot-all':getDietClass(c).replace('diet-','dot-')}`}/>
                                <span className="chip-label">{c==='Semua'?'Semua':c==='Diabetes Melitus'?'DM':c==='Rendah Garam'?'R.Garam':c==='Pascaoperasi'?'Pasca-Op':'Umum'}</span>
                                <span className="chip-count">{dietCounts[c]}</span>
                            </button>
                        ))}
                    </div>

                    <div className="patient-list">
                        {filtered.map((p)=>(
                            <div key={p.id} className={`patient ${pid===p.id?'selected':''}`}
                                onClick={()=>setPid(p.id)} role="button" tabIndex={0}
                                onKeyDown={(e)=>{if(e.key==='Enter'||e.key===' ')setPid(p.id);}}>
                                <span className={`avatar ${getDietClass(p.diet)}`}>
                                    {p.name.split(' ').map((w)=>w[0]).slice(0,2).join('')}
                                </span>
                                <div className="patient-info">
                                    <div className="patient-header-row">
                                        <b>{p.name}</b>
                                        <span className={`diet-badge ${getDietClass(p.diet)}`}>{p.diet}</span>
                                    </div>
                                    <small>{p.room} · {p.age} thn · <span className="patient-id">{p.code}</span></small>
                                </div>
                                <div className="patient-actions">
                                    <button type="button" className="icon-button" onClick={(e)=>{e.stopPropagation();openModal(p);}}><Pencil size={15}/></button>
                                    <button type="button" className="patient-delete-btn" onClick={(e)=>handleDeletePatient(e,p)} disabled={deletingId===p.id}>
                                        {deletingId===p.id?<Loader2 className="spin" size={15}/>:<Trash2 size={15}/>}
                                    </button>
                                    <ChevronRight size={17} className="patient-chevron"/>
                                </div>
                            </div>
                        ))}
                        {!filtered.length && (
                            <div className="patient-empty">
                                <Users size={32} style={{color:'var(--text-light)',margin:'0 auto 8px'}}/>
                                <p className="muted">{patients.length?'Tidak ditemukan.':'Belum ada pasien.'}</p>
                                {patients.length
                                    ? <button type="button" className="btn outline btn-sm" style={{marginTop:'8px'}} onClick={()=>{setSearch('');setDietFilter('Semua');}}>Reset Filter</button>
                                    : <button type="button" className="btn primary btn-sm" style={{marginTop:'8px'}} onClick={()=>openModal()}><Plus size={15}/> Tambah Pasien</button>}
                            </div>
                        )}
                    </div>
                </Card>

                {/* ── KANAN: susun menu ── */}
                <div className="stack">
                    {patient ? (
                        <Card>
                            <div className="card-title"><h3>Susun Menu Diet</h3><Tag>Instruksi Medis</Tag></div>

                            {/* Info pasien */}
                            <div className="patient-summary" style={{marginBottom:'18px'}}>
                                <span className={`avatar large ${getDietClass(patient.diet)}`}>
                                    {patient.name.split(' ').map((w)=>w[0]).slice(0,2).join('')}
                                </span>
                                <div>
                                    <div style={{display:'flex',alignItems:'center',gap:'8px',flexWrap:'wrap'}}>
                                        <h3>{patient.name}</h3>
                                        <span className={`diet-badge ${getDietClass(patient.diet)}`}>{patient.diet}</span>
                                    </div>
                                    <p>{patient.code} · Ruang {patient.room} · {patient.age} tahun</p>
                                </div>
                            </div>

                            <div className="form-row">
                                <label>Kategori diet
                                    <select value={diet} onChange={(e)=>setDiet(e.target.value)}>
                                        {DIET_CATEGORIES.map((c)=><option key={c}>{c}</option>)}
                                    </select>
                                </label>
                                <label>Jadwal
                                    <select value={slot} onChange={(e)=>setSlot(e.target.value)}>
                                        {['Pagi','Siang','Malam'].map((s)=><option key={s}>{s}</option>)}
                                    </select>
                                </label>
                            </div>
                            <label>Tanggal
                                <input type="date" value={planDate} onChange={(e)=>setPlanDate(e.target.value)}/>
                            </label>

                            {/* ── Bagian 1: Bahan makanan (multi) ── */}
                            <div style={{margin:'18px 0 10px',display:'flex',justifyContent:'space-between',alignItems:'center'}}>
                                <b style={{fontSize:'13.5px'}}>Komponen menu</b>
                                {selected.length>0 && (
                                    <button type="button" className="btn outline btn-sm" onClick={()=>setSelected([])}>
                                        <X size={12}/> Kosongkan
                                    </button>
                                )}
                            </div>

                            {bahanItems.length>0 ? (
                                <div className="menu-options">
                                    {bahanItems.map((item)=>{
                                        const sel=selected.find((s)=>s.key===item.key);
                                        return (
                                            <div key={item.key}
                                                className={`menu-choice ${sel?'picked':''}`}
                                                style={{flexDirection:'column',gap:'10px',cursor:'pointer',alignItems:'stretch'}}
                                                onClick={()=>toggleBahan(item)}
                                                role="checkbox" aria-checked={!!sel} tabIndex={0}
                                                onKeyDown={(e)=>{if(e.key===' '||e.key==='Enter')toggleBahan(item);}}>
                                                <div style={{display:'flex',justifyContent:'space-between',gap:'8px'}}>
                                                    <div>
                                                        <b>{item.name}</b>
                                                        <small style={{display:'flex',gap:'5px',marginTop:'3px',flexWrap:'wrap'}}>
                                                            <span>{item.calories} kkal</span><span>{rupiah(item.price)}</span>
                                                        </small>
                                                    </div>
                                                    <span style={{width:'20px',height:'20px',flexShrink:0,display:'grid',placeItems:'center',
                                                        border:`2px solid ${sel?'var(--ink)':'var(--line-strong)'}`,borderRadius:'6px',
                                                        background:sel?'var(--ink)':'transparent',color:'#fff',marginTop:'2px'}}>
                                                        {sel&&<svg width="11" height="11" viewBox="0 0 12 12" fill="none"><path d="M2 6l3 3 5-5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>}
                                                    </span>
                                                </div>
                                                {sel&&(
                                                    <div style={{display:'flex',alignItems:'center',gap:'10px'}} onClick={(e)=>e.stopPropagation()}>
                                                        <span style={{fontSize:'12px',color:'var(--muted)',flex:1}}>Jumlah porsi:</span>
                                                        <div className="stepper">
                                                            <button type="button" onClick={()=>changeQty(item.key,-1)} disabled={sel.qty<=1}><Minus size={12}/></button>
                                                            <span>{sel.qty}×</span>
                                                            <button type="button" onClick={()=>changeQty(item.key,1)}><Plus size={12}/></button>
                                                        </div>
                                                    </div>
                                                )}
                                            </div>
                                        );
                                    })}
                                </div>
                            ) : (
                                <p className="muted" style={{padding:'10px 0'}}>Belum ada bahan untuk kategori ini.</p>
                            )}

                            {/* ── Bagian 2: Paket Resep (pilih 1) ── */}
                            {paketItems.length > 0 && (
                                <>
                                    <div style={{margin:'18px 0 10px',display:'flex',justifyContent:'space-between',alignItems:'center'}}>
                                        <div>
                                            <b style={{fontSize:'13.5px'}}>Paket resep</b>
                                            <p className="muted" style={{fontSize:'12px',marginTop:'2px'}}>Pilih satu paket (opsional) — menggantikan pilihan sebelumnya</p>
                                        </div>
                                        {pickedPkg && (
                                            <button type="button" className="btn outline btn-sm" onClick={()=>setPickedPkg(null)}>
                                                <X size={12}/> Batalkan
                                            </button>
                                        )}
                                    </div>
                                    <div className="menu-options">
                                        {paketItems.map((item)=>{
                                            const isActive = pickedPkg?.key===item.key;
                                            return (
                                                <button key={item.key} type="button"
                                                    className={`menu-choice ${isActive?'picked':''}`}
                                                    onClick={()=>setPickedPkg(isActive?null:item)}>
                                                    <span>
                                                        <b>{item.name}</b>
                                                        <small style={{display:'flex',gap:'5px',marginTop:'3px',flexWrap:'wrap'}}>
                                                            <span style={{padding:'1px 7px',borderRadius:'999px',background:'var(--butter)',color:'#7a5d00',fontSize:'11px',fontWeight:700}}>Paket</span>
                                                            <span>{item.calories} kkal</span><span>{rupiah(item.price)}</span>
                                                        </small>
                                                    </span>
                                                    <span className="radio-dot"/>
                                                </button>
                                            );
                                        })}
                                    </div>
                                </>
                            )}

                            {/* ── Total nutrisi ── */}
                            {hasMenu && (
                                <div style={{marginTop:'16px',padding:'16px',borderRadius:'18px',background:'var(--ink)',color:'#fff'}}>
                                    <div style={{display:'flex',justifyContent:'space-between',marginBottom:'12px'}}>
                                        <b style={{fontSize:'13.5px'}}>Total nutrisi set menu</b>
                                        <span style={{color:'var(--lime)',fontWeight:700,fontSize:'13px'}}>
                                            {selected.length+(pickedPkg?1:0)} item
                                        </span>
                                    </div>
                                    <div style={{display:'grid',gridTemplateColumns:'repeat(4,1fr)',gap:'8px'}}>
                                        {[['Energi',`${Math.round(totals.calories)} kkal`],['Protein',`${totals.protein.toFixed(1)} g`],
                                          ['Karbo',`${totals.carbs.toFixed(1)} g`],['Lemak',`${totals.fat.toFixed(1)} g`]].map(([l,v])=>(
                                            <div key={l} style={{padding:'10px',borderRadius:'14px',background:'rgba(255,255,255,.08)',textAlign:'center'}}>
                                                <small style={{display:'block',color:'#9a99ab',fontSize:'11px'}}>{l}</small>
                                                <b style={{display:'block',marginTop:'3px',fontSize:'14px'}}>{v}</b>
                                            </div>
                                        ))}
                                    </div>
                                    <div style={{marginTop:'10px',paddingTop:'10px',borderTop:'1px solid rgba(255,255,255,.1)',display:'flex',justifyContent:'space-between',fontSize:'13px',color:'#b7b6c6'}}>
                                        <span>Estimasi biaya</span>
                                        <b style={{color:'#fff'}}>{rupiah(Math.round(totals.price))}</b>
                                    </div>
                                </div>
                            )}

                            <button type="button" className="btn primary full" disabled={!hasMenu||saving} onClick={handleSave} style={{marginTop:'16px'}}>
                                {saving?<Loader2 className="spin" size={17}/>:<Save size={17}/>}
                                {saving?'Menyimpan...':`Simpan Rencana Menu ${slot}`}
                            </button>
                            <p className="muted form-hint">Rencana tanggal &amp; jadwal yang sama akan diperbarui, bukan diduplikasi.</p>
                        </Card>
                    ) : (
                        <Card>
                            <div style={{textAlign:'center',padding:'40px 20px'}}>
                                <HeartPulse size={44} style={{color:'var(--text-light)',margin:'0 auto 12px'}}/>
                                <h3>Pilih Pasien</h3>
                                <p className="muted" style={{maxWidth:'340px',margin:'0 auto 18px'}}>
                                    Pilih pasien dari daftar atau tambah pasien baru.
                                </p>
                                <button type="button" className="btn primary" onClick={()=>openModal()}>
                                    <Plus size={16}/> Tambah Pasien Baru
                                </button>
                            </div>
                        </Card>
                    )}
                </div>
            </div>

            {/* Modal pasien */}
            {showModal && (
                <div className="modal-backdrop" onClick={closeModal}>
                    <div className="modal" onClick={(e)=>e.stopPropagation()}>
                        <div className="card-title">
                            <div>
                                <h3>{editId?'Edit Pasien':'Tambah Pasien'}</h3>
                                <small className="card-subtitle">{editId?'Perbarui data pasien':'Daftarkan ke kategori diet'}</small>
                            </div>
                            <button type="button" className="icon-button" onClick={closeModal}><X size={20}/></button>
                        </div>
                        <form onSubmit={handleSavePatient}>
                            <label>Nama Lengkap
                                <input required maxLength={120} placeholder="Siti Rahmawati" value={form.name}
                                    onChange={(e)=>setForm((p)=>({...p,name:e.target.value}))}/>
                            </label>
                            <div className="form-row">
                                <label>Usia (Tahun)
                                    <input type="number" required min="1" max="130" placeholder="42" value={form.age}
                                        onChange={(e)=>setForm((p)=>({...p,age:e.target.value}))}/>
                                </label>
                                <label>Kamar
                                    <input required maxLength={60} placeholder="Mawar 204" value={form.room}
                                        onChange={(e)=>setForm((p)=>({...p,room:e.target.value}))}/>
                                </label>
                            </div>
                            <div className="form-row">
                                <label>Kategori Diet
                                    <select value={form.diet} onChange={(e)=>setForm((p)=>({...p,diet:e.target.value}))}>
                                        {DIET_CATEGORIES.map((c)=><option key={c}>{c}</option>)}
                                    </select>
                                </label>
                                <label>Status
                                    <select value={form.status} onChange={(e)=>setForm((p)=>({...p,status:e.target.value}))}>
                                        {['Direncanakan','Terjadwal','Selesai'].map((s)=><option key={s}>{s}</option>)}
                                    </select>
                                </label>
                            </div>
                            <div className="modal-actions">
                                <button type="button" className="btn outline" onClick={closeModal}>Batal</button>
                                <button type="submit" className="btn primary" disabled={submitting}>
                                    {submitting?<Loader2 className="spin" size={16}/>:editId?<Save size={16}/>:<Plus size={16}/>}
                                    {submitting?'Menyimpan...':editId?'Simpan':'Daftarkan'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            <div className="notice">
                <Info size={18}/>
                Menu diet disusun berdasarkan kategori klinis dan instruksi dokter penanggung jawab.
            </div>
        </>
    );
}
