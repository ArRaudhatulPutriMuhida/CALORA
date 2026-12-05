export const NUTRIENT_KEYS = ['calories', 'protein', 'carbs', 'fat'];

export const NUTRIENT_META = {
    calories: { label: 'Energi', unit: 'kkal' },
    protein: { label: 'Protein', unit: 'g' },
    carbs: { label: 'Karbohidrat', unit: 'g' },
    fat: { label: 'Lemak', unit: 'g' },
};

export const DEFAULT_NUTRIENT_WEIGHTS = {
    calories: 0.35,
    protein: 0.25,
    carbs: 0.20,
    fat: 0.20,
};

export const NUTRITION_TOLERANCE = { min: 0.85, max: 1.15 };

const round1 = (value) => Math.round((Number(value) || 0) * 10) / 10;
const round2 = (value) => Math.round((Number(value) || 0) * 100) / 100;
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

const idEquals = (a, b) => String(a) === String(b);

const rupiah = (value) =>
    `Rp${new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0 }).format(Number(value) || 0)}`;

/** Jumlahkan nutrisi & harga dari bahan tunggal dengan peta kuantitas { [id]: qty }. */
export function sum(foods, qty = {}) {
    return foods.reduce(
        (acc, food) => {
            const q = Number(qty[food.id]) || 0;
            for (const key of ['calories', 'protein', 'carbs', 'fat', 'price']) {
                acc[key] += (Number(food[key]) || 0) * q;
            }
            return acc;
        },
        { calories: 0, protein: 0, carbs: 0, fat: 0, price: 0 }
    );
}

/** Nutrisi & harga resep per porsi (total dibagi servings). */
export function getRecipeNutrition(recipe, foodsList = []) {
    let calories = 0;
    let protein = 0;
    let carbs = 0;
    let fat = 0;
    let price = 0;
    const servings = Math.max(1, Number(recipe.servings) || 1);

    (recipe.items || []).forEach((item) => {
        const food = foodsList.find((f) => idEquals(f.id, item.foodId)) || item.food;
        if (!food) return;
        const q = Number(item.qty) || 0;
        calories += Number(food.calories) * q;
        protein += Number(food.protein) * q;
        carbs += Number(food.carbs) * q;
        fat += Number(food.fat) * q;
        price += Number(food.price) * q;
    });

    return {
        calories: round1(calories / servings),
        protein: round1(protein / servings),
        carbs: round1(carbs / servings),
        fat: round1(fat / servings),
        price: Math.round(price / servings),
    };
}

export function combineTotals(...totalsList) {
    return totalsList.reduce(
        (acc, totals) => {
            for (const key of ['calories', 'protein', 'carbs', 'fat', 'price']) {
                acc[key] += Number(totals?.[key]) || 0;
            }
            return acc;
        },
        { calories: 0, protein: 0, carbs: 0, fat: 0, price: 0 }
    );
}

export function roundTotals(totals) {
    return {
        calories: round1(totals.calories),
        protein: round1(totals.protein),
        carbs: round1(totals.carbs),
        fat: round1(totals.fat),
        price: Math.round(totals.price || 0),
    };
}

/** Perbandingan target vs hasil untuk tabel laporan / UI. */
export function compareNutrition(totals, target) {
    return NUTRIENT_KEYS.map((key) => {
        const actual = Number(totals?.[key]) || 0;
        const expected = Number(target?.[key]) || 0;
        const percent = expected > 0 ? (actual / expected) * 100 : 0;
        let status = 'sesuai';
        if (expected <= 0) status = 'tidak ada target';
        else if (percent < NUTRITION_TOLERANCE.min * 100) status = 'kurang';
        else if (percent > NUTRITION_TOLERANCE.max * 100) status = 'lebih';

        return {
            key,
            label: NUTRIENT_META[key].label,
            unit: NUTRIENT_META[key].unit,
            target: round1(expected),
            actual: round1(actual),
            percent: Math.round(percent),
            status,
            difference: round1(actual - expected),
        };
    });
}

function sanitizeTarget(target = {}) {
    return NUTRIENT_KEYS.reduce((acc, key) => {
        acc[key] = Math.max(0, Number(target[key]) || 0);
        return acc;
    }, {});
}

function withinTolerance(percent) {
    return percent >= NUTRITION_TOLERANCE.min * 100 && percent <= NUTRITION_TOLERANCE.max * 100;
}

function scoreCandidate(totals, target, budget, verifiedRatio) {
    let weightedDeviation = 0;
    let totalWeight = 0;
    const coverage = {};

    NUTRIENT_KEYS.forEach((key) => {
        const expected = target[key];
        const weight = DEFAULT_NUTRIENT_WEIGHTS[key];
        const percent = expected > 0 ? (totals[key] / expected) * 100 : 100;
        coverage[key] = percent;
        if (expected > 0) {
            // Deviasi relatif; dibatasi 150% agar satu zat gizi tidak mendominasi.
            weightedDeviation += weight * Math.min(1.5, Math.abs(totals[key] - expected) / expected);
            totalWeight += weight;
        }
    });

    const nutritionScore = totalWeight > 0
        ? clamp(1 - weightedDeviation / totalWeight, 0, 1)
        : 0;

    let budgetScore;
    let withinBudget = true;
    if (budget > 0) {
        withinBudget = totals.price <= budget + 0.5;
        if (withinBudget) {
            budgetScore = 1 - 0.1 * (totals.price / budget);
        } else {
            budgetScore = clamp(1 - (totals.price - budget) / budget, 0, 1);
        }
    } else {
        withinBudget = totals.price <= 0.5;
        budgetScore = withinBudget ? 1 : 0;
    }

    const score = clamp(
        0.65 * nutritionScore + 0.35 * budgetScore + 0.02 * verifiedRatio,
        0,
        1
    );

    const nutrientsMet = NUTRIENT_KEYS.every((key) => target[key] <= 0 || withinTolerance(coverage[key]));

    return {
        score,
        nutritionScore,
        budgetScore,
        withinBudget,
        nutrientsMet,
        coverage,
    };
}

function describeCandidate(candidate, targetBasis) {
    const parts = NUTRIENT_KEYS.map(
        (key) => `${NUTRIENT_META[key].label.toLowerCase()} ${Math.round(candidate.coverage[key])}% target`
    );

    const budgetText = candidate.withinBudget
        ? `biaya ${rupiah(candidate.totals.price)} masih di dalam anggaran`
        : `biaya ${rupiah(candidate.totals.price)} melebihi anggaran ${rupiah(Math.abs(candidate.budget - candidate.totals.price))}`;

    const warnings = [];
    NUTRIENT_KEYS.forEach((key) => {
        if (candidate.coverage[key] < NUTRITION_TOLERANCE.min * 100) {
            warnings.push(`${NUTRIENT_META[key].label} masih di bawah target`);
        } else if (candidate.coverage[key] > NUTRITION_TOLERANCE.max * 100) {
            warnings.push(`${NUTRIENT_META[key].label} melebihi target`);
        }
    });

    const basisText = targetBasis === 'resmi'
        ? 'target resmi turunan AKG 2019'
        : 'target simulasi internal';

    return {
        reason: `Skor ${(candidate.score * 100).toFixed(1)}/100. ${parts.join(', ')}; ${budgetText}. Perhitungan memakai ${basisText}.`,
        warnings,
    };
}

function buildFoodGroups(foods) {
    const active = foods.filter((food) => food.isActive !== false);
    const byCategory = (category) => active.filter((food) => food.category === category);

    const sortByEnergyDensity = (a, b) => b.calories - a.calories;

    return {
        carbs: byCategory('Karbohidrat').sort(sortByEnergyDensity).slice(0, 4),
        proteins: byCategory('Protein').sort(sortByEnergyDensity).slice(0, 5),
        vegetables: byCategory('Sayuran').slice(0, 4),
        fruits: byCategory('Buah').slice(0, 4),
    };
}

/**
 * Smart Meal Recommendation berbasis aturan (rule-based), bukan AI generatif.
 * - Menelusuri kombinasi bahan dan resep
 * - Menilai energi, protein, karbohidrat, lemak terhadap target
 * - Menilai kesesuaian anggaran
 * - Memberi peringkat, alasan, dan status ketika tidak ada solusi
 */
export function generateMealRecommendations(foodsList = [], targetNutrition = {}, maxBudget = 0, options = {}) {
    const target = sanitizeTarget(targetNutrition);
    const budget = Math.max(0, Number(maxBudget) || 0);
    const limit = Math.max(1, Number(options.limit) || 5);
    const targetBasis = options.targetBasis === 'resmi' ? 'resmi' : 'simulasi';

    if (!target.calories || !target.protein) {
        return {
            status: 'insufficient_data',
            message: 'Target nutrisi belum lengkap sehingga rekomendasi tidak dapat dihitung.',
            candidates: [],
            feasibleCount: 0,
            evaluatedCount: 0,
            targetBasis,
            target,
            budget,
        };
    }

    const groups = buildFoodGroups(foodsList);
    const recipes = foodsList.length
        ? (options.recipes || []).filter((recipe) => recipe.isActive !== false).slice(0, 8)
        : [];

    const candidates = [];
    const seen = new Set();
    let evaluatedCount = 0;

    const addCandidate = ({ foodItems, recipeItems, sourceLabel }) => {
        const foodTotals = sum(foodsList, Object.fromEntries(foodItems.map((item) => [item.foodId, item.qty])));
        const recipeTotals = recipeItems.reduce(
            (acc, item) => {
                const recipe = recipes.find((r) => idEquals(r.id, item.recipeId));
                if (!recipe) return acc;
                const nutri = getRecipeNutrition(recipe, foodsList);
                for (const key of ['calories', 'protein', 'carbs', 'fat', 'price']) {
                    acc[key] += (Number(nutri[key]) || 0) * item.qty;
                }
                return acc;
            },
            { calories: 0, protein: 0, carbs: 0, fat: 0, price: 0 }
        );

        const totals = roundTotals(combineTotals(foodTotals, recipeTotals));
        const names = [
            ...foodItems.map((item) => {
                const food = foodsList.find((f) => idEquals(f.id, item.foodId));
                return food ? `${food.name}${item.qty > 1 ? ` ×${item.qty}` : ''}` : '';
            }),
            ...recipeItems.map((item) => {
                const recipe = recipes.find((r) => idEquals(r.id, item.recipeId));
                return recipe ? `${recipe.name}${item.qty > 1 ? ` ×${item.qty}` : ''}` : '';
            }),
        ].filter(Boolean);

        const key = [
            foodItems.map((i) => `${i.foodId}x${i.qty}`).sort().join('|'),
            recipeItems.map((i) => `${i.recipeId}x${i.qty}`).sort().join('|'),
        ].join('#');

        if (seen.has(key) || names.length === 0) return;
        seen.add(key);
        evaluatedCount += 1;

        const allFoodIds = foodItems.map((item) => item.foodId);
        const referencedFoods = foodsList.filter((food) => allFoodIds.some((id) => idEquals(id, food.id)));
        const verifiedRatio = referencedFoods.length
            ? referencedFoods.filter((food) => food.verificationStatus === 'terverifikasi').length / referencedFoods.length
            : 0;

        const scored = scoreCandidate(totals, target, budget, verifiedRatio);

        const candidate = {
            id: key,
            title: names.join(' + '),
            sourceLabel,
            items: foodItems,
            recipeItems,
            foodQuantities: Object.fromEntries(foodItems.map((item) => [item.foodId, item.qty])),
            recipeQuantities: Object.fromEntries(recipeItems.map((item) => [item.recipeId, item.qty])),
            totals,
            target,
            budget,
            coverage: scored.coverage,
            nutritionScore: scored.nutritionScore,
            budgetScore: scored.budgetScore,
            withinBudget: scored.withinBudget,
            nutrientsMet: scored.nutrientsMet,
            criteriaMet: scored.withinBudget && scored.nutrientsMet,
            score: scored.score,
            rank: 0,
        };

        const described = describeCandidate(candidate, targetBasis);
        candidate.reason = described.reason;
        candidate.warnings = described.warnings;
        candidates.push(candidate);
    };

    // A. Kombinasi bahan: karbohidrat + protein + (sayur) + (buah)
    if (groups.carbs.length && groups.proteins.length) {
        const vegOptions = [null, ...groups.vegetables];
        const fruitOptions = [null, ...groups.fruits];

        for (const carb of groups.carbs) {
            for (const carbQty of [1, 2]) {
                for (const protein of groups.proteins) {
                    for (const proteinQty of [1, 2]) {
                        for (const veg of vegOptions) {
                            for (const fruit of fruitOptions) {
                                const foodItems = [
                                    { foodId: carb.id, qty: carbQty },
                                    { foodId: protein.id, qty: proteinQty },
                                ];
                                if (veg) foodItems.push({ foodId: veg.id, qty: 1 });
                                if (fruit) foodItems.push({ foodId: fruit.id, qty: 1 });
                                addCandidate({ foodItems, recipeItems: [], sourceLabel: 'Kombinasi bahan' });
                            }
                        }
                    }
                }
            }
        }
    }

    // B. Kombinasi resep jadi + (sayur) + (buah)
    if (recipes.length) {
        const vegOptions = [null, ...groups.vegetables];
        const fruitOptions = [null, ...groups.fruits];

        for (const recipe of recipes) {
            for (const veg of vegOptions) {
                for (const fruit of fruitOptions) {
                    const foodItems = [];
                    if (veg) foodItems.push({ foodId: veg.id, qty: 1 });
                    if (fruit) foodItems.push({ foodId: fruit.id, qty: 1 });
                    addCandidate({
                        foodItems,
                        recipeItems: [{ recipeId: recipe.id, qty: 1 }],
                        sourceLabel: 'Resep + pelengkap',
                    });
                }
            }
        }
    }

    if (!candidates.length) {
        return {
            status: 'insufficient_data',
            message:
                'Data bahan/resep belum cukup. Tambahkan minimal satu bahan karbohidrat dan satu protein, atau satu resep, sebelum meminta rekomendasi.',
            candidates: [],
            feasibleCount: 0,
            evaluatedCount,
            targetBasis,
            target,
            budget,
        };
    }

    const feasible = candidates.filter((candidate) => candidate.withinBudget);
    const pool = feasible.length ? feasible : [...candidates];
    pool.sort((a, b) => b.score - a.score);

    const ranked = pool.slice(0, limit).map((candidate, index) => ({
        ...candidate,
        rank: index + 1,
    }));

    const best = ranked[0];

    if (!feasible.length) {
        const cheapest = [...candidates].sort((a, b) => a.totals.price - b.totals.price)[0];
        const shortage = Math.max(0, cheapest.totals.price - budget);
        return {
            status: 'over_budget',
            message: `Tidak ada kombinasi yang memenuhi batas anggaran ${rupiah(budget)}. Opsi termurah adalah ${rupiah(cheapest.totals.price)} (kurang ${rupiah(shortage)}). Rekomendasi di bawah tetap ditampilkan sebagai bahan pertimbangan.`,
            candidates: ranked,
            feasibleCount: 0,
            evaluatedCount,
            targetBasis,
            target,
            budget,
            cheapest: cheapest.totals.price,
            shortage,
        };
    }

    const status = best.criteriaMet ? 'optimal' : 'partial';
    const message = best.criteriaMet
        ? `Ditemukan ${feasible.length} kombinasi yang memenuhi anggaran dan toleransi gizi 85–115%. Rekomendasi teratas adalah "${best.title}".`
        : `Kombinasi terbaik berada di dalam anggaran, tetapi beberapa zat gizi masih di luar toleransi 85–115%. Sesuaikan porsi atau bahan jika diperlukan.`;

    return {
        status,
        message,
        candidates: ranked,
        feasibleCount: feasible.length,
        evaluatedCount,
        targetBasis,
        target,
        budget,
    };
}

/** Kompatibilitas untuk pemanggil lama: kembalikan kandidat terbaik saja. */
export function generateMealRecommendation(foodsList, targetNutrition, maxBudget, recipes = []) {
    const result = generateMealRecommendations(foodsList, targetNutrition, maxBudget, { recipes });
    return result.candidates[0] || null;
}
