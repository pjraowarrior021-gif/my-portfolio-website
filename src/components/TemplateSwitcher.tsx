import React, { useMemo, useRef, useState } from 'react';
import { Check, Layers, Search, Star, X } from 'lucide-react';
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
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="template-switcher-title"
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[88vh] w-full max-w-4xl flex-col overflow-hidden rounded-xl border border-[#27272A] bg-[#0E1015] text-[#F5F2EB] shadow-2xl"
      >
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#27272A] px-5 py-3.5">
          <div className="flex items-center gap-2">
            <Layers className="h-4 w-4 text-[#2DD4BF]" aria-hidden="true" />
            <h2 id="template-switcher-title" className="text-sm font-bold">
              3D Portfolio Templates ({TEMPLATE_REGISTRY.length})
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#9AA3AF]" aria-hidden="true" />
              <input
                ref={searchRef}
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search 32 templates..."
                aria-label="Search 3D templates"
                className="w-48 sm:w-64 rounded-lg border border-[#27272A] bg-[#14171F] py-1.5 pl-8 pr-3 text-xs text-[#F5F2EB] placeholder-[#6B7280] focus:border-[#2DD4BF] focus:outline-none"
              />
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close template switcher"
              className="inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-md text-[#9AA3AF] hover:bg-[#1E1E24] hover:text-[#F5F2EB] sm:min-h-[32px] sm:min-w-[32px]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Category Filter Strip (wrapped cleanly, no horizontal scrollbar) */}
        <div className="flex flex-wrap items-center gap-1.5 border-b border-[#27272A] bg-[#13161C] px-5 py-2.5">
          {TEMPLATE_CATEGORIES.map((cat) => {
            const active = category === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`min-h-[36px] shrink-0 cursor-pointer rounded-md border px-2.5 py-1 text-[11px] font-medium transition-colors sm:min-h-[28px] ${
                  active
                    ? 'border-transparent bg-[#2DD4BF] font-semibold text-[#04201C]'
                    : 'border-[#27272A] bg-[#0B0D10] text-[#9AA3AF] hover:text-[#F5F2EB]'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        {/* Template Grid */}
        <div className="flex-1 overflow-y-auto p-5">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((t) => {
              const isActive = t.slug === activeSlug;
              return (
                <div
                  key={t.slug}
                  className={`group relative flex flex-col justify-between gap-3 rounded-xl border p-3.5 text-left transition-colors ${
                    isActive
                      ? 'border-[#2DD4BF] bg-[#131D20]'
                      : 'border-white/10 bg-[#13161C] hover:border-white/20'
                  }`}
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-medium text-[#9AA3AF]">{t.category}</span>
                      <div className="flex items-center gap-1.5">
                        <span
                          className="h-3 w-3 rounded-full border border-white/20"
                          style={{ backgroundColor: t.palette.bg }}
                          title="Background"
                        />
                        <span
                          className="h-3 w-3 rounded-full border border-white/20"
                          style={{ backgroundColor: t.palette.accent }}
                          title="Accent"
                        />
                        {onToggleFavorite && (
                          <button
                            type="button"
                            onClick={() => onToggleFavorite(t.slug)}
                            aria-label={favorites.includes(t.slug) ? `Unpin ${t.name}` : `Pin ${t.name}`}
                            className={`relative z-10 cursor-pointer rounded p-0.5 ${
                              favorites.includes(t.slug)
                                ? 'text-[#2DD4BF]'
                                : 'text-[#9AA3AF] hover:text-[#E8EAED]'
                            }`}
                          >
                            <Star
                              className="h-3.5 w-3.5"
                              fill={favorites.includes(t.slug) ? 'currentColor' : 'none'}
                              aria-hidden="true"
                            />
                          </button>
                        )}
                        {isActive && <Check className="h-3.5 w-3.5 text-[#2DD4BF]" aria-hidden="true" />}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        onSelect(t.slug);
                        onClose();
                      }}
                      className="w-full cursor-pointer text-left focus:outline-none"
                    >
                      <p className="text-xs font-bold text-[#E8EAED]">{t.name}</p>
                      <p className="mt-0.5 line-clamp-2 text-[11px] leading-relaxed text-[#9AA3AF]">
                        {t.tagline}
                      </p>
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      onSelect(t.slug);
                      onClose();
                    }}
                    className="flex w-full cursor-pointer items-center justify-between border-t border-white/10 pt-2 text-[10px]"
                  >
                    <span className="font-mono text-[#2DD4BF]">{t.signatureFeature}</span>
                    <span className="text-[#9AA3AF] group-hover:text-[#E8EAED]">
                      {isActive ? 'Active' : 'Load 3D'}
                    </span>
                  </button>
                </div>
              );
            })}
          </div>

          {filtered.length === 0 && (
            <p className="py-12 text-center text-xs text-[#9AA3AF]">
              No templates match "{query}".
            </p>
          )}
        </div>
      </div>
    </div>
  );
};
