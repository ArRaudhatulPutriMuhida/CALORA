/**
 * Seed akun demo CALORA (auth.users + public.profiles).
 *
 * Jalankan HANYA dari terminal lokal:
 *   npm run seed:demo
 *
 * Script membaca `.env.local` lalu `.env`. Service role key tidak boleh
 * memakai prefix VITE_ dan tidak pernah dikirim ke browser.
 */

import fs from 'node:fs';
import path from 'node:path';
import { createClient } from '@supabase/supabase-js';

const DEMO_USERS = [
    {
        email: 'admin@calora.demo',
        password: 'AdminCalora123!',
        fullName: 'Admin CALORA',
        role: 'admin',
    },
    {
        email: 'hospital@calora.demo',
        password: 'HospitalCalora123!',
        fullName: 'Pengelola RS CALORA',
        role: 'hospital',
    },
    {
        email: 'mbg@calora.demo',
        password: 'MbgCalora123!',
        fullName: 'Pengelola MBG CALORA',
        role: 'mbg',
    },
];

function readEnvFile(filename) {
    const fullPath = path.resolve(process.cwd(), filename);
    if (!fs.existsSync(fullPath)) return {};

    const result = {};
    const content = fs.readFileSync(fullPath, 'utf8');

    content.split(/\r?\n/).forEach((line) => {
        const trimmed = line.trim();
        if (!trimmed || trimmed.startsWith('#')) return;
        const separator = trimmed.indexOf('=');
        if (separator <= 0) return;
        const key = trimmed.slice(0, separator).trim();
        let value = trimmed.slice(separator + 1).trim();
        if (
            (value.startsWith('"') && value.endsWith('"')) ||
            (value.startsWith("'") && value.endsWith("'"))
        ) {
            value = value.slice(1, -1);
        }
        result[key] = value;
    });

    return result;
}

const fileEnv = {
    ...readEnvFile('.env'),
    ...readEnvFile('.env.local'),
};
const env = { ...fileEnv, ...process.env };

const url = env.VITE_SUPABASE_URL || env.SUPABASE_URL;
const serviceRoleKey = env.SUPABASE_SERVICE_ROLE_KEY;

if (!url || !/^https?:\/\//i.test(url)) {
    console.error('❌ VITE_SUPABASE_URL belum diisi dengan URL project Supabase yang valid.');
    process.exit(1);
}

if (!serviceRoleKey || serviceRoleKey.length < 30) {
    console.error(
        '❌ SUPABASE_SERVICE_ROLE_KEY belum tersedia.\n' +
        '   Tambahkan variabel tersebut ke .env (tanpa prefix VITE_) hanya untuk menjalankan script ini.'
    );
    process.exit(1);
}

if (serviceRoleKey === env.VITE_SUPABASE_ANON_KEY) {
    console.error('❌ SUPABASE_SERVICE_ROLE_KEY tidak boleh sama dengan anon key.');
    process.exit(1);
}

const admin = createClient(url, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
});

async function listAllUsers() {
    const users = [];
    let page = 1;
    const perPage = 200;

    for (;;) {
        const { data, error } = await admin.auth.admin.listUsers({ page, perPage });
        if (error) throw error;
        users.push(...(data?.users || []));
        if (!data?.users?.length || data.users.length < perPage) break;
        page += 1;
    }

    return users;
}

async function upsertDemoUser(demo, existingUsers) {
    const existing = existingUsers.find(
        (user) => String(user.email || '').toLowerCase() === demo.email
    );

    let userId = existing?.id;

    if (existing) {
        const { error } = await admin.auth.admin.updateUserById(existing.id, {
            password: demo.password,
            email_confirm: true,
            app_metadata: { role: demo.role },
            user_metadata: { full_name: demo.fullName },
            ban_duration: 'none',
        });
        if (error) throw error;
        console.log(`↻ Memperbarui akun ${demo.email}`);
    } else {
        const { data, error } = await admin.auth.admin.createUser({
            email: demo.email,
            password: demo.password,
            email_confirm: true,
            app_metadata: { role: demo.role },
            user_metadata: { full_name: demo.fullName },
        });
        if (error) throw error;
        userId = data.user.id;
        console.log(`+ Membuat akun ${demo.email}`);
    }

    const { error: profileError } = await admin.from('profiles').upsert({
        id: userId,
        email: demo.email,
        full_name: demo.fullName,
        role: demo.role,
        is_active: true,
    });
    if (profileError) throw profileError;

    return userId;
}

async function main() {
    console.log(`\nCALORA demo seed → ${url}\n`);

    const existingUsers = await listAllUsers();

    for (const demo of DEMO_USERS) {
        await upsertDemoUser(demo, existingUsers);
    }

    console.log('\n✅ Akun demo siap. Gunakan password berikut hanya untuk demo lokal:\n');
    console.table(
        DEMO_USERS.map((user) => ({
            Role: user.role,
            Email: user.email,
            Password: user.password,
        }))
    );
    console.log(
        '\nCatatan: ganti password demo sebelum presentasi/deploy, dan pastikan seed.sql sudah dijalankan.\n'
    );
}

main().catch((error) => {
    console.error('\n❌ Gagal membuat akun demo:', error.message || error);
    console.error(
        'Pastikan migration + seed SQL sudah dijalankan, URL benar, dan service role key masih aktif.\n'
    );
    process.exit(1);
});
