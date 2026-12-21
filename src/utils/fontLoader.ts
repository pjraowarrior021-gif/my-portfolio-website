const loadedQueries = new Set<string>();

/**
 * Dynamically injects a Google Fonts stylesheet only for the currently active template.
 */
export function loadTemplateFont(googleFontsQuery: string): void {
  if (!googleFontsQuery || loadedQueries.has(googleFontsQuery) || typeof document === 'undefined') {
    return;
  }
  loadedQueries.add(googleFontsQuery);
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = `https://fonts.googleapis.com/css2?${googleFontsQuery}&display=swap`;
  link.dataset.templateFont = googleFontsQuery;
  document.head.appendChild(link);
}
