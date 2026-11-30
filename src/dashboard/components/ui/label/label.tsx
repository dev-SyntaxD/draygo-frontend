'use client';

import { forwardRef, type LabelHTMLAttributes } from 'react';
import { cn } from '@/dashboard/components/ui/cn';

export const Label = forwardRef<
  HTMLLabelElement,
  LabelHTMLAttributes<HTMLLabelElement>
>(function Label({ className, ...props }, ref) {
  return (
    <label
      ref={ref}
      className={cn('text-sm font-medium text-[var(--foreground)]', className)}
      data-slot="label"
      {...props}
    />
  );
});
