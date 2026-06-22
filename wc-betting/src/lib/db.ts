import { supabaseAdmin } from "./supabase"
import type { Match, InviteCode, Bet } from "@/types"

export async function getMatches(): Promise<Match[]> {
  const { data } = await supabaseAdmin.from("matches").select("*").order("date").order("time")
  return (data as Match[]) || []
}

export async function getMatch(id: number): Promise<Match | null> {
  const { data } = await supabaseAdmin.from("matches").select("*").eq("match_id", id).single()
  return data as Match | null
}

export async function getBets(userId: string): Promise<Bet[]> {
  const { data } = await supabaseAdmin
    .from("bets")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
  return (data as Bet[]) || []
}

export async function getBetsForMatch(matchId: number): Promise<Bet[]> {
  const { data } = await supabaseAdmin
    .from("bets")
    .select("*")
    .eq("match_id", matchId)
    .order("created_at", { ascending: false })
  return (data as Bet[]) || []
}

export async function getInviteCodes(): Promise<InviteCode[]> {
  const { data } = await supabaseAdmin
    .from("invite_codes")
    .select("*")
    .order("created_at", { ascending: false })
  return (data as InviteCode[]) || []
}

export async function createInviteCode(code: string, role: "user" | "admin"): Promise<void> {
  await supabaseAdmin.from("invite_codes").insert({ code, role })
}

export async function getLeaderboard() {
  const { data } = await supabaseAdmin.rpc("get_leaderboard")
  return (data as { user_id: string; name: string; email: string; total_payout: number; bets_count: number }[]) || []
}

export async function getUserById(id: string) {
  const { data } = await supabaseAdmin.from("users").select("*").eq("id", id).single()
  return data
}
