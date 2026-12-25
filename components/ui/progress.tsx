import type { ComponentProps } from "react"

import { cn } from "@/lib/utils"

/** The browser's own bar, in the colors of the app. */
export const Progress = ({ className, ...props }: ComponentProps<"progress">) => (
  <progress
    className={cn(
      "h-4 w-full appearance-none overflow-hidden rounded-full border-2 border-border bg-muted",
      "[&::-moz-progress-bar]:bg-mint [&::-webkit-progress-bar]:bg-muted [&::-webkit-progress-value]:rounded-full [&::-webkit-progress-value]:bg-mint",
      className,
    )}
    {...props}
  />
)
