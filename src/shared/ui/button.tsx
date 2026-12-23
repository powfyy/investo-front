import type { ComponentProps } from 'react'
import { Slot } from '@radix-ui/react-slot'
import { cva, type VariantProps } from 'class-variance-authority'
import { clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'

const styles = cva(
  'inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed',
  {
    variants: {
      variant: {
        default: 'bg-primary text-white hover:bg-primary-hover',
        outline: 'border border-line bg-panel hover:bg-muted',
        ghost: 'hover:bg-muted',
        danger: 'text-danger hover:bg-muted',
      },
      size: { default: 'min-h-11', sm: 'px-3 py-2', icon: 'size-10 p-0 shrink-0' },
    },
    defaultVariants: { variant: 'default', size: 'default' },
  },
)

export function Button({
  asChild,
  variant,
  size,
  className,
  ...props
}: ComponentProps<'button'> & VariantProps<typeof styles> & { asChild?: boolean }) {
  const Component = asChild ? Slot : 'button'
  return (
    <Component
      data-slot="button"
      className={twMerge(clsx(styles({ variant, size }), className))}
      {...props}
    />
  )
}
