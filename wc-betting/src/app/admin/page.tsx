"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { useAuth } from "@/lib/auth-helpers"
import { supabase } from "@/lib/supabase"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { FlagIcon } from "@/lib/flags"

export default function AdminPage() {
  const { isAdmin, loading } = useAuth()
  const router = useRouter()
  const [members, setMembers] = useState<any[]>([])
  const [matches, setMatches] = useState<any[]>([])
  const [results, setResults] = useState<Record<number, { home: string; away: string }>>({})
  const [settling, setSettling] = useState<number | null>(null)
  const [settleMsg, setSettleMsg] = useState("")

  const [newName, setNewName] = useState("")
  const [newEmail, setNewEmail] = useState("")
  const [newPassword, setNewPassword] = useState("")
  const [creating, setCreating] = useState(false)
  const [createMsg, setCreateMsg] = useState("")
  const [setupNeeded, setSetupNeeded] = useState(false)
  const [settingUp, setSettingUp] = useState(false)
  const [setupError, setSetupError] = useState("")

  useEffect(() => {
    if (!loading && !isAdmin) router.push("/dashboard")
  }, [loading, isAdmin, router])

  useEffect(() => {
    loadMembers()
    loadMatches()
  }, [])

  async function loadMembers() {
    const { data, error } = await supabase.from("users").select("*").order("created_at", { ascending: false })
    if (error) {
      if (error.code === "PGRST116" || error.message?.includes("404") || error.message?.includes("relation")) {
        setSetupNeeded(true)
      }
      return
    }
    setMembers(data || [])
  }

  async function loadMatches() {
    const { data, error } = await supabase.from("matches").select("*").order("date").order("time")
    if (error) {
      if (error.code === "PGRST116" || error.message?.includes("404") || error.message?.includes("relation")) {
        setSetupNeeded(true)
      }
      return
    }
    setMatches(data || [])
    const r: Record<number, { home: string; away: string }> = {}
    ;(data || []).forEach((m) => {
      r[m.match_id] = { home: "", away: "" }
    })
    setResults(r)
  }

  async function runSetup() {
    setSettingUp(true)
    setSetupError("")
    try {
      const res = await fetch("/api/setup", { method: "POST" })
      const data = await res.json()
      if (data.success) {
        setSetupNeeded(false)
        loadMembers()
        loadMatches()
      } else {
        setSetupError(data.error || "Setup failed")
      }
    } catch {
      setSetupError("Setup failed — check console")
    }
    setSettingUp(false)
  }

  async function createAccount(e: React.FormEvent) {
    e.preventDefault()
    setCreateMsg("")
    setCreating(true)

    try {
      const res = await fetch("/api/auth/create-user", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: newEmail, password: newPassword, name: newName, is_admin: false }),
      })
      const data = await res.json()
      if (data.success) {
        setCreateMsg(`Account created for ${newEmail}`)
        setNewName("")
        setNewEmail("")
        setNewPassword("")
        loadMembers()
      } else {
        setCreateMsg(`Error: ${data.error}`)
      }
    } catch {
      setCreateMsg("Error creating account")
    }
    setCreating(false)
  }

  async function settleMatch(matchId: number) {
    setSettling(matchId)
    setSettleMsg("")
    const res = await fetch(`/api/matches/${matchId}/result`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        home_goals: parseInt(results[matchId]?.home || "0"),
        away_goals: parseInt(results[matchId]?.away || "0"),
      }),
    })
    const data = await res.json()
    if (data.success) setSettleMsg(`Match settled! ${data.settled} bets resolved.`)
    else setSettleMsg(`Error: ${data.error}`)
    setSettling(null)
    loadMatches()
  }

  async function importMatches() {
    await fetch("/api/matches/import", { method: "POST" })
    loadMatches()
  }

  if (loading) return <div className="text-center py-20 text-white/40">Loading...</div>
  if (!isAdmin) return null

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-white">Admin</h1>
        <p className="text-white/40 text-sm mt-1">Manage matches, members, and accounts</p>
      </div>

      {setupNeeded && (
        <Card className="border-emerald-500/30">
          <CardHeader>
            <CardTitle>Setup required</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-white/60 mb-4">
              The database tables haven&apos;t been created yet. Click below to create them.
            </p>
            <Button onClick={runSetup} loading={settingUp}>
              Setup database
            </Button>
            {setupError && <p className="text-sm text-red-400 mt-2">{setupError}</p>}
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Create account</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={createAccount} className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <Input
                id="newName"
                label="Display name"
                placeholder="Friend's name"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
              />
              <Input
                id="newEmail"
                label="Email"
                type="email"
                placeholder="friend@example.com"
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                required
              />
              <Input
                id="newPassword"
                label="Password"
                type="password"
                placeholder="set a password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
              />
            </div>
            <Button type="submit" loading={creating}>
              Create account
            </Button>
            {createMsg && (
              <p className={createMsg.startsWith("Error") ? "text-sm text-red-400" : "text-sm text-emerald-400"}>
                {createMsg}
              </p>
            )}
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Members ({members.length})</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {members.map((member) => (
              <div
                key={member.id}
                className="flex items-center justify-between p-3 rounded-xl bg-white/[0.02] border border-white/5"
              >
                <div className="flex items-center gap-3">
                  <span className="text-sm text-white">{member.name || member.email}</span>
                  <span className="text-xs text-white/30">{member.email}</span>
                </div>
                <Badge variant={member.is_admin ? "warning" : "info"}>
                  {member.is_admin ? "Admin" : "Member"}
                </Badge>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between w-full">
            <CardTitle>Match results</CardTitle>
            <Button size="sm" variant="outline" onClick={importMatches}>
              Import matches
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {matches.length === 0 && (
              <div className="text-center py-8">
                <p className="text-sm text-white/30 mb-4">No matches in the database yet</p>
                <Button onClick={importMatches}>Import from wc_matches.json</Button>
              </div>
            )}
            {matches.map((match) => (
              <div
                key={match.match_id}
                className="flex items-center justify-between p-3 rounded-xl bg-white/[0.02] border border-white/5"
              >
                <div className="flex-1 min-w-0">
                  <div className="text-sm text-white font-medium truncate flex items-center gap-1.5">
                    <FlagIcon team={match.home} className="inline-block w-5 h-3.5 rounded-sm" />
                    <span>{match.home}</span>
                    <span className="text-white/30">vs</span>
                    <FlagIcon team={match.away} className="inline-block w-5 h-3.5 rounded-sm" />
                    <span>{match.away}</span>
                  </div>
                  <div className="text-xs text-white/30 font-mono mt-0.5">
                    {match.date} {match.time}
                  </div>
                </div>
                {match.result ? (
                  <div className="flex items-center gap-3">
                    <Badge variant="success">
                      {match.result.home_goals} - {match.result.away_goals}
                    </Badge>
                  </div>
                ) : (
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      min={0}
                      placeholder="H"
                      value={results[match.match_id]?.home || ""}
                      onChange={(e) =>
                        setResults((r) => ({
                          ...r,
                          [match.match_id]: { ...r[match.match_id], home: e.target.value },
                        }))
                      }
                      className="w-12 bg-white/5 border border-white/10 rounded-lg px-2 py-1.5 text-xs text-white font-mono text-center outline-none"
                    />
                    <span className="text-xs text-white/20">:</span>
                    <input
                      type="number"
                      min={0}
                      placeholder="A"
                      value={results[match.match_id]?.away || ""}
                      onChange={(e) =>
                        setResults((r) => ({
                          ...r,
                          [match.match_id]: { ...r[match.match_id], away: e.target.value },
                        }))
                      }
                      className="w-12 bg-white/5 border border-white/10 rounded-lg px-2 py-1.5 text-xs text-white font-mono text-center outline-none"
                    />
                    <Button
                      size="sm"
                      onClick={() => settleMatch(match.match_id)}
                      loading={settling === match.match_id}
                      disabled={!results[match.match_id]?.home || !results[match.match_id]?.away}
                    >
                      Settle
                    </Button>
                  </div>
                )}
              </div>
            ))}
            {settleMsg && (
              <p className="text-sm text-emerald-400 text-center">{settleMsg}</p>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
