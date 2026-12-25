import type { ComponentProps } from "react"

import { cn } from "@/lib/utils"

/** The browser's own bar, in the colors of the app. */
export const Progress = ({ className, ...props }: ComponentProps<"progress">) => (
  <progress
    className={cn(
      "h-2 w-full appearance-none overflow-hidden rounded-full bg-muted",
      "[&::-moz-progress-bar]:bg-primary [&::-webkit-progress-bar]:bg-muted [&::-webkit-progress-value]:bg-primary",
      className,
    )}
    {...props}
  />
)
