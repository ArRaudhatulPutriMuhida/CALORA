// Supabase Edge Function: admin-users
// Hanya admin aktif yang boleh membuat / menghapus akun auth.
// SERVICE ROLE KEY hanya tersedia sebagai environment variable di server
// (Supabase Edge Function), tidak pernah dikirim/ditulis di frontend.
//
// Deploy:
//   supabase functions deploy admin-users
//
// Body:
//   { action: "create", email, password, full_name, role }
//   { action: "delete", user_id }
//   { action: "reset-password", user_id, password }
//   { action: "update", user_id, full_name, role, is_active }

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

function getCorsHeaders(req: Request): Record<string, string> {
  const allowedEnv = Deno.env.get('ALLOWED_ORIGIN') || '';
  const allowedList = allowedEnv
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
  const requestOrigin = req.headers.get('Origin') || '';

  let allowOrigin = '*';
  if (allowedList.length > 0) {
    allowOrigin = allowedList.includes(requestOrigin) ? requestOrigin : allowedList[0];
  }

  return {
    'Access-Control-Allow-Origin': allowOrigin,
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    Vary: 'Origin',
  };
}

const ROLES = new Set(['admin', 'hospital', 'mbg']);

Deno.serve(async (req) => {
  const cors = getCorsHeaders(req);
  const json = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), {
      status,
      headers: { ...cors, 'Content-Type': 'application/json' },
    });

  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);

  const authHeader = req.headers.get('Authorization');
  if (!authHeader?.startsWith('Bearer ')) return json({ error: 'Tidak terautentikasi' }, 401);

  const url = Deno.env.get('SUPABASE_URL');
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY');
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!url || !anonKey || !serviceKey) {
    return json({ error: 'Konfigurasi Edge Function tidak lengkap' }, 500);
  }

  const callerClient = createClient(url, anonKey, {
    global: { headers: { Authorization: authHeader } },
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data: authData, error: authError } = await callerClient.auth.getUser();
  if (authError || !authData.user) return json({ error: 'Sesi tidak valid' }, 401);

  const admin = createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data: callerProfile, error: profileError } = await admin
    .from('profiles')
    .select('role, is_active')
    .eq('id', authData.user.id)
    .maybeSingle();

  if (profileError) return json({ error: profileError.message }, 500);
  if (!callerProfile || callerProfile.role !== 'admin' || !callerProfile.is_active) {
    return json({ error: 'Hanya admin aktif yang dapat mengelola akun' }, 403);
  }

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return json({ error: 'Body JSON tidak valid' }, 400);
  }

  const action = String(body.action || '');

  try {
    if (action === 'create') {
      const email = String(body.email || '').trim().toLowerCase();
      const password = String(body.password || '');
      const fullName = String(body.full_name || '').trim();
      const role = String(body.role || 'mbg');

      if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return json({ error: 'Email tidak valid' }, 400);
      }
      if (password.length < 8) {
        return json({ error: 'Password minimal 8 karakter' }, 400);
      }
      if (!ROLES.has(role)) return json({ error: 'Role tidak valid' }, 400);
      if (!fullName) return json({ error: 'Nama lengkap wajib diisi' }, 400);

      const { data: created, error: createError } = await admin.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        app_metadata: { role },
        user_metadata: { full_name: fullName },
      });
      if (createError) return json({ error: createError.message }, 400);

      // Trigger auth.users biasanya sudah membuat profile; upsert menjaga konsistensi.
      const { error: upsertError } = await admin.from('profiles').upsert({
        id: created.user.id,
        email,
        full_name: fullName,
        role,
        is_active: true,
      });
      if (upsertError) return json({ error: upsertError.message }, 500);

      return json({ ok: true, user_id: created.user.id });
    }

    if (action === 'delete') {
      const userId = String(body.user_id || '');
      if (!userId) return json({ error: 'user_id wajib diisi' }, 400);
      if (userId === authData.user.id) return json({ error: 'Tidak dapat menghapus akun sendiri' }, 400);

      const { error } = await admin.auth.admin.deleteUser(userId);
      if (error) return json({ error: error.message }, 400);
      return json({ ok: true });
    }

    if (action === 'reset-password') {
      const userId = String(body.user_id || '');
      const password = String(body.password || '');
      if (!userId) return json({ error: 'user_id wajib diisi' }, 400);
      if (password.length < 8) return json({ error: 'Password minimal 8 karakter' }, 400);

      const { error } = await admin.auth.admin.updateUserById(userId, { password });
      if (error) return json({ error: error.message }, 400);
      return json({ ok: true });
    }

    if (action === 'update') {
      const userId = String(body.user_id || '');
      const role = String(body.role || '');
      const fullName = String(body.full_name || '').trim();
      const isActive = Boolean(body.is_active);
      if (!userId) return json({ error: 'user_id wajib diisi' }, 400);
      if (!ROLES.has(role)) return json({ error: 'Role tidak valid' }, 400);
      if (!fullName) return json({ error: 'Nama lengkap wajib diisi' }, 400);

      const { error: authUpdateError } = await admin.auth.admin.updateUserById(userId, {
        app_metadata: { role },
        user_metadata: { full_name: fullName },
        ban_duration: isActive ? 'none' : '876000h',
      });
      if (authUpdateError) return json({ error: authUpdateError.message }, 400);

      const { error } = await admin
        .from('profiles')
        .update({ role, full_name: fullName, is_active: isActive })
        .eq('id', userId);
      if (error) return json({ error: error.message }, 500);

      return json({ ok: true });
    }

    return json({ error: 'Action tidak dikenal' }, 400);
  } catch (error) {
    return json({ error: error instanceof Error ? error.message : 'Terjadi kesalahan' }, 500);
  }
});
