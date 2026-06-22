"use client"

import { cn } from "@/lib/cn"

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "ghost" | "outline"
  size?: "sm" | "md" | "lg"
  loading?: boolean
}

export function Button({
  className,
  variant = "primary",
  size = "md",
  loading,
  disabled,
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      className={cn(
        "group relative inline-flex items-center justify-center font-medium transition-all duration-500 ease-[cubic-bezier(0.32,0.72,0,1)]",
        "active:scale-[0.97]",
        "disabled:opacity-40 disabled:cursor-not-allowed disabled:active:scale-100",
        size === "sm" && "px-4 py-2 text-sm rounded-full gap-1.5",
        size === "md" && "px-6 py-3 text-sm rounded-full gap-2",
        size === "lg" && "px-8 py-4 text-base rounded-full gap-2.5",
        variant === "primary" && "bg-emerald-500 text-white hover:bg-emerald-400 shadow-lg shadow-emerald-500/20",
        variant === "secondary" && "bg-white/10 text-white hover:bg-white/20 border border-white/10",
        variant === "outline" && "bg-transparent text-emerald-400 border border-emerald-500/30 hover:border-emerald-500/60",
        variant === "ghost" && "bg-transparent text-white/70 hover:text-white hover:bg-white/5",
        className
      )}
      disabled={disabled || loading}
      {...props}
    >
      {loading && (
        <svg className="animate-spin -ml-1 h-4 w-4" fill="none" viewBox="0 0 24 24">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
        </svg>
      )}
      <span className="relative">{children}</span>
    </button>
  )
}
