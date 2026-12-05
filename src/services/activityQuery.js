import { requireSupabase } from '../lib/supabaseClient.js';
import { assertOk } from '../lib/errors.js';
import { mapActivity } from '../lib/mappers.js';

export async function listActivities(limit = 25) {
    const supabase = requireSupabase();
    const data = assertOk(
        await supabase
            .from('activity_log')
            .select('*')
            .order('created_at', { ascending: false })
            .limit(limit),
        'Gagal memuat aktivitas'
    );
    return (data || []).map(mapActivity);
}
