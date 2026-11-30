'use client';

import { forwardRef } from 'react';
import { cn } from '@/dashboard/components/ui/cn';
import { inputVariants } from './input.variants';
import type { InputProps } from './input.types';

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { className, size, invalid, ...props },
  ref,
) {
  return (
    <input
      ref={ref}
      className={cn(inputVariants({ size, invalid }), className)}
      data-slot="input"
      {...props}
    />
  );
});
