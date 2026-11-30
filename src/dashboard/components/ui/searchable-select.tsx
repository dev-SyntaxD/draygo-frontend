'use client';

import { useEffect, useRef, useState } from 'react';
import { ChevronDown, X } from 'lucide-react';

export interface SelectOption {
  value: string;
  label: string;
}

interface SearchableSelectProps {
  id?: string;
  options: SelectOption[];
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  error?: boolean;
  searchPlaceholder?: string;
  isLoading?: boolean;
  onLoadMore?: () => void;
  hasMore?: boolean;
  isLoadingMore?: boolean;
  onSearchChange?: (searchTerm: string) => void;
}

export function SearchableSelect({
  id,
  options,
  value,
  onChange,
  placeholder = 'Select an option',
  disabled = false,
  error = false,
  searchPlaceholder = 'Search...',
  isLoading = false,
  onLoadMore,
  hasMore = false,
  isLoadingMore = false,
  onSearchChange,
}: SearchableSelectProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  const selectedOption = Array.isArray(options)
    ? options.find((opt) => opt.value === value)
    : undefined;
  const filteredOptions = Array.isArray(options)
    ? options.filter((opt) =>
        opt?.label?.toLowerCase?.().includes(searchTerm.toLowerCase()),
      )
    : [];

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    }

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (isOpen && inputRef.current) {
      inputRef.current.focus();
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen || !listRef.current) return;
    const scrollEl = listRef.current;

    const handleScroll = () => {
      if (!scrollEl) return;

      const { scrollTop, scrollHeight, clientHeight } = scrollEl;
      const isNearBottom = scrollHeight - (scrollTop + clientHeight) < 50;

      if (isNearBottom && hasMore && !isLoadingMore && onLoadMore) {
        onLoadMore();
      }
    };

    scrollEl.addEventListener('scroll', handleScroll);
    return () => scrollEl.removeEventListener('scroll', handleScroll);
  }, [isOpen, hasMore, isLoadingMore, onLoadMore]);

  const handleSelect = (optionValue: string) => {
    onChange(optionValue);
    setIsOpen(false);
    setSearchTerm('');
  };

  const handleClear = (e: React.MouseEvent) => {
    e.stopPropagation();
    onChange('');
    setSearchTerm('');
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      setIsOpen(false);
    }
    if (
      e.key === 'Enter' &&
      Array.isArray(filteredOptions) &&
      filteredOptions.length > 0
    ) {
      const firstOption = filteredOptions[0];
      if (firstOption?.value) {
        handleSelect(firstOption.value);
      }
    }
  };

  return (
    <div ref={containerRef} className="relative w-full">
      <div
        className={`flex h-[var(--control-height-md)] w-full items-center justify-between gap-2 rounded-[var(--radius-md)] border px-3 transition-[border-color,box-shadow,background] duration-[var(--transition-fast)] ${
          disabled
            ? 'cursor-not-allowed bg-[var(--input-bg)] opacity-50'
            : 'cursor-pointer bg-[var(--input-bg)]'
        } ${
          error
            ? 'border-[var(--danger)] focus:border-[var(--danger)] focus:ring-1 focus:ring-[var(--danger)]/30'
            : isOpen
              ? 'border-[var(--hover)] focus:border-[var(--hover)] focus:ring-2 focus:ring-[var(--hover)]/15'
              : 'border-[var(--input-border)] hover:border-[var(--input-border)]'
        }`}
        onClick={() => !disabled && setIsOpen(!isOpen)}
      >
        <div className="flex min-w-0 flex-1 items-center gap-2">
          <span
            className={`truncate text-sm ${
              selectedOption
                ? 'text-[var(--foreground)]'
                : 'text-[var(--muted-foreground)]'
            }`}
          >
            {selectedOption ? selectedOption.label : placeholder}
          </span>
        </div>

        <div className="flex flex-shrink-0 items-center gap-1">
          {selectedOption && !disabled && (
            <div
              onClick={handleClear}
              className="cursor-pointer rounded p-1 transition-colors hover:bg-[var(--muted)]"
            >
              <X className="h-4 w-4 text-[var(--muted-foreground)]" />
            </div>
          )}
          <ChevronDown
            className={`h-4 w-4 text-[var(--muted-foreground)] transition-transform duration-200 ${
              isOpen ? 'rotate-180' : ''
            }`}
          />
        </div>
      </div>

      {isOpen && (
        <div
          ref={dropdownRef}
          className="absolute top-full right-0 left-0 z-[100] mt-1 overflow-hidden rounded-md border border-[var(--border)] bg-[var(--surface)] shadow-lg"
        >
          <div className="border-b border-[var(--border)] bg-[var(--muted)] p-2">
            <input
              id={id ? `${id}-search` : undefined}
              ref={inputRef}
              type="text"
              placeholder={searchPlaceholder}
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                onSearchChange?.(e.target.value);
              }}
              onKeyDown={handleKeyDown}
              className="w-full rounded border border-[var(--input-border)] bg-[var(--input-bg)] px-3 py-2 text-sm text-[var(--foreground)] focus:border-[var(--hover)] focus:ring-1 focus:ring-[var(--hover)]/30 focus:outline-none"
            />
          </div>

          <div ref={listRef} className="max-h-56 overflow-y-auto">
            {isLoading ? (
              <div className="px-3 py-8 text-center">
                <div className="inline-block h-5 w-5 animate-spin rounded-full border-2 border-[var(--muted)] border-t-[var(--hover)]" />
              </div>
            ) : Array.isArray(filteredOptions) && filteredOptions.length > 0 ? (
              <>
                {filteredOptions.map((option, index) => {
                  if (!option?.value) return null;
                  return (
                    <button
                      key={`${option.value}-${index}`}
                      type="button"
                      onClick={() => handleSelect(option.value)}
                      className={`w-full cursor-pointer border-b border-[var(--border)] px-3 py-2.5 text-left text-sm transition-colors duration-150 last:border-b-0 ${
                        value === option.value
                          ? 'bg-[var(--table-hover)] font-semibold text-[var(--foreground)]'
                          : 'text-[var(--foreground)] hover:bg-[var(--hover-light)]'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        {value === option.value && (
                          <div className="h-4 w-4 flex-shrink-0">
                            <svg
                              className="h-4 w-4 text-[var(--primary)]"
                              viewBox="0 0 20 20"
                              fill="currentColor"
                              aria-hidden="true"
                            >
                              <path
                                fillRule="evenodd"
                                d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                                clipRule="evenodd"
                              />
                            </svg>
                          </div>
                        )}
                        <span>{option.label ?? ''}</span>
                      </div>
                    </button>
                  );
                })}
                {isLoadingMore && (
                  <div className="border-t border-[var(--border)] px-3 py-2 text-center">
                    <div className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-[var(--muted)] border-t-[var(--primary)]" />
                  </div>
                )}
              </>
            ) : isLoadingMore ? (
              <div className="px-3 py-2 text-center">
                <div className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-[var(--muted)] border-t-[var(--primary)]" />
              </div>
            ) : (
              <div className="px-3 py-8 text-center text-sm text-[var(--muted-foreground)]">
                No results found
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
