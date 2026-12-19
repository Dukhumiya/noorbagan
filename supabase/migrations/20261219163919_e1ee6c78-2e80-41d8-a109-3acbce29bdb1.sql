CREATE TABLE public.child_daily_usage (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  child_id uuid NOT NULL REFERENCES public.children(id) ON DELETE CASCADE,
  local_day date NOT NULL,
  device_id uuid NOT NULL,
  active_seconds integer NOT NULL DEFAULT 0 CHECK (active_seconds >= 0),
  extension_minutes integer NOT NULL DEFAULT 0 CHECK (extension_minutes >= 0 AND extension_minutes % 10 = 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (child_id, local_day, device_id)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.child_daily_usage TO authenticated;
REVOKE ALL ON public.child_daily_usage FROM PUBLIC, anon;
ALTER TABLE public.child_daily_usage ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Parents manage their children's daily usage"
ON public.child_daily_usage FOR ALL TO authenticated
USING (EXISTS (SELECT 1 FROM public.children c WHERE c.id = child_id AND c.parent_id = (SELECT auth.uid())))
WITH CHECK (EXISTS (SELECT 1 FROM public.children c WHERE c.id = child_id AND c.parent_id = (SELECT auth.uid())));
CREATE INDEX child_daily_usage_day_idx ON public.child_daily_usage(local_day);
CREATE FUNCTION public.preserve_daily_usage() RETURNS trigger
LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF TG_OP = 'UPDATE' THEN
    NEW.child_id := OLD.child_id;
    NEW.local_day := OLD.local_day;
    NEW.device_id := OLD.device_id;
    NEW.active_seconds := greatest(OLD.active_seconds, NEW.active_seconds);
    NEW.extension_minutes := greatest(OLD.extension_minutes, NEW.extension_minutes);
  END IF;
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.preserve_daily_usage() FROM PUBLIC, anon, authenticated, service_role;
CREATE TRIGGER preserve_daily_usage BEFORE INSERT OR UPDATE ON public.child_daily_usage FOR EACH ROW EXECUTE FUNCTION public.preserve_daily_usage();