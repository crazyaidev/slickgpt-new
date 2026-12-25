"use client"

import { useState, type ReactNode } from "react"
import Form from "next/form"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Search, UserPlus } from "lucide-react"

import { ManageUser } from "@/components/admin/manage-user"
import { AppShell } from "@/components/app-shell"
import { EmailField, FormError, SubmitButton } from "@/components/auth/fields"
import { useSubmit } from "@/components/auth/use-submit"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { useToast } from "@/hooks/use-toast"
import { PlainError, readError } from "@/lib/errors"
import type { Database } from "@/lib/supabase/database"
import { inDollars } from "@/lib/utils"

export type User = Database["public"]["Functions"]["admin_list_users"]["Returns"][number]

export async function changeUser(change: object) {
  const response = await fetch("/api/admin/users", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(change),
  })

  if (!response.ok) throw new PlainError(await readError(response))
}

export const toName = (user: User) => (user.display_name ? `Name: ${user.display_name}` : "No name yet")

export const isBlocked = (user: User) => Date.parse(user.banned_until) > Date.now()

const toDay = (time: string) =>
  new Date(time).toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" })

interface UserListProps {
  users: User[]
  ownId: string
  search: string
  page: number
  pages: number
  total: number
}

export function UserList({ users, ownId, search, page, pages, total }: UserListProps) {
  return (
    <AppShell
      title="Users"
      description="Shows accounts only, never what is stored in them."
      action={<Invite />}
      contentClassName="max-w-5xl space-y-6"
    >
      <Form action="/admin/users" className="flex gap-3">
        <Input
          name="search"
          type="search"
          defaultValue={search}
          placeholder="Name or email"
          aria-label="Search by name or email"
          className="h-12 rounded-2xl border-border/70 bg-background/60"
        />
        <Button type="submit" variant="outline" className="h-12 rounded-2xl px-5">
          <Search className="h-4 w-4" />
          Search
        </Button>
      </Form>

      <p className="text-sm text-muted-foreground">{total === 1 ? "1 account" : `${total} accounts`}</p>

      <ul className="divide-y divide-border/70 rounded-[2rem] border border-border/70 bg-card/80 empty:hidden">
        {users.map((user) => (
          <li key={user.id} className="wrap-anywhere flex flex-wrap items-center justify-between gap-4 p-5">
            <div className="min-w-0 flex-1 basis-60">
              {/* The address comes first, because everyone can choose any name, also somebody else's address. */}
              <p className="flex flex-wrap items-center gap-2 font-medium">
                {user.email}
                {user.role === "admin" ? <Badge variant="secondary">Admin</Badge> : null}
                {isBlocked(user) ? <Badge variant="destructive">Blocked</Badge> : null}
              </p>
              <p className="text-sm text-muted-foreground">{toName(user)}</p>
            </div>
            <dl className="grid grid-cols-3 gap-4 text-sm">
              <Fact name="Joined">{toDay(user.created_at)}</Fact>
              <Fact name="Last sign-in">{user.last_sign_in_at ? toDay(user.last_sign_in_at) : "Never"}</Fact>
              <Fact name="AI this month">
                {inDollars(user.ai_used_micros / 1_000_000)} of {inDollars(user.ai_allowance_cents / 100)}
              </Fact>
            </dl>
            <ManageUser user={user} isMe={user.id === ownId} />
          </li>
        ))}
      </ul>

      {pages > 1 ? (
        <nav className="flex items-center justify-center gap-4 text-sm" aria-label="Pages">
          {page > 1 ? <PageLink search={search} page={page - 1}>Newer</PageLink> : null}
          Page {page} of {pages}
          {page < pages ? <PageLink search={search} page={page + 1}>Older</PageLink> : null}
        </nav>
      ) : null}
    </AppShell>
  )
}

const Fact = ({ name, children }: { name: string; children: ReactNode }) => (
  <div>
    <dt className="text-xs text-muted-foreground">{name}</dt>
    <dd>{children}</dd>
  </div>
)

const PageLink = ({ search, page, children }: { search: string; page: number; children: string }) => (
  <Button asChild variant="outline" className="rounded-full">
    <Link href={{ pathname: "/admin/users", query: { ...(search && { search }), page } }}>{children}</Link>
  </Button>
)

function Invite() {
  const [open, setOpen] = useState(false)
  const [email, setEmail] = useState("")
  const { busy, error, submit } = useSubmit()
  const { toast } = useToast()
  const router = useRouter()

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="rounded-2xl px-5">
          <UserPlus className="h-4 w-4" />
          Invite
        </Button>
      </DialogTrigger>
      <DialogContent className="rounded-[2rem]">
        <DialogHeader>
          <DialogTitle>Invite someone</DialogTitle>
          <DialogDescription>They get an email that explains how to set a password and sign in.</DialogDescription>
        </DialogHeader>
        <form
          className="space-y-5"
          onSubmit={submit(async () => {
            await changeUser({ action: "invite", email })
            toast({ title: "Invitation sent", description: email })
            setOpen(false)
            setEmail("")
            router.refresh()
          })}
        >
          <EmailField value={email} onChange={setEmail} />
          <FormError>{error}</FormError>
          <SubmitButton busy={busy}>Send invitation</SubmitButton>
        </form>
      </DialogContent>
    </Dialog>
  )
}
