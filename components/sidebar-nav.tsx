"use client"

import { useEffect, useRef } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { Bot, Database, Flag, Gamepad2, Home, LogOut, Settings, Users, type LucideIcon } from "lucide-react"

import { Logo } from "@/components/game/logo"
import { Tile, type Tone } from "@/components/game/parts"
import { ThemeToggle } from "@/components/theme-toggle"
import { Button } from "@/components/ui/button"
import { useToast } from "@/hooks/use-toast"
import { signOut } from "@/lib/auth"
import { describe } from "@/lib/errors"
import { useStore } from "@/lib/store"
import { cn } from "@/lib/utils"

interface NavigationItem {
  name: string
  href: string
  icon: LucideIcon
  tone: Tone
  matches: (pathname: string) => boolean
}

const dashboard: NavigationItem = {
  name: "Dashboard",
  href: "/",
  icon: Home,
  tone: "sun",
  matches: (pathname) => pathname === "/",
}

/** Needs an account, because what the clients remember is stored in the database. */
const practice: NavigationItem = {
  name: "English practice",
  href: "/practice",
  icon: Gamepad2,
  tone: "mint",
  matches: (pathname) => pathname.startsWith("/practice"),
}

const workspace: NavigationItem[] = [
  {
    name: "Agents",
    href: "/agents",
    icon: Bot,
    tone: "sky",
    matches: (pathname) => pathname.startsWith("/agents") || pathname.startsWith("/chat"),
  },
  {
    name: "RAG Pipeline",
    href: "/rag",
    icon: Database,
    tone: "grape",
    matches: (pathname) => pathname.startsWith("/rag"),
  },
  {
    name: "Settings",
    href: "/settings",
    icon: Settings,
    tone: "coral",
    matches: (pathname) => pathname.startsWith("/settings"),
  },
]

const forAdmins: NavigationItem[] = [
  {
    name: "Users",
    href: "/admin/users",
    icon: Users,
    tone: "sky",
    matches: (pathname) => pathname.startsWith("/admin/users"),
  },
  {
    name: "Practice reports",
    href: "/admin/practice",
    icon: Flag,
    tone: "mint",
    matches: (pathname) => pathname.startsWith("/admin/practice"),
  },
]

interface SidebarNavProps {
  /** Only matters on phones. From tablet size on, the menu is always there. */
  open: boolean
  onClose: () => void
}

export function SidebarNav({ open, onClose }: SidebarNavProps) {
  const pathname = usePathname()
  const account = useStore((state) => state.account)
  const { toast } = useToast()
  const firstLink = useRef<HTMLAnchorElement>(null)
  const items = [dashboard, ...(account ? [practice] : []), ...workspace, ...(account?.isAdmin ? forAdmins : [])]

  useEffect(() => {
    if (open) firstLink.current?.focus()
  }, [open])

  return (
    <>
      {open ? (
        <button
          type="button"
          aria-label="Close menu"
          className="fixed inset-0 z-30 bg-[oklch(0.15_0.05_285/0.6)] md:hidden"
          onClick={onClose}
        />
      ) : null}

      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r-2 bg-sidebar transition-transform md:visible md:translate-x-0",
          open ? "translate-x-0" : "invisible -translate-x-full",
        )}
      >
        <h1 className="flex h-18 shrink-0 items-center border-b-2 border-sidebar-border px-5 text-sidebar-foreground">
          <Logo />
        </h1>

        <nav className="flex-1 space-y-2.5 overflow-y-auto px-4 py-5">
          {items.map((item, index) => {
            const isActive = item.matches(pathname)

            return (
              <Link
                key={item.name}
                ref={index === 0 ? firstLink : undefined}
                href={item.href}
                onClick={onClose}
                aria-current={isActive ? "page" : undefined}
                className={cn(
                  "flex items-center gap-3 rounded-2xl p-2 text-[15px] font-extrabold outline-none focus-visible:ring-[3px] focus-visible:ring-ring",
                  isActive
                    ? "chunky bg-card text-card-foreground"
                    : "border-2 border-transparent text-sidebar-foreground transition-colors hover:bg-sidebar-accent",
                )}
              >
                <Tile icon={item.icon} tone={item.tone} size="sm" />
                {item.name}
              </Link>
            )
          })}
        </nav>

        <div className="shrink-0 border-t-2 border-sidebar-border p-4 text-sidebar-foreground">
          <div className="flex items-center justify-between">
            <span className="text-sm font-bold">Theme</span>
            <ThemeToggle />
          </div>
          {account ? (
            <div className="mt-2 flex items-center justify-between gap-2">
              <span className="truncate text-sm" title={account.email}>
                {account.email}
              </span>
              <Button
                variant="ghost"
                size="icon"
                className="shrink-0"
                aria-label="Sign out"
                title="Sign out"
                onClick={() =>
                  signOut().catch((error: unknown) =>
                    toast({ title: "You're still signed in", description: describe(error), variant: "destructive" }),
                  )
                }
              >
                <LogOut className="h-4 w-4" />
              </Button>
            </div>
          ) : null}
        </div>
      </aside>
    </>
  )
}
