"use client"

import { useState, useEffect } from "react"
import { useAuth } from "@/lib/auth-helpers"
import { supabase } from "@/lib/supabase"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { FlagIcon } from "@/lib/flags"

export default function MyBetsPage() {
  const { user } = useAuth()
  const [bets, setBets] = useState<any[]>([])
  const [matches, setMatches] = useState<Record<number, any>>({})
  const [loading, setLoading] = useState(true)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editStake, setEditStake] = useState("")
  const [deletingId, setDeletingId] = useState<string | null>(null)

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

  async function deleteBet(betId: string) {
    setDeletingId(betId)
    await supabase.from("bets").delete().eq("id", betId)
    setBets((prev) => prev.filter((b) => b.id !== betId))
    setDeletingId(null)
  }

  function startEdit(bet: any) {
    setEditingId(bet.id)
    setEditStake(String(bet.stake))
  }

  async function saveEdit(betId: string) {
    const stakeNum = parseFloat(editStake)
    if (isNaN(stakeNum) || stakeNum < 1) return
    await supabase.from("bets").update({ stake: stakeNum }).eq("id", betId)
    setBets((prev) => prev.map((b) => (b.id === betId ? { ...b, stake: stakeNum } : b)))
    setEditingId(null)
  }

  function isBetEditable(bet: any) {
    if (bet.status !== "pending") return false
    const match = matches[bet.match_id]
    if (!match) return false
    const matchDate = new Date(`${match.date}T${match.time}`)
    return matchDate > new Date()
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
            const editable = isBetEditable(bet)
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
                <div className="flex items-center gap-3 ml-4">
                  <div className="text-right">
                    {editingId === bet.id ? (
                      <div className="flex items-center gap-2">
                        <input
                          type="number"
                          min={1}
                          value={editStake}
                          onChange={(e) => setEditStake(e.target.value)}
                          className="w-20 bg-white/5 border border-white/10 rounded-lg px-2 py-1.5 text-xs text-white font-mono text-center outline-none"
                        />
                        <button
                          onClick={() => saveEdit(bet.id)}
                          className="text-xs text-emerald-400 hover:text-emerald-300"
                        >
                          Save
                        </button>
                        <button
                          onClick={() => setEditingId(null)}
                          className="text-xs text-white/40 hover:text-white/60"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <>
                        <div className="text-sm font-semibold text-white font-mono">
                          {bet.stake}
                        </div>
                        {bet.payout !== null && (
                          <div className={bet.payout > 0 ? "text-xs text-emerald-400 font-mono" : "text-xs text-red-400 font-mono"}>
                            {bet.payout > 0 ? "+" : ""}{bet.payout?.toFixed(2)}
                          </div>
                        )}
                      </>
                    )}
                  </div>
                  {editable && (
                    <div className="flex flex-col gap-1">
                      {editingId !== bet.id && (
                        <button
                          onClick={() => startEdit(bet)}
                          className="text-xs text-white/30 hover:text-white/60 transition-colors"
                        >
                          Edit
                        </button>
                      )}
                      <button
                        onClick={() => deleteBet(bet.id)}
                        disabled={deletingId === bet.id}
                        className="text-xs text-red-400/60 hover:text-red-400 transition-colors disabled:opacity-30"
                      >
                        {deletingId === bet.id ? "..." : "Remove"}
                      </button>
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
