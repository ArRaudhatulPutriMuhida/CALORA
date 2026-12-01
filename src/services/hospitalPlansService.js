import { requireSupabase } from '../lib/supabaseClient.js';
import { assertOk } from '../lib/errors.js';
import { mapHospitalPlan } from '../lib/mappers.js';
import { logActivity } from './activityService.js';

const PLAN_SELECT = '*, patients(id, code, name, room, age, diet_category)';

export async function listHospitalPlans() {
    const supabase = requireSupabase();
    const data = assertOk(
        await supabase
            .from('hospital_plans')
            .select(PLAN_SELECT)
            .order('plan_date', { ascending: false })
            .order('created_at', { ascending: false }),
        'Gagal memuat rencana diet'
    );
    return (data || []).map(mapHospitalPlan);
}

export async function createHospitalPlan(plan, actor) {
    const supabase = requireSupabase();
    const data = assertOk(
        await supabase
            .from('hospital_plans')
            .upsert(
                {
                    patient_id: plan.patientId,
                    diet_category: plan.diet,
                    meal_slot: plan.slot,
                    menu_type: plan.menuType,
                    food_id: plan.menuType === 'bahan' ? plan.foodId : null,
                    recipe_id: plan.menuType === 'resep' ? plan.recipeId : null,
                    menu_name: plan.menuName,
                    calories: Number(plan.calories) || 0,
                    protein: Number(plan.protein) || 0,
                    carbs: Number(plan.carbs) || 0,
                    fat: Number(plan.fat) || 0,
                    price: Number(plan.price) || 0,
                    plan_date: plan.planDate,
                    created_by: actor?.id ?? null,
                },
                { onConflict: 'patient_id,plan_date,meal_slot' }
            )
            .select(PLAN_SELECT)
            .single(),
        'Gagal menyimpan rencana diet'
    );
    await logActivity(actor, {
        action: 'create',
        entityType: 'hospital_plan',
        entityId: data.id,
        description: `Menyimpan rencana ${plan.slot} "${plan.menuName}" untuk pasien ${data.patients?.name || plan.patientId}`,
    });
    return mapHospitalPlan(data);
}

export async function setHospitalPlanDistributed(id, distributed, actor, description) {
    const supabase = requireSupabase();
    const data = assertOk(
        await supabase
            .from('hospital_plans')
            .update({
                distributed,
                distributed_at: distributed ? new Date().toISOString() : null,
            })
            .eq('id', id)
            .select(PLAN_SELECT)
            .single(),
        'Gagal memperbarui status distribusi'
    );
    await logActivity(actor, {
        action: 'update',
        entityType: 'hospital_plan',
        entityId: id,
        description: description || `Status distribusi menjadi ${distributed ? 'terdistribusi' : 'belum terdistribusi'}`,
    });
    return mapHospitalPlan(data);
}

export async function deleteHospitalPlan(id, actor) {
    const supabase = requireSupabase();
    assertOk(await supabase.from('hospital_plans').delete().eq('id', id), 'Gagal menghapus rencana diet');
    await logActivity(actor, {
        action: 'delete',
        entityType: 'hospital_plan',
        entityId: id,
        description: 'Menghapus rencana diet pasien',
    });
}
