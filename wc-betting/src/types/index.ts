export interface OddsLine {
  line: string
  home?: string
  away?: string
  over?: string
  under?: string
}

export interface MatchOdds {
  hdp: OddsLine[]
  ou: OddsLine[]
  "1x2": {
    home: string
    draw: string
    away: string
  }
}

export interface Match {
  match_id: number
  home: string
  away: string
  date: string
  time: string
  odds: MatchOdds
}

export interface MatchResult {
  home_goals: number
  away_goals: number
}

export interface Bet {
  id: string
  user_id: string
  match_id: number
  bet_type: "1x2" | "hdp" | "ou"
  selection: Record<string, string>
  stake: number
  odds_at_bet: number
  status: "pending" | "won" | "lost"
  payout: number | null
  created_at: string
}

export interface InviteCode {
  id: string
  code: string
  role: "user" | "admin"
  used_by: string | null
  used_at: string | null
  created_at: string
}
