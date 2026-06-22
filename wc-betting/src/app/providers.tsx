"use client"

import { AuthProvider } from "@/lib/auth-helpers"
import { Navbar } from "@/components/navbar"

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <AuthProvider>
      <Navbar />
      <main className="pt-24 pb-16 px-4 max-w-6xl mx-auto">{children}</main>
    </AuthProvider>
  )
}
