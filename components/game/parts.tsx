import type { ComponentProps, ReactNode } from "react"
import type { LucideIcon } from "lucide-react"

import { cn } from "@/lib/utils"

/** The five colors of the game. Written out in full, because Tailwind only finds whole class names. */
export const TONES = {
  sun: { fill: "bg-sun text-ink", edge: "[--chunk:var(--sun-edge)]", soft: "bg-sun-soft text-sun-ink" },
  mint: { fill: "bg-mint text-ink", edge: "[--chunk:var(--mint-edge)]", soft: "bg-mint-soft text-mint-ink" },
  sky: { fill: "bg-sky text-ink", edge: "[--chunk:var(--sky-edge)]", soft: "bg-sky-soft text-sky-ink" },
  coral: { fill: "bg-coral text-ink", edge: "[--chunk:var(--coral-edge)]", soft: "bg-coral-soft text-coral-ink" },
  grape: { fill: "bg-grape text-ink", edge: "[--chunk:var(--grape-edge)]", soft: "bg-grape-soft text-grape-ink" },
} as const

export type Tone = keyof typeof TONES

/** A card that lies on the board. */
export const Panel = ({ className, ...props }: ComponentProps<"section">) => (
  <section className={cn("chunky rounded-3xl bg-card p-5 text-card-foreground md:p-6", className)} {...props} />
)

export const PanelTitle = ({ className, ...props }: ComponentProps<"h3">) => (
  <h3 className={cn("font-display text-xl leading-tight", className)} {...props} />
)

interface TileProps {
  icon: LucideIcon
  tone?: Tone
  size?: "sm" | "md" | "lg"
  className?: string
}

/** A colored square with a picture in it. */
export function Tile({ icon: Icon, tone = "sun", size = "md", className }: TileProps) {
  const look = {
    sm: "size-9 rounded-xl [&>svg]:size-4",
    md: "size-11 rounded-2xl [&>svg]:size-5",
    lg: "size-16 rounded-3xl [&>svg]:size-8",
  }[size]

  return (
    <span
      className={cn(
        "flex shrink-0 items-center justify-center shadow-[0_3px_0_0_var(--chunk)]",
        look,
        TONES[tone].fill,
        TONES[tone].edge,
        className,
      )}
    >
      <Icon strokeWidth={2.5} aria-hidden />
    </span>
  )
}

/** A small round label. */
export const Tag = ({ tone = "sun", className, ...props }: ComponentProps<"span"> & { tone?: Tone }) => (
  <span
    className={cn(
      "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-extrabold [&>svg]:size-3.5",
      TONES[tone].soft,
      className,
    )}
    {...props}
  />
)

interface CounterProps {
  icon: LucideIcon
  tone: Tone
  value: ReactNode
  label: string
}

/** One number, like on the edge of a game screen. */
export const Counter = ({ icon, tone, value, label }: CounterProps) => (
  <div className="flex items-center gap-3 rounded-2xl border-2 bg-field p-3 pr-4">
    <Tile icon={icon} tone={tone} />
    <div className="min-w-0">
      <p className="truncate font-display text-2xl leading-none">{value}</p>
      <p className="mt-1 text-xs font-bold text-muted-foreground">{label}</p>
    </div>
  </div>
)

interface EmptyStateProps {
  icon: LucideIcon
  tone?: Tone
  title: string
  children: ReactNode
  action?: ReactNode
}

/** What a page shows while there is nothing on it. */
export const EmptyState = ({ icon, tone = "sky", title, children, action }: EmptyStateProps) => (
  <div className="flex min-h-72 flex-col items-center justify-center rounded-3xl border-[3px] border-dashed bg-card/60 px-6 py-12 text-center">
    <Tile icon={icon} tone={tone} size="lg" className="motion-safe:animate-bob" />
    <h3 className="mt-6 font-display text-2xl">{title}</h3>
    <p className="mt-2 max-w-md text-sm leading-6 text-muted-foreground">{children}</p>
    {action ? <div className="mt-6">{action}</div> : null}
  </div>
)
