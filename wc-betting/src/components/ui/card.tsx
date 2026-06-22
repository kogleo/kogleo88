import { cn } from "@/lib/cn"

interface CardProps {
  className?: string
  children: React.ReactNode
  hover?: boolean
}

export function Card({ className, children, hover }: CardProps) {
  return (
    <div className={cn("p-[1px] rounded-2xl bg-gradient-to-b from-white/10 to-white/5", className)}>
      <div
        className={cn(
          "rounded-[calc(1rem-1px)] bg-zinc-950 p-5 h-full",
          "shadow-[inset_0_1px_1px_rgba(255,255,255,0.08)]",
          hover && "transition-all duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] hover:bg-zinc-900/80"
        )}
      >
        {children}
      </div>
    </div>
  )
}

export function CardHeader({ className, children }: { className?: string; children: React.ReactNode }) {
  return <div className={cn("flex items-center gap-3 mb-4", className)}>{children}</div>
}

export function CardTitle({ className, children }: { className?: string; children: React.ReactNode }) {
  return <h3 className={cn("text-white font-semibold tracking-tight", className)}>{children}</h3>
}

export function CardContent({ className, children }: { className?: string; children: React.ReactNode }) {
  return <div className={cn(className)}>{children}</div>
}
