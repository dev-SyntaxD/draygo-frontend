import type { LucideIcon } from 'lucide-react';
import type { ButtonHTMLAttributes } from 'react';
import type { ButtonVariantProps } from './button.variants';

export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> &
  ButtonVariantProps & {
    loading?: boolean;
    leftIcon?: LucideIcon;
    rightIcon?: LucideIcon;
    asChild?: boolean;
  };
