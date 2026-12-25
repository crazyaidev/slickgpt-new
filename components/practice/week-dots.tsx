import { Check } from "lucide-react"

import type { Week } from "@/lib/practice/progress"
import { cn } from "@/lib/utils"

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]

/** Monday to Sunday. A day off is only a day off: nothing breaks and nothing is lost. */
export const WeekDots = ({ week, className }: { week: Week; className?: string }) => (
  <ol className={cn("grid grid-cols-7 gap-1.5", className)} aria-label="This week">
    {DAYS.map((day, index) => {
      const isToday = index === week.today
      const played = week.days[index]

      return (
        <li key={day} className="flex flex-col items-center gap-1.5">
          <span
            className={cn(
              "flex aspect-square w-full max-w-10 items-center justify-center rounded-full border-[3px]",
              played ? "border-mint-edge bg-mint text-ink" : "bg-field",
              isToday && !played && "border-dashed border-sun-edge",
            )}
          >
            {played ? <Check className="size-4" strokeWidth={4} aria-hidden /> : null}
          </span>
          <span className={cn("text-xs font-extrabold", isToday ? "text-foreground" : "text-muted-foreground")}>
            <span aria-hidden>{day.slice(0, 2)}</span>
            <span className="sr-only">
              {day}
              {isToday ? ", today" : ""}: {played ? "practiced" : "no practice"}
            </span>
          </span>
        </li>
      )
    })}
  </ol>
)
