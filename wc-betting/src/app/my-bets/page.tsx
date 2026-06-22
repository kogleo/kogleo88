"use client"

import { useState, useEffect } from "react"
import { useAuth } from "@/lib/auth-helpers"
import { supabase } from "@/lib/supabase"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { FlagIcon } from "@/lib/flags"

export default function MyBetsPage() {
  const { user } = useAuth()
  const [bets, setBets] = useState<any[]>([])
  const [matches, setMatches] = useState<Record<number, any>>({})
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!user) return
    loadBets()
  }, [user])

  async function loadBets() {
    const { data: matchData } = await supabase.from("matches").select("*")
    const matchMap: Record<number, any> = {}
    ;(matchData || []).forEach((m) => { matchMap[m.match_id] = m })
    setMatches(matchMap)

    const { data: betData } = await supabase
      .from("bets")
      .select("*")
      .eq("user_id", user!.id)
      .order("created_at", { ascending: false })

    setBets(betData || [])
    setLoading(false)
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="w-6 h-6 border-2 border-emerald-500/30 border-t-emerald-400 rounded-full animate-spin" />
      </div>
    )
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-white">My Bets</h1>
        <p className="text-white/40 text-sm mt-1">All your bets across every match</p>
      </div>

      <Card>
        <CardContent className="p-0">
          {bets.length === 0 && (
            <p className="text-sm text-white/30 text-center py-12">No bets placed yet</p>
          )}
          {bets.map((bet) => {
            const match = matches[bet.match_id]
            return (
              <div
                key={bet.id}
                className="flex items-center justify-between p-4 border-b border-white/5 last:border-0"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-sm font-medium text-white truncate flex items-center gap-1">
                      {match ? (
                        <><FlagIcon team={match.home} className="inline-block w-5 h-3.5 rounded-sm" /><span>{match.home}</span><span className="text-white/30">vs</span><FlagIcon team={match.away} className="inline-block w-5 h-3.5 rounded-sm" /><span>{match.away}</span></>
                      ) : (
                        `Match #${bet.match_id}`
                      )}
                    </span>
                    <Badge
                      variant={
                        bet.status === "won" ? "success" :
                        bet.status === "lost" ? "danger" : "default"
                      }
                    >
                      {bet.status}
                    </Badge>
                  </div>
                  <div className="flex items-center gap-3 text-xs text-white/40 font-mono">
                    <span className="uppercase">{bet.bet_type}</span>
                    <span>{JSON.stringify(bet.selection)}</span>
                    <span>@{bet.odds_at_bet?.toFixed(2)}</span>
                  </div>
                </div>
                <div className="text-right ml-4">
                  <div className="text-sm font-semibold text-white font-mono">
                    {bet.stake}
                  </div>
                  {bet.payout !== null && (
                    <div className={bet.payout > 0 ? "text-xs text-emerald-400 font-mono" : "text-xs text-red-400 font-mono"}>
                      {bet.payout > 0 ? "+" : ""}{bet.payout?.toFixed(2)}
                    </div>
                  )}
                </div>
              </div>
            )
          })}
        </CardContent>
      </Card>
    </div>
  )
}
