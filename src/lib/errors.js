const MESSAGES = {
    '42501': 'Anda tidak memiliki hak akses untuk operasi ini.',
    '23503': 'Data ini masih terhubung dengan data lain sehingga tidak dapat dihapus.',
    '23505': 'Data dengan nilai yang sama sudah ada.',
    '23514': 'Nilai yang dikirim tidak memenuhi aturan validasi.',
    '42P01': 'Tabel database belum tersedia. Jalankan migration Supabase terlebih dahulu.',
    'PGRST116': 'Data tidak ditemukan.',
    'PGRST301': 'Sesi Anda berakhir. Silakan login kembali.',
};

export function friendlyError(error, fallback = 'Terjadi kesalahan. Silakan coba lagi.') {
    if (!error) return fallback;
    const code = String(error.code || '');
    if (MESSAGES[code]) return MESSAGES[code];

    const message = String(error.message || '');
    if (/invalid login credentials/i.test(message)) {
        return 'Email atau password salah.';
    }
    if (/email not confirmed/i.test(message)) {
        return 'Email belum dikonfirmasi. Hubungi admin.';
    }
    if (/row-level security|permission denied/i.test(message)) {
        return 'Akses ditolak oleh kebijakan keamanan database.';
    }
    if (/duplicate key/i.test(message)) {
        return 'Data dengan nilai yang sama sudah ada.';
    }
    if (/foreign key/i.test(message)) {
        return 'Data masih digunakan oleh modul lain sehingga tidak dapat dihapus.';
    }
    if (/schema cache|does not exist/i.test(message)) {
        return 'Struktur database belum lengkap. Jalankan migration Supabase.';
    }
    if (/Failed to fetch|NetworkError|fetch failed/i.test(message)) {
        return 'Tidak dapat menghubungi server. Periksa koneksi dan konfigurasi Supabase.';
    }
    return message || fallback;
}

export function assertOk(result, fallback) {
    if (result?.error) {
        const error = new Error(friendlyError(result.error, fallback));
        error.code = result.error.code;
        error.cause = result.error;
        throw error;
    }
    return result?.data;
}
