import { NextResponse } from "next/server"
import { supabaseAdmin } from "@/lib/supabase"
import matchesData from "@/data/matches.json"

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY!
const MANAGEMENT_TOKEN = process.env.SUPABASE_MANAGEMENT_TOKEN

const PROJECT_REF = SUPABASE_URL.match(/https:\/\/(.+)\.supabase\.co/)?.[1]

const SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS public.users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT UNIQUE NOT NULL,
  name TEXT,
  is_admin BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.invite_codes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT UNIQUE NOT NULL,
  role TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin')),
  used_by UUID REFERENCES public.users(id),
  used_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.matches (
  match_id INTEGER PRIMARY KEY,
  home TEXT NOT NULL,
  away TEXT NOT NULL,
  date TEXT NOT NULL,
  time TEXT NOT NULL,
  odds JSONB NOT NULL,
  result JSONB
);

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

ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.matches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invite_codes ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can read own data" ON public.users;
DROP POLICY IF EXISTS "Anyone can read matches" ON public.matches;
DROP POLICY IF EXISTS "Users can read own bets" ON public.bets;
DROP POLICY IF EXISTS "Users can insert own bets" ON public.bets;
DROP POLICY IF EXISTS "Admins can manage invite codes" ON public.invite_codes;

CREATE POLICY "Users can read own data" ON public.users FOR SELECT USING (true);
CREATE POLICY "Anyone can read matches" ON public.matches FOR SELECT USING (true);
CREATE POLICY "Users can read own bets" ON public.bets FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own bets" ON public.bets FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Admins can manage invite codes" ON public.invite_codes FOR ALL USING (auth.uid() IN (SELECT id FROM public.users WHERE is_admin = true));
`

async function runSql(query: string) {
  if (!MANAGEMENT_TOKEN) {
    throw new Error(
      "SUPABASE_MANAGEMENT_TOKEN not set. " +
        "Go to https://supabase.com/dashboard/account/tokens to create a token, " +
        "then add it to your .env.local as SUPABASE_MANAGEMENT_TOKEN. " +
        "Alternatively, paste the schema from src/lib/schema.sql into the Supabase SQL Editor."
    )
  }
  const res = await fetch(`https://api.supabase.com/v1/projects/${PROJECT_REF}/database/query`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${MANAGEMENT_TOKEN}`,
    },
    body: JSON.stringify({ query }),
  })
  if (!res.ok) {
    const text = await res.text()
    throw new Error(`SQL error (${res.status}): ${text}`)
  }
  return res.json()
}

export async function POST() {
  try {
    // 1. Create all tables
    await runSql(SCHEMA_SQL)

    // 2. Seed admin user if not exists
    const { data: existing } = await supabaseAdmin
      .from("users")
      .select("id")
      .eq("email", "hellresiak@gmail.com")
      .maybeSingle()

    let authUserId: string | undefined = existing?.id

    if (!authUserId) {
      const { data: authList } = await supabaseAdmin.auth.admin.listUsers()
      const existingAuth = authList?.users.find((u) => u.email === "hellresiak@gmail.com")
      if (existingAuth) {
        authUserId = existingAuth.id
      }
    }

    if (!authUserId) {
      const { data: authData, error: authError } = await supabaseAdmin.auth.admin.createUser({
        email: "hellresiak@gmail.com",
        password: "kogleo",
        email_confirm: true,
        user_metadata: { name: "Kogleo" },
      })
      if (authError) {
        return NextResponse.json({ error: authError.message }, { status: 400 })
      }
      authUserId = authData.user.id
    }

    if (authUserId) {
      await supabaseAdmin.from("users").upsert(
        { id: authUserId, email: "hellresiak@gmail.com", name: "Kogleo", is_admin: true },
        { onConflict: "id" }
      )
    }

    // 3. Import matches
    const matches = (matchesData as any).matches
    for (const match of matches) {
      await supabaseAdmin.from("matches").upsert(
        {
          match_id: match.match_id,
          home: match.home,
          away: match.away,
          date: match.date,
          time: match.time,
          odds: match.odds,
        },
        { onConflict: "match_id" }
      )
    }

    return NextResponse.json({
      success: true,
      tables_created: true,
      admin_seeded: !existing,
      matches_imported: matches.length,
    })
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}
