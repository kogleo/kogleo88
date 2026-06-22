-- Run this in Supabase SQL Editor

-- Users table (linked to Supabase auth.users by email)
CREATE TABLE IF NOT EXISTS public.users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT UNIQUE NOT NULL,
  name TEXT,
  is_admin BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Invite codes table (optional, for controlled registration)
CREATE TABLE IF NOT EXISTS public.invite_codes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT UNIQUE NOT NULL,
  role TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin')),
  used_by UUID REFERENCES public.users(id),
  used_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Matches
CREATE TABLE IF NOT EXISTS public.matches (
  match_id INTEGER PRIMARY KEY,
  home TEXT NOT NULL,
  away TEXT NOT NULL,
  date TEXT NOT NULL,
  time TEXT NOT NULL,
  odds JSONB NOT NULL,
  result JSONB
);

-- Bets
CREATE TABLE IF NOT EXISTS public.bets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
  match_id INTEGER REFERENCES public.matches(match_id),
  bet_type TEXT NOT NULL CHECK (bet_type IN ('1x2', 'hdp', 'ou')),
  selection JSONB NOT NULL,
  stake NUMERIC NOT NULL CHECK (stake > 0),
  odds_at_bet NUMERIC NOT NULL,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'won', 'lost')),
  payout NUMERIC,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Leaderboard function
CREATE OR REPLACE FUNCTION public.get_leaderboard()
RETURNS TABLE (
  user_id UUID,
  name TEXT,
  email TEXT,
  total_payout NUMERIC,
  bets_count BIGINT
) LANGUAGE SQL AS $$
  SELECT
    u.id,
    u.name,
    u.email,
    COALESCE(SUM(b.payout), 0) as total_payout,
    COUNT(b.id) as bets_count
  FROM public.users u
  LEFT JOIN public.bets b ON u.id = b.user_id AND b.status != 'pending'
  GROUP BY u.id, u.name, u.email
  ORDER BY total_payout DESC;
$$;

-- Enable RLS
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.matches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invite_codes ENABLE ROW LEVEL SECURITY;

-- Drop existing policies first (idempotent)
DROP POLICY IF EXISTS "Users can read own data" ON public.users;
DROP POLICY IF EXISTS "Anyone can read matches" ON public.matches;
DROP POLICY IF EXISTS "Users can read own bets" ON public.bets;
DROP POLICY IF EXISTS "Users can insert own bets" ON public.bets;
DROP POLICY IF EXISTS "Admins can manage invite codes" ON public.invite_codes;

-- Allow read access to authenticated users
CREATE POLICY "Users can read own data" ON public.users FOR SELECT USING (true);
CREATE POLICY "Anyone can read matches" ON public.matches FOR SELECT USING (true);
CREATE POLICY "Users can read own bets" ON public.bets FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own bets" ON public.bets FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Admins can manage invite codes" ON public.invite_codes FOR ALL USING (auth.uid() IN (SELECT id FROM public.users WHERE is_admin = true));
