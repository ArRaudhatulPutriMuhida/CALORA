import { requireSupabase } from '../lib/supabaseClient.js';
import { assertOk } from '../lib/errors.js';
import { mapPatient } from '../lib/mappers.js';
import { logActivity } from './activityService.js';

export async function listPatients() {
    const supabase = requireSupabase();
    const data = assertOk(
        await supabase.from('patients').select('*').order('code'),
        'Gagal memuat data pasien'
    );
    return (data || []).map(mapPatient);
}

export async function createPatient(patient, actor) {
    const supabase = requireSupabase();
    const data = assertOk(
        await supabase
            .from('patients')
            .insert({
                name: patient.name.trim(),
                age: Number(patient.age),
                room: patient.room.trim(),
                diet_category: patient.diet,
                status: patient.status || 'Direncanakan',
                created_by: actor?.id ?? null,
            })
            .select('*')
            .single(),
        'Gagal menambah pasien'
    );
    await logActivity(actor, {
        action: 'create',
        entityType: 'patient',
        entityId: data.id,
        description: `Mendaftarkan pasien "${data.name}" (${data.code})`,
    });
    return mapPatient(data);
}

export async function updatePatient(id, patient, actor) {
    const supabase = requireSupabase();
    const data = assertOk(
        await supabase
            .from('patients')
            .update({
                name: patient.name.trim(),
                age: Number(patient.age),
                room: patient.room.trim(),
                diet_category: patient.diet,
                status: patient.status || 'Direncanakan',
            })
            .eq('id', id)
            .select('*')
            .single(),
        'Gagal memperbarui pasien'
    );
    await logActivity(actor, {
        action: 'update',
        entityType: 'patient',
        entityId: id,
        description: `Memperbarui data pasien "${data.name}"`,
    });
    return mapPatient(data);
}

export async function deletePatient(id, actor) {
    const supabase = requireSupabase();
    const existing = assertOk(
        await supabase.from('patients').select('name, code').eq('id', id).maybeSingle(),
        'Gagal memeriksa data pasien'
    );
    assertOk(await supabase.from('patients').delete().eq('id', id), 'Gagal menghapus pasien');
    await logActivity(actor, {
        action: 'delete',
        entityType: 'patient',
        entityId: id,
        description: `Menghapus pasien "${existing?.name || id}"`,
    });
}
