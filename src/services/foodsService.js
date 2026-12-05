import { requireSupabase } from '../lib/supabaseClient.js';
import { assertOk } from '../lib/errors.js';
import { mapFood } from '../lib/mappers.js';
import { logActivity } from './activityService.js';

const toRow = (food) => ({
    name: food.name.trim(),
    category: food.category,
    calories: Number(food.calories) || 0,
    protein: Number(food.protein) || 0,
    carbs: Number(food.carbs) || 0,
    fat: Number(food.fat) || 0,
    price: Number(food.price) || 0,
    serving_unit: food.servingUnit || 'porsi',
    source_name: food.sourceName?.trim() || 'Estimasi CALORA',
    source_url: food.sourceUrl?.trim() || null,
    verification_status: food.verificationStatus === 'terverifikasi' ? 'terverifikasi' : 'simulasi',
    notes: food.notes?.trim() || null,
    is_active: food.isActive !== false,
});

export async function listFoods() {
    const supabase = requireSupabase();
    const data = assertOk(
        await supabase.from('foods').select('*').eq('is_active', true).order('name'),
        'Gagal memuat bahan makanan'
    );
    return (data || []).map(mapFood);
}

export async function createFood(food, actor) {
    const supabase = requireSupabase();
    const data = assertOk(
        await supabase.from('foods').insert({ ...toRow(food), created_by: actor?.id ?? null }).select('*').single(),
        'Gagal menambah bahan makanan'
    );
    await logActivity(actor, {
        action: 'create',
        entityType: 'food',
        entityId: data.id,
        description: `Menambahkan bahan makanan "${data.name}"`,
    });
    return mapFood(data);
}

export async function updateFood(id, food, actor) {
    const supabase = requireSupabase();
    const data = assertOk(
        await supabase.from('foods').update(toRow(food)).eq('id', id).select('*').single(),
        'Gagal memperbarui bahan makanan'
    );
    await logActivity(actor, {
        action: 'update',
        entityType: 'food',
        entityId: id,
        description: `Memperbarui bahan makanan "${data.name}"`,
    });
    return mapFood(data);
}

export async function deleteFood(id, actor) {
    const supabase = requireSupabase();
    const existing = assertOk(
        await supabase.from('foods').select('name').eq('id', id).maybeSingle(),
        'Gagal memeriksa bahan makanan'
    );
    assertOk(await supabase.from('foods').delete().eq('id', id), 'Gagal menghapus bahan makanan');
    await logActivity(actor, {
        action: 'delete',
        entityType: 'food',
        entityId: id,
        description: `Menghapus bahan makanan "${existing?.name || id}"`,
    });
}
