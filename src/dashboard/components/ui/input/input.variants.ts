import { cva, type VariantProps } from 'class-variance-authority';

export const inputVariants = cva(
  'flex w-full rounded-[var(--radius-md)] border border-[var(--input-border)] bg-[var(--input-bg)] px-3 text-sm text-[var(--foreground)] shadow-[var(--shadow-xs)] transition-[border-color,box-shadow,background] duration-[var(--transition-fast)] placeholder:text-[var(--muted-foreground)] hover:border-[var(--input-border)] hover:bg-[var(--input-bg)] focus-visible:border-[var(--hover)] focus-visible:bg-[var(--input-bg)] focus-visible:ring-2 focus-visible:ring-[var(--hover)]/15 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50',
  {
    variants: {
      size: {
        sm: 'h-[var(--control-height-sm)] text-xs',
        md: 'h-[var(--control-height-md)]',
        lg: 'h-[var(--control-height-lg)] text-base',
      },
      invalid: {
        true: 'border-[var(--danger)] focus-visible:ring-[var(--danger)]/20',
        false: '',
      },
    },
    defaultVariants: { size: 'md', invalid: false },
  },
);

export type InputVariantProps = VariantProps<typeof inputVariants>;
