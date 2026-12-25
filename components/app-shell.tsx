"use client"

import { useState, type ReactNode } from "react"
import { Menu } from "lucide-react"

import { SidebarNav } from "@/components/sidebar-nav"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

interface AppShellProps {
  title: string
  description?: string
  action?: ReactNode
  children: ReactNode
  fullBleed?: boolean
  contentClassName?: string
}

export function AppShell({
  title,
  description,
  action,
  children,
  fullBleed = false,
  contentClassName,
}: AppShellProps) {
  const [menuOpen, setMenuOpen] = useState(false)

  return (
    <div
      className="fixed inset-0 flex overflow-hidden bg-background text-foreground"
      onKeyDown={(event) => {
        if (event.key === "Escape") setMenuOpen(false)
      }}
    >
      <SidebarNav open={menuOpen} onClose={() => setMenuOpen(false)} />

      <main className="flex min-w-0 flex-1 flex-col overflow-hidden md:ml-64">
        <header className="flex min-h-16 shrink-0 items-center justify-between gap-3 border-b border-border bg-card px-4 md:gap-4 md:px-8">
          <div className="flex min-w-0 items-center gap-1">
            <Button
              variant="ghost"
              size="icon"
              className="-ml-2 shrink-0 rounded-full md:hidden"
              onClick={() => setMenuOpen(true)}
              aria-label="Open menu"
              aria-expanded={menuOpen}
            >
              <Menu className="h-5 w-5" />
            </Button>

            <div className="min-w-0">
              <h2 className="truncate text-lg font-semibold text-foreground md:text-xl">
                {title}
              </h2>
              {description ? (
                <p className="hidden truncate text-sm text-muted-foreground sm:block">
                  {description}
                </p>
              ) : null}
            </div>
          </div>

          {action ? <div className="shrink-0">{action}</div> : null}
        </header>

        <div className={cn("flex-1 overflow-y-auto", fullBleed ? "p-0" : "p-4 md:p-8")}>
          <div
            className={cn(
              fullBleed ? "h-full" : "mx-auto w-full max-w-7xl",
              contentClassName,
            )}
          >
            {children}
          </div>
        </div>
      </main>
    </div>
  )
}
