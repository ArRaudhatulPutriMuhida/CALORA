import { requireSupabase } from '../lib/supabaseClient.js';
import { assertOk } from '../lib/errors.js';
import { mapNutritionTarget } from '../lib/mappers.js';

export async function listNutritionTargets() {
    const supabase = requireSupabase();
    const data = assertOk(
        await supabase.from('nutrition_targets').select('*').eq('is_active', true).order('age_group'),
        'Gagal memuat target nutrisi'
    );
    return (data || []).map(mapNutritionTarget);
}
