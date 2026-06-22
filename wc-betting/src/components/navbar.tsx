"use client"

import { useState } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { useAuth } from "@/lib/auth-helpers"
import { cn } from "@/lib/cn"

const navLinks = [
  { href: "/dashboard", label: "Matches" },
  { href: "/my-bets", label: "My Bets" },
  { href: "/leaderboard", label: "Leaderboard" },
]

export function Navbar() {
  const [open, setOpen] = useState(false)
  const pathname = usePathname()
  const { user, isAdmin, signOut } = useAuth()

  if (!user) return null

  return (
    <>
      <nav
        className={cn(
          "fixed top-0 left-0 right-0 z-50 flex justify-center pt-4 px-4",
          "transition-all duration-500 ease-[cubic-bezier(0.32,0.72,0,1)]"
        )}
      >
        <div
          className={cn(
            "flex items-center gap-1 px-2 py-1.5 rounded-full",
            "bg-zinc-950/80 backdrop-blur-2xl border border-white/10",
            "shadow-[0_8px_32px_rgba(0,0,0,0.4)]"
          )}
        >
          <Link
            href="/dashboard"
            className="px-4 py-2 text-sm font-semibold text-emerald-400 tracking-tight"
          >
            Kogleo88
          </Link>

          <div className="hidden md:flex items-center gap-1">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className={cn(
                  "px-3 py-2 text-sm rounded-full transition-all duration-300",
                  pathname === link.href
                    ? "text-white bg-white/10"
                    : "text-white/50 hover:text-white hover:bg-white/5"
                )}
              >
                {link.label}
              </Link>
            ))}
            {isAdmin && (
              <Link
                href="/admin"
                className={cn(
                  "px-3 py-2 text-sm rounded-full transition-all duration-300",
                  pathname === "/admin"
                    ? "text-white bg-emerald-500/20"
                    : "text-emerald-400/60 hover:text-emerald-400 hover:bg-emerald-500/10"
                )}
              >
                Admin
              </Link>
            )}
          </div>

          <div className="flex items-center gap-2 ml-2">
            <span className="hidden md:block text-xs text-white/40 truncate max-w-[120px]">
              {user.email}
            </span>
            <button
              onClick={() => signOut()}
              className="px-3 py-2 text-xs text-white/40 hover:text-white/80 transition-colors"
            >
              Exit
            </button>
            <button
              onClick={() => setOpen(!open)}
              className="md:hidden w-9 h-9 flex items-center justify-center rounded-full hover:bg-white/5 transition-colors"
              aria-label="Toggle menu"
            >
              <div className="w-4 h-3.5 relative flex flex-col justify-between">
                <span
                  className={cn(
                    "block h-[1.5px] w-full bg-white/60 rounded-full transition-all duration-300",
                    open && "rotate-45 translate-y-[6px]"
                  )}
                />
                <span
                  className={cn(
                    "block h-[1.5px] w-full bg-white/60 rounded-full transition-all duration-300",
                    open && "opacity-0"
                  )}
                />
                <span
                  className={cn(
                    "block h-[1.5px] w-full bg-white/60 rounded-full transition-all duration-300",
                    open && "-rotate-45 -translate-y-[6px]"
                  )}
                />
              </div>
            </button>
          </div>
        </div>
      </nav>

      {open && (
        <div
          className="fixed inset-0 z-40 md:hidden"
          onClick={() => setOpen(false)}
        >
          <div
            className="fixed top-20 left-4 right-4 rounded-2xl bg-zinc-950/95 backdrop-blur-3xl border border-white/10 p-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex flex-col gap-1">
              {navLinks.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setOpen(false)}
                  className={cn(
                    "px-4 py-3 rounded-xl text-sm transition-all duration-300",
                    pathname === link.href
                      ? "text-white bg-white/10"
                      : "text-white/50 hover:text-white hover:bg-white/5"
                  )}
                >
                  {link.label}
                </Link>
              ))}
              {isAdmin && (
                <Link
                  href="/admin"
                  onClick={() => setOpen(false)}
                  className="px-4 py-3 rounded-xl text-sm text-emerald-400/60 hover:text-emerald-400 hover:bg-emerald-500/10 transition-all duration-300"
                >
                  Admin
                </Link>
              )}
              <div className="h-[1px] bg-white/5 my-2" />
              <span className="px-4 py-2 text-xs text-white/30">{user.email}</span>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
