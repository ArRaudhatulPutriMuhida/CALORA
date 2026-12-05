import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useAuth } from './AuthContext.jsx';
import { isSupabaseConfigured } from '../lib/supabaseClient.js';
import { friendlyError } from '../lib/errors.js';
import { buildTargetData } from '../data/nutrition.js';
import { listFoods, createFood, updateFood, deleteFood } from '../services/foodsService.js';
import { listRecipes, saveRecipe, deleteRecipe } from '../services/recipesService.js';
import {
    listPatients,
    createPatient,
    deletePatient,
    updatePatient,
} from '../services/patientsService.js';
import {
    listHospitalPlans,
    createHospitalPlan,
    setHospitalPlanDistributed,
    deleteHospitalPlan,
} from '../services/hospitalPlansService.js';
import { listMbgPlans, saveMbgPlan, deleteMbgPlan } from '../services/mbgPlansService.js';
import { listNutritionTargets } from '../services/targetsService.js';
import { listActivities } from '../services/activityQuery.js';

const DataContext = createContext(null);

const EMPTY = {
    foods: [],
    recipes: [],
    patients: [],
    hospitalPlans: [],
    mbgPlans: [],
    nutritionTargets: [],
    activities: [],
    targetData: buildTargetData([]),
};

export function DataProvider({ children }) {
    const { session, profile } = useAuth();
    const [data, setData] = useState(EMPTY);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [error, setError] = useState('');
    const [lastLoadedAt, setLastLoadedAt] = useState(null);

    const loadAll = useCallback(
        async ({ silent = false } = {}) => {
            if (!isSupabaseConfigured || !session?.user?.id || !profile?.isActive) {
                setData(EMPTY);
                setLoading(false);
                return;
            }

            if (silent) setRefreshing(true);
            else setLoading(true);
            setError('');

            try {
                const [foods, recipes, patients, hospitalPlans, mbgPlans, nutritionTargets, activities] =
                    await Promise.all([
                        listFoods(),
                        listRecipes(),
                        listPatients(),
                        listHospitalPlans(),
                        listMbgPlans(),
                        listNutritionTargets(),
                        listActivities(30),
                    ]);

                setData({
                    foods,
                    recipes,
                    patients,
                    hospitalPlans,
                    mbgPlans,
                    nutritionTargets,
                    activities,
                    targetData: buildTargetData(nutritionTargets),
                });
                setLastLoadedAt(new Date());
            } catch (loadError) {
                setError(friendlyError(loadError, 'Gagal memuat data CALORA.'));
            } finally {
                setLoading(false);
                setRefreshing(false);
            }
        },
        [session?.user?.id, profile?.isActive]
    );

    useEffect(() => {
        loadAll();
    }, [loadAll]);

    const runMutation = useCallback(
        async (operation) => {
            const result = await operation();
            await loadAll({ silent: true });
            return result;
        },
        [loadAll]
    );

    const actions = useMemo(
        () => ({
            addFood: (food) => runMutation(() => createFood(food, profile)),
            editFood: (id, food) => runMutation(() => updateFood(id, food, profile)),
            removeFood: (id) => runMutation(() => deleteFood(id, profile)),
            addRecipe: (recipe) => runMutation(() => saveRecipe(recipe, profile)),
            editRecipe: (recipe) => runMutation(() => saveRecipe(recipe, profile)),
            removeRecipe: (id) => runMutation(() => deleteRecipe(id, profile)),
            addPatient: (patient) => runMutation(() => createPatient(patient, profile)),
            editPatient: (id, patient) => runMutation(() => updatePatient(id, patient, profile)),
            removePatient: (id) => runMutation(() => deletePatient(id, profile)),
            addHospitalPlan: (plan) => runMutation(() => createHospitalPlan(plan, profile)),
            toggleHospitalDistribution: (plan, distributed) =>
                runMutation(() =>
                    setHospitalPlanDistributed(
                        plan.id,
                        distributed,
                        profile,
                        `Status distribusi "${plan.menuName}" (${plan.patientName}) menjadi ${distributed ? 'terdistribusi' : 'belum terdistribusi'}`
                    )
                ),
            removeHospitalPlan: (id) => runMutation(() => deleteHospitalPlan(id, profile)),
            addMbgPlan: (plan) => runMutation(() => saveMbgPlan(plan, profile)),
            removeMbgPlan: (id) => runMutation(() => deleteMbgPlan(id, profile)),
        }),
        [runMutation, profile]
    );

    const value = useMemo(
        () => ({
            ...data,
            loading,
            refreshing,
            error,
            lastLoadedAt,
            refresh: () => loadAll({ silent: true }),
            reload: () => loadAll(),
            ...actions,
        }),
        [data, loading, refreshing, error, lastLoadedAt, loadAll, actions]
    );

    return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}

export function useCaloraData() {
    const context = useContext(DataContext);
    if (!context) throw new Error('useCaloraData harus dipakai di dalam DataProvider');
    return context;
}
