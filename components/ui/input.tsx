import * as React from 'react'

import { cn } from '@/lib/utils'

/** The look of every field: text boxes, text areas and lists to choose from. */
export const fieldLook =
  'border-2 border-input bg-field text-foreground placeholder:text-muted-foreground transition-[color,border-color,box-shadow] outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/35 disabled:cursor-not-allowed disabled:opacity-60 aria-invalid:border-destructive'

function Input({ className, type, ...props }: React.ComponentProps<'input'>) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        fieldLook,
        'h-11 w-full min-w-0 rounded-2xl px-4 py-1 text-base file:inline-flex file:h-7 file:border-0 file:bg-transparent file:text-sm file:font-bold md:text-sm',
        className,
      )}
      {...props}
    />
  )
}

export { Input }
