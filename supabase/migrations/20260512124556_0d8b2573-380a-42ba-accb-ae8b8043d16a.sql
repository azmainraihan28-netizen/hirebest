
-- Storage UPDATE policy for resumes bucket
CREATE POLICY "Users can update own resumes"
ON storage.objects
FOR UPDATE
USING (bucket_id = 'resumes' AND (auth.uid())::text = (storage.foldername(name))[1])
WITH CHECK (bucket_id = 'resumes' AND (auth.uid())::text = (storage.foldername(name))[1]);

-- Lock down SECURITY DEFINER functions: revoke from anon
REVOKE EXECUTE ON FUNCTION public.redeem_access_code(text) FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.get_screenings_used(uuid) FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.get_effective_screening_limit(uuid) FROM anon, public;

GRANT EXECUTE ON FUNCTION public.redeem_access_code(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_screenings_used(uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.get_effective_screening_limit(uuid) TO authenticated, service_role;
