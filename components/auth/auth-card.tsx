import type { ReactNode } from "react"

import { Panel } from "@/components/game/parts"

interface AuthCardProps {
  title: string
  text?: ReactNode
  children: ReactNode
  footer?: ReactNode
}

export function AuthCard({ title, text, children, footer }: AuthCardProps) {
  return (
    <>
      <Panel className="wrap-anywhere p-6 sm:p-8 md:p-8">
        <h1 className="font-display text-3xl leading-tight">{title}</h1>
        {text ? <p className="mt-2 text-sm leading-6 text-muted-foreground">{text}</p> : null}
        <div className="mt-6">{children}</div>
      </Panel>
      {footer ? <div className="mt-6 text-center text-sm text-muted-foreground">{footer}</div> : null}
    </>
  )
}
