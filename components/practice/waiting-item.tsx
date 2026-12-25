import Link from "next/link"
import { ArrowLeftRight, ArrowRight } from "lucide-react"

import { Tag, Tile } from "@/components/game/parts"
import { Face } from "@/components/practice/face"
import { KINDS } from "@/components/practice/kinds"
import type { Waiting } from "@/lib/practice/overview"

/** Somebody who waits for an answer. */
export const WaitingItem = ({ waiting }: { waiting: Waiting }) => {
  const { episode, kind, title, client, preview, minutes, isOpen } = waiting

  return (
    <Link
      href={`/practice/${episode}`}
      className="chunky pressable flex items-center gap-4 rounded-3xl bg-card p-4 outline-none hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring"
    >
      {client ? <Face who={client.id} className="size-14" /> : <Tile icon={ArrowLeftRight} tone="grape" size="lg" className="size-14" />}
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className="font-display text-lg leading-tight">{client?.name ?? title}</span>
          <Tag tone={KINDS[kind].tone}>{KINDS[kind].name}</Tag>
        </span>
        <span className="mt-1 line-clamp-2 text-sm font-semibold leading-5 text-muted-foreground">{preview}</span>
        <span className="mt-1 block text-xs font-extrabold">
          {isOpen ? "Go on where you stopped" : minutes === 1 ? "About a minute" : `About ${minutes} minutes`}
        </span>
      </span>
      <ArrowRight className="size-5 shrink-0" strokeWidth={3} aria-hidden />
    </Link>
  )
}
