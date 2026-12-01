import test from 'node:test';
import assert from 'node:assert/strict';
import {
    filterByPeriod,
    latestPlansByPatient,
    buildHospitalReport,
    buildMbgReport,
    buildMonitoringData,
} from '../src/utils/reports.js';

const hospitalPlans = [
    {
        id: 'h1',
        patientId: 'p1',
        patientName: 'Nadia',
        patientCode: 'P-001',
        room: 'Mawar',
        diet: 'Diabetes Melitus',
        slot: 'Siang',
        menuName: 'Ikan',
        planDate: '2026-11-20',
        createdAt: '2026-11-20T08:00:00Z',
        distributed: true,
        calories: 350,
        protein: 30,
        carbs: 48,
        fat: 3,
        price: 12000,
    },
    {
        id: 'h2',
        patientId: 'p2',
        patientName: 'Budi',
        patientCode: 'P-002',
        room: 'Melati',
        diet: 'Rendah Garam',
        slot: 'Pagi',
        menuName: 'Ayam',
        planDate: '2026-11-21',
        createdAt: '2026-11-21T08:00:00Z',
        distributed: false,
        calories: 400,
        protein: 25,
        carbs: 55,
        fat: 8,
        price: 14000,
    },
];

const mbgPlans = [
    {
        id: 'm1',
        title: 'Menu SD',
        ageGroup: 'SD',
        targetBasis: 'simulasi',
        planDate: '2026-11-20',
        calories: 500,
        protein: 18,
        carbs: 75,
        fat: 15,
        price: 14000,
        budget: 15000,
        items: [
            { itemType: 'bahan', itemName: 'Nasi', qty: 1, price: 3000 },
            { itemType: 'resep', itemName: 'Paket Ayam', qty: 1, price: 11000 },
        ],
    },
    {
        id: 'm2',
        title: 'Menu SMP',
        ageGroup: 'SMP',
        targetBasis: 'simulasi',
        planDate: '2026-11-22',
        calories: 600,
        protein: 20,
        carbs: 90,
        fat: 20,
        price: 20000,
        budget: 18000,
        items: [{ itemType: 'bahan', itemName: 'Nasi', qty: 2, price: 3000 }],
    },
];

const targetMap = {
    simulasi: {
        SD: { calories: 550, protein: 18, carbs: 75, fat: 18 },
        SMP: { calories: 700, protein: 23, carbs: 95, fat: 23 },
        PAUD: { calories: 400, protein: 12, carbs: 55, fat: 14 },
        SMA: { calories: 800, protein: 28, carbs: 110, fat: 26 },
    },
    resmi: {},
};

test('filterByPeriod memfilter berdasarkan tanggal ISO inklusif', () => {
    const rows = filterByPeriod(hospitalPlans, 'planDate', '2026-11-21', '2026-11-21');
    assert.equal(rows.length, 1);
    assert.equal(rows[0].id, 'h2');
});

test('latestPlansByPatient mengambil rencana terbaru per pasien', () => {
    const map = latestPlansByPatient(hospitalPlans);
    assert.equal(map.size, 2);
    assert.equal(map.get('p1').id, 'h1');

    const older = { ...hospitalPlans[0], id: 'h0', planDate: '2026-11-19' };
    const map2 = latestPlansByPatient([...hospitalPlans, older]);
    assert.equal(map2.get('p1').id, 'h1');
});

test('buildHospitalReport mengagregasi rencana dan status distribusi', () => {
    const report = buildHospitalReport({ patients: [], plans: hospitalPlans, from: '2026-11-20', to: '2026-11-21' });
    assert.equal(report.totals.plans, 2);
    assert.equal(report.totals.distributed, 1);
    assert.equal(report.totals.pending, 1);
    assert.equal(report.totals.cost, 26000);
    assert.equal(report.dietSummary.find((item) => item.diet === 'Diabetes Melitus').planCount, 1);
    assert.equal(report.planRows.length, 2);
});

test('buildMbgReport membandingkan capaian dengan target dan anggaran', () => {
    const report = buildMbgReport({
        plans: mbgPlans,
        targetMap,
        targetBasis: 'simulasi',
        from: '2026-11-20',
        to: '2026-11-22',
    });
    assert.equal(report.totals.plans, 2);
    assert.equal(report.totals.withinBudget, 1);
    assert.equal(report.totals.overBudget, 1);
    assert.equal(report.totals.totalCost, 34000);
    assert.equal(report.nutritionRows.length, 16);

    const sd = report.groupSummary.find((group) => group.group === 'SD');
    assert.equal(sd.planCount, 1);
    assert.equal(sd.calorieAchievement, 91);
    assert.equal(sd.withinBudget, 1);

    const smpPlan = report.planRows.find((plan) => plan.id === 'm2');
    assert.equal(smpPlan.budgetStatus, 'Melebihi');
    assert.ok(Array.isArray(smpPlan.comparison));
});

test('buildMonitoringData membentuk timeline, penggunaan, dan total biaya', () => {
    const data = buildMonitoringData(
        {
            foods: [{ id: 1 }, { id: 2 }],
            recipes: [{ id: 1 }],
            patients: [{ id: 'p1', diet: 'Diabetes Melitus' }],
            hospitalPlans,
            mbgPlans,
            activities: [{ action: 'create' }, { action: 'create' }, { action: 'update' }],
        },
        '2026-11-20',
        '2026-11-22'
    );

    assert.equal(data.timeline.length, 3);
    assert.equal(data.timeline[0].mbg, 1);
    assert.equal(data.timeline[0].hospital, 1);
    assert.equal(data.totals.totalPlans, 4);
    assert.equal(data.totals.totalCost, 60000);
    assert.equal(data.foodUsage[0].name, 'Nasi');
    assert.equal(data.foodUsage[0].qty, 3);
    assert.equal(data.recipeUsage.find((item) => item.name === 'Paket Ayam').count, 1);
    assert.equal(data.activityCounts.create, 2);
    assert.equal(data.activityCounts.update, 1);
    assert.equal(data.groupDistribution.find((item) => item.name === 'SD').jumlah, 1);
});
