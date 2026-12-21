import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Bookmark, Command, CornerDownLeft, Layers, Search, X } from 'lucide-react';
import { useFocusTrap } from '../hooks/useFocusTrap';
import { TEMPLATE_REGISTRY } from '../templates/registry';

export interface PaletteCommand {
  id: string;
  group: 'Action' | 'Tab' | 'Theme';
  label: string;
  hint?: string;
  onRun: () => void;
}

interface CommandPaletteProps {
  open: boolean;
  commands: PaletteCommand[];
  activeTemplateSlug: string;
  favorites: string[];
  onToggleFavorite: (slug: string) => void;
  onSelectTemplate: (slug: string) => void;
  onClose: () => void;
  triggerRef?: React.RefObject<HTMLElement | null>;
}

export const CommandPalette: React.FC<CommandPaletteProps> = ({
  open,
  commands,
  activeTemplateSlug,
  favorites,
  onToggleFavorite,
  onSelectTemplate,
  onClose,
  triggerRef,
}) => {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useFocusTrap({
    open,
    containerRef: dialogRef,
    onClose,
    triggerRef,
    initialFocusRef: inputRef,
  });

  useEffect(() => {
    if (open) {
      setQuery('');
      setActiveIndex(0);
    }
  }, [open]);

  const items = useMemo(() => {
    const q = query.trim().toLowerCase();
    const matchedCommands = commands.filter(
      (c) =>
        !q ||
        c.label.toLowerCase().includes(q) ||
        c.group.toLowerCase().includes(q) ||
        (c.hint && c.hint.toLowerCase().includes(q))
    );

    const sortedTemplates = [...TEMPLATE_REGISTRY].sort((a, b) => {
      const af = favorites.includes(a.slug) ? 0 : 1;
      const bf = favorites.includes(b.slug) ? 0 : 1;
      return af - bf;
    });

    const matchedTemplates = sortedTemplates
      .filter(
        (t) =>
          !q ||
          t.name.toLowerCase().includes(q) ||
          t.category.toLowerCase().includes(q) ||
          t.tagline.toLowerCase().includes(q)
      )
      .slice(0, q ? 20 : 8);

    return [
      ...matchedCommands.map((c) => ({ kind: 'command' as const, ...c })),
      ...matchedTemplates.map((t) => ({
        kind: 'template' as const,
        id: `tpl-${t.slug}`,
        slug: t.slug,
        group: favorites.includes(t.slug) ? ('Pinned template' as const) : ('Template' as const),
        label: t.name,
        hint: `${t.category} / ${t.signatureFeature}`,
        isFav: favorites.includes(t.slug),
        isActive: t.slug === activeTemplateSlug,
        onRun: () => {
          onSelectTemplate(t.slug);
          onClose();
        },
      })),
    ];
  }, [commands, query, favorites, activeTemplateSlug, onSelectTemplate, onClose]);

  useEffect(() => {
    if (activeIndex >= items.length) {
      setActiveIndex(0);
    }
  }, [items.length, activeIndex]);

  if (!open) return null;

  const handleInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (items.length === 0) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((i) => (i + 1) % items.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((i) => (i - 1 + items.length) % items.length);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const chosen = items[activeIndex];
      if (chosen) {
        chosen.onRun();
        if (chosen.kind === 'command') onClose();
      }
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-scrim p-4 pt-[10vh] backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label="Command palette"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-xl overflow-hidden rounded-[4px] border border-line-strong bg-surface text-ink shadow-[0_28px_70px_-24px_rgba(27,25,21,0.4)]"
      >
        <div className="flex items-center gap-2 border-b border-line px-4 py-2.5">
          <Search className="h-4 w-4 shrink-0 text-muted" aria-hidden="true" />
          <input
            ref={inputRef}
            role="combobox"
            aria-expanded="true"
            aria-controls="command-palette-list"
            aria-activedescendant={items[activeIndex]?.id}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveIndex(0);
            }}
            onKeyDown={handleInputKeyDown}
            placeholder="Search actions, tabs, and templates…"
            aria-label="Search commands and templates"
            className="min-w-0 flex-1 rounded-[2px] bg-transparent py-1 text-sm text-ink placeholder:text-faint"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close command palette"
            className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-[2px] text-muted transition-colors hover:bg-paper hover:text-ink"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <ul
          id="command-palette-list"
          role="listbox"
          aria-label="Commands and templates"
          className="max-h-[56vh] overflow-y-auto py-1.5"
        >
          {items.length === 0 ? (
            <li className="px-4 py-10 text-center text-sm text-muted">
              Nothing matches “{query.trim()}”. Try “export”, “sheet”, or a layout name.
            </li>
          ) : (
            items.map((item, idx) => {
              const selected = idx === activeIndex;
              return (
                <li
                  key={item.id}
                  id={item.id}
                  role="option"
                  aria-selected={selected}
                  onMouseEnter={() => setActiveIndex(idx)}
                  onClick={() => {
                    item.onRun();
                    if (item.kind === 'command') onClose();
                  }}
                  className={`flex cursor-pointer items-center justify-between gap-3 px-4 py-2.5 text-sm transition-colors ${
                    selected ? 'bg-accent-soft text-ink' : 'text-ink-soft hover:bg-paper'
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-3">
                    {item.kind === 'template' ? (
                      <Layers className="h-3.5 w-3.5 shrink-0 text-accent" aria-hidden="true" />
                    ) : (
                      <Command className="h-3.5 w-3.5 shrink-0 text-muted" aria-hidden="true" />
                    )}
                    <div className="min-w-0">
                      <p className="flex items-center gap-2 truncate text-[13px] font-medium text-ink">
                        {item.label}
                        {item.kind === 'template' && item.isActive && (
                          <span className="font-mono text-[10px] font-normal text-accent">Current</span>
                        )}
                      </p>
                      {item.hint && (
                        <p className="truncate text-[11px] text-muted">{item.hint}</p>
                      )}
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <span className="hidden font-mono text-[10px] text-muted sm:inline">
                      {item.group}
                    </span>
                    {item.kind === 'template' && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleFavorite(item.slug);
                        }}
                        aria-label={item.isFav ? `Unpin ${item.label}` : `Pin ${item.label} to the top`}
                        aria-pressed={item.isFav}
                        className={`inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[2px] transition-colors ${
                          item.isFav
                            ? 'text-accent hover:bg-accent-soft'
                            : 'text-muted hover:bg-paper-deep hover:text-ink'
                        }`}
                      >
                        <Bookmark
                          className="h-3.5 w-3.5"
                          fill={item.isFav ? 'currentColor' : 'none'}
                          aria-hidden="true"
                        />
                      </button>
                    )}
                  </div>
                </li>
              );
            })
          )}
        </ul>

        <div className="flex items-center justify-between gap-3 border-t border-line bg-paper px-4 py-2.5 font-mono text-[10px] text-muted">
          <span className="inline-flex items-center gap-1.5">
            <kbd className="rounded-[2px] border border-line bg-surface px-1.5 py-0.5">Up</kbd>
            <kbd className="rounded-[2px] border border-line bg-surface px-1.5 py-0.5">Down</kbd>
            to move
          </span>
          <span className="inline-flex items-center gap-1.5">
            <CornerDownLeft className="h-3 w-3" aria-hidden="true" />
            to run
            <kbd className="ml-2 rounded-[2px] border border-line bg-surface px-1.5 py-0.5">Esc</kbd>
            to close
          </span>
        </div>
      </div>
    </div>
  );
};
