import type { ReactNode } from "react"

interface SettingsCardProps {
  title: string
  text?: ReactNode
  children: ReactNode
}

export const SettingsCard = ({ title, text, children }: SettingsCardProps) => (
  <section className="wrap-anywhere rounded-[2rem] border border-border/70 bg-card/80 p-6 md:p-8">
    <h3 className="text-lg font-semibold">{title}</h3>
    {text ? <p className="mt-1 text-sm leading-6 text-muted-foreground">{text}</p> : null}
    <div className="mt-5">{children}</div>
  </section>
)
