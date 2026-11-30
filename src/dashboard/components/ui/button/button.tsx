'use client';

import { Slot } from '@radix-ui/react-slot';
import { Loader2 } from 'lucide-react';
import { forwardRef } from 'react';
import { cn } from '@/dashboard/components/ui/cn';
import { buttonVariants } from './button.variants';
import type { ButtonProps } from './button.types';

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  {
    className,
    variant,
    size,
    loading,
    disabled,
    leftIcon: LeftIcon,
    rightIcon: RightIcon,
    asChild = false,
    type = 'button',
    children,
    ...props
  },
  ref,
) {
  const Comp = asChild ? Slot : 'button';

  return (
    <Comp
      ref={ref}
      type={asChild ? undefined : type}
      className={cn(buttonVariants({ variant, size }), className)}
      disabled={asChild ? undefined : loading || disabled}
      aria-busy={asChild ? undefined : loading}
      data-slot="button"
      {...props}
    >
      {asChild ? (
        children
      ) : (
        <>
          {loading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : null}
          {!loading && LeftIcon ? (
            <LeftIcon className="h-4 w-4 shrink-0" aria-hidden />
          ) : null}
          {children}
          {!loading && RightIcon ? (
            <RightIcon className="h-4 w-4 shrink-0" aria-hidden />
          ) : null}
        </>
      )}
    </Comp>
  );
});
