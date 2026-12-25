import Link from "next/link"
import { ArrowRight } from "lucide-react"

import { Panel, Tag } from "@/components/game/parts"
import { Face } from "@/components/practice/face"
import { WaitingItem } from "@/components/practice/waiting-item"
import { WeekDots } from "@/components/practice/week-dots"
import { Button } from "@/components/ui/button"
import { openPractice } from "@/lib/practice/server"

/** The English practice on the dashboard. */
export async function WaitingCard() {
  const { isNew, waiting, week } = (await openPractice()).overview
  const [first, ...others] = waiting

  return (
    <Panel className="flex flex-col justify-between gap-5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <Tag tone="mint">English practice</Tag>
          <h2 className="mt-2 font-display text-2xl leading-tight md:text-3xl">
            {isNew ? "You've got a message" : first ? "Somebody wrote to you" : "That's everyone for today"}
          </h2>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">
            {isNew
              ? "Practice everyday English with clients who remember you. A few minutes are enough."
              : first
                ? others.length === 0
                  ? "A few minutes are enough."
                  : `And ${others.length === 1 ? "one more is" : `${others.length} more are`} waiting after that.`
                : "Come back tomorrow, or look around on the map."}
          </p>
        </div>
        {first ? null : <Face who="josie" mood="happy" className="size-20" />}
      </div>

      {first ? <WaitingItem waiting={first} /> : null}
      {isNew ? null : <WeekDots week={week} />}

      <Button variant="outline" size="lg" className="w-fit" asChild>
        <Link href="/practice">
          Open the map
          <ArrowRight />
        </Link>
      </Button>
    </Panel>
  )
}

export const WaitingCardPlaceholder = () => (
  <Panel className="min-h-80" role="status" aria-label="Loading the English practice">
    <Tag tone="mint">English practice</Tag>
  </Panel>
)
