'use client';

// Fallback address search: the Draygo API's own (GET /geo/autocomplete), used when Google Places
// is not available (no key, blocked for this domain). Same props, look and selection result as the
// Google one.

import { useEffect, useRef, useState } from 'react';
import { MapPin } from 'lucide-react';
import { Input } from '@/dashboard/components/ui/input';
import type { InputProps } from '@/dashboard/components/ui/input';
import { cn } from '@/dashboard/components/ui/cn';
import type { ExtractedLocationData } from '@/dashboard/lib/google-maps';
import { addressSuggestions, type AddressSuggestion } from '@/lib/draygo-api';

export interface ApiAddressAutocompleteProps extends Omit<
  InputProps,
  'value' | 'onChange' | 'defaultValue'
> {
  value: string;
  onChange: (value: string) => void;
  onLocationSelect?: (data: ExtractedLocationData) => void;
  placeholder?: string;
  disabled?: boolean;
}

function toLocation(s: AddressSuggestion): ExtractedLocationData {
  return {
    address: s.label,
    city: s.city ?? '',
    // The address search returns the 2-letter state code.
    state: s.state ?? '',
    country: 'United States',
    stateCode: s.state ?? '',
    countryCode: 'US',
    zipcode: s.zip ?? '',
    latitude: s.lat,
    longitude: s.lng,
  };
}

export function ApiAddressAutocomplete({
  value,
  onChange,
  onLocationSelect,
  placeholder = 'Enter address',
  disabled = false,
  className,
  ...props
}: ApiAddressAutocompleteProps) {
  const [items, setItems] = useState<AddressSuggestion[]>([]);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [error, setError] = useState('');
  const wrapRef = useRef<HTMLDivElement>(null);
  // Suggestions are fetched only for text the user typed, not for a value they just picked.
  const typed = useRef(false);

  useEffect(() => {
    const text = value.trim();
    if (!typed.current || text.length < 3) {
      setItems([]);
      return;
    }
    let cancelled = false;
    const timer = window.setTimeout(() => {
      addressSuggestions(text)
        .then((rows) => {
          if (cancelled) return;
          setError('');
          setItems(rows ?? []);
          setActive(-1);
          setOpen(true);
        })
        .catch(() => {
          if (!cancelled) setItems([]);
        });
    }, 280);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [value]);

  useEffect(() => {
    const close = (e: MouseEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  const pick = (s: AddressSuggestion) => {
    typed.current = false;
    setOpen(false);
    setItems([]);
    onChange(s.label);
    onLocationSelect?.(toLocation(s));
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!open || items.length === 0) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActive((i) => (i + 1) % items.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActive((i) => (i <= 0 ? items.length - 1 : i - 1));
    } else if (e.key === 'Enter' && active >= 0) {
      e.preventDefault();
      pick(items[active]);
    } else if (e.key === 'Escape') {
      setOpen(false);
    }
  };

  return (
    <div className="relative" ref={wrapRef}>
      <Input
        placeholder={placeholder}
        value={value}
        onChange={(event) => {
          typed.current = true;
          onChange(event.target.value);
        }}
        onFocus={() => items.length > 0 && setOpen(true)}
        onKeyDown={onKeyDown}
        disabled={disabled}
        autoComplete="off"
        role="combobox"
        aria-expanded={open}
        aria-autocomplete="list"
        className={className}
        {...props}
      />
      {open && items.length > 0 && (
        <ul
          role="listbox"
          className={cn(
            'absolute left-0 right-0 top-full z-50 mt-1 max-h-64 overflow-auto rounded-md border',
            'border-[var(--border)] bg-[var(--surface)] py-1 shadow-lg',
          )}
        >
          {items.map((s, i) => (
            <li
              key={`${s.label}-${i}`}
              role="option"
              aria-selected={i === active}
              onMouseDown={(e) => {
                e.preventDefault();
                pick(s);
              }}
              onMouseEnter={() => setActive(i)}
              className={cn(
                'flex cursor-pointer items-start gap-2 px-3 py-2 text-sm text-[var(--foreground)]',
                i === active && 'bg-[var(--muted)]',
              )}
            >
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[var(--muted-foreground)]" />
              <span>{s.label}</span>
            </li>
          ))}
        </ul>
      )}
      {error && <div className="mt-1 text-sm font-medium text-[var(--danger)]">{error}</div>}
    </div>
  );
}
