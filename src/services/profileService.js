import { requireSupabase } from '../lib/supabaseClient.js';
import { assertOk, friendlyError } from '../lib/errors.js';
import { mapProfile } from '../lib/mappers.js';

export async function getProfile(userId) {
    const supabase = requireSupabase();
    const data = assertOk(
        await supabase.from('profiles').select('*').eq('id', userId).maybeSingle(),
        'Gagal memuat profil pengguna'
    );
    return mapProfile(data);
}

export async function listProfiles() {
    const supabase = requireSupabase();
    const data = assertOk(
        await supabase.from('profiles').select('*').order('full_name'),
        'Gagal memuat daftar pengguna'
    );
    return (data || []).map(mapProfile);
}

export async function updateProfileAdmin(id, { fullName, role, isActive }) {
    await invokeAdminUsers({
        action: 'update',
        user_id: id,
        full_name: fullName?.trim(),
        role,
        is_active: isActive,
    });
    return getProfile(id);
}

/**
 * Operasi akun auth (create/delete/reset) memerlukan service role.
 * Dilakukan di Edge Function admin-users; key tidak pernah ada di browser.
 */
export async function invokeAdminUsers(payload) {
    const supabase = requireSupabase();
    const { data, error } = await supabase.functions.invoke('admin-users', { body: payload });
    if (error) {
        // FunctionsHttpError menyimpan respons JSON pada context.
        let message = error.message;
        try {
            const body = await error.context?.json?.();
            if (body?.error) message = body.error;
        } catch {
            // abaikan
        }
        throw new Error(
            friendlyError(
                { message },
                'Gagal memanggil layanan admin. Pastikan Edge Function admin-users sudah dideploy.'
            )
        );
    }
    if (data?.error) throw new Error(data.error);
    return data;
}
