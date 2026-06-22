import { NextResponse } from "next/server"
import { supabaseAdmin } from "@/lib/supabase"

export async function POST(req: Request, { params }: { params: { id: string } }) {
  const matchId = parseInt(params.id)
  const { home_goals, away_goals } = await req.json()

  const { error } = await supabaseAdmin
    .from("matches")
    .update({ result: { home_goals, away_goals } })
    .eq("match_id", matchId)

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  const { data: bets } = await supabaseAdmin
    .from("bets")
    .select("*")
    .eq("match_id", matchId)
    .eq("status", "pending")

  for (const bet of bets || []) {
    const payout = calculatePayout(bet, home_goals, away_goals)

    await supabaseAdmin
      .from("bets")
      .update({ status: payout > 0 ? "won" : "lost", payout })
      .eq("id", bet.id)
  }

  return NextResponse.json({ success: true, settled: bets?.length || 0 })
}

function calculatePayout(bet: any, homeGoals: number, awayGoals: number): number {
  const totalGoals = homeGoals + awayGoals
  const goalDiff = homeGoals - awayGoals

  switch (bet.bet_type) {
    case "1x2": {
      const pick = bet.selection.pick
      if (pick === "home" && homeGoals > awayGoals) return bet.stake * bet.odds_at_bet
      if (pick === "away" && awayGoals > homeGoals) return bet.stake * bet.odds_at_bet
      if (pick === "draw" && homeGoals === awayGoals) return bet.stake * bet.odds_at_bet
      return 0
    }
    case "hdp": {
      const line = parseHandicapLine(bet.selection.line)
      const pick = bet.selection.pick
      const adjustedDiff = pick === "home" ? goalDiff + line : -(goalDiff + line)
      if (adjustedDiff > 0) return bet.stake * bet.odds_at_bet
      if (adjustedDiff === 0 && isHalfLine(line)) return bet.stake * bet.odds_at_bet / 2
      if (adjustedDiff === 0) return bet.stake * bet.odds_at_bet
      if (Math.abs(adjustedDiff) < 0.5 && !isHalfLine(line)) return bet.stake * bet.odds_at_bet / 2
      return 0
    }
    case "ou": {
      const line = parseHandicapLine(bet.selection.line)
      const pick = bet.selection.pick
      const diff = totalGoals - line
      if (pick === "over" && diff > 0) return bet.stake * bet.odds_at_bet
      if (pick === "under" && diff < 0) return bet.stake * bet.odds_at_bet
      if (diff === 0) return bet.stake * bet.odds_at_bet / 2
      if (Math.abs(diff) < 0.5 && Math.abs(diff) > 0) return bet.stake * bet.odds_at_bet / 2
      return 0
    }
    default:
      return 0
  }
}

function parseHandicapLine(line: string): number {
  const cleaned = line.replace(/\s/g, "")
  if (cleaned === "0") return 0
  if (cleaned.startsWith("+")) return parseFloat(cleaned.substring(1))
  if (cleaned.startsWith("-")) return -parseFloat(cleaned.substring(1))
  return parseFloat(cleaned)
}

function isHalfLine(line: number): boolean {
  const frac = Math.abs(line - Math.floor(line))
  return frac > 0.4 && frac < 0.6
}
