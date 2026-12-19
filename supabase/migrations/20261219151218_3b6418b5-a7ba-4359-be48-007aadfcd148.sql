-- No public access: people who are not signed in get no privileges at all on the family tables.
REVOKE ALL ON public.profiles, public.children, public.progress, public.family_settings FROM anon, PUBLIC;

-- Signed-in parents keep only what the policies cover.
REVOKE ALL ON public.profiles, public.children, public.progress, public.family_settings FROM authenticated;
GRANT SELECT, INSERT, UPDATE ON public.profiles TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.children TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.progress TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.family_settings TO authenticated;