import type { Metadata } from "next"
import type { ReactNode } from "react"
import Link from "next/link"
import { notFound } from "next/navigation"

import { ACCOUNTS } from "@/lib/accounts"

// Fill these in before anyone gets an account, and have a lawyer read the page once. While something in [brackets] is
// left, the page says that it is a draft.
const OWNER = "[Your name or company, and postal address]"
const CONTACT = "[Your email address]"
const DATABASE_REGION = "[Region of your Supabase project]"
const EMAIL_SERVICE = "[Your email service]"
const LAST_CHANGED = "[Date]"

const isDraft = [OWNER, CONTACT, DATABASE_REGION, EMAIL_SERVICE, LAST_CHANGED].some((text) => text.startsWith("["))

export const metadata: Metadata = { title: "Privacy" }

const Section = ({ title, children }: { title: string; children: ReactNode }) => (
  <section className="space-y-3">
    <h2 className="font-display text-xl">{title}</h2>
    {children}
  </section>
)

export default function PrivacyPage() {
  if (!ACCOUNTS) notFound()

  return (
    <main className="mx-auto min-h-dvh max-w-2xl space-y-8 bg-background px-5 py-12 leading-7 [&_ul]:list-disc [&_ul]:space-y-2 [&_ul]:pl-5">
      <header className="space-y-3">
        <h1 className="font-display text-4xl">Privacy</h1>
        <p className="text-muted-foreground">
          What this app stores about you, who gets it, and how you delete it. Last changed: {LAST_CHANGED}
        </p>
        {isDraft ? (
          <p role="note" className="rounded-2xl border-2 border-coral bg-coral-soft px-4 py-3">
            This page is a draft. Everything in [brackets] still has to be filled in.
          </p>
        ) : null}
      </header>

      <Section title="Who is responsible">
        <p>{OWNER}</p>
        <p>Questions? Write to {CONTACT}.</p>
      </Section>

      <Section title="What we store">
        <ul>
          <li>
            <strong>Your account:</strong> name, email address, country, time zone, when you joined, when you last signed in,
            and when you accepted this page. Also the internet address and the browser of each device on which you&apos;re
            signed in. Your password is stored in a form that nobody can read.
          </li>
          <li>
            <strong>What you make in the app:</strong> your agents, chats and documents.
          </li>
          <li>
            <strong>Your English practice:</strong> your chats with the invented clients, how they went, what a client
            remembers from them, the lines you keep, and your practice settings.
          </li>
          <li>
            <strong>How much AI you use:</strong> the time, the purpose and the cost of every request.
          </li>
          <li>
            <strong>In your browser:</strong> a cookie that keeps you signed in, and whether you like the app light or dark.
          </li>
        </ul>
        <p>We need all this to run the app for you. We show no ads and sell nothing about you.</p>
      </Section>

      <Section title="Who gets it">
        <ul>
          <li>
            <strong>OpenAI</strong> (USA) writes the answers. For that it gets your message, the earlier messages of the
            same chat, the instructions of your agent, and your documents if you ask about them. In the English practice it
            plays the clients, and gets what you write to them and what they remember. It doesn&apos;t get your
            name or email address, unless they are in a text. It gets a code instead, so that it can block a single person
            who breaks its rules. OpenAI keeps a copy for up to 30 days to check for abuse, in special cases longer,
            and doesn&apos;t train its AI with it.
          </li>
          <li>
            <strong>Supabase</strong> stores the data. Its servers for this app are here: {DATABASE_REGION}
          </li>
          <li>
            <strong>Vercel</strong> runs the website, and counts visits without cookies.
          </li>
          <li>
            <strong>{EMAIL_SERVICE}</strong> sends you codes and invitations.
          </li>
        </ul>
      </Section>

      <Section title="Who can read your chats">
        <p>
          You. The people who run the app see your name, your email address, when you joined and last signed in, and how
          much AI you use. The app never shows them your agents, chats or documents. Whoever looks after the database could
          open them there. We only do that if we have to fix a problem.
        </p>
        <p>
          The same goes for your English practice, with one exception: if you tap “That&apos;s unfair” after a chat, we get the
          message you choose, what the client said about it, how the AI judged it, and your note. We read it without your
          name. We also see how many people practice, as numbers.
        </p>
      </Section>

      <Section title="How long we keep it">
        <p>
          Until you delete it. If you delete your account, everything in it is deleted with it, at once. Backups and
          technical logs can still contain it for up to 7 days.
        </p>
      </Section>

      <Section title="What you can do">
        <p>
          In <Link href="/settings" className="underline underline-offset-4">Settings</Link> you can download everything,
          change it, or delete your account. The law may give you more rights, depending on where you live, such as
          complaining to an authority. For everything else, write to {CONTACT}.
        </p>
      </Section>

      <Section title="Age">
        <p>You have to be 18 or older to use this app.</p>
      </Section>
    </main>
  )
}
