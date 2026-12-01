import { requireSupabase } from '../lib/supabaseClient.js';
import { friendlyError } from '../lib/errors.js';

/**
 * Log aktivitas bersifat best-effort: kegagalan log tidak boleh menggagalkan
 * operasi utama yang sudah berhasil.
 */
export async function logActivity(actor, { action, entityType, entityId, description }) {
    if (!actor?.id) return;
    try {
        const supabase = requireSupabase();
        await supabase.from('activity_log').insert({
            actor_id: actor.id,
            actor_name: actor.fullName || actor.email || 'Pengguna CALORA',
            action,
            entity_type: entityType,
            entity_id: entityId != null ? String(entityId) : null,
            description,
        });
    } catch (error) {
        console.warn('Gagal menulis activity log:', friendlyError(error));
    }
}
