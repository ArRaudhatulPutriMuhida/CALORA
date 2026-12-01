import { requireSupabase } from '../lib/supabaseClient.js';
import { assertOk } from '../lib/errors.js';
import { mapMbgPlan } from '../lib/mappers.js';
import { logActivity } from './activityService.js';

const PLAN_SELECT = '*, mbg_plan_items(*)';

export async function listMbgPlans() {
    const supabase = requireSupabase();
    const data = assertOk(
        await supabase
            .from('mbg_plans')
            .select(PLAN_SELECT)
            .order('plan_date', { ascending: false })
            .order('created_at', { ascending: false }),
        'Gagal memuat rencana MBG'
    );
    return (data || []).map(mapMbgPlan);
}

export async function saveMbgPlan(plan, actor) {
    const supabase = requireSupabase();
    const items = (plan.items || []).map((item) => ({
        item_type: item.itemType,
        food_id: item.foodId ?? null,
        recipe_id: item.recipeId ?? null,
        item_name: item.itemName,
        qty: Number(item.qty),
        calories: Number(item.calories) || 0,
        protein: Number(item.protein) || 0,
        carbs: Number(item.carbs) || 0,
        fat: Number(item.fat) || 0,
        price: Number(item.price) || 0,
    }));

    const planId = assertOk(
        await supabase.rpc('save_mbg_plan', {
            p_title: plan.title.trim(),
            p_age_group: plan.ageGroup,
            p_target_basis: plan.targetBasis,
            p_budget: Number(plan.budget) || 0,
            p_calories: Number(plan.calories) || 0,
            p_protein: Number(plan.protein) || 0,
            p_carbs: Number(plan.carbs) || 0,
            p_fat: Number(plan.fat) || 0,
            p_price: Number(plan.price) || 0,
            p_plan_date: plan.planDate || new Date().toISOString().slice(0, 10),
            p_items: items,
        }),
        'Gagal menyimpan rencana MBG'
    );

    const data = assertOk(
        await supabase.from('mbg_plans').select(PLAN_SELECT).eq('id', planId).single(),
        'Rencana tersimpan tetapi gagal dimuat ulang'
    );

    await logActivity(actor, {
        action: 'create',
        entityType: 'mbg_plan',
        entityId: planId,
        description: `Menyimpan rencana MBG "${plan.title.trim()}" untuk jenjang ${plan.ageGroup}`,
    });

    return mapMbgPlan(data);
}

export async function deleteMbgPlan(id, actor) {
    const supabase = requireSupabase();
    const existing = assertOk(
        await supabase.from('mbg_plans').select('title').eq('id', id).maybeSingle(),
        'Gagal memeriksa rencana MBG'
    );
    assertOk(await supabase.from('mbg_plans').delete().eq('id', id), 'Gagal menghapus rencana MBG');
    await logActivity(actor, {
        action: 'delete',
        entityType: 'mbg_plan',
        entityId: id,
        description: `Menghapus rencana MBG "${existing?.title || id}"`,
    });
}
