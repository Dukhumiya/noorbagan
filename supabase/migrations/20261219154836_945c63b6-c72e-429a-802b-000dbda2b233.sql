CREATE FUNCTION public.preserve_meal_completion()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  NEW.started_at := OLD.started_at;
  NEW.completed_at := COALESCE(OLD.completed_at, NEW.completed_at);
  RETURN NEW;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.preserve_meal_completion()
  FROM PUBLIC, anon, authenticated, service_role;
CREATE TRIGGER preserve_meal_completion
  BEFORE UPDATE ON public.meal_sessions
  FOR EACH ROW EXECUTE FUNCTION public.preserve_meal_completion();