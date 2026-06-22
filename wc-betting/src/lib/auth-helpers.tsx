"use client"

import { useState, useEffect, createContext, useContext } from "react"
import { usePathname, useRouter } from "next/navigation"
import { supabase } from "./supabase"
import type { User, Session } from "@supabase/supabase-js"

interface AuthState {
  user: User | null
  session: Session | null
  isAdmin: boolean
  loading: boolean
  configured: boolean
  signIn: (email: string, password: string) => Promise<string | null>
  signOut: () => Promise<void>
}

const AuthContext = createContext<AuthState>({
  user: null,
  session: null,
  isAdmin: false,
  loading: true,
  configured: true,
  signIn: async () => null,
  signOut: async () => {},
})

const AUTH_PAGES = ["/login", "/register"]

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [session, setSession] = useState<Session | null>(null)
  const [isAdmin, setIsAdmin] = useState(false)
  const [loading, setLoading] = useState(true)
  const [configured, setConfigured] = useState(true)
  const router = useRouter()
  const pathname = usePathname()

  useEffect(() => {
    checkConnection()
  }, [])

  useEffect(() => {
    if (!loading && user && AUTH_PAGES.includes(pathname)) {
      router.replace("/dashboard")
    }
  }, [user, loading, pathname, router])

  async function checkConnection() {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL
    if (!url || url === "http://localhost:54321") {
      setConfigured(false)
      setLoading(false)
      return
    }
    const { data: { session } } = await supabase.auth.getSession()
    setSession(session)
    setUser(session?.user ?? null)
    if (session?.user) await checkAdmin(session.user.email!)
    setLoading(false)

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session)
      setUser(session?.user ?? null)
      if (session?.user) checkAdmin(session.user.email!)
      else setIsAdmin(false)
    })

    return () => subscription.unsubscribe()
  }

  async function checkAdmin(email: string) {
    const { data, error } = await supabase
      .from("users")
      .select("is_admin")
      .eq("email", email)
      .single()
    if (error && error.code === "PGRST116") {
      setIsAdmin(false)
      return
    }
    setIsAdmin(data?.is_admin ?? false)
  }

  async function signIn(email: string, password: string): Promise<string | null> {
    try {
      const { error } = await supabase.auth.signInWithPassword({ email, password })
      if (error) return error.message
      return null
    } catch (e: any) {
      return `connection_error: ${e?.message || "unknown"}`
    }
  }

  async function signOut() {
    await supabase.auth.signOut()
    setUser(null)
    setSession(null)
    setIsAdmin(false)
    router.push("/login")
  }

  return (
    <AuthContext.Provider value={{ user, session, isAdmin, loading, configured, signIn, signOut }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)
