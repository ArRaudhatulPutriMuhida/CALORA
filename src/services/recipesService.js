import { requireSupabase } from '../lib/supabaseClient.js';
import { assertOk } from '../lib/errors.js';
import { mapRecipe } from '../lib/mappers.js';
import { logActivity } from './activityService.js';

const RECIPE_SELECT = '*, recipe_items(id, food_id, qty, foods(*))';

export async function listRecipes() {
    const supabase = requireSupabase();
    const data = assertOk(
        await supabase.from('recipes').select(RECIPE_SELECT).order('name'),
        'Gagal memuat resep'
    );
    return (data || []).map(mapRecipe);
}

export async function saveRecipe(recipe, actor) {
    const supabase = requireSupabase();
    const items = (recipe.items || []).map((item) => ({
        food_id: Number(item.foodId),
        qty: Number(item.qty),
    }));

    const recipeId = assertOk(
        await supabase.rpc('save_recipe', {
            p_recipe_id: recipe.id ?? null,
            p_name: recipe.name.trim(),
            p_category: recipe.category,
            p_servings: Math.max(1, Number(recipe.servings) || 1),
            p_items: items,
        }),
        'Gagal menyimpan resep'
    );

    const data = assertOk(
        await supabase.from('recipes').select(RECIPE_SELECT).eq('id', recipeId).single(),
        'Resep tersimpan tetapi gagal dimuat ulang'
    );

    await logActivity(actor, {
        action: recipe.id ? 'update' : 'create',
        entityType: 'recipe',
        entityId: recipeId,
        description: `${recipe.id ? 'Memperbarui' : 'Menambahkan'} resep "${recipe.name.trim()}"`,
    });

    return mapRecipe(data);
}

export async function deleteRecipe(id, actor) {
    const supabase = requireSupabase();
    const existing = assertOk(
        await supabase.from('recipes').select('name').eq('id', id).maybeSingle(),
        'Gagal memeriksa resep'
    );
    assertOk(await supabase.from('recipes').delete().eq('id', id), 'Gagal menghapus resep');
    await logActivity(actor, {
        action: 'delete',
        entityType: 'recipe',
        entityId: id,
        description: `Menghapus resep "${existing?.name || id}"`,
    });
}
