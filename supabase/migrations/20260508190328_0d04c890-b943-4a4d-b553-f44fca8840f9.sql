CREATE TABLE public.access_codes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE,
  plan text NOT NULL DEFAULT 'beta',
  duration_days integer NOT NULL DEFAULT 30,
  is_used boolean NOT NULL DEFAULT false,
  used_by uuid,
  used_at timestamptz,
  expires_at timestamptz,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.access_codes ENABLE ROW LEVEL SECURITY;

-- Only admins can view/manage codes; regular users CANNOT read codes directly.
CREATE POLICY "admins manage access codes"
ON public.access_codes FOR ALL
USING (public.has_role(auth.uid(), 'admin'))
WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- Redemption RPC: validates code, marks it used, activates subscription
CREATE OR REPLACE FUNCTION public.redeem_access_code(_code text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user uuid := auth.uid();
  v_row public.access_codes%ROWTYPE;
  v_expires timestamptz;
BEGIN
  IF v_user IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'error', 'not_authenticated');
  END IF;

  IF _code IS NULL OR length(btrim(_code)) = 0 OR length(_code) > 64 THEN
    RETURN jsonb_build_object('ok', false, 'error', 'invalid_code');
  END IF;

  SELECT * INTO v_row FROM public.access_codes
   WHERE code = btrim(_code)
   FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'error', 'not_found');
  END IF;

  IF v_row.is_used THEN
    RETURN jsonb_build_object('ok', false, 'error', 'already_used');
  END IF;

  IF v_row.expires_at IS NOT NULL AND v_row.expires_at < now() THEN
    RETURN jsonb_build_object('ok', false, 'error', 'expired');
  END IF;

  v_expires := now() + make_interval(days => v_row.duration_days);

  UPDATE public.access_codes
     SET is_used = true, used_by = v_user, used_at = now()
   WHERE id = v_row.id;

  INSERT INTO public.subscriptions (user_id, is_active, plan, activated_at, expires_at)
  VALUES (v_user, true, v_row.plan, now(), v_expires)
  ON CONFLICT (user_id) DO UPDATE
    SET is_active = true,
        plan = EXCLUDED.plan,
        activated_at = now(),
        expires_at = EXCLUDED.expires_at;

  RETURN jsonb_build_object('ok', true, 'plan', v_row.plan, 'expires_at', v_expires);
END;
$$;

REVOKE EXECUTE ON FUNCTION public.redeem_access_code(text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.redeem_access_code(text) TO authenticated;