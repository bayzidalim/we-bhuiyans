/**
 * Event Schema Validation
 *
 * Validates data for the `events` table used by the Interactive Timeline
 * and Family Calendar features.
 */

import { z } from 'zod';

// -----------------------------------------------------------------------------
// Enums
// -----------------------------------------------------------------------------

export const EventTypeEnum = z.enum([
    'birth',
    'death',
    'marriage',
    'migration',
    'education',
    'career',
    'achievement',
    'custom',
]);
export type EventType = z.infer<typeof EventTypeEnum>;

export const DatePrecisionEnum = z.enum([
    'exact',      // full date 1952-03-15
    'month',      // year + month 1952-03
    'year',       // year only 1952
    'decade',     // 1950s
    'approximate', // circa 1952
]);
export type DatePrecision = z.infer<typeof DatePrecisionEnum>;

export const PrivacyLevelEnum = z.enum(['public', 'family', 'admin']);
export type PrivacyLevel = z.infer<typeof PrivacyLevelEnum>;

// -----------------------------------------------------------------------------
// Ingredient sub-schema (for recipes)
// -----------------------------------------------------------------------------

export const IngredientSchema = z.object({
    name: z.string().min(1, 'Ingredient name is required').max(100),
    quantity: z.string().max(50).optional(), // free-form "2 cups" / "to taste"
    unit: z.string().max(30).optional(),
    notes: z.string().max(200).optional(),
});
export type Ingredient = z.infer<typeof IngredientSchema>;

// -----------------------------------------------------------------------------
// Event schemas
// -----------------------------------------------------------------------------

/**
 * Schema for an event as returned by the API.
 * `event_date` is a string (ISO date) for JSON safety.
 */
export const EventSchema = z.object({
    id: z.string().uuid(),
    member_id: z.string().uuid().nullable().optional(),
    title: z.string().min(1).max(200),
    description: z.string().max(2000).nullable().optional(),
    event_date: z.string(), // ISO date string
    date_precision: DatePrecisionEnum,
    event_type: EventTypeEnum,
    location: z.string().max(200).nullable().optional(),
    latitude: z.number().nullable().optional(),
    longitude: z.number().nullable().optional(),
    related_event_id: z.string().uuid().nullable().optional(),
    privacy: PrivacyLevelEnum,
    created_at: z.string(),
    updated_at: z.string(),
});
export type Event = z.infer<typeof EventSchema>;

/**
 * Schema for creating a new event (admin form input).
 * Excludes server-generated fields (id, created_at, updated_at).
 */
export const EventCreateSchema = z.object({
    member_id: z.string().uuid().nullable().optional(),
    title: z.string().min(1, 'Title is required').max(200),
    description: z.string().max(2000).optional(),
    event_date: z.string().min(1, 'Event date is required'),
    date_precision: DatePrecisionEnum.default('exact'),
    event_type: EventTypeEnum.default('custom'),
    location: z.string().max(200).optional(),
    latitude: z.number().optional(),
    longitude: z.number().optional(),
    related_event_id: z.string().uuid().optional(),
    privacy: PrivacyLevelEnum.default('public'),
});
export type EventCreateInput = z.infer<typeof EventCreateSchema>;

/**
 * Schema for updating an existing event.
 * All fields optional except id.
 */
export const EventUpdateSchema = EventCreateSchema.partial();
export type EventUpdateInput = z.infer<typeof EventUpdateSchema>;

/**
 * Query parameters for listing events.
 */
export const EventListQuerySchema = z.object({
    member_id: z.string().uuid().optional(),
    event_type: EventTypeEnum.optional(),
    year: z.coerce.number().int().min(1).max(9999).optional(),
    start_date: z.string().optional(),
    end_date: z.string().optional(),
    limit: z.coerce.number().int().min(1).max(500).default(100),
    offset: z.coerce.number().int().min(0).default(0),
});
export type EventListQuery = z.infer<typeof EventListQuerySchema>;
