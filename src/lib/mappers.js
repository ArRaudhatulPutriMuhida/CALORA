export const num = (value, fallback = 0) => {
    const n = Number(value);
    return Number.isFinite(n) ? n : fallback;
};

export function mapProfile(row) {
    if (!row) return null;
    return {
        id: row.id,
        email: row.email || '',
        fullName: row.full_name || '',
        role: row.role || 'mbg',
        isActive: row.is_active !== false,
        createdAt: row.created_at,
    };
}

export function mapFood(row) {
    return {
        id: row.id,
        name: row.name,
        category: row.category,
        calories: num(row.calories),
        protein: num(row.protein),
        carbs: num(row.carbs),
        fat: num(row.fat),
        price: num(row.price),
        servingUnit: row.serving_unit || 'porsi',
        sourceName: row.source_name || '',
        sourceUrl: row.source_url || '',
        verificationStatus: row.verification_status || 'simulasi',
        notes: row.notes || '',
        isActive: row.is_active !== false,
        createdAt: row.created_at,
        updatedAt: row.updated_at,
    };
}

export function mapRecipe(row) {
    const items = (row.recipe_items || [])
        .map((item) => ({
            id: item.id,
            foodId: item.food_id,
            qty: num(item.qty, 1),
            food: item.foods ? mapFood(item.foods) : null,
        }))
        .sort((a, b) => a.id - b.id);

    return {
        id: row.id,
        name: row.name,
        category: row.category,
        servings: Math.max(1, num(row.servings, 1)),
        description: row.description || '',
        items,
        createdAt: row.created_at,
        updatedAt: row.updated_at,
    };
}

export function mapPatient(row) {
    return {
        id: row.id,
        code: row.code,
        name: row.name,
        age: num(row.age),
        room: row.room,
        diet: row.diet_category,
        status: row.status,
        notes: row.notes || '',
        createdAt: row.created_at,
        updatedAt: row.updated_at,
    };
}

export function mapHospitalPlan(row) {
    return {
        id: row.id,
        patientId: row.patient_id,
        patientCode: row.patients?.code || '',
        patientName: row.patients?.name || '',
        room: row.patients?.room || '',
        age: num(row.patients?.age),
        diet: row.diet_category,
        slot: row.meal_slot,
        menuType: row.menu_type,
        foodId: row.food_id,
        recipeId: row.recipe_id,
        menuName: row.menu_name,
        calories: num(row.calories),
        protein: num(row.protein),
        carbs: num(row.carbs),
        fat: num(row.fat),
        price: num(row.price),
        planDate: row.plan_date,
        distributed: Boolean(row.distributed),
        distributedAt: row.distributed_at,
        createdAt: row.created_at,
    };
}

export function mapMbgItem(row) {
    return {
        id: row.id,
        itemType: row.item_type,
        foodId: row.food_id,
        recipeId: row.recipe_id,
        itemName: row.item_name,
        qty: num(row.qty, 1),
        calories: num(row.calories),
        protein: num(row.protein),
        carbs: num(row.carbs),
        fat: num(row.fat),
        price: num(row.price),
    };
}

export function mapMbgPlan(row) {
    return {
        id: row.id,
        title: row.title,
        ageGroup: row.age_group,
        targetBasis: row.target_basis,
        budget: num(row.budget),
        calories: num(row.calories),
        protein: num(row.protein),
        carbs: num(row.carbs),
        fat: num(row.fat),
        price: num(row.price),
        planDate: row.plan_date,
        notes: row.notes || '',
        createdAt: row.created_at,
        items: (row.mbg_plan_items || [])
            .map(mapMbgItem)
            .sort((a, b) => a.itemName.localeCompare(b.itemName)),
    };
}

export function mapNutritionTarget(row) {
    return {
        id: row.id,
        ageGroup: row.age_group,
        basis: row.basis,
        calories: num(row.calories),
        protein: num(row.protein),
        carbs: num(row.carbs),
        fat: num(row.fat),
        sourceName: row.source_name,
        sourceUrl: row.source_url || '',
        notes: row.notes || '',
    };
}

export function mapActivity(row) {
    return {
        id: row.id,
        actorId: row.actor_id,
        actorName: row.actor_name,
        action: row.action,
        entityType: row.entity_type,
        entityId: row.entity_id,
        description: row.description,
        createdAt: row.created_at,
    };
}
