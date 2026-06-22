"use client"

import Link from "next/link"
import { useAuth } from "@/lib/auth-helpers"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

export default function RegisterPage() {
  const { configured } = useAuth()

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
          <p className="text-white/40 text-sm mt-2">Registration is invite-only</p>
        </div>

        <Card className="p-6">
          <div className="text-center py-6">
            <div className="w-12 h-12 rounded-full bg-emerald-500/15 flex items-center justify-center mx-auto mb-4">
              <svg className="w-6 h-6 text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m0 0v2m0-2h2m-2 0H10" />
              </svg>
            </div>
            <h2 className="text-lg font-semibold text-white mb-2">Accounts created by admin</h2>
            <p className="text-sm text-white/50">
              Ask the admin to create your account and give you your login credentials.
            </p>
            <p className="text-xs text-white/30 mt-4">
              <Link href="/login" className="text-emerald-400 hover:text-emerald-300">
                Back to login
              </Link>
            </p>
          </div>
        </Card>
      </div>
    </div>
  )
}
