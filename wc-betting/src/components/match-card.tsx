"use client"

import { useState } from "react"
import { useAuth } from "@/lib/auth-helpers"
import { supabase } from "@/lib/supabase"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/cn"
import { FlagIcon } from "@/lib/flags"
import type { Match } from "@/types"

interface MatchCardProps {
  match: Match
  userBets: any[]
}

function parseOdds(value: string | undefined): number | null {
  if (!value) return null
  const n = parseFloat(value)
  return isNaN(n) ? null : n
}

export function MatchCard({ match, userBets }: MatchCardProps) {
  const { user } = useAuth()
  const [activeTab, setActiveTab] = useState<"1x2" | "hdp" | "ou">("1x2")
  const [selection, setSelection] = useState<Record<string, string> | null>(null)
  const [oddsVal, setOddsVal] = useState<number | null>(null)
  const [stake, setStake] = useState("")
  const [placing, setPlacing] = useState(false)
  const [error, setError] = useState("")
  const [message, setMessage] = useState("")

  const matchDate = new Date(`${match.date}T${match.time}`)
  const isPast = matchDate < new Date()

  const existingStakes = userBets
    .filter((b) => b.user_id === user?.id && b.status === "pending")
    .reduce((sum, b) => sum + (b.stake || 0), 0)
  const remaining = 1000 - existingStakes

  async function placeBet() {
    if (!selection || !stake || !user) return
    const stakeNum = parseFloat(stake)
    if (stakeNum < 1 || stakeNum > remaining) {
      setError(`Stake must be between 1 and ${remaining}`)
      return
    }
    setPlacing(true)
    setError("")

    const { error: betError } = await supabase.from("bets").insert({
      user_id: user.id,
      match_id: match.match_id,
      bet_type: activeTab,
      selection,
      stake: stakeNum,
      odds_at_bet: oddsVal,
      status: "pending",
    })

    setPlacing(false)
    if (betError) {
      setError(betError.message)
    } else {
      setMessage("Bet placed!")
      setSelection(null)
      setStake("")
      setTimeout(() => setMessage(""), 2000)
    }
  }

  function selectBet(sel: Record<string, string>, odds: string | undefined) {
    if (isPast) return
    setSelection(sel)
    setOddsVal(parseOdds(odds))
    setError("")
    setMessage("")
  }

  const odds12 = match.odds["1x2"]

  return (
    <Card className="overflow-hidden">
      <CardContent className="p-0">
        <div className="p-4 sm:p-5">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <FlagIcon team={match.home} className="inline-block w-5 h-3.5 rounded-sm" />
              <span className="text-sm font-semibold text-white">{match.home}</span>
              <span className="text-[10px] text-white/20 font-mono">VS</span>
              <FlagIcon team={match.away} className="inline-block w-5 h-3.5 rounded-sm" />
              <span className="text-sm font-semibold text-white">{match.away}</span>
            </div>
            <div className="flex items-center gap-2">
              <Badge variant="default">{match.date} {match.time}</Badge>
              {isPast && <Badge variant="warning">Closed</Badge>}
            </div>
          </div>

          {existingStakes > 0 && (
            <div className="text-xs text-white/30 mb-3">
              Budget used: <span className="text-emerald-400">{existingStakes}</span> / 1000
              {remaining > 0 && (
                <span className="text-white/20"> · {remaining} remaining</span>
              )}
            </div>
          )}
          {!isPast && remaining === 0 && (
            <div className="text-xs text-amber-400 mb-3">Budget fully used for this match</div>
          )}

          {!isPast && (
            <div className="flex gap-1 mb-4">
              {(["1x2", "hdp", "ou"] as const).map((tab) => (
                <button
                  key={tab}
                  onClick={() => { setActiveTab(tab); setSelection(null); setStake(""); setError("") }}
                  className={cn(
                    "px-3 py-1.5 rounded-full text-xs font-medium transition-all",
                    activeTab === tab
                      ? "bg-emerald-500/20 text-emerald-400"
                      : "text-white/40 hover:text-white/60"
                  )}
                >
                  {tab === "1x2" ? "1X2" : tab === "hdp" ? "Handicap" : "O/U"}
                </button>
              ))}
            </div>
          )}

          {activeTab === "1x2" && (
            <div className="grid grid-cols-3 gap-2">
              {[
                { key: "home", label: match.home, value: odds12.home },
                { key: "draw", label: "Draw", value: odds12.draw },
                { key: "away", label: match.away, value: odds12.away },
              ].map((opt) => (
                <button
                  key={opt.key}
                  onClick={() => selectBet({ pick: opt.key }, opt.value)}
                  disabled={isPast || remaining === 0}
                  className={cn(
                    "p-3 rounded-xl text-center transition-all duration-300 border",
                    selection?.pick === opt.key
                      ? "border-emerald-500/50 bg-emerald-500/10"
                      : "border-white/5 bg-white/[0.02] hover:border-white/10",
                    "disabled:opacity-30 disabled:cursor-not-allowed"
                  )}
                >
                  <div className="text-[11px] text-white/50 truncate">
                    {opt.key !== "draw" && <FlagIcon team={opt.label} className="inline-block w-4 h-3 rounded-sm mr-1 align-middle" />}
                    {opt.label}
                  </div>
                  <div className="text-sm font-semibold text-white mt-0.5 font-mono">
                    {parseOdds(opt.value)?.toFixed(2) || "-"}
                  </div>
                </button>
              ))}
            </div>
          )}

          {activeTab === "hdp" && (
            <div className="space-y-1 max-h-[200px] overflow-y-auto">
              {match.odds.hdp.map((h, i) => (
                <div key={i} className="grid grid-cols-3 gap-1">
                  <button
                    onClick={() => selectBet({ pick: "home", line: h.line }, h.home)}
                    disabled={isPast || remaining === 0}
                    className={cn(
                      "p-2 rounded-lg text-center transition-all text-xs border",
                      selection?.pick === "home" && selection?.line === h.line
                        ? "border-emerald-500/50 bg-emerald-500/10"
                        : "border-white/5 hover:border-white/10",
                      "disabled:opacity-30"
                    )}
                  >
                    <span className="font-mono text-white/60">{h.line}</span>
                    <span className="font-mono text-white ml-1">{parseOdds(h.home)?.toFixed(2) || "-"}</span>
                  </button>
                  <div className="flex items-center justify-center text-[10px] text-white/20 font-mono">
                    {h.line}
                  </div>
                  <button
                    onClick={() => selectBet({ pick: "away", line: h.line }, h.away)}
                    disabled={isPast || remaining === 0}
                    className={cn(
                      "p-2 rounded-lg text-center transition-all text-xs border",
                      selection?.pick === "away" && selection?.line === h.line
                        ? "border-emerald-500/50 bg-emerald-500/10"
                        : "border-white/5 hover:border-white/10",
                      "disabled:opacity-30"
                    )}
                  >
                    <span className="font-mono text-white/60">{h.line}</span>
                    <span className="font-mono text-white ml-1">{parseOdds(h.away)?.toFixed(2) || "-"}</span>
                  </button>
                </div>
              ))}
            </div>
          )}

          {activeTab === "ou" && (
            <div className="space-y-1 max-h-[200px] overflow-y-auto">
              {match.odds.ou.map((o, i) => (
                <div key={i} className="grid grid-cols-3 gap-1">
                  <button
                    onClick={() => selectBet({ pick: "over", line: o.line }, o.over)}
                    disabled={isPast || remaining === 0}
                    className={cn(
                      "p-2 rounded-lg text-center transition-all text-xs border",
                      selection?.pick === "over" && selection?.line === o.line
                        ? "border-emerald-500/50 bg-emerald-500/10"
                        : "border-white/5 hover:border-white/10",
                      "disabled:opacity-30"
                    )}
                  >
                    <span className="font-mono text-white/60">O {o.line}</span>
                    <span className="font-mono text-white ml-1">{parseOdds(o.over)?.toFixed(2) || "-"}</span>
                  </button>
                  <div className="flex items-center justify-center text-[10px] text-white/20 font-mono">
                    {o.line}
                  </div>
                  <button
                    onClick={() => selectBet({ pick: "under", line: o.line }, o.under)}
                    disabled={isPast || remaining === 0}
                    className={cn(
                      "p-2 rounded-lg text-center transition-all text-xs border",
                      selection?.pick === "under" && selection?.line === o.line
                        ? "border-emerald-500/50 bg-emerald-500/10"
                        : "border-white/5 hover:border-white/10",
                      "disabled:opacity-30"
                    )}
                  >
                    <span className="font-mono text-white/60">U {o.line}</span>
                    <span className="font-mono text-white ml-1">{parseOdds(o.under)?.toFixed(2) || "-"}</span>
                  </button>
                </div>
              ))}
            </div>
          )}

          {selection && !isPast && remaining > 0 && (
            <div className="mt-4 pt-4 border-t border-white/5">
              <div className="flex items-end gap-3">
                <div className="flex-1">
                  <label className="block text-xs text-white/40 mb-1">
                    Stake (max {remaining})
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={remaining}
                    value={stake}
                    onChange={(e) => setStake(e.target.value)}
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white font-mono outline-none focus:border-emerald-500/30 transition-colors"
                    placeholder="100"
                  />
                </div>
                <Button onClick={placeBet} loading={placing} size="sm">
                  Place Bet
                </Button>
              </div>
              {oddsVal && stake && (
                <p className="text-xs text-white/30 mt-2 font-mono">
                  Potential payout: {(parseFloat(stake || "0") * oddsVal).toFixed(2)}
                </p>
              )}
              {error && <p className="text-xs text-red-400 mt-2">{error}</p>}
              {message && <p className="text-xs text-emerald-400 mt-2">{message}</p>}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  )
}
