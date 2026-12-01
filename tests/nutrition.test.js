import test from 'node:test';
import assert from 'node:assert/strict';
import {
    sum,
    getRecipeNutrition,
    compareNutrition,
    combineTotals,
    generateMealRecommendations,
} from '../src/utils/nutrition.js';

const foods = [
    {
        id: 1,
        name: 'Nasi putih',
        category: 'Karbohidrat',
        calories: 175,
        protein: 3.2,
        carbs: 40,
        fat: 0.3,
        price: 3000,
        verificationStatus: 'simulasi',
        isActive: true,
    },
    {
        id: 2,
        name: 'Ayam panggang',
        category: 'Protein',
        calories: 165,
        protein: 31,
        carbs: 0,
        fat: 3.6,
        price: 6500,
        verificationStatus: 'terverifikasi',
        isActive: true,
    },
    {
        id: 3,
        name: 'Sayur bayam',
        category: 'Sayuran',
        calories: 40,
        protein: 3,
        carbs: 5,
        fat: 0.5,
        price: 2500,
        verificationStatus: 'simulasi',
        isActive: true,
    },
    {
        id: 4,
        name: 'Pisang',
        category: 'Buah',
        calories: 90,
        protein: 1.1,
        carbs: 23,
        fat: 0.3,
        price: 2000,
        verificationStatus: 'simulasi',
        isActive: true,
    },
];

const target = { calories: 550, protein: 18, carbs: 75, fat: 18 };

test('sum menghitung total nutrisi dan harga sesuai kuantitas', () => {
    const totals = sum(foods, { 1: 2, 2: 1 });
    assert.equal(totals.calories, 515);
    assert.equal(totals.protein, 37.4);
    assert.equal(totals.price, 12500);
});

test('getRecipeNutrition membagi total resep dengan jumlah porsi', () => {
    const recipe = {
        servings: 2,
        items: [
            { foodId: 1, qty: 2 },
            { foodId: 2, qty: 2 },
        ],
    };
    const nutrition = getRecipeNutrition(recipe, foods);
    assert.equal(nutrition.calories, 340);
    assert.equal(nutrition.protein, 34.2);
    assert.equal(nutrition.price, 9500);
});

test('compareNutrition memakai toleransi 85-115 persen', () => {
    const sesuai = compareNutrition({ calories: 500, protein: 18, carbs: 75, fat: 18 }, target);
    assert.equal(sesuai.find((item) => item.key === 'calories').status, 'sesuai');

    const kurang = compareNutrition({ calories: 400, protein: 10, carbs: 50, fat: 5 }, target);
    assert.equal(kurang.find((item) => item.key === 'calories').status, 'kurang');
    assert.equal(kurang.find((item) => item.key === 'protein').status, 'kurang');

    const lebih = compareNutrition({ calories: 700, protein: 30, carbs: 90, fat: 25 }, target);
    assert.equal(lebih.find((item) => item.key === 'calories').status, 'lebih');
});

test('combineTotals menjumlahkan beberapa objek tanpa mutasi', () => {
    const a = { calories: 1, protein: 2, carbs: 3, fat: 4, price: 5 };
    const b = { calories: 10, protein: 20, carbs: 30, fat: 40, price: 50 };
    const result = combineTotals(a, b, null);
    assert.deepEqual(result, { calories: 11, protein: 22, carbs: 33, fat: 44, price: 55 });
    assert.equal(a.calories, 1);
});

test('rekomendasi mengembalikan kandidat terurut dan alasan rule-based', () => {
    const result = generateMealRecommendations(foods, target, 15000, { limit: 5 });
    assert.ok(['optimal', 'partial'].includes(result.status));
    assert.ok(result.candidates.length > 0);
    assert.ok(result.candidates.length <= 5);
    assert.equal(result.candidates[0].rank, 1);
    for (let index = 1; index < result.candidates.length; index += 1) {
        assert.ok(result.candidates[index - 1].score >= result.candidates[index].score);
    }
    assert.match(result.candidates[0].reason, /Skor/);
    assert.match(result.candidates[0].reason, /target/);
    assert.ok(result.candidates[0].foodQuantities);
});

test('rekomendasi menandai kondisi over budget tanpa solusi', () => {
    const result = generateMealRecommendations(foods, target, 1000);
    assert.equal(result.status, 'over_budget');
    assert.equal(result.feasibleCount, 0);
    assert.ok(result.shortage > 0);
});

test('rekomendasi menandai data tidak cukup', () => {
    const result = generateMealRecommendations([], target, 10000);
    assert.equal(result.status, 'insufficient_data');
    assert.deepEqual(result.candidates, []);
});

test('rekomendasi memakai resep sebagai kombinasi menu', () => {
    const recipes = [
        {
            id: 101,
            name: 'Paket Ayam Sayur',
            category: 'Menu Utama',
            servings: 1,
            isActive: true,
            items: [
                { foodId: 1, qty: 1 },
                { foodId: 2, qty: 1 },
                { foodId: 3, qty: 1 },
            ],
        },
    ];
    const result = generateMealRecommendations(foods, target, 20000, { recipes });
    assert.ok(result.candidates.some((candidate) => candidate.title.includes('Paket Ayam Sayur')));
    assert.ok(result.candidates.some((candidate) => candidate.sourceLabel === 'Resep + pelengkap'));
});
