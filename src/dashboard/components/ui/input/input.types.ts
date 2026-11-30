import type { InputHTMLAttributes } from 'react';
import type { InputVariantProps } from './input.variants';

export type InputProps = InputHTMLAttributes<HTMLInputElement> & InputVariantProps;
