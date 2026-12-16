-- ============================================================================
-- 004 — Indexable month/day for "On This Day" lookups
--
-- The dashboard's "On This Day" section needs events whose month-day matches
-- today's, in ANY year. Previously the app fetched every public event and
-- filtered in JavaScript, which does not scale and forces a full table scan.
--
-- Generated columns keep writes free of extra application logic and let
-- PostgREST filter/index on them directly:
--     GET /rest/v1/events?event_month=eq.12&event_day=eq.16&privacy=eq.public
--
-- Both expressions are IMMUTABLE (extract on a date), which is required for
-- STORED generated columns.
-- ============================================================================

ALTER TABLE public.events
    ADD COLUMN IF NOT EXISTS event_month smallint
        GENERATED ALWAYS AS ((EXTRACT(MONTH FROM event_date))::smallint) STORED,
    ADD COLUMN IF NOT EXISTS event_day smallint
        GENERATED ALWAYS AS ((EXTRACT(DAY FROM event_date))::smallint) STORED;

-- Covers the dashboard query: month/day equality + newest-first ordering.
CREATE INDEX IF NOT EXISTS idx_events_public_month_day
    ON public.events (event_month, event_day, event_date DESC)
    WHERE privacy = 'public';

-- Supports "recent events" (ORDER BY created_at DESC on public rows).
CREATE INDEX IF NOT EXISTS idx_events_public_created_at
    ON public.events (created_at DESC)
    WHERE privacy = 'public';

-- Supports the dashboard's published-stories count + recent list.
CREATE INDEX IF NOT EXISTS idx_stories_published_created_at
    ON public.stories (created_at DESC)
    WHERE published = true;

-- Supports the dashboard's recent-photos list.
CREATE INDEX IF NOT EXISTS idx_photos_created_at
    ON public.photos (created_at DESC);

COMMENT ON COLUMN public.events.event_month IS 'Generated month (1-12) of event_date for On-This-Day queries';
COMMENT ON COLUMN public.events.event_day IS 'Generated day-of-month (1-31) of event_date for On-This-Day queries';
