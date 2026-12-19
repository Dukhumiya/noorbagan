-- Noor Bagan: parent accounts, child profiles, progress and family settings.

-- 1. profiles -------------------------------------------------------------
CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name text CHECK (display_name IS NULL OR char_length(display_name) <= 60),
  created_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Parents read their own profile" ON public.profiles
  FOR SELECT TO authenticated USING (id = (SELECT auth.uid()));
CREATE POLICY "Parents create their own profile" ON public.profiles
  FOR INSERT TO authenticated WITH CHECK (id = (SELECT auth.uid()));
CREATE POLICY "Parents update their own profile" ON public.profiles
  FOR UPDATE TO authenticated USING (id = (SELECT auth.uid())) WITH CHECK (id = (SELECT auth.uid()));

-- 2. children -------------------------------------------------------------
CREATE TABLE public.children (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  parent_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  nickname text NOT NULL CHECK (char_length(nickname) BETWEEN 1 AND 20),
  age_band text NOT NULL CHECK (age_band IN ('1-3', '4-5', '6-8', '9-12')),
  color text NOT NULL CHECK (char_length(color) BETWEEN 1 AND 20),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX children_parent_id_idx ON public.children (parent_id);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.children TO authenticated;
GRANT ALL ON public.children TO service_role;

ALTER TABLE public.children ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Parents read their own children" ON public.children
  FOR SELECT TO authenticated USING (parent_id = (SELECT auth.uid()));
CREATE POLICY "Parents add their own children" ON public.children
  FOR INSERT TO authenticated WITH CHECK (parent_id = (SELECT auth.uid()));
CREATE POLICY "Parents update their own children" ON public.children
  FOR UPDATE TO authenticated USING (parent_id = (SELECT auth.uid())) WITH CHECK (parent_id = (SELECT auth.uid()));
CREATE POLICY "Parents delete their own children" ON public.children
  FOR DELETE TO authenticated USING (parent_id = (SELECT auth.uid()));

-- At most 5 children per parent.
CREATE OR REPLACE FUNCTION public.enforce_children_limit()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF (SELECT count(*) FROM public.children WHERE parent_id = NEW.parent_id) >= 5 THEN
    RAISE EXCEPTION 'children_limit_reached' USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER children_limit
  BEFORE INSERT ON public.children
  FOR EACH ROW EXECUTE FUNCTION public.enforce_children_limit();

-- 3. progress -------------------------------------------------------------
CREATE TABLE public.progress (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  child_id uuid NOT NULL REFERENCES public.children(id) ON DELETE CASCADE,
  lesson_id text NOT NULL CHECK (char_length(lesson_id) BETWEEN 1 AND 100),
  completed_at timestamptz NOT NULL DEFAULT now(),
  stars int NOT NULL CHECK (stars BETWEEN 1 AND 3),
  mission_confirmed boolean NOT NULL DEFAULT false,
  UNIQUE (child_id, lesson_id)
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.progress TO authenticated;
GRANT ALL ON public.progress TO service_role;

ALTER TABLE public.progress ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Parents read their children's progress" ON public.progress
  FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.children c WHERE c.id = child_id AND c.parent_id = (SELECT auth.uid())));
CREATE POLICY "Parents add their children's progress" ON public.progress
  FOR INSERT TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM public.children c WHERE c.id = child_id AND c.parent_id = (SELECT auth.uid())));
CREATE POLICY "Parents update their children's progress" ON public.progress
  FOR UPDATE TO authenticated
  USING (EXISTS (SELECT 1 FROM public.children c WHERE c.id = child_id AND c.parent_id = (SELECT auth.uid())))
  WITH CHECK (EXISTS (SELECT 1 FROM public.children c WHERE c.id = child_id AND c.parent_id = (SELECT auth.uid())));
CREATE POLICY "Parents delete their children's progress" ON public.progress
  FOR DELETE TO authenticated
  USING (EXISTS (SELECT 1 FROM public.children c WHERE c.id = child_id AND c.parent_id = (SELECT auth.uid())));

-- 4. family_settings ------------------------------------------------------
CREATE TABLE public.family_settings (
  parent_id uuid PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  daily_limit_minutes int NOT NULL DEFAULT 20,
  meal_mode_stage int NOT NULL DEFAULT 1,
  salah_pause boolean NOT NULL DEFAULT true,
  district text NOT NULL DEFAULT 'Dhaka',
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE ON public.family_settings TO authenticated;
GRANT ALL ON public.family_settings TO service_role;

ALTER TABLE public.family_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Parents read their own settings" ON public.family_settings
  FOR SELECT TO authenticated USING (parent_id = (SELECT auth.uid()));
CREATE POLICY "Parents create their own settings" ON public.family_settings
  FOR INSERT TO authenticated WITH CHECK (parent_id = (SELECT auth.uid()));
CREATE POLICY "Parents update their own settings" ON public.family_settings
  FOR UPDATE TO authenticated USING (parent_id = (SELECT auth.uid())) WITH CHECK (parent_id = (SELECT auth.uid()));

CREATE OR REPLACE FUNCTION public.touch_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER family_settings_touch_updated_at
  BEFORE UPDATE ON public.family_settings
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

-- 5. A new parent account gets its profile and default settings ------------
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, display_name)
  VALUES (NEW.id, NULLIF(left(btrim(COALESCE(NEW.raw_user_meta_data ->> 'display_name', '')), 60), ''))
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.family_settings (parent_id)
  VALUES (NEW.id)
  ON CONFLICT (parent_id) DO NOTHING;

  RETURN NEW;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Accounts that already exist get the same rows.
INSERT INTO public.profiles (id)
SELECT id FROM auth.users
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.family_settings (parent_id)
SELECT id FROM public.profiles
ON CONFLICT (parent_id) DO NOTHING;