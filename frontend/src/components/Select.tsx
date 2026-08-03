import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';

export interface SelectOption<T extends string> {
  value: T;
  label: string;
}

interface SelectProps<T extends string> {
  value: T;
  options: SelectOption<T>[];
  onChange: (value: T) => void;
  /** Accessible name, used when there is no visible <label>. */
  ariaLabel?: string;
  id?: string;
  className?: string;
  disabled?: boolean;
}

/**
 * Theme-matched replacement for a native <select>. A browser renders the
 * native option list with OS chrome that ignores the app's dark palette, so
 * the listbox is rendered here instead. Keyboard behaviour follows the
 * WAI-ARIA combobox pattern: arrows move, Home/End jump, Enter/Space commit,
 * Escape closes, and typing jumps to a matching option.
 */
export function Select<T extends string>({
  value,
  options,
  onChange,
  ariaLabel,
  id,
  className = '',
  disabled = false,
}: SelectProps<T>) {
  const generatedId = useId();
  const listboxId = `${id ?? generatedId}-listbox`;

  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const typeaheadRef = useRef({ query: '', at: 0 });

  const selectedIndex = useMemo(
    () => Math.max(0, options.findIndex((o) => o.value === value)),
    [options, value]
  );
  const selectedLabel = options[selectedIndex]?.label ?? '';

  // Clicking anywhere outside should dismiss the list, matching how a native
  // select behaves.
  useEffect(() => {
    if (!isOpen) return;

    function handlePointerDown(e: MouseEvent) {
      if (!containerRef.current?.contains(e.target as Node)) setIsOpen(false);
    }
    document.addEventListener('mousedown', handlePointerDown);
    return () => document.removeEventListener('mousedown', handlePointerDown);
  }, [isOpen]);

  // Keep the highlighted option in view when navigating with the keyboard.
  // Guarded because scrollIntoView is absent in some environments (jsdom).
  useEffect(() => {
    if (!isOpen) return;
    const item = listRef.current?.querySelectorAll('li')[activeIndex];
    item?.scrollIntoView?.({ block: 'nearest' });
  }, [isOpen, activeIndex]);

  function open(startIndex = selectedIndex) {
    if (disabled) return;
    setActiveIndex(startIndex);
    setIsOpen(true);
  }

  function commit(index: number) {
    const option = options[index];
    if (option) onChange(option.value);
    setIsOpen(false);
  }

  /** Jumps to the next option whose label starts with the typed characters. */
  function handleTypeahead(char: string) {
    const now = Date.now();
    const state = typeaheadRef.current;
    // Keystrokes more than a second apart start a fresh search.
    state.query = now - state.at > 1000 ? char : state.query + char;
    state.at = now;

    const query = state.query.toLowerCase();
    const from = isOpen ? activeIndex : selectedIndex;
    const ordered = [...options.slice(from + 1), ...options.slice(0, from + 1)];
    const match = ordered.find((o) => o.label.toLowerCase().startsWith(query));

    if (match) {
      const index = options.indexOf(match);
      if (isOpen) setActiveIndex(index);
      else onChange(match.value);
    }
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (disabled) return;

    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        if (!isOpen) open();
        else setActiveIndex((i) => Math.min(options.length - 1, i + 1));
        break;
      case 'ArrowUp':
        e.preventDefault();
        if (!isOpen) open();
        else setActiveIndex((i) => Math.max(0, i - 1));
        break;
      case 'Home':
        if (isOpen) {
          e.preventDefault();
          setActiveIndex(0);
        }
        break;
      case 'End':
        if (isOpen) {
          e.preventDefault();
          setActiveIndex(options.length - 1);
        }
        break;
      case 'Enter':
      case ' ':
        e.preventDefault();
        if (isOpen) commit(activeIndex);
        else open();
        break;
      case 'Escape':
        if (isOpen) {
          e.preventDefault();
          setIsOpen(false);
        }
        break;
      case 'Tab':
        setIsOpen(false);
        break;
      default:
        if (e.key.length === 1 && !e.metaKey && !e.ctrlKey && !e.altKey) {
          handleTypeahead(e.key);
        }
    }
  }

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <button
        id={id}
        type="button"
        role="combobox"
        aria-expanded={isOpen}
        aria-controls={listboxId}
        aria-haspopup="listbox"
        aria-label={ariaLabel}
        disabled={disabled}
        onClick={() => (isOpen ? setIsOpen(false) : open())}
        onKeyDown={handleKeyDown}
        className={`w-full glass rounded-xl pl-4 pr-10 py-3 text-sm text-ink-100 text-left transition-colors duration-200 focus:outline-none focus:border-accent-400/60 disabled:opacity-40 disabled:cursor-not-allowed ${
          isOpen ? 'border-accent-400/60' : 'hover:border-ink-600'
        }`}
      >
        <span className="block truncate">{selectedLabel}</span>
        <ChevronDown
          className={`absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-ink-400 pointer-events-none transition-transform duration-200 ${
            isOpen ? 'rotate-180' : ''
          }`}
        />
      </button>

      {isOpen && (
        <ul
          ref={listRef}
          id={listboxId}
          role="listbox"
          aria-label={ariaLabel}
          aria-activedescendant={`${listboxId}-${activeIndex}`}
          tabIndex={-1}
          className="absolute z-50 mt-2 w-full max-h-60 overflow-y-auto rounded-xl border border-ink-700/60 bg-ink-900/95 backdrop-blur-xl shadow-2xl shadow-ink-950/60 p-1.5 animate-fade-in"
        >
          {options.map((option, index) => {
            const isSelected = option.value === value;
            const isActive = index === activeIndex;

            return (
              <li
                key={option.value}
                id={`${listboxId}-${index}`}
                role="option"
                aria-selected={isSelected}
                onClick={() => commit(index)}
                onMouseEnter={() => setActiveIndex(index)}
                className={`flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-sm cursor-pointer transition-colors duration-150 ${
                  isActive ? 'bg-accent-500/15 text-accent-200' : 'text-ink-200'
                } ${isSelected && !isActive ? 'text-accent-300' : ''}`}
              >
                <span className="truncate">{option.label}</span>
                {isSelected && <Check className="w-3.5 h-3.5 shrink-0 text-accent-400" />}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
