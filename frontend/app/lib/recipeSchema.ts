/**
 * Recipe Schema Validation
 *
 * Validates data for the `recipes` table used by the Family Recipe Collection.
 * Recipes can be attributed to an ancestor via `origin_member_id` and support
 * markdown instructions and a JSONB ingredients array.
 */

import { z } from 'zod';
import { IngredientSchema, PrivacyLevelEnum } from './eventSchema';

// -----------------------------------------------------------------------------
// Recipe schemas
// -----------------------------------------------------------------------------

/**
 * Full recipe as returned by the API.
 */
export const RecipeSchema = z.object({
    id: z.string().uuid(),
    title: z.string().min(1).max(200),
    description: z.string().max(2000).nullable().optional(),
    ingredients: z.array(IngredientSchema),
    instructions: z.string().min(1),
    photo_public_id: z.string().nullable().optional(),
    photo_secure_url: z.string().url().nullable().optional(),
    origin_member_id: z.string().uuid().nullable().optional(),
    cuisine_type: z.string().max(100).nullable().optional(),
    prep_time_minutes: z.number().int().min(0).max(10000).nullable().optional(),
    cook_time_minutes: z.number().int().min(0).max(10000).nullable().optional(),
    servings: z.number().int().min(1).max(1000).nullable().optional(),
    tags: z.array(z.string().max(50)).max(30).default([]),
    privacy: PrivacyLevelEnum,
    created_at: z.string(),
    updated_at: z.string(),
});
export type Recipe = z.infer<typeof RecipeSchema>;

/**
 * Schema for creating a new recipe (admin form input).
 */
export const RecipeCreateSchema = z.object({
    title: z.string().min(1, 'Title is required').max(200),
    description: z.string().max(2000).optional(),
    ingredients: z.array(IngredientSchema).default([]),
    instructions: z.string().min(1, 'Instructions are required'),
    origin_member_id: z.string().uuid().nullable().optional(),
    cuisine_type: z.string().max(100).optional(),
    prep_time_minutes: z.number().int().min(0).max(10000).optional(),
    cook_time_minutes: z.number().int().min(0).max(10000).optional(),
    servings: z.number().int().min(1).max(1000).optional(),
    tags: z.array(z.string().max(50)).max(30).default([]),
    privacy: PrivacyLevelEnum.default('public'),
});
export type RecipeCreateInput = z.infer<typeof RecipeCreateSchema>;

/**
 * Schema for updating a recipe. All fields optional.
 */
export const RecipeUpdateSchema = RecipeCreateSchema.partial();
export type RecipeUpdateInput = z.infer<typeof RecipeUpdateSchema>;

/**
 * Query parameters for listing recipes.
 */
export const RecipeListQuerySchema = z.object({
    origin_member_id: z.string().uuid().optional(),
    cuisine_type: z.string().optional(),
    tag: z.string().optional(),
    search: z.string().max(200).optional(),
    limit: z.coerce.number().int().min(1).max(100).default(50),
    offset: z.coerce.number().int().min(0).default(0),
});
export type RecipeListQuery = z.infer<typeof RecipeListQuerySchema>;
