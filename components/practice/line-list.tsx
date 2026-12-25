"use client"

import { useState, type ReactNode } from "react"
import { Archive, ArchiveRestore, Check, Copy, Handshake, Quote, Trash2 } from "lucide-react"

import { FormError } from "@/components/auth/fields"
import { useSubmit, useSubmitWithToast } from "@/components/auth/use-submit"
import { EmptyState, Panel, PanelTitle, Tag } from "@/components/game/parts"
import { Bubble } from "@/components/practice/bubble"
import { Face } from "@/components/practice/face"
import { useFreshAfterBack } from "@/components/practice/use-fresh-after-back"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useToast } from "@/hooks/use-toast"
import { deleteLine, markAsUsed, putAside, takeBack, type KeptLine } from "@/lib/data/practice"
import { PlainError } from "@/lib/errors"
import type { Comparison } from "@/lib/practice/overview"
import { MAX_ACTIVE } from "@/lib/practice/rules"
import { cn } from "@/lib/utils"

/** A kept line, with the name of the moment it's for. */
export type ShownLine = KeptLine & { skill: string }

const SHELVES = [
  { status: "active", name: "In practice", empty: "At the end of a chat, you can keep one line. It lands here, and later chats bring moments where it fits." },
  { status: "yours", name: "Yours", empty: "A line is yours once it has worked with two clients, a week or more apart." },
  { status: "parked", name: "Put aside", empty: "Lines that don't feel right go here. You can take them back at any time." },
] as const

export function LineList({ saved, comparisons }: { saved: ShownLine[]; comparisons: Comparison[] }) {
  const [lines, setLines] = useState(saved)
  const [toDelete, setToDelete] = useState<ShownLine>()
  const { busy, submit } = useSubmitWithToast()
  const { toast } = useToast()
  const isFull = lines.filter((line) => line.status === "active").length >= MAX_ACTIVE

  useFreshAfterBack()

  const change = (line: ShownLine, work: (line: KeptLine) => Promise<KeptLine>) =>
    submit(async () => {
      const changed = await work(line)
      setLines((all) => all.map((other) => (other.id === line.id ? { ...changed, skill: line.skill } : other)))
    })

  const back = (line: ShownLine) =>
    change(line, async (kept) => {
      if (isFull) throw new PlainError(`You're practicing ${MAX_ACTIVE} lines already. Put one aside first.`)
      return takeBack(kept)
    })

  return (
    <div className="space-y-6">
      <Tabs defaultValue="active" className="gap-5">
        <TabsList>
          {SHELVES.map(({ status, name }) => (
            <TabsTrigger key={status} value={status}>
              {name} ({lines.filter((line) => line.status === status).length})
            </TabsTrigger>
          ))}
        </TabsList>
        {SHELVES.map(({ status, name, empty }) => {
          const here = lines.filter((line) => line.status === status)

          return (
            <TabsContent key={status} value={status}>
              {here.length === 0 ? (
                <EmptyState icon={Quote} tone="grape" title={`${name}: nothing yet`}>
                  {empty}
                </EmptyState>
              ) : (
                <ul className="grid grid-cols-1 items-start gap-5 lg:grid-cols-2">
                  {here.map((line) => (
                    <Line key={line.id} line={line}>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={submit(async () => {
                          await navigator.clipboard.writeText(line.text)
                          toast({ title: "Copied" })
                        })}
                      >
                        <Copy />
                        Copy
                      </Button>
                      <Button variant="ghost" size="sm" disabled={busy} onClick={change(line, markAsUsed)}>
                        <Handshake />
                        Used it for real{line.used_for_real > 0 ? ` (${line.used_for_real})` : ""}
                      </Button>
                      {status === "active" ? (
                        <Button variant="ghost" size="sm" disabled={busy} onClick={change(line, putAside)}>
                          <Archive />
                          Put aside
                        </Button>
                      ) : status === "parked" ? (
                        <Button variant="ghost" size="sm" disabled={busy} onClick={back(line)}>
                          <ArchiveRestore />
                          Take back
                        </Button>
                      ) : null}
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        className="ml-auto text-muted-foreground"
                        disabled={busy}
                        aria-label="Delete this line"
                        title="Delete"
                        onClick={() => setToDelete(line)}
                      >
                        <Trash2 />
                      </Button>
                    </Line>
                  ))}
                </ul>
              )}
            </TabsContent>
          )
        })}
      </Tabs>

      {comparisons.length > 0 ? <ThenAndNow comparisons={comparisons} /> : null}

      <AlertDialog open={!!toDelete} onOpenChange={(open) => (open ? null : setToDelete(undefined))}>
        <AlertDialogContent>
          {toDelete ? (
            <DeleteLine
              line={toDelete}
              onDeleted={() => {
                setLines((all) => all.filter((line) => line.id !== toDelete.id))
                setToDelete(undefined)
              }}
            />
          ) : null}
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

function DeleteLine({ line, onDeleted }: { line: ShownLine; onDeleted: () => void }) {
  const { busy, error, submit } = useSubmit()

  return (
    <>
      <AlertDialogHeader>
        <AlertDialogTitle>Delete this line?</AlertDialogTitle>
        <AlertDialogDescription className="wrap-anywhere">“{line.text}” will be gone for good.</AlertDialogDescription>
      </AlertDialogHeader>
      <FormError>{error}</FormError>
      <AlertDialogFooter>
        <AlertDialogCancel>Keep it</AlertDialogCancel>
        <AlertDialogAction disabled={busy} onClick={submit(() => deleteLine(line.id).then(onDeleted))}>
          Delete
        </AlertDialogAction>
      </AlertDialogFooter>
    </>
  )
}

const Line = ({ line, children }: { line: ShownLine; children: ReactNode }) => (
  <li className="chunky rounded-3xl bg-card p-5">
    <p className="break-words text-lg font-extrabold leading-7">{line.text}</p>
    <div className="mt-3 flex flex-wrap gap-2">
      <Tag tone="sky">{line.skill}</Tag>
      <Tag tone={line.fits === "friendly" ? "coral" : "mint"}>
        {line.fits === "friendly" ? "For clients you know" : "Fits anyone"}
      </Tag>
    </div>
    <Dots line={line} />
    {line.before ? (
      <p className="mt-3 break-words text-sm font-semibold leading-6 text-muted-foreground">
        First you wrote: <s>{line.before}</s>
      </p>
    ) : null}
    {line.example && line.example !== line.text ? (
      <p className="mt-3 break-words text-sm font-semibold leading-6 text-muted-foreground">In the chat: “{line.example}”</p>
    ) : null}
    <div className="mt-4 flex flex-wrap items-center gap-1 border-t-2 border-dashed pt-3">{children}</div>
  </li>
)

/** The first dot: it has worked in a chat. The second one: it's yours. */
function Dots({ line }: { line: ShownLine }) {
  const reached = line.status === "yours" ? 2 : line.first_worked_at ? 1 : 0
  const says = ["Not used in a chat yet", "Worked in a chat. Once more with the other client, and it's yours", "Yours: it worked with both clients"][reached]

  return (
    <p className="mt-3 flex items-center gap-2 text-xs font-extrabold text-muted-foreground">
      <span className="flex gap-1" aria-hidden>
        {[1, 2].map((dot) => (
          <span
            key={dot}
            className={cn(
              "flex size-5 items-center justify-center rounded-full border-2",
              reached >= dot ? "border-mint-edge bg-mint text-ink" : "bg-field",
            )}
          >
            {reached >= dot ? <Check className="size-3" strokeWidth={4} /> : null}
          </span>
        ))}
      </span>
      {says}
    </p>
  )
}

/** The best proof that practice helps: the learner's own answers, weeks apart. */
const ThenAndNow = ({ comparisons }: { comparisons: Comparison[] }) => (
  <Panel>
    <PanelTitle>You, then and now</PanelTitle>
    <p className="mt-1 text-sm font-semibold leading-6 text-muted-foreground">
      Two clients asked you the same thing, a few weeks apart.
    </p>
    <div className="mt-5 space-y-6">
      {comparisons.map(({ question, answers }) => (
        <div key={question} className="grid grid-cols-1 gap-5 border-t-2 border-dashed pt-5 wrap-anywhere md:grid-cols-2">
          {answers.map(({ name, asked, said }, index) => (
            <div key={name} className="space-y-3">
              <p className="text-xs font-extrabold text-muted-foreground">{index === 0 ? "At the start" : "Weeks later"}</p>
              <div className="flex items-end gap-2">
                <Face who={name} className="size-9" />
                <Bubble>{asked}</Bubble>
              </div>
              <Bubble mine>{said}</Bubble>
            </div>
          ))}
        </div>
      ))}
    </div>
  </Panel>
)
