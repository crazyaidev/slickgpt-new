import { Robot } from "@/components/game/robot"
import { cn } from "@/lib/utils"

export const Logo = ({ className }: { className?: string }) => (
  <div className={cn("flex items-center gap-3", className)}>
    <Robot seed="SlickGPT" className="size-10" />
    <span className="font-display text-2xl leading-none">SlickGPT</span>
  </div>
)
