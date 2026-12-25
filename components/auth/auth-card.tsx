import type { ReactNode } from "react"

interface AuthCardProps {
  title: string
  text?: ReactNode
  children: ReactNode
  footer?: ReactNode
}

export function AuthCard({ title, text, children, footer }: AuthCardProps) {
  return (
    <>
      <div className="wrap-anywhere rounded-[2rem] border border-border/70 bg-card/80 p-6 sm:p-8">
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        {text ? <p className="mt-2 text-sm leading-6 text-muted-foreground">{text}</p> : null}
        <div className="mt-6">{children}</div>
      </div>
      {footer ? <div className="mt-6 text-center text-sm text-muted-foreground">{footer}</div> : null}
    </>
  )
}
