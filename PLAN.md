# WC Group Betting — Implementation Plan

> A social betting website for friends to bet on 2026 World Cup group stage matches.
> Each user gets **1000 points per match** to stake across 1x2, handicap, and over/under markets.

---

## Stack

| Layer | Choice | Why |
|---|---|---|
| **Framework** | Next.js 15 (App Router) | RSC + SSR, deploys to Vercel free |
| **Styling** | Tailwind v4 + shadcn/ui | Modern, accessible, own the code |
| **Auth** | NextAuth v5 + Resend | Magic link (no passwords), invite code gate |
| **Database** | Supabase (Postgres free tier) | 500MB — plenty for 20 users |
| **Font** | Geist + Geist Mono | Premium sans, no Inter/Roboto |
| **Animation** | Motion (framer-motion v7+) | Scroll reveals, micro-interactions |
| **Icons** | @phosphor-icons/react | Ultra-light weight, consistent stroke |
| **Deploy** | GitHub → Vercel (hobby) | Auto-deploy, free |

---

## Design Direction (from `.agents/skills/`)

**Design Read:** Social betting dashboard for a friend group — dark-tech sportsbook vibe.

| Dial | Value |
|---|---|
| DESIGN_VARIANCE | 6 |
| MOTION_INTENSITY | 5 |
| VISUAL_DENSITY | 5 |

- **Vibe:** Dark-tech — deep `#050505` background, emerald accent (`#10B981`)
- **Nav:** Floating "island" glass pill, detached from top, hamburger morphs to X
- **Cards:** "Double-bezel" nested architecture — outer shell + inner core with concentric radii
- **Buttons:** Full pill, button-in-button trailing icon, magnetic hover physics
- **Motion:** Scroll-reveal stagger, no generic spinners, no `linear` easing
- **Typography:** Geist (sans) + Geist Mono (odds/scores)
- **Icons:** Phosphor — ultra-light weight, consistent, never hand-rolled SVG

---

## Database Schema (Supabase)

```sql
-- Users (extends NextAuth)
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT UNIQUE NOT NULL,
  name TEXT,
  is_admin BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Invite codes
CREATE TABLE invite_codes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT UNIQUE NOT NULL,
  role TEXT NOT NULL DEFAULT 'user',
  used_by UUID REFERENCES users(id),
  used_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Matches (from wc_matches.json)
CREATE TABLE matches (
  match_id INTEGER PRIMARY KEY,
  home TEXT NOT NULL,
  away TEXT NOT NULL,
  date TEXT NOT NULL,
  time TEXT NOT NULL,
  odds JSONB NOT NULL,
  result JSONB
);

-- Bets
CREATE TABLE bets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  match_id INTEGER REFERENCES matches(match_id),
  bet_type TEXT NOT NULL CHECK (bet_type IN ('1x2', 'hdp', 'ou')),
  selection JSONB NOT NULL,
  stake NUMERIC NOT NULL CHECK (stake > 0),
  odds_at_bet NUMERIC NOT NULL,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'won', 'lost')),
  payout NUMERIC,
  created_at TIMESTAMPTZ DEFAULT now()
);
```

---

## Phases

### Phase 1 — Foundation

- Create Next.js 15 app with Tailwind v4 + shadcn/ui
- Set up Supabase project + run schema
- Configure NextAuth v5 with Resend magic links + invite code gating
- Create `/login` and `/register` pages
- Admin invite code generation UI (`/admin`)

### Phase 2 — Match Data & Betting

- Import `wc_matches.json` into `matches` table
- Build `/dashboard` — match list grouped by date with glass cards
- Build betting form: select market, pick line, set stake
- Per-match budget tracker (0/1000 used)
- Build `/my-bets` page

### Phase 3 — Admin Results & Settlement

- Admin panel: enter final score per match
- Auto-settle all bets (handicap, OU, 1x2 resolution)
- Update payouts

### Phase 4 — Leaderboard & Polish

- `/leaderboard` — ranked table, top 3 highlighted
- Edge cases, loading/empty/error states, toast notifications

### Phase 5 — Deploy

- Push to GitHub → Vercel
- Set up Supabase + Resend env vars
- Generate first admin invite code
- End-to-end test

---

## Routes

| Route | Purpose |
|---|---|
| `/login` | Magic link login (email only) |
| `/register` | Email + invite code |
| `/dashboard` | Match list with betting UI |
| `/leaderboard` | Rankings |
| `/my-bets` | Your bet history |
| `/admin` | Invite codes, match results, settlement |

## Betting Rules

- **1000 points per match per user** (resets each match)
- Can split across multiple bets on same match (e.g., 300 1x2 + 200 OU + 500 HDP)
- **Total stake per match ≤ 1000**
- **Not betting** = keep the 1000, earn 0 from that match
- **Payout** = stake × odds (simple multiplier)
- Admin enters final score → system settles all bets
- **Leaderboard** = sum of all payouts across all matches

## Deploy Steps

```
1. Create repo on GitHub → push code
2. Vercel: Import repo → set env vars → deploy
3. Supabase: Create project → run schema → copy URL + anon key
4. Resend: Create account → verify sender → copy API key
5. Insert first admin invite code in Supabase SQL Editor
6. Visit /register with admin code → start inviting friends
```
