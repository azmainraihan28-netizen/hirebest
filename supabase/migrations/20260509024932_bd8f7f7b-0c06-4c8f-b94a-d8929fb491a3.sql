
-- Update new-user trigger to grant free tier with 50 screening allowance
CREATE OR REPLACE FUNCTION public.handle_new_user_subscription()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  INSERT INTO public.subscriptions (user_id, is_active, plan, activated_at)
  VALUES (NEW.id, true, 'free', now())
  ON CONFLICT (user_id) DO NOTHING;
  RETURN NEW;
END;
$function$;

-- Backfill existing users that were locked out with default free tier
UPDATE public.subscriptions
   SET is_active = true,
       plan = 'free',
       activated_at = COALESCE(activated_at, now())
 WHERE is_active = false
   AND plan IS NULL;

-- Helper: count CV screenings used by a user (candidates analyzed)
CREATE OR REPLACE FUNCTION public.get_screenings_used(_user_id uuid)
RETURNS integer
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT COALESCE(COUNT(*), 0)::int
  FROM public.candidates
  WHERE user_id = _user_id;
$$;
