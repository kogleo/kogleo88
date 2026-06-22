import { cn } from "@/lib/cn"

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string
  error?: string
}

export function Input({ className, label, error, id, ...props }: InputProps) {
  return (
    <div className="space-y-2">
      {label && (
        <label htmlFor={id} className="block text-sm font-medium text-white/70">
          {label}
        </label>
      )}
      <div className="p-[1px] rounded-xl bg-gradient-to-b from-white/10 to-white/5">
        <input
          id={id}
          className={cn(
            "w-full rounded-[calc(0.75rem-1px)] bg-zinc-900 px-4 py-3 text-sm text-white",
            "placeholder:text-white/30",
            "border-0 outline-none ring-0",
            "focus:ring-2 focus:ring-emerald-500/30 focus:bg-zinc-800",
            "transition-all duration-300",
            error && "ring-2 ring-red-500/30",
            className
          )}
          {...props}
        />
      </div>
      {error && <p className="text-xs text-red-400">{error}</p>}
    </div>
  )
}
