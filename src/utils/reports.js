import { AGE_GROUPS, DIET_CATEGORIES } from '../data/nutrition.js';
import { NUTRIENT_KEYS, compareNutrition } from './nutrition.js';

const round1 = (value) => Math.round((Number(value) || 0) * 10) / 10;
const round0 = (value) => Math.round(Number(value) || 0);
const avg = (total, count) => (count > 0 ? total / count : 0);
const isoDate = (value) => {
    if (!value) return '';
    if (typeof value === 'string') return value.slice(0, 10);
    const date = value instanceof Date ? value : new Date(value);
    if (Number.isNaN(date.getTime())) return '';
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
};

export function filterByPeriod(items, dateKey, from = '', to = '') {
    return (items || []).filter((item) => {
        const date = isoDate(item[dateKey]);
        if (!date) return false;
        if (from && date < from) return false;
        if (to && date > to) return false;
        return true;
    });
}

export function latestPlansByPatient(plans = []) {
    const sorted = [...plans].sort((a, b) => {
        const dateCompare = isoDate(b.planDate).localeCompare(isoDate(a.planDate));
        if (dateCompare !== 0) return dateCompare;
        return String(b.createdAt || '').localeCompare(String(a.createdAt || ''));
    });

    const map = new Map();
    sorted.forEach((plan) => {
        if (plan.patientId && !map.has(plan.patientId)) map.set(plan.patientId, plan);
    });
    return map;
}

export function buildHospitalReport({ patients = [], plans = [], from = '', to = '' } = {}) {
    const filteredPlans = filterByPeriod(plans, 'planDate', from, to);
    const latestMap = latestPlansByPatient(plans);

    const dietSummary = DIET_CATEGORIES.map((diet) => {
        const patientCount = patients.filter((patient) => patient.diet === diet).length;
        const related = filteredPlans.filter((plan) => plan.diet === diet);
        const distributed = related.filter((plan) => plan.distributed).length;
        const sum = related.reduce(
            (acc, plan) => {
                NUTRIENT_KEYS.forEach((key) => {
                    acc[key] += Number(plan[key]) || 0;
                });
                acc.price += Number(plan.price) || 0;
                return acc;
            },
            { calories: 0, protein: 0, carbs: 0, fat: 0, price: 0 }
        );

        return {
            diet,
            patientCount,
            planCount: related.length,
            distributed,
            pending: related.length - distributed,
            cost: round0(sum.price),
            avgCost: round0(avg(sum.price, related.length)),
            calories: round1(sum.calories),
            protein: round1(sum.protein),
            carbs: round1(sum.carbs),
            fat: round1(sum.fat),
            avgCalories: round1(avg(sum.calories, related.length)),
            avgProtein: round1(avg(sum.protein, related.length)),
        };
    });

    const sum = filteredPlans.reduce(
        (acc, plan) => {
            NUTRIENT_KEYS.forEach((key) => {
                acc[key] += Number(plan[key]) || 0;
            });
            acc.price += Number(plan.price) || 0;
            return acc;
        },
        { calories: 0, protein: 0, carbs: 0, fat: 0, price: 0 }
    );

    const distributedPlans = filteredPlans.filter((plan) => plan.distributed).length;

    return {
        filteredPlans,
        latestPlans: [...latestMap.values()],
        dietSummary,
        totals: {
            patients: patients.length,
            plans: filteredPlans.length,
            distributed: distributedPlans,
            pending: filteredPlans.length - distributedPlans,
            cost: round0(sum.price),
            avgCost: round0(avg(sum.price, filteredPlans.length)),
            calories: round1(sum.calories),
            protein: round1(sum.protein),
            carbs: round1(sum.carbs),
            fat: round1(sum.fat),
            avgCalories: round1(avg(sum.calories, filteredPlans.length)),
            avgProtein: round1(avg(sum.protein, filteredPlans.length)),
        },
        planRows: filteredPlans.map((plan) => ({
            ...plan,
            dateLabel: isoDate(plan.planDate),
            statusLabel: plan.distributed ? 'Terdistribusi' : 'Belum terdistribusi',
        })),
    };
}

export function buildMbgReport({
    plans = [],
    targetMap = { simulasi: {}, resmi: {} },
    targetBasis = 'simulasi',
    from = '',
    to = '',
} = {}) {
    const filteredPlans = filterByPeriod(plans, 'planDate', from, to);
    const targets = targetMap[targetBasis] || targetMap.simulasi || {};

    const groupSummary = AGE_GROUPS.map((group) => {
        const related = filteredPlans.filter((plan) => plan.ageGroup === group);
        const target = targets[group] || { calories: 0, protein: 0, carbs: 0, fat: 0 };
        const totalCost = related.reduce((sum, plan) => sum + (Number(plan.price) || 0), 0);
        const totalBudget = related.reduce((sum, plan) => sum + (Number(plan.budget) || 0), 0);
        const withinBudget = related.filter((plan) => (Number(plan.price) || 0) <= (Number(plan.budget) || 0)).length;
        const totalCalories = related.reduce((sum, plan) => sum + (Number(plan.calories) || 0), 0);
        const totalProtein = related.reduce((sum, plan) => sum + (Number(plan.protein) || 0), 0);
        const totalCarbs = related.reduce((sum, plan) => sum + (Number(plan.carbs) || 0), 0);
        const totalFat = related.reduce((sum, plan) => sum + (Number(plan.fat) || 0), 0);

        return {
            group,
            planCount: related.length,
            totalCost: round0(totalCost),
            avgCost: round0(avg(totalCost, related.length)),
            totalBudget: round0(totalBudget),
            withinBudget,
            overBudget: related.length - withinBudget,
            avgCalories: round1(avg(totalCalories, related.length)),
            avgProtein: round1(avg(totalProtein, related.length)),
            avgCarbs: round1(avg(totalCarbs, related.length)),
            avgFat: round1(avg(totalFat, related.length)),
            targetCalories: round1(target.calories),
            targetProtein: round1(target.protein),
            targetCarbs: round1(target.carbs),
            targetFat: round1(target.fat),
            calorieAchievement: target.calories > 0 ? Math.round((avg(totalCalories, related.length) / target.calories) * 100) : 0,
            proteinAchievement: target.protein > 0 ? Math.round((avg(totalProtein, related.length) / target.protein) * 100) : 0,
        };
    });

    const totalCost = filteredPlans.reduce((sum, plan) => sum + (Number(plan.price) || 0), 0);
    const totalBudget = filteredPlans.reduce((sum, plan) => sum + (Number(plan.budget) || 0), 0);
    const withinBudget = filteredPlans.filter(
        (plan) => (Number(plan.price) || 0) <= (Number(plan.budget) || 0)
    ).length;

    const planRows = filteredPlans.map((plan) => {
        const target = targets[plan.ageGroup] || { calories: 0, protein: 0, carbs: 0, fat: 0 };
        const comparison = compareNutrition(plan, target);
        return {
            ...plan,
            dateLabel: isoDate(plan.planDate),
            targetCalories: round1(target.calories),
            caloriePercent:
                target.calories > 0 ? Math.round(((Number(plan.calories) || 0) / target.calories) * 100) : 0,
            budgetStatus:
                (Number(plan.price) || 0) <= (Number(plan.budget) || 0) ? 'Sesuai' : 'Melebihi',
            comparison,
            statusLabel: comparison.every((item) => item.status === 'sesuai')
                ? 'Nutrisi sesuai'
                : 'Perlu penyesuaian',
        };
    });

    const nutritionRows = groupSummary.flatMap((group) => {
        const actual = {
            calories: group.avgCalories,
            protein: group.avgProtein,
            carbs: group.avgCarbs,
            fat: group.avgFat,
        };
        const target = {
            calories: group.targetCalories,
            protein: group.targetProtein,
            carbs: group.targetCarbs,
            fat: group.targetFat,
        };
        return NUTRIENT_KEYS.map((key) => {
            const percent = target[key] > 0 ? Math.round((actual[key] / target[key]) * 100) : 0;
            return {
                group: group.group,
                nutrient: key,
                target: round1(target[key]),
                actual: round1(actual[key]),
                percent,
                status: percent < 85 ? 'Kurang' : percent > 115 ? 'Lebih' : 'Sesuai',
            };
        });
    });

    const avgCoverage = planRows.length
        ? Math.round(planRows.reduce((sum, plan) => sum + plan.caloriePercent, 0) / planRows.length)
        : 0;

    return {
        filteredPlans,
        groupSummary,
        nutritionRows,
        planRows,
        budgets: {
            totalBudget: round0(totalBudget),
            totalCost: round0(totalCost),
            avgCost: round0(avg(totalCost, filteredPlans.length)),
            withinBudget,
            overBudget: filteredPlans.length - withinBudget,
            status:
                filteredPlans.length === 0
                    ? 'Belum ada data'
                    : withinBudget === filteredPlans.length
                        ? 'Seluruh rencana sesuai anggaran'
                        : `${filteredPlans.length - withinBudget} rencana melebihi anggaran`,
        },
        totals: {
            plans: filteredPlans.length,
            groups: groupSummary.filter((group) => group.planCount > 0).length,
            totalCost: round0(totalCost),
            avgCost: round0(avg(totalCost, filteredPlans.length)),
            totalBudget: round0(totalBudget),
            withinBudget,
            overBudget: filteredPlans.length - withinBudget,
            avgCoverage,
        },
        targetBasis,
    };
}

function enumerateDates(from, to, maxDays = 366) {
    if (!from || !to) return [];
    const start = new Date(`${from}T00:00:00`);
    const end = new Date(`${to}T00:00:00`);
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || start > end) return [];

    const dates = [];
    const cursor = new Date(start);
    while (cursor <= end && dates.length < maxDays) {
        dates.push(isoDate(cursor));
        cursor.setDate(cursor.getDate() + 1);
    }
    return dates;
}

export function buildMonitoringData(
    { foods = [], recipes = [], patients = [], hospitalPlans = [], mbgPlans = [], activities = [] },
    from = '',
    to = ''
) {
    const filteredMbg = filterByPeriod(mbgPlans, 'planDate', from, to);
    const filteredHospital = filterByPeriod(hospitalPlans, 'planDate', from, to);

    const dates = enumerateDates(from, to);
    const dateKeys = dates.length
        ? dates
        : [...new Set([...filteredMbg, ...filteredHospital].map((plan) => isoDate(plan.planDate)))]
              .filter(Boolean)
              .sort();

    const timeline = dateKeys.map((date) => {
        const mbg = filteredMbg.filter((plan) => isoDate(plan.planDate) === date);
        const hospital = filteredHospital.filter((plan) => isoDate(plan.planDate) === date);
        return {
            date,
            label: date.slice(5).replace('-', '/'),
            mbg: mbg.length,
            hospital: hospital.length,
            total: mbg.length + hospital.length,
            cost:
                mbg.reduce((sum, plan) => sum + (Number(plan.price) || 0), 0) +
                hospital.reduce((sum, plan) => sum + (Number(plan.price) || 0), 0),
        };
    });

    const foodUsageMap = new Map();
    filteredMbg.forEach((plan) => {
        (plan.items || []).forEach((item) => {
            if (item.itemType !== 'bahan') return;
            const key = item.itemName;
            const current = foodUsageMap.get(key) || { name: key, qty: 0, cost: 0, occurrences: 0 };
            current.qty += Number(item.qty) || 0;
            current.cost += (Number(item.price) || 0) * (Number(item.qty) || 0);
            current.occurrences += 1;
            foodUsageMap.set(key, current);
        });
    });

    const recipeUsageMap = new Map();
    filteredMbg.forEach((plan) => {
        (plan.items || []).forEach((item) => {
            if (item.itemType !== 'resep') return;
            const key = item.itemName;
            const current = recipeUsageMap.get(key) || { name: key, count: 0, cost: 0 };
            current.count += Number(item.qty) || 1;
            current.cost += (Number(item.price) || 0) * (Number(item.qty) || 1);
            recipeUsageMap.set(key, current);
        });
    });
    filteredHospital.forEach((plan) => {
        if (plan.menuType !== 'resep' || !plan.menuName) return;
        const current = recipeUsageMap.get(plan.menuName) || {
            name: plan.menuName,
            count: 0,
            cost: 0,
        };
        current.count += 1;
        current.cost += Number(plan.price) || 0;
        recipeUsageMap.set(plan.menuName, current);
    });

    const groupDistribution = AGE_GROUPS.map((group) => ({
        name: group,
        jumlah: filteredMbg.filter((plan) => plan.ageGroup === group).length,
    }));

    const dietDistribution = DIET_CATEGORIES.map((diet) => ({
        name: diet,
        jumlah: patients.filter((patient) => patient.diet === diet).length,
    }));

    const actionCounts = activities.reduce((acc, activity) => {
        acc[activity.action] = (acc[activity.action] || 0) + 1;
        return acc;
    }, {});

    const totalCost =
        filteredMbg.reduce((sum, plan) => sum + (Number(plan.price) || 0), 0) +
        filteredHospital.reduce((sum, plan) => sum + (Number(plan.price) || 0), 0);

    return {
        timeline,
        groupDistribution,
        dietDistribution,
        foodUsage: [...foodUsageMap.values()].sort((a, b) => b.qty - a.qty).slice(0, 10),
        recipeUsage: [...recipeUsageMap.values()].sort((a, b) => b.count - a.count).slice(0, 10),
        activityCounts: actionCounts,
        recentActivities: (activities || []).slice(0, 8),
        totals: {
            foods: foods.length,
            recipes: recipes.length,
            patients: patients.length,
            mbgPlans: filteredMbg.length,
            hospitalPlans: filteredHospital.length,
            totalPlans: filteredMbg.length + filteredHospital.length,
            totalCost: round0(totalCost),
            avgCost: round0(avg(totalCost, filteredMbg.length + filteredHospital.length)),
        },
    };
}
