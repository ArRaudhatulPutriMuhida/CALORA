export const AGE_GROUPS = ['PAUD', 'SD', 'SMP', 'SMA'];

export const DIET_CATEGORIES = [
    'Diabetes Melitus',
    'Rendah Garam',
    'Pascaoperasi',
    'Diet Umum',
];

export const TARGET_BASIS_META = {
    simulasi: {
        label: 'Simulasi',
        short: 'Target simulasi internal',
        description:
            'Angka ilustratif CALORA untuk latihan perencanaan. Belum divalidasi ahli gizi dan tidak boleh dipakai sebagai acuan klinis.',
        tone: 'simulasi',
    },
    resmi: {
        label: 'Resmi (AKG 2019)',
        short: 'Turunan AKG Kemenkes',
        description:
            'Diturunkan dari Permenkes RI No. 28 Tahun 2019 (AKG) dengan asumsi 1 porsi = 30% AKG harian, 60% energi karbohidrat, dan 25% energi lemak. Nilai per porsi adalah asumsi perencanaan CALORA.',
        tone: 'resmi',
    },
};

export const fallbackNutritionTargets = [
    {
        ageGroup: 'PAUD', basis: 'simulasi', calories: 400, protein: 12, carbs: 55, fat: 14,
        sourceName: 'Simulasi internal CALORA', sourceUrl: '', notes: 'Belum tervalidasi.',
    },
    {
        ageGroup: 'SD', basis: 'simulasi', calories: 550, protein: 18, carbs: 75, fat: 18,
        sourceName: 'Simulasi internal CALORA', sourceUrl: '', notes: 'Belum tervalidasi.',
    },
    {
        ageGroup: 'SMP', basis: 'simulasi', calories: 700, protein: 23, carbs: 95, fat: 23,
        sourceName: 'Simulasi internal CALORA', sourceUrl: '', notes: 'Belum tervalidasi.',
    },
    {
        ageGroup: 'SMA', basis: 'simulasi', calories: 800, protein: 28, carbs: 110, fat: 26,
        sourceName: 'Simulasi internal CALORA', sourceUrl: '', notes: 'Belum tervalidasi.',
    },
    {
        ageGroup: 'PAUD', basis: 'resmi', calories: 420, protein: 7.5, carbs: 63, fat: 11.7,
        sourceName: 'Permenkes RI No. 28 Tahun 2019 (AKG 4-6 tahun)',
        sourceUrl: 'https://peraturan.bpk.go.id/Details/138621/permenkes-no-28-tahun-2019',
        notes: 'AKG harian 1400 kkal; target porsi 30% (asumsi CALORA).',
    },
    {
        ageGroup: 'SD', basis: 'resmi', calories: 495, protein: 12, carbs: 74.3, fat: 13.8,
        sourceName: 'Permenkes RI No. 28 Tahun 2019 (AKG 7-9 tahun)',
        sourceUrl: 'https://peraturan.bpk.go.id/Details/138621/permenkes-no-28-tahun-2019',
        notes: 'AKG harian 1650 kkal; target porsi 30% (asumsi CALORA).',
    },
    {
        ageGroup: 'SMP', basis: 'resmi', calories: 667.5, protein: 20.25, carbs: 100.1, fat: 18.5,
        sourceName: 'Permenkes RI No. 28 Tahun 2019 (AKG 13-15 tahun, rata-rata L/P)',
        sourceUrl: 'https://peraturan.bpk.go.id/Details/138621/permenkes-no-28-tahun-2019',
        notes: 'Rata-rata AKG harian 2225 kkal; target porsi 30% (asumsi CALORA).',
    },
    {
        ageGroup: 'SMA', basis: 'resmi', calories: 712.5, protein: 21, carbs: 106.9, fat: 19.8,
        sourceName: 'Permenkes RI No. 28 Tahun 2019 (AKG 16-18 tahun, rata-rata L/P)',
        sourceUrl: 'https://peraturan.bpk.go.id/Details/138621/permenkes-no-28-tahun-2019',
        notes: 'Rata-rata AKG harian 2375 kkal; target porsi 30% (asumsi CALORA).',
    },
];

function toTargetMap(rows) {
    const map = { simulasi: {}, resmi: {} };
    const sources = { simulasi: null, resmi: null };

    rows.forEach((row) => {
        if (!map[row.basis] || !AGE_GROUPS.includes(row.ageGroup)) return;
        map[row.basis][row.ageGroup] = {
            calories: Number(row.calories),
            protein: Number(row.protein),
            carbs: Number(row.carbs),
            fat: Number(row.fat),
            sourceName: row.sourceName,
            sourceUrl: row.sourceUrl,
            notes: row.notes,
        };
        if (!sources[row.basis]) {
            sources[row.basis] = {
                name: row.sourceName,
                url: row.sourceUrl,
                notes: row.notes,
            };
        }
    });

    return { targets: map, sources };
}

/**
 * Gabungkan target dari database dengan fallback. Target dari database menang.
 * Fallback hanya menjaga aplikasi tetap bisa menampilkan form jika seed target
 * belum dijalankan; UI menandai sumbernya secara eksplisit.
 */
export function buildTargetData(rows = []) {
    const fromDb = toTargetMap(rows);
    const fallback = toTargetMap(fallbackNutritionTargets);
    const targetMap = { simulasi: {}, resmi: {} };
    const sources = { simulasi: null, resmi: null };

    ['simulasi', 'resmi'].forEach((basis) => {
        AGE_GROUPS.forEach((group) => {
            targetMap[basis][group] = {
                ...fallback.targets[basis][group],
                ...fromDb.targets[basis][group],
            };
        });
        sources[basis] = fromDb.sources[basis] || fallback.sources[basis];
    });

    return { targets: targetMap, sources, fromDatabase: rows.length > 0 };
}

export const dietMenus = {
    'Diabetes Melitus': ['Nasi putih', 'Ikan kukus', 'Sayur bayam', 'Paket Ikan Lembut Rendah Garam'],
    'Rendah Garam': ['Nasi putih', 'Ayam panggang', 'Wortel rebus', 'Paket Ikan Lembut Rendah Garam'],
    Pascaoperasi: ['Nasi putih', 'Telur rebus', 'Sayur bayam', 'Paket Pemulihan Tinggi Protein'],
    'Diet Umum': ['Nasi putih', 'Ayam panggang', 'Tempe', 'Sayur bayam', 'Pisang', 'Paket Sehat Bergizi Lengkap'],
};
