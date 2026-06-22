"use client"

import { useState, useEffect } from "react"
import { useAuth } from "@/lib/auth-helpers"
import { supabase } from "@/lib/supabase"
import { MatchCard } from "@/components/match-card"
import type { Match } from "@/types"

export default function DashboardPage() {
  const { user } = useAuth()
  const [matches, setMatches] = useState<(Match & { bets: any[] })[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!user) return
    loadData()
  }, [user])

  async function loadData() {
    let { data: matchData } = await supabase.from("matches").select("*").order("date").order("time")

    if (!matchData || matchData.length === 0) {
      const res = await fetch("/api/setup", { method: "POST" })
      const result = await res.json()
      if (result.success) {
        const { data: refreshed } = await supabase.from("matches").select("*").order("date").order("time")
        matchData = refreshed
      }
    }

    const { data: betData } = await supabase.from("bets").select("*")

    const matchesWithBets = (matchData || []).map((m) => ({
      ...m,
      bets: (betData || []).filter((b) => b.match_id === m.match_id),
    }))

    setMatches(matchesWithBets)
    setLoading(false)
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="w-6 h-6 border-2 border-emerald-500/30 border-t-emerald-400 rounded-full animate-spin" />
      </div>
    )
  }

  const grouped = matches.reduce<Record<string, typeof matches>>((acc, m) => {
    if (!acc[m.date]) acc[m.date] = []
    acc[m.date].push(m)
    return acc
  }, {})

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-white">Matches</h1>
        <p className="text-white/40 text-sm mt-1">Place your bets on the group stage</p>
      </div>

      {Object.entries(grouped).map(([date, dayMatches]) => (
        <section key={date}>
          <h2 className="text-xs font-mono uppercase tracking-[0.15em] text-white/30 mb-4">
            {new Date(date + "T00:00:00").toLocaleDateString("en-US", {
              weekday: "long",
              month: "long",
              day: "numeric",
            })}
          </h2>
          <div className="grid gap-4">
            {dayMatches.map((match) => (
              <MatchCard
                key={match.match_id}
                match={match}
                userBets={match.bets}
              />
            ))}
          </div>
        </section>
      ))}

      {matches.length === 0 && (
        <div className="text-center py-20">
          <p className="text-white/30">No matches loaded yet</p>
        </div>
      )}
    </div>
  )
}
