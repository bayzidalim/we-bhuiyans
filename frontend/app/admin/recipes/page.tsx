'use client';

/**
 * Admin Recipes Management Page
 *
 * CRUD interface for family recipes. Admin can create, edit, delete recipes.
 */

import { useState, useEffect } from 'react';
import { fetchAdminAPI } from '@/app/lib/api';
import type { Ingredient } from '@/app/lib/eventSchema';

interface Recipe {
    id: string;
    title: string;
    description: string | null;
    ingredients: Ingredient[] | null;
    instructions: string;
    cuisine_type: string | null;
    prep_time_minutes: number | null;
    cook_time_minutes: number | null;
    servings: number | null;
    tags: string[] | null;
    privacy: string;
    created_at: string;
}

const PRIVACY_LEVELS = ['public', 'family', 'admin'];

export default function AdminRecipesPage() {
    const [recipes, setRecipes] = useState<Recipe[]>([]);
    const [loading, setLoading] = useState(true);
    const [editing, setEditing] = useState<Recipe | null>(null);
    const [showForm, setShowForm] = useState(false);

    useEffect(() => {
        loadRecipes();
    }, []);

    async function loadRecipes() {
        try {
            const data = await fetchAdminAPI('/recipes');
            setRecipes(data.recipes ?? []);
        } catch (err) {
            console.error('Failed to load recipes', err);
        } finally {
            setLoading(false);
        }
    }

    async function handleDelete(id: string) {
        if (!confirm('Delete this recipe permanently?')) return;
        try {
            await fetchAdminAPI(`/recipes/${id}`, { method: 'DELETE' });
            setRecipes(recipes.filter((r) => r.id !== id));
        } catch (err) {
            console.error('Failed to delete recipe', err);
            alert(err instanceof Error ? err.message : 'Failed to delete recipe');
        }
    }

    function startNew() {
        setEditing(null);
        setShowForm(true);
    }

    function startEdit(recipe: Recipe) {
        setEditing(recipe);
        setShowForm(true);
    }

    if (loading) {
        return <div className="p-8 text-center text-gray-500">Loading recipes...</div>;
    }

    return (
        <div className="p-6 md:p-8 max-w-6xl mx-auto">
            <div className="flex items-center justify-between mb-6">
                <h1 className="text-2xl font-serif text-gray-900">Manage Recipes</h1>
                <button
                    onClick={startNew}
                    className="px-4 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700 transition"
                >
                    + New Recipe
                </button>
            </div>

            {showForm && (
                <RecipeForm
                    key={editing?.id ?? 'new'}
                    recipe={editing}
                    onClose={() => setShowForm(false)}
                    onSaved={() => {
                        setShowForm(false);
                        loadRecipes();
                    }}
                />
            )}

            <div className="card-soft-border bg-white overflow-hidden">
                <table className="w-full">
                    <thead className="bg-gray-50 border-b">
                        <tr>
                            <th className="px-4 py-3 text-left text-xs font-bold text-gray-500 uppercase">Title</th>
                            <th className="px-4 py-3 text-left text-xs font-bold text-gray-500 uppercase">Cuisine</th>
                            <th className="px-4 py-3 text-left text-xs font-bold text-gray-500 uppercase">Privacy</th>
                            <th className="px-4 py-3 text-right text-xs font-bold text-gray-500 uppercase">Actions</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y">
                        {recipes.length === 0 ? (
                            <tr>
                                <td colSpan={4} className="px-4 py-12 text-center text-gray-500">
                                    No recipes yet. Click "New Recipe" to add one.
                                </td>
                            </tr>
                        ) : (
                            recipes.map((r) => (
                                <tr key={r.id} className="hover:bg-gray-50">
                                    <td className="px-4 py-3 text-sm font-medium text-gray-900">{r.title}</td>
                                    <td className="px-4 py-3 text-sm text-gray-600">{r.cuisine_type ?? '—'}</td>
                                    <td className="px-4 py-3 text-sm">
                                        <span className={`px-2 py-1 rounded-full text-xs ${
                                            r.privacy === 'public' ? 'bg-green-100 text-green-700' :
                                            r.privacy === 'family' ? 'bg-amber-100 text-amber-700' :
                                            'bg-red-100 text-red-700'
                                        }`}>{r.privacy}</span>
                                    </td>
                                    <td className="px-4 py-3 text-right">
                                        <button
                                            onClick={() => startEdit(r)}
                                            className="text-amber-700 hover:text-amber-900 text-sm font-medium mr-3"
                                        >Edit</button>
                                        <button
                                            onClick={() => handleDelete(r.id)}
                                            className="text-red-600 hover:text-red-800 text-sm font-medium"
                                        >Delete</button>
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
}

function RecipeForm({ recipe, onClose, onSaved }: {
    recipe: Recipe | null;
    onClose: () => void;
    onSaved: () => void;
}) {
    const [formData, setFormData] = useState({
        title: recipe?.title ?? '',
        description: recipe?.description ?? '',
        instructions: recipe?.instructions ?? '',
        cuisine_type: recipe?.cuisine_type ?? '',
        prep_time_minutes: recipe?.prep_time_minutes != null ? String(recipe.prep_time_minutes) : '',
        cook_time_minutes: recipe?.cook_time_minutes != null ? String(recipe.cook_time_minutes) : '',
        servings: recipe?.servings != null ? String(recipe.servings) : '',
        ingredients: JSON.stringify(recipe?.ingredients ?? [], null, 2),
        tags: JSON.stringify(recipe?.tags ?? []),
        privacy: recipe?.privacy ?? 'public',
    });
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState<string | null>(null);

    async function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        setSaving(true);
        setError(null);

        try {
            let ingredients, tags;
            try {
                ingredients = JSON.parse(formData.ingredients);
            } catch {
                ingredients = [];
            }
            try {
                tags = JSON.parse(formData.tags);
            } catch {
                tags = [];
            }

            const payload = {
                ...formData,
                description: formData.description || undefined,
                cuisine_type: formData.cuisine_type || undefined,
                prep_time_minutes: formData.prep_time_minutes ? parseInt(formData.prep_time_minutes, 10) : undefined,
                cook_time_minutes: formData.cook_time_minutes ? parseInt(formData.cook_time_minutes, 10) : undefined,
                servings: formData.servings ? parseInt(formData.servings, 10) : undefined,
                ingredients,
                tags,
            };

            const url = recipe ? `/recipes/${recipe.id}` : '/recipes';
            const method = recipe ? 'PUT' : 'POST';
            await fetchAdminAPI(url, {
                method,
                body: JSON.stringify(payload),
            });
            onSaved();
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Unknown error');
        } finally {
            setSaving(false);
        }
    }

    return (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto">
                <form onSubmit={handleSubmit} className="p-6 space-y-4">
                    <h2 className="text-xl font-serif text-gray-900">
                        {recipe ? 'Edit Recipe' : 'New Recipe'}
                    </h2>

                    {error && (
                        <div className="p-3 bg-red-50 text-red-700 rounded-lg text-sm">
                            {error}
                        </div>
                    )}

                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Title</label>
                        <input
                            type="text"
                            required
                            value={formData.title}
                            onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                        />
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Description (optional)</label>
                        <textarea
                            value={formData.description}
                            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                            rows={2}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                        />
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                            Ingredients (JSON array)
                        </label>
                        <textarea
                            value={formData.ingredients}
                            onChange={(e) => setFormData({ ...formData, ingredients: e.target.value })}
                            rows={3}
                            placeholder='[{"name": "rice", "quantity": "2", "unit": "cups"}]'
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg font-mono text-sm"
                        />
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                            Instructions (Markdown)
                        </label>
                        <textarea
                            required
                            value={formData.instructions}
                            onChange={(e) => setFormData({ ...formData, instructions: e.target.value })}
                            rows={6}
                            placeholder="## Steps&#10;1. First step&#10;2. Second step"
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg font-mono text-sm"
                        />
                    </div>

                    <div className="grid grid-cols-3 gap-4">
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Prep (min)</label>
                            <input
                                type="number"
                                value={formData.prep_time_minutes}
                                onChange={(e) => setFormData({ ...formData, prep_time_minutes: e.target.value })}
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Cook (min)</label>
                            <input
                                type="number"
                                value={formData.cook_time_minutes}
                                onChange={(e) => setFormData({ ...formData, cook_time_minutes: e.target.value })}
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Servings</label>
                            <input
                                type="number"
                                value={formData.servings}
                                onChange={(e) => setFormData({ ...formData, servings: e.target.value })}
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                            />
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Cuisine type</label>
                            <input
                                type="text"
                                value={formData.cuisine_type}
                                onChange={(e) => setFormData({ ...formData, cuisine_type: e.target.value })}
                                placeholder="Bangladeshi, Italian, ..."
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Privacy</label>
                            <select
                                value={formData.privacy}
                                onChange={(e) => setFormData({ ...formData, privacy: e.target.value })}
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                            >
                                {PRIVACY_LEVELS.map((p) => (
                                    <option key={p} value={p}>{p}</option>
                                ))}
                            </select>
                        </div>
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                            Tags (JSON array)
                        </label>
                        <input
                            type="text"
                            value={formData.tags}
                            onChange={(e) => setFormData({ ...formData, tags: e.target.value })}
                            placeholder='["biryani", "eid", "main-course"]'
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg font-mono text-sm"
                        />
                    </div>

                    <div className="flex justify-end gap-2 pt-4">
                        <button
                            type="button"
                            onClick={onClose}
                            className="px-4 py-2 text-gray-700 hover:bg-gray-100 rounded-lg"
                        >Cancel</button>
                        <button
                            type="submit"
                            disabled={saving}
                            className="px-4 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700 disabled:opacity-50"
                        >
                            {saving ? 'Saving...' : 'Save'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}