"use client"

import { useState, useEffect } from "react"
import { supabase } from "@/lib/supabase"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/cn"

const medals = ["🥇", "🥈", "🥉"]

export default function LeaderboardPage() {
  const [users, setUsers] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadLeaderboard()
  }, [])

  async function loadLeaderboard() {
    const { data } = await supabase.rpc("get_leaderboard")
    setUsers(data || [])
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
        <h1 className="text-2xl font-bold tracking-tight text-white">Leaderboard</h1>
        <p className="text-white/40 text-sm mt-1">Who&apos;s winning the group stage</p>
      </div>

      <Card>
        <CardContent className="p-0">
          {users.length === 0 && (
            <p className="text-sm text-white/30 text-center py-12">No bets settled yet</p>
          )}
          {users.map((u, i) => (
            <div
              key={u.user_id}
              className={cn(
                "flex items-center justify-between p-4 border-b border-white/5 last:border-0",
                i < 3 && "bg-gradient-to-r from-emerald-500/[0.03] to-transparent"
              )}
            >
              <div className="flex items-center gap-4">
                <div className="w-8 text-center">
                  {i < 3 ? (
                    <span className="text-lg">{medals[i]}</span>
                  ) : (
                    <span className="text-sm font-mono text-white/30">{i + 1}</span>
                  )}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium text-white">{u.name || u.email}</span>
                    {i === 0 && users[0]?.total_payout > 0 && (
                      <Badge variant="success">Leader</Badge>
                    )}
                  </div>
                  <div className="text-xs text-white/30 font-mono">{u.bets_count} bets</div>
                </div>
              </div>
              <div className="text-right">
                <div className={cn(
                  "text-lg font-bold font-mono",
                  u.total_payout > 0 ? "text-emerald-400" : "text-white/40"
                )}>
                  {u.total_payout?.toFixed(0) || "0"}
                </div>
                <div className="text-[10px] text-white/20">points</div>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  )
}
