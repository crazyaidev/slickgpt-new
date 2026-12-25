"use client"

import { useEffect, useRef } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { Bot, Database, Home, LogOut, Settings, Users } from "lucide-react"

import { ThemeToggle } from "@/components/theme-toggle"
import { Button } from "@/components/ui/button"
import { useToast } from "@/hooks/use-toast"
import { signOut } from "@/lib/auth"
import { describe } from "@/lib/errors"
import { useStore } from "@/lib/store"
import { cn } from "@/lib/utils"

const navigation = [
  {
    name: "Dashboard",
    href: "/",
    icon: Home,
    matches: (pathname: string) => pathname === "/",
  },
  {
    name: "Agents",
    href: "/agents",
    icon: Bot,
    matches: (pathname: string) =>
      pathname.startsWith("/agents") || pathname.startsWith("/chat"),
  },
  {
    name: "RAG Pipeline",
    href: "/rag",
    icon: Database,
    matches: (pathname: string) => pathname.startsWith("/rag"),
  },
  {
    name: "Settings",
    href: "/settings",
    icon: Settings,
    matches: (pathname: string) => pathname.startsWith("/settings"),
  },
]

const forAdmins = {
  name: "Users",
  href: "/admin/users",
  icon: Users,
  matches: (pathname: string) => pathname.startsWith("/admin"),
}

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

  useEffect(() => {
    if (open) firstLink.current?.focus()
  }, [open])

  return (
    <>
      {open ? (
        <button
          type="button"
          aria-label="Close menu"
          className="fixed inset-0 z-30 bg-black/45 md:hidden"
          onClick={onClose}
        />
      ) : null}

      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-border bg-sidebar transition-transform md:visible md:translate-x-0",
          open ? "translate-x-0" : "invisible -translate-x-full",
        )}
      >
        <div className="flex h-16 shrink-0 items-center gap-3 border-b border-sidebar-border px-6">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary">
            <Bot className="h-5 w-5 text-primary-foreground" />
          </div>
          <div>
            <h1 className="text-lg font-semibold text-sidebar-foreground">
              SlickGPT
            </h1>
          </div>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
          {[...navigation, ...(account?.isAdmin ? [forAdmins] : [])].map((item, index) => {
            const isActive = item.matches(pathname)

            return (
              <Link
                key={item.name}
                ref={index === 0 ? firstLink : undefined}
                href={item.href}
                onClick={onClose}
                className={cn(
                  "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                  isActive
                    ? "bg-sidebar-accent text-sidebar-accent-foreground"
                    : "text-sidebar-foreground hover:bg-sidebar-accent/50 hover:text-sidebar-accent-foreground",
                )}
              >
                <item.icon className="h-5 w-5" />
                {item.name}
              </Link>
            )
          })}
        </nav>

        <div className="shrink-0 border-t border-sidebar-border p-4">
          <div className="flex items-center justify-between">
            <span className="text-sm text-sidebar-foreground">Theme</span>
            <ThemeToggle />
          </div>
          {account ? (
            <div className="mt-2 flex items-center justify-between gap-2">
              <span className="truncate text-sm text-sidebar-foreground" title={account.email}>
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
