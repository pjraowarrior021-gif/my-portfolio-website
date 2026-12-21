import React, { useMemo, useRef, useState } from 'react';
import { Bookmark, Check, Search, X } from 'lucide-react';
import { useFocusTrap } from '../hooks/useFocusTrap';
import { TEMPLATE_CATEGORIES } from '../templates/catalog';
import { TEMPLATE_REGISTRY } from '../templates/registry';
import type { TemplateCategory } from '../templates/types';

interface TemplateSwitcherProps {
  open: boolean;
  activeSlug: string;
  favorites?: string[];
  onToggleFavorite?: (slug: string) => void;
  triggerRef?: React.RefObject<HTMLElement | null>;
  onClose: () => void;
  onSelect: (slug: string) => void;
}

export const TemplateSwitcher: React.FC<TemplateSwitcherProps> = ({
  open,
  activeSlug,
  favorites = [],
  onToggleFavorite,
  triggerRef,
  onClose,
  onSelect,
}) => {
  const [category, setCategory] = useState<'All' | TemplateCategory>('All');
  const [query, setQuery] = useState('');
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const searchRef = useRef<HTMLInputElement | null>(null);

  useFocusTrap({
    open,
    containerRef: dialogRef,
    onClose,
    triggerRef,
    initialFocusRef: searchRef,
  });

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return TEMPLATE_REGISTRY.filter((t) => {
      if (category !== 'All' && t.category !== category) return false;
      if (!q) return true;
      return (
        t.name.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q) ||
        t.tagline.toLowerCase().includes(q) ||
        t.signatureFeature.toLowerCase().includes(q)
      );
    }).sort((a, b) => {
      const af = favorites.includes(a.slug) ? 0 : 1;
      const bf = favorites.includes(b.slug) ? 0 : 1;
      return af - bf;
    });
  }, [category, query, favorites]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-scrim p-4 pt-[7vh] backdrop-blur-[2px] sm:pt-[9vh]"
      onClick={onClose}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="template-switcher-title"
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[84vh] w-full max-w-5xl flex-col overflow-hidden rounded-[4px] border border-line-strong bg-surface text-ink shadow-[0_28px_70px_-24px_rgba(27,25,21,0.4)]"
      >
        <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3 border-b border-line px-5 pb-4 pt-5 sm:px-7">
          <div>
            <h2 id="template-switcher-title" className="font-display text-3xl leading-none text-ink">
              Templates
            </h2>
            <p className="mt-1.5 text-xs text-muted">
              {filtered.length === TEMPLATE_REGISTRY.length
                ? `${TEMPLATE_REGISTRY.length} layouts. Your content and 3D scene stay with you.`
                : `${filtered.length} of ${TEMPLATE_REGISTRY.length} layouts`}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted"
                aria-hidden="true"
              />
              <input
                ref={searchRef}
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search templates…"
                aria-label="Search templates"
                className="w-48 rounded-[2px] border border-line bg-paper py-2 pl-8 pr-3 text-[13px] text-ink transition-colors placeholder:text-faint hover:border-line-strong sm:w-60"
              />
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close template switcher"
              className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-[2px] text-muted transition-colors hover:bg-paper hover:text-ink"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-x-5 gap-y-1 border-b border-line bg-paper px-5 py-1.5 sm:px-7">
          {TEMPLATE_CATEGORIES.map((cat) => {
            const active = category === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                aria-pressed={active}
                className={`inline-flex min-h-[38px] cursor-pointer items-center border-b-2 pt-0.5 text-xs transition-colors ${
                  active
                    ? 'border-accent font-medium text-ink'
                    : 'border-transparent text-muted hover:text-ink'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        <div className="flex-1 overflow-y-auto bg-paper px-5 py-5 sm:px-7 sm:py-6">
          {filtered.length > 0 ? (
            <div className="grid grid-cols-1 gap-px border border-line bg-line sm:grid-cols-2 lg:grid-cols-3">
              {filtered.map((t) => {
                const isActive = t.slug === activeSlug;
                const isFav = favorites.includes(t.slug);
                return (
                  <div key={t.slug} className="group relative bg-surface transition-colors hover:bg-paper">
                    <button
                      type="button"
                      onClick={() => {
                        onSelect(t.slug);
                        onClose();
                      }}
                      className="flex h-full w-full cursor-pointer flex-col justify-between gap-5 p-4 text-left"
                    >
                      <span className="block space-y-2">
                        <span className="flex items-center gap-1.5 pr-16">
                          <span
                            className="h-3 w-3 border border-line-strong"
                            style={{ backgroundColor: t.palette.bg }}
                            aria-hidden="true"
                          />
                          <span
                            className="h-3 w-3 border border-line-strong"
                            style={{ backgroundColor: t.palette.accent }}
                            aria-hidden="true"
                          />
                          <span className="ml-1 text-[11px] text-muted">{t.category}</span>
                        </span>
                        <span className="block font-display text-2xl leading-tight text-ink">
                          {t.name}
                        </span>
                        <span className="line-clamp-2 block text-xs leading-relaxed text-muted">
                          {t.tagline}
                        </span>
                      </span>

                      <span className="flex items-center justify-between gap-2 border-t border-line pt-3 text-[11px]">
                        <span className="truncate font-mono text-[10px] text-muted">
                          {t.signatureFeature}
                        </span>
                        {isActive ? (
                          <span className="inline-flex shrink-0 items-center gap-1 font-medium text-accent">
                            <Check className="h-3 w-3" aria-hidden="true" />
                            In use
                          </span>
                        ) : (
                          <span className="shrink-0 text-muted underline decoration-line-strong underline-offset-2 transition-colors group-hover:text-ink group-hover:decoration-ink">
                            Use template
                          </span>
                        )}
                      </span>
                    </button>

                    {onToggleFavorite && (
                      <button
                        type="button"
                        onClick={() => onToggleFavorite(t.slug)}
                        aria-label={isFav ? `Unpin ${t.name}` : `Pin ${t.name} to the top`}
                        aria-pressed={isFav}
                        className={`absolute right-2.5 top-2.5 inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[2px] transition-colors ${
                          isFav
                            ? 'text-accent hover:bg-accent-soft'
                            : 'text-muted hover:bg-paper-deep hover:text-ink'
                        }`}
                      >
                        <Bookmark
                          className="h-3.5 w-3.5"
                          fill={isFav ? 'currentColor' : 'none'}
                          aria-hidden="true"
                        />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="border border-line bg-surface px-6 py-12 text-center">
              <p className="font-display text-2xl text-ink">Nothing here yet</p>
              <p className="mx-auto mt-1.5 max-w-sm text-xs leading-relaxed text-muted">
                {query.trim()
                  ? `No templates match “${query.trim()}”. Try a name, a category, or a feature like “shader”.`
                  : 'No templates in this category. Choose another category to keep looking.'}
              </p>
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  setCategory('All');
                }}
                className="mt-4 inline-flex min-h-[36px] cursor-pointer items-center text-xs font-medium text-accent underline decoration-accent/40 underline-offset-4 hover:decoration-accent"
              >
                Show all templates
              </button>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line bg-surface px-5 py-3 text-[11px] text-muted sm:px-7">
          <span>Pin the ones you return to. They rise to the top of the list.</span>
          <span className="inline-flex items-center gap-1.5">
            <kbd className="rounded-[2px] border border-line bg-paper px-1.5 py-0.5 font-mono text-[10px] text-muted">
              Esc
            </kbd>
            to close
          </span>
        </div>
      </div>
    </div>
  );
};
