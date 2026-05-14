
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE TABLE public.checkout_requests (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID,
  plan TEXT NOT NULL,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL,
  company TEXT,
  phone TEXT,
  notes TEXT,
  status TEXT NOT NULL DEFAULT 'pending',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.checkout_requests ENABLE ROW LEVEL SECURITY;

CREATE POLICY "anyone can submit checkout request"
ON public.checkout_requests FOR INSERT
WITH CHECK (true);

CREATE POLICY "admins view checkout requests"
ON public.checkout_requests FOR SELECT
USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "users view own checkout requests"
ON public.checkout_requests FOR SELECT
USING (auth.uid() IS NOT NULL AND auth.uid() = user_id);

CREATE POLICY "admins update checkout requests"
ON public.checkout_requests FOR UPDATE
USING (has_role(auth.uid(), 'admin'::app_role))
WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "admins delete checkout requests"
ON public.checkout_requests FOR DELETE
USING (has_role(auth.uid(), 'admin'::app_role));

CREATE TRIGGER trg_checkout_requests_updated_at
BEFORE UPDATE ON public.checkout_requests
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
