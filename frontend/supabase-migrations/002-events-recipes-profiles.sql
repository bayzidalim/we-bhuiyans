-- =============================================================================
-- We Bhuiyans - Events, Recipes, Member Profiles Extension
-- =============================================================================
-- Purpose:
--   Add support for:
--   - Interactive Timeline & Family Calendar (events table)
--   - Family Recipe Collection (recipes table)
--   - Rich Ancestor Profiles (member extensions: biography, photo, places, occupation)
--   - Document Archive for members (member_documents table)
--   - Family Achievements & Milestones (achievements table)
--
-- Privacy:
--   - `privacy` enum: 'public' (everyone), 'family' (auth required), 'admin' (admin only)
--   - Public visitors see only 'public' items.
--   - Server-side routes with service-role key handle admin writes.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. Enum Types
-- -----------------------------------------------------------------------------

DO $$ BEGIN
    CREATE TYPE event_type AS ENUM (
        'birth',
        'death',
        'marriage',
        'migration',
        'education',
        'career',
        'achievement',
        'custom'
    );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
    CREATE TYPE date_precision AS ENUM (
        'exact',      -- full date e.g. 1952-03-15
        'month',      -- year + month e.g. 1952-03
        'year',       -- year only e.g. 1952
        'decade',     -- decade e.g. 1950s
        'approximate' -- circa e.g. circa 1952
    );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
    CREATE TYPE document_type AS ENUM (
        'birth_certificate',
        'marriage_certificate',
        'death_certificate',
        'immigration',
        'military',
        'letter',
        'photograph',
        'other'
    );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
    CREATE TYPE achievement_category AS ENUM (
        'education',
        'career',
        'community',
        'sports',
        'arts',
        'science',
        'other'
    );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
    CREATE TYPE privacy_level AS ENUM (
        'public',  -- everyone
        'family',  -- requires authentication
        'admin'    -- admin only
    );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- -----------------------------------------------------------------------------
-- 2. Extend family_members table
-- -----------------------------------------------------------------------------
-- Add new columns for rich profiles. All nullable to preserve backward compat.

ALTER TABLE family_members
    ADD COLUMN IF NOT EXISTS biography TEXT,
    ADD COLUMN IF NOT EXISTS photo_public_id TEXT,
    ADD COLUMN IF NOT EXISTS photo_secure_url TEXT,
    ADD COLUMN IF NOT EXISTS place_of_birth TEXT,
    ADD COLUMN IF NOT EXISTS place_of_death TEXT,
    ADD COLUMN IF NOT EXISTS latitude DOUBLE PRECISION,
    ADD COLUMN IF NOT EXISTS longitude DOUBLE PRECISION,
    ADD COLUMN IF NOT EXISTS occupation VARCHAR(100),
    ADD COLUMN IF NOT EXISTS privacy privacy_level NOT NULL DEFAULT 'public';

COMMENT ON COLUMN family_members.biography IS 'Markdown biography for rich profile pages';
COMMENT ON COLUMN family_members.photo_public_id IS 'Cloudinary public_id for member photo';
COMMENT ON COLUMN family_members.photo_secure_url IS 'Cloudinary secure_url for member photo';
COMMENT ON COLUMN family_members.place_of_birth IS 'Free-form text e.g. Dhaka, Bangladesh';
COMMENT ON COLUMN family_members.place_of_death IS 'Free-form text';
COMMENT ON COLUMN family_members.latitude IS 'Primary location lat (birthplace if available)';
COMMENT ON COLUMN family_members.longitude IS 'Primary location lng';
COMMENT ON COLUMN family_members.occupation IS 'Job title or profession';
COMMENT ON COLUMN family_members.privacy IS 'Visibility for the profile data';

-- -----------------------------------------------------------------------------
-- 3. Events table (Timeline + Calendar)
-- -----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS events (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    member_id       UUID REFERENCES family_members(id) ON DELETE CASCADE,
    title           VARCHAR(200) NOT NULL,
    description     TEXT,
    event_date      DATE NOT NULL,
    date_precision  date_precision NOT NULL DEFAULT 'exact',
    event_type      event_type NOT NULL DEFAULT 'custom',
    location        TEXT,
    latitude        DOUBLE PRECISION,
    longitude       DOUBLE PRECISION,
    related_event_id UUID,  -- for linking e.g. marriage -> spouse
    privacy         privacy_level NOT NULL DEFAULT 'public',
    created_by      UUID,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_events_member_id ON events(member_id);
CREATE INDEX IF NOT EXISTS idx_events_event_date ON events(event_date);
CREATE INDEX IF NOT EXISTS idx_events_event_type ON events(event_type);
CREATE INDEX IF NOT EXISTS idx_events_privacy ON events(privacy);

COMMENT ON TABLE events IS 'Family timeline events: births, deaths, marriages, migrations, achievements, custom';
COMMENT ON COLUMN events.date_precision IS 'How precise the event_date is: exact, month, year, decade, approximate';
COMMENT ON COLUMN events.related_event_id IS 'Link to related event (e.g. marriage connects husband and wife)';

-- -----------------------------------------------------------------------------
-- 4. Recipes table
-- -----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS recipes (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title               VARCHAR(200) NOT NULL,
    description         TEXT,
    ingredients         JSONB NOT NULL DEFAULT '[]'::jsonb,
    instructions        TEXT NOT NULL,
    photo_public_id     TEXT,
    photo_secure_url    TEXT,
    origin_member_id    UUID REFERENCES family_members(id) ON DELETE SET NULL,
    cuisine_type        VARCHAR(100),
    prep_time_minutes   INTEGER,
    cook_time_minutes   INTEGER,
    servings            INTEGER,
    tags                TEXT[] DEFAULT '{}',
    privacy             privacy_level NOT NULL DEFAULT 'public',
    created_by          UUID,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_recipes_origin_member ON recipes(origin_member_id);
CREATE INDEX IF NOT EXISTS idx_recipes_cuisine ON recipes(cuisine_type);
CREATE INDEX IF NOT EXISTS idx_recipes_tags ON recipes USING GIN(tags);
CREATE INDEX IF NOT EXISTS idx_recipes_privacy ON recipes(privacy);

COMMENT ON TABLE recipes IS 'Family recipe collection, optionally attributed to an ancestor';
COMMENT ON COLUMN recipes.ingredients IS 'JSONB array of {name, quantity, unit} objects';
COMMENT ON COLUMN recipes.tags IS 'Free-form tags for filtering (e.g. biryani, dessert, vegetarian)';

-- -----------------------------------------------------------------------------
-- 5. Member Documents table
-- -----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS member_documents (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    member_id       UUID NOT NULL REFERENCES family_members(id) ON DELETE CASCADE,
    title           VARCHAR(200) NOT NULL,
    document_type   document_type NOT NULL DEFAULT 'other',
    file_public_id  TEXT NOT NULL,
    file_secure_url TEXT NOT NULL,
    description     TEXT,
    document_date   DATE,
    privacy         privacy_level NOT NULL DEFAULT 'public',
    created_by      UUID,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_member_documents_member ON member_documents(member_id);
CREATE INDEX IF NOT EXISTS idx_member_documents_type ON member_documents(document_type);
CREATE INDEX IF NOT EXISTS idx_member_documents_privacy ON member_documents(privacy);

COMMENT ON TABLE member_documents IS 'Important documents attached to family members: certificates, letters, etc.';

-- -----------------------------------------------------------------------------
-- 6. Achievements table
-- -----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS achievements (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    member_id       UUID NOT NULL REFERENCES family_members(id) ON DELETE CASCADE,
    title           VARCHAR(200) NOT NULL,
    category        achievement_category NOT NULL DEFAULT 'other',
    description     TEXT,
    achievement_date DATE,
    privacy         privacy_level NOT NULL DEFAULT 'public',
    created_by      UUID,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_achievements_member ON achievements(member_id);
CREATE INDEX IF NOT EXISTS idx_achievements_category ON achievements(category);
CREATE INDEX IF NOT EXISTS idx_achievements_privacy ON achievements(privacy);

COMMENT ON TABLE achievements IS 'Family achievements and milestones for each member';

-- -----------------------------------------------------------------------------
-- 7. updated_at triggers
-- -----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DO $$
DECLARE t TEXT;
BEGIN
    FOR t IN SELECT unnest(ARRAY['events', 'recipes', 'member_documents', 'achievements']) LOOP
        EXECUTE format('DROP TRIGGER IF EXISTS trg_%I_set_updated_at ON %I;', t, t);
        EXECUTE format('CREATE TRIGGER trg_%I_set_updated_at BEFORE UPDATE ON %I FOR EACH ROW EXECUTE FUNCTION set_updated_at();', t, t);
    END LOOP;
END $$;

-- =============================================================================
-- END OF MIGRATION
-- =============================================================================
