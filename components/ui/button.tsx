import * as React from 'react'
import { Slot } from '@radix-ui/react-slot'
import { cva, type VariantProps } from 'class-variance-authority'

import { cn } from '@/lib/utils'

const solid = 'chunky pressable border-transparent font-extrabold hover:brightness-105'

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-2xl text-sm font-bold disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-4 shrink-0 [&_svg]:shrink-0 outline-none focus-visible:ring-ring focus-visible:ring-[3px] focus-visible:ring-offset-2 focus-visible:ring-offset-background aria-invalid:border-destructive",
  {
    variants: {
      variant: {
        default: cn(solid, 'bg-primary text-primary-foreground [--chunk:var(--primary-edge)]'),
        destructive: cn(solid, 'bg-destructive text-destructive-foreground [--chunk:var(--destructive-edge)]'),
        secondary: cn(solid, 'bg-secondary text-secondary-foreground [--chunk:var(--secondary-edge)]'),
        mint: cn(solid, 'bg-mint text-ink [--chunk:var(--mint-edge)]'),
        sky: cn(solid, 'bg-sky text-ink [--chunk:var(--sky-edge)]'),
        coral: cn(solid, 'bg-coral text-ink [--chunk:var(--coral-edge)]'),
        grape: cn(solid, 'bg-grape text-ink [--chunk:var(--grape-edge)]'),
        outline: 'chunky pressable bg-card text-card-foreground hover:bg-accent',
        ghost: 'transition-colors hover:bg-accent hover:text-accent-foreground',
        link: 'text-sky-ink underline-offset-4 hover:underline',
      },
      size: {
        default: 'h-10 px-4 py-2 has-[>svg]:px-3.5',
        sm: 'h-9 rounded-xl gap-1.5 px-3 has-[>svg]:px-2.5',
        lg: 'h-12 px-6 text-base has-[>svg]:px-5',
        xl: 'h-14 px-7 text-lg has-[>svg]:px-6',
        icon: 'size-10',
        'icon-sm': 'size-9 rounded-xl',
        'icon-lg': 'size-12',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  },
)

function Button({
  className,
  variant,
  size,
  asChild = false,
  ...props
}: React.ComponentProps<'button'> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean
  }) {
  const Comp = asChild ? Slot : 'button'

  return (
    <Comp
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }
