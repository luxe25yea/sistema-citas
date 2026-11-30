import type { ButtonHTMLAttributes, ReactNode } from 'react'

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger'
export type ButtonSize = 'sm' | 'md'

const BASE =
  'inline-flex items-center justify-center gap-2 rounded-md font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-45 focus-visible:outline-offset-2'

const VARIANTS: Record<ButtonVariant, string> = {
  primary:
    'bg-brand text-white shadow-sm shadow-brand/15 hover:bg-brand-strong active:bg-brand-strong [data-theme=dark]:bg-[#17473f] [data-theme=dark]:hover:bg-[#205e56] [data-theme=dark]:active:bg-[#205e56]',
  secondary:
    'border border-line bg-surface text-ink hover:bg-elevated',
  ghost: 'text-muted hover:bg-elevated/60 hover:text-ink',
  danger:
    'border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 [data-theme=dark]:border-rose-500/30 [data-theme=dark]:bg-rose-500/10 [data-theme=dark]:text-rose-300 [data-theme=dark]:hover:bg-rose-500/20',
}

const SIZES: Record<ButtonSize, string> = {
  sm: 'px-3 py-1.5 text-[12px]',
  md: 'px-4 py-2.5 text-[13px]',
}

/** Clases reutilizables para cuando el "botón" es en realidad un <Link> */
export function buttonClass(variant: ButtonVariant = 'primary', size: ButtonSize = 'md', extra = ''): string {
  return `${BASE} ${VARIANTS[variant]} ${SIZES[size]} ${extra}`
}

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant
  size?: ButtonSize
  children: ReactNode
}

export function Button({ variant = 'primary', size = 'md', className = '', children, ...rest }: ButtonProps) {
  return (
    <button type="button" className={buttonClass(variant, size, className)} {...rest}>
      {children}
    </button>
  )
}
