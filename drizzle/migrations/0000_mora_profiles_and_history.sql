CREATE TABLE public.profiles (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name text NOT NULL DEFAULT 'Mora User',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can read their own Mora profile" ON public.profiles FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can create their own Mora profile" ON public.profiles FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their own Mora profile" ON public.profiles FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE TABLE public.voice_conversations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(user_id) ON DELETE CASCADE,
  title text NOT NULL DEFAULT 'Mora conversation',
  transcript jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT voice_conversations_transcript_is_array CHECK (jsonb_typeof(transcript) = 'array')
);
GRANT SELECT, INSERT ON public.voice_conversations TO authenticated;
GRANT ALL ON public.voice_conversations TO service_role;
ALTER TABLE public.voice_conversations ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can read their own Mora history" ON public.voice_conversations FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can save their own Mora history" ON public.voice_conversations FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE INDEX voice_conversations_user_created_idx ON public.voice_conversations (user_id, created_at DESC);

CREATE TABLE public.voice_connection_tickets (
  ticket uuid PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES public.profiles(user_id) ON DELETE CASCADE,
  expires_at timestamptz NOT NULL
);
GRANT ALL ON public.voice_connection_tickets TO service_role;
ALTER TABLE public.voice_connection_tickets ENABLE ROW LEVEL SECURITY;
CREATE INDEX voice_connection_tickets_expiry_idx ON public.voice_connection_tickets (expires_at);

CREATE OR REPLACE FUNCTION public.create_mora_profile_for_auth_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (user_id, display_name)
  VALUES (
    NEW.id,
    coalesce(
      nullif(btrim(NEW.raw_user_meta_data ->> 'display_name'), ''),
      nullif(split_part(coalesce(NEW.email, ''), '@', 1), ''),
      'Mora User'
    )
  )
  ON CONFLICT (user_id) DO NOTHING;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.create_mora_profile_for_auth_user() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER create_mora_profile_after_signup
AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.create_mora_profile_for_auth_user();