import { NextResponse } from "next/server"
import { supabaseAdmin } from "@/lib/supabase"
import matchesData from "@/data/matches.json"

export async function POST() {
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

  return NextResponse.json({ success: true, count: matches.length })
}
