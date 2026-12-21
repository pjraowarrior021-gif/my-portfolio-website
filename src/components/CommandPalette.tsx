import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Command, CornerDownLeft, Layers, Search, Star, X } from 'lucide-react';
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
        group: favorites.includes(t.slug) ? ('Pinned Template' as const) : ('3D Template' as const),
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
      className="fixed inset-0 z-50 flex items-start justify-center bg-[#0B0D10]/80 p-4 pt-16 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label="Command palette"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-xl overflow-hidden rounded-xl border border-white/10 bg-[#13161C] text-[#E8EAED] shadow-2xl"
      >
        <div className="flex items-center gap-2.5 border-b border-white/10 px-3.5 py-2.5">
          <Search className="h-4 w-4 shrink-0 text-[#9AA3AF]" aria-hidden="true" />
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
            placeholder="Search actions, sheet tabs, themes, or 3D templates..."
            className="w-full bg-transparent text-xs text-[#E8EAED] placeholder-[#9AA3AF] focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close command palette"
            className="inline-flex min-h-[32px] min-w-[32px] cursor-pointer items-center justify-center rounded text-[#9AA3AF] hover:bg-white/5 hover:text-[#E8EAED]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <ul
          id="command-palette-list"
          role="listbox"
          className="max-h-80 overflow-y-auto divide-y divide-white/[0.04] p-1.5"
        >
          {items.length === 0 ? (
            <li className="px-3 py-6 text-center text-xs text-[#9AA3AF]">
              No matching commands or templates.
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
                  className={`flex cursor-pointer items-center justify-between gap-2 rounded-lg px-3 py-2 text-xs transition-colors ${
                    selected ? 'bg-[#2DD4BF]/15 text-[#E8EAED]' : 'text-[#E8EAED] hover:bg-white/5'
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    {item.kind === 'template' ? (
                      <Layers className="h-3.5 w-3.5 shrink-0 text-[#2DD4BF]" aria-hidden="true" />
                    ) : (
                      <Command className="h-3.5 w-3.5 shrink-0 text-[#9AA3AF]" aria-hidden="true" />
                    )}
                    <div className="min-w-0">
                      <p className="truncate font-medium">
                        {item.label}
                        {item.kind === 'template' && item.isActive && (
                          <span className="ml-2 rounded bg-[#2DD4BF] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#04201C]">
                            ACTIVE
                          </span>
                        )}
                      </p>
                      {item.hint && (
                        <p className="truncate text-[11px] text-[#9AA3AF]">{item.hint}</p>
                      )}
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <span className="rounded border border-white/10 bg-[#0B0D10] px-1.5 py-0.5 font-mono text-[10px] text-[#9AA3AF]">
                      {item.group}
                    </span>
                    {item.kind === 'template' && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleFavorite(item.slug);
                        }}
                        aria-label={item.isFav ? `Unpin ${item.label}` : `Pin ${item.label}`}
                        className={`cursor-pointer rounded p-1 ${
                          item.isFav ? 'text-[#2DD4BF]' : 'text-[#9AA3AF] hover:text-[#E8EAED]'
                        }`}
                      >
                        <Star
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

        <div className="flex items-center justify-between border-t border-white/10 bg-[#0B0D10] px-3.5 py-2 font-mono text-[10px] text-[#9AA3AF]">
          <span>Up/Down to navigate, Enter to run</span>
          <span className="inline-flex items-center gap-1">
            <CornerDownLeft className="h-3 w-3" aria-hidden="true" /> Esc to close
          </span>
        </div>
      </div>
    </div>
  );
};
