'use client';

import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Check, ChevronDown, Search, X } from 'lucide-react';

export type CustomSelectOption = {
  value: string;
  label: string;
  description?: string;
  meta?: string;
  keywords?: string[];
  dividerBefore?: boolean;
};

type CustomSelectProps = {
  id?: string;
  ariaLabel?: string;
  ariaLabelledBy?: string;
  value: string;
  onChange: (value: string) => void;
  options: CustomSelectOption[];
  placeholder?: string;
  searchable?: boolean;
  searchPlaceholder?: string;
  emptyMessage?: string;
  disabled?: boolean;
  tabular?: boolean;
};

export default function CustomSelect({
  id,
  ariaLabel,
  ariaLabelledBy,
  value,
  onChange,
  options,
  placeholder = 'Select an option',
  searchable = false,
  searchPlaceholder = 'Search...',
  emptyMessage = 'No matching options',
  disabled = false,
  tabular = false,
}: CustomSelectProps) {
  const generatedId = useId();
  const triggerId = id ?? `custom-select-${generatedId}`;
  const listboxId = `${triggerId}-listbox`;

  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [highlightedIndex, setHighlightedIndex] = useState<number>(0);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const optionRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const selectedOption = useMemo(
    () => options.find((opt) => opt.value === value) ?? null,
    [options, value]
  );

  const filteredOptions = useMemo(() => {
    const trimmed = query.trim().toLowerCase();
    if (!trimmed) return options;
    return options.filter((opt) => {
      if (opt.label.toLowerCase().includes(trimmed)) return true;
      if (opt.description && opt.description.toLowerCase().includes(trimmed)) return true;
      if (opt.meta && opt.meta.toLowerCase().includes(trimmed)) return true;
      if (opt.keywords?.some((kw) => kw.toLowerCase().includes(trimmed))) return true;
      return false;
    });
  }, [options, query]);

  const closeMenu = (restoreFocus = false) => {
    setIsOpen(false);
    setQuery('');
    if (restoreFocus) {
      requestAnimationFrame(() => {
        triggerRef.current?.focus();
      });
    }
  };

  const openMenu = () => {
    if (disabled) return;
    const currentIdx = options.findIndex((opt) => opt.value === value);
    setHighlightedIndex(currentIdx >= 0 ? currentIdx : 0);
    setQuery('');
    setIsOpen(true);
  };

  useEffect(() => {
    if (!isOpen) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        closeMenu(false);
      }
    };

    const handleGlobalEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        closeMenu(true);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleGlobalEscape);

    if (searchable) {
      requestAnimationFrame(() => {
        searchInputRef.current?.focus();
      });
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleGlobalEscape);
    };
  }, [isOpen, searchable]);

  const safeHighlightedIndex =
    filteredOptions.length === 0
      ? -1
      : Math.min(Math.max(highlightedIndex, 0), filteredOptions.length - 1);

  useEffect(() => {
    if (!isOpen || safeHighlightedIndex < 0) return;
    optionRefs.current[safeHighlightedIndex]?.scrollIntoView({ block: 'nearest' });
  }, [safeHighlightedIndex, isOpen]);

  const handleSelectOption = (optionValue: string) => {
    onChange(optionValue);
    closeMenu(true);
  };

  const handleTriggerKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (disabled) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      if (isOpen) {
        closeMenu(false);
      } else {
        openMenu();
      }
    }
  };

  const handleMenuKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (filteredOptions.length === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlightedIndex((safeHighlightedIndex + 1) % filteredOptions.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlightedIndex(
        safeHighlightedIndex <= 0 ? filteredOptions.length - 1 : safeHighlightedIndex - 1
      );
    } else if (e.key === 'Home') {
      e.preventDefault();
      setHighlightedIndex(0);
    } else if (e.key === 'End') {
      e.preventDefault();
      setHighlightedIndex(filteredOptions.length - 1);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const target = filteredOptions[safeHighlightedIndex];
      if (target) {
        handleSelectOption(target.value);
      }
    } else if (e.key === 'Tab') {
      closeMenu(false);
    }
  };

  return (
    <div ref={containerRef} className="relative w-full">
      <button
        ref={triggerRef}
        id={triggerId}
        type="button"
        disabled={disabled}
        aria-label={ariaLabel}
        aria-labelledby={ariaLabelledBy}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-controls={listboxId}
        onClick={() => (isOpen ? closeMenu(false) : openMenu())}
        onKeyDown={handleTriggerKeyDown}
        className={`w-full min-h-[44px] flex items-center justify-between gap-2.5 rounded-xl border px-3.5 py-2.5 text-left text-sm transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 focus-visible:border-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed ${
          isOpen
            ? 'border-emerald-700 bg-white ring-2 ring-emerald-700/15'
            : 'border-zinc-200 bg-zinc-50/70 hover:border-zinc-300 hover:bg-zinc-50'
        }`}
      >
        <span className="min-w-0 flex-1 flex items-center justify-between gap-2">
          <span
            className={`truncate font-medium ${
              selectedOption ? 'text-zinc-900' : 'text-zinc-500'
            } ${tabular ? 'tabular-nums' : ''}`}
          >
            {selectedOption ? selectedOption.label : placeholder}
          </span>
          {selectedOption?.meta && (
            <span className="hidden sm:inline-block shrink-0 text-xs font-mono tabular-nums text-zinc-500">
              {selectedOption.meta}
            </span>
          )}
        </span>
        <ChevronDown
          className={`w-4 h-4 shrink-0 text-zinc-500 transition-transform duration-150 ${
            isOpen ? 'rotate-180 text-emerald-700' : ''
          }`}
          aria-hidden={true}
        />
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 4, scale: 0.99 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 2, scale: 0.99 }}
            transition={{ duration: 0.14, ease: [0.16, 1, 0.3, 1] }}
            onKeyDown={handleMenuKeyDown}
            className="absolute left-0 right-0 z-40 mt-1.5 rounded-xl border border-zinc-200 bg-white shadow-lg shadow-zinc-900/8 overflow-hidden"
          >
            {searchable && (
              <div className="p-2 border-b border-zinc-100 bg-zinc-50/50">
                <div className="relative flex items-center">
                  <Search
                    className="w-4 h-4 text-zinc-400 absolute left-3 pointer-events-none"
                    aria-hidden={true}
                  />
                  <input
                    ref={searchInputRef}
                    type="text"
                    value={query}
                    onChange={(e) => {
                      setQuery(e.target.value);
                      setHighlightedIndex(0);
                    }}
                    placeholder={searchPlaceholder}
                    aria-label={searchPlaceholder}
                    className="w-full min-h-[38px] rounded-lg border border-zinc-200 bg-white pl-9 pr-8 py-1.5 text-sm text-zinc-900 placeholder:text-zinc-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 focus-visible:border-emerald-700"
                  />
                  {query && (
                    <button
                      type="button"
                      onClick={() => {
                        setQuery('');
                        searchInputRef.current?.focus();
                      }}
                      aria-label="Clear search"
                      className="absolute right-2 p-1 text-zinc-400 hover:text-zinc-700 rounded cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" aria-hidden={true} />
                    </button>
                  )}
                </div>
              </div>
            )}

            <div
              id={listboxId}
              role="listbox"
              aria-labelledby={ariaLabelledBy ?? triggerId}
              className="max-h-72 overflow-y-auto py-1.5 overscroll-contain"
            >
              {filteredOptions.length === 0 ? (
                <div className="px-4 py-6 text-center text-sm text-zinc-500">
                  {emptyMessage}
                </div>
              ) : (
                filteredOptions.map((option, idx) => {
                  const isSelected = option.value === value;
                  const isHighlighted = idx === safeHighlightedIndex;
                  return (
                    <React.Fragment key={option.value}>
                      {option.dividerBefore && idx > 0 && (
                        <div className="my-1 border-t border-zinc-100" role="separator" />
                      )}
                      <button
                        ref={(el) => {
                          optionRefs.current[idx] = el;
                        }}
                        type="button"
                        role="option"
                        aria-selected={isSelected}
                        onMouseEnter={() => setHighlightedIndex(idx)}
                        onClick={() => handleSelectOption(option.value)}
                        className={`w-full px-3.5 py-2.5 text-left flex items-start justify-between gap-3 transition-colors cursor-pointer ${
                          isSelected
                            ? 'bg-emerald-50/80 text-emerald-950'
                            : isHighlighted
                            ? 'bg-zinc-100/80 text-zinc-900'
                            : 'text-zinc-800 hover:bg-zinc-50'
                        }`}
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5">
                            <span
                              className={`text-sm break-words ${
                                isSelected ? 'font-semibold text-emerald-900' : 'font-medium'
                              } ${tabular ? 'tabular-nums' : ''}`}
                            >
                              {option.label}
                            </span>
                            {option.meta && (
                              <span className="shrink-0 text-xs font-mono tabular-nums text-zinc-500">
                                {option.meta}
                              </span>
                            )}
                          </div>
                          {option.description && (
                            <p className="mt-0.5 text-xs text-zinc-500 line-clamp-2 sm:truncate">
                              {option.description}
                            </p>
                          )}
                        </div>
                        <span className="w-4 h-4 mt-0.5 shrink-0 flex items-center justify-center">
                          {isSelected && (
                            <Check
                              className="w-4 h-4 text-emerald-700"
                              aria-hidden={true}
                            />
                          )}
                        </span>
                      </button>
                    </React.Fragment>
                  );
                })
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
