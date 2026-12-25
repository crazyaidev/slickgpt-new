import * as React from 'react'

import { fieldLook } from '@/components/ui/input'
import { cn } from '@/lib/utils'

function Textarea({ className, ...props }: React.ComponentProps<'textarea'>) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        fieldLook,
        'flex field-sizing-content min-h-16 w-full rounded-2xl px-4 py-3 text-base md:text-sm',
        className,
      )}
      {...props}
    />
  )
}

export { Textarea }
