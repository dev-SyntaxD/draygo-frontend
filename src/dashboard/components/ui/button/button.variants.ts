import { cva, type VariantProps } from 'class-variance-authority';

export const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-[var(--radius-md)] text-sm font-medium transition-[color,background,border,box-shadow] duration-[var(--transition-fast)] focus-visible:ring-2 focus-visible:ring-[var(--ring)]/25 focus-visible:ring-offset-2 focus-visible:outline-none disabled:pointer-events-none disabled:opacity-50 cursor-pointer hover:cursor-pointer',
  {
    variants: {
      variant: {
        primary:
          'bg-[var(--button-bg)] text-[var(--button-text)] shadow-sm shadow-[var(--button-bg)]/20 hover:bg-[var(--button-hover)] hover:text-[var(--button-hover-text)] active:opacity-90',
        secondary:
          'border border-[var(--input-border)] bg-[var(--surface)] text-[var(--color-text)] shadow-none hover:bg-[var(--muted)] hover:border-[var(--input-border)]',
        ghost:
          'text-[var(--foreground)] hover:bg-[var(--hover-light)] hover:text-[var(--button-hover)]',
        danger: 'bg-[var(--button-hover)] text-white shadow-sm hover:opacity-90',
        link: 'h-auto p-0 text-[var(--primary)] underline-offset-4 hover:underline hover:text-[var(--button-hover)]',
      },
      size: {
        sm: 'h-[var(--control-height-sm)] px-3 text-xs',
        md: 'h-[var(--control-height-md)] px-4',
        lg: 'h-[var(--control-height-lg)] px-6 text-base',
        icon: 'h-[var(--control-height-md)] w-[var(--control-height-md)] p-0',
      },
    },
    defaultVariants: { variant: 'primary', size: 'md' },
  },
);

export type ButtonVariantProps = VariantProps<typeof buttonVariants>;
