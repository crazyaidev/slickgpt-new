import Link from "next/link"
import { ArrowRight, BookOpen, Heart, Quote, Star, type LucideIcon } from "lucide-react"

import { AppShell } from "@/components/app-shell"
import { Panel, PanelTitle, Tag, Tile, type Tone } from "@/components/game/parts"
import { Bubble } from "@/components/practice/bubble"
import { Face } from "@/components/practice/face"
import { QuestMap } from "@/components/practice/quest-map"
import { WaitingItem } from "@/components/practice/waiting-item"
import { WeekDots } from "@/components/practice/week-dots"
import { Button } from "@/components/ui/button"
import type { Overview, Waiting } from "@/lib/practice/overview"
import type { Friend } from "@/lib/practice/progress"
import { cn } from "@/lib/utils"

const TITLE = "English practice"
const DESCRIPTION = "Short chats with clients who remember you."
const HEARTS = 3

/** The start page of the practice. */
export const PracticeHome = ({ overview }: { overview: Overview }) =>
  overview.isNew && overview.waiting[0] ? <FirstVisit first={overview.waiting[0]} /> : <Home {...overview} />

/** Nobody reads instructions. So the first thing is a message, and the way to learn the game is to answer it. */
const FirstVisit = ({ first }: { first: Waiting }) => (
  <AppShell title={TITLE} description={DESCRIPTION}>
    <Panel className="mx-auto flex max-w-xl flex-col items-center gap-5 p-6 text-center md:p-10">
      <Face who={first.client!.id} className="size-28 motion-safe:animate-bob" />
      <div>
        <Tag tone="coral">New message</Tag>
        <h1 className="mt-3 font-display text-3xl leading-tight">{first.client!.name} wrote to you</h1>
      </div>
      <Bubble className="max-w-full text-base">{first.preview}</Bubble>
      <Button size="xl" className="w-full max-w-xs" asChild>
        <Link href={`/practice/${first.episode}`}>
          Answer her
          <ArrowRight />
        </Link>
      </Button>
      <ul className="space-y-2 border-t-2 border-dashed pt-5 text-left text-sm font-semibold leading-6 text-muted-foreground">
        <li>Write the way you&apos;d write to a real client. Afterwards you see what your message did, from the other side.</li>
        <li>
          The clients are invented, and an AI from OpenAI plays them. What you write here goes to OpenAI, so please leave out
          anything private.
        </li>
      </ul>
    </Panel>
  </AppShell>
)

function Home({ waiting, ping, isComplete, steps, friends, week, daysAWeek, lines, isAdmin }: Overview) {
  const finished = steps.filter(({ state }) => state === "won" || state === "done").length
  const stars = steps.filter(({ state }) => state === "won").length
  const played = week.days.filter(Boolean).length

  return (
    <AppShell title={TITLE} description={DESCRIPTION}>
      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <div className="space-y-6">
          {waiting.length > 0 ? (
            <section className="space-y-3" aria-label="Waiting for you">
              <h2 className="font-display text-2xl">
                {waiting.length === 1 ? "Somebody is waiting for you" : "They're waiting for you"}
              </h2>
              {waiting.map((item) => (
                <WaitingItem key={item.episode} waiting={item} />
              ))}
            </section>
          ) : (
            <Panel className="flex items-center gap-4">
              <Face who="dan" mood="happy" className="size-16" />
              <div>
                <PanelTitle>That&apos;s everyone for today</PanelTitle>
                <p className="mt-1 text-sm font-semibold leading-6 text-muted-foreground">
                  A break helps you remember.{" "}
                  {ping ? (
                    <Link href={`/practice/${ping.episode}`} className="font-extrabold text-foreground underline underline-offset-4">
                      One more quick message?
                    </Link>
                  ) : null}
                </p>
              </div>
            </Panel>
          )}

          <Panel>
            <div className="mb-7 flex flex-wrap items-center justify-between gap-3">
              <div>
                <PanelTitle>{isComplete ? "You've played the whole story" : "Your way through the story"}</PanelTitle>
                <p className="mt-1 text-sm font-semibold text-muted-foreground">
                  {isComplete
                    ? "Quick messages keep coming, and you can play every chapter again."
                    : isAdmin
                      ? "As an admin you can open every chapter at any time."
                      : "One new chapter a day."}
                </p>
              </div>
              <div className="flex gap-2">
                <Tag tone="sky">
                  {finished} of {steps.length}
                </Tag>
                <Tag tone="sun" aria-label={`${stars} stars`}>
                  <Star className="fill-current" aria-hidden />
                  {stars}
                </Tag>
              </div>
            </div>
            <QuestMap steps={steps} isAdmin={isAdmin} />
          </Panel>
        </div>

        <div className="space-y-6">
          <Panel>
            <PanelTitle>This week</PanelTitle>
            <WeekDots week={week} className="mt-4" />
            <p className="mt-4 text-sm font-semibold leading-6 text-muted-foreground">
              {played >= daysAWeek
                ? `You wanted ${daysAWeek === 1 ? "one day" : `${daysAWeek} days`} this week. Done!`
                : `${played} of the ${daysAWeek === 1 ? "one day" : `${daysAWeek} days`} you want to practice.`}{" "}
              {week.weeks > 1 ? `Weeks with practice so far: ${week.weeks}.` : null}
            </p>
          </Panel>

          <Panel>
            <PanelTitle>Your clients</PanelTitle>
            <ul className="mt-4 space-y-4">
              {friends.map((friend) => (
                <Client key={friend.id} {...friend} />
              ))}
            </ul>
          </Panel>

          <Shelf
            href="/practice/lines"
            icon={Quote}
            tone="grape"
            title="My lines"
            text={
              lines.active + lines.yours === 0
                ? "Keep a line after a chat, and it lands here."
                : `${lines.active} in practice, ${lines.yours} ${lines.yours === 1 ? "is" : "are"} yours for good.`
            }
          />
          <Shelf href="/practice/phrases" icon={BookOpen} tone="sky" title="Phrase book" text="What people really write, sorted by moment." />
        </div>
      </div>
    </AppShell>
  )
}

const Client = ({ id, name, label, hearts }: Friend) => (
  <li className="flex items-center gap-3">
    <Face who={id} mood={hearts === HEARTS ? "happy" : label === "Gone quiet" ? "unsure" : "calm"} className="size-14" />
    <div className="min-w-0 flex-1">
      <p className="font-display text-lg leading-tight">{name}</p>
      <p className="text-sm font-bold text-muted-foreground">
        {label === "Gone quiet" ? "Quiet right now. Back in a few days." : label === "New" ? "You haven't met yet" : label}
      </p>
    </div>
    <span className="flex gap-1" role="img" aria-label={`${hearts} of ${HEARTS} hearts`}>
      {Array.from({ length: HEARTS }, (_, index) => (
        <Heart
          key={index}
          className={cn("size-5", index < hearts ? "fill-coral text-coral-edge" : "text-edge")}
          strokeWidth={2.5}
        />
      ))}
    </span>
  </li>
)

interface ShelfProps {
  href: string
  icon: LucideIcon
  tone: Tone
  title: string
  text: string
}

const Shelf = ({ href, icon, tone, title, text }: ShelfProps) => (
  <Link
    href={href}
    className="chunky pressable flex items-center gap-4 rounded-3xl bg-card p-5 outline-none hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring"
  >
    <Tile icon={icon} tone={tone} />
    <span className="min-w-0 flex-1">
      <span className="block font-display text-lg leading-tight">{title}</span>
      <span className="block text-sm font-semibold leading-5 text-muted-foreground">{text}</span>
    </span>
    <ArrowRight className="size-5 shrink-0" strokeWidth={3} aria-hidden />
  </Link>
)
