"use client"

import { useState } from "react"
import { useAuth } from "@/lib/auth-helpers"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

export default function LoginPage() {
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(false)
  const { signIn, configured } = useAuth()

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError("")
    setLoading(true)

    const result = await signIn(email, password)
    setLoading(false)

    if (result?.startsWith("connection_error") || result === "connection_error") {
      setError(`Connection failed: ${result}`)
    } else if (result === "Invalid login credentials") {
      setError("Wrong email or password")
    } else if (result) {
      setError(result)
    }
  }

  if (!configured) {
    return (
      <div className="min-h-[80dvh] flex items-center justify-center">
        <div className="w-full max-w-md">
          <Card className="p-6">
            <CardHeader>
              <CardTitle>Setup required</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-white/60 mb-4">
                Supabase is not connected. Set up your project:
              </p>
              <ol className="text-sm text-white/50 space-y-2 list-decimal list-inside">
                <li>Go to <span className="text-emerald-400">supabase.com</span> → Create a project</li>
                <li>Copy your project URL and anon key</li>
                <li>Create <span className="font-mono text-white/70">.env.local</span> with:</li>
              </ol>
              <pre className="mt-3 p-3 rounded-xl bg-white/5 text-xs font-mono text-white/60">
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co{"\n"}
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key{"\n"}
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
              </pre>
              <p className="text-xs text-white/30 mt-4">
                Then run <span className="font-mono text-white/50">npm run dev</span> again.
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-[80dvh] flex items-center justify-center">
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold tracking-tight text-white">WC Betting</h1>
          <p className="text-white/40 text-sm mt-2">World Cup 2026 Group Stage</p>
        </div>

        <Card className="p-6">
          <form onSubmit={handleSubmit} className="space-y-4">
            <Input
              id="email"
              label="Email"
              type="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
            <Input
              id="password"
              label="Password"
              type="password"
              placeholder="your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              error={error}
              required
            />
            <Button type="submit" className="w-full" loading={loading}>
              Sign in
            </Button>
          </form>
        </Card>
      </div>
    </div>
  )
}
