CREATE TABLE public.meal_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  child_id uuid NOT NULL REFERENCES public.children(id) ON DELETE CASCADE,
  local_day date NOT NULL,
  daily_slot integer NOT NULL CHECK (daily_slot BETWEEN 1 AND 4),
  started_at timestamptz NOT NULL DEFAULT now(),
  completed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (child_id, local_day, daily_slot)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.meal_sessions TO authenticated;
REVOKE ALL ON public.meal_sessions FROM PUBLIC, anon;
ALTER TABLE public.meal_sessions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Parents manage their children's meals"
  ON public.meal_sessions FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.children c
    WHERE c.id = meal_sessions.child_id AND c.parent_id = (SELECT auth.uid())))
  WITH CHECK (EXISTS (SELECT 1 FROM public.children c
    WHERE c.id = meal_sessions.child_id AND c.parent_id = (SELECT auth.uid())));
CREATE INDEX meal_sessions_child_id_idx ON public.meal_sessions(child_id);
CREATE TRIGGER meal_sessions_updated_at BEFORE UPDATE ON public.meal_sessions
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();