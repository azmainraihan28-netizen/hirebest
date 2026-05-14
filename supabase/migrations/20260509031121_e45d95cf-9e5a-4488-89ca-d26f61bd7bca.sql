
-- Per-user screening limit on subscriptions
ALTER TABLE public.subscriptions
  ADD COLUMN IF NOT EXISTS screening_limit integer;

-- Global app settings (key/value)
CREATE TABLE IF NOT EXISTS public.app_settings (
  key text PRIMARY KEY,
  value jsonb NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.app_settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "anyone reads app settings" ON public.app_settings;
CREATE POLICY "anyone reads app settings"
  ON public.app_settings FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "admins manage app settings" ON public.app_settings;
CREATE POLICY "admins manage app settings"
  ON public.app_settings FOR ALL
  USING (has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

-- Seed default free limit
INSERT INTO public.app_settings (key, value)
VALUES ('default_free_screening_limit', '50'::jsonb)
ON CONFLICT (key) DO NOTHING;

-- Helper to resolve effective limit for a user
CREATE OR REPLACE FUNCTION public.get_effective_screening_limit(_user_id uuid)
RETURNS integer
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(
    (SELECT screening_limit FROM public.subscriptions WHERE user_id = _user_id),
    NULLIF((SELECT (value)::text::int FROM public.app_settings WHERE key = 'default_free_screening_limit'), 0),
    50
  )
$$;
