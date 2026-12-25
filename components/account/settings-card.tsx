import type { ReactNode } from "react"

import { Panel, PanelTitle } from "@/components/game/parts"

interface SettingsCardProps {
  title: string
  text?: ReactNode
  children: ReactNode
}

export const SettingsCard = ({ title, text, children }: SettingsCardProps) => (
  <Panel className="wrap-anywhere">
    <PanelTitle>{title}</PanelTitle>
    {text ? <p className="mt-1 text-sm leading-6 text-muted-foreground">{text}</p> : null}
    <div className="mt-5">{children}</div>
  </Panel>
)
