import { cn } from "@/lib/cn"

interface BadgeProps {
  className?: string
  children: React.ReactNode
  variant?: "default" | "success" | "danger" | "warning" | "info"
}

export function Badge({ className, children, variant = "default" }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-mono font-medium uppercase tracking-[0.08em]",
        variant === "default" && "bg-white/10 text-white/70",
        variant === "success" && "bg-emerald-500/15 text-emerald-400",
        variant === "danger" && "bg-red-500/15 text-red-400",
        variant === "warning" && "bg-amber-500/15 text-amber-400",
        variant === "info" && "bg-blue-500/15 text-blue-400",
        className
      )}
    >
      {children}
    </span>
  )
}
