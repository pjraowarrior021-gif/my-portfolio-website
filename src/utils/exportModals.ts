import { escapeHtml, safeImageUrl, safeUrl } from './sanitize';
import { ICONS, isHttp, type ExportRenderContext } from './exportSections';

const esc = escapeHtml;

export function buildOverlays(ctx: ExportRenderContext): string {
  const { data } = ctx;
  const name = data.profile.name.trim() || 'Portfolio';
  const reelRaw = safeUrl(data.profile.reelUrl);
  const reel = isHttp(reelRaw) ? reelRaw : null;
  const reelPoster = safeImageUrl(data.profile.reelPosterUrl);

  const projectModal = `<div id="projectModal" class="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="modalTitle" aria-hidden="true">
  <div class="modal-card">
    <div class="modal-head">
      <div>
        <p id="modalCat" class="modal-eyebrow"></p>
        <h2 id="modalTitle" class="modal-title"></h2>
      </div>
      <button id="modalClose" type="button" class="icon-btn" aria-label="Close project details">${ICONS.x}</button>
    </div>
    <div class="modal-body">
      <p id="modalSummary" class="modal-summary"></p>
      <p id="modalDetails" class="modal-details"></p>
      <p id="modalImpact" class="modal-impact"></p>
      <dl id="modalMeta" class="modal-meta"></dl>
      <div id="modalLinks" class="modal-actions"></div>
    </div>
  </div>
</div>`;

  const caseStudy = `<div id="caseStudy" class="case-backdrop" role="dialog" aria-modal="true" aria-labelledby="caseTitle" aria-hidden="true">
  <div class="case-top">
    <div class="case-top-inner">
      <button id="caseBack" type="button" class="case-back">${ICONS.arrowLeft}Back to portfolio</button>
      <button id="caseClose" type="button" class="icon-btn" aria-label="Close case study">${ICONS.x}</button>
    </div>
  </div>
  <div class="case-shell">
    <div id="caseBody"></div>
  </div>
</div>`;

  const reelModal = reel
    ? `<div id="reelModal" class="modal-backdrop" role="dialog" aria-modal="true" aria-label="${esc(name)} showreel" aria-hidden="true">
  <div class="modal-card wide">
    <div class="reel-head">
      <p class="reel-title">${esc(name)} showreel</p>
      <button id="reelClose" type="button" class="icon-btn" aria-label="Close showreel">${ICONS.x}</button>
    </div>
    <video id="reelVideo" class="reel-video" controls playsinline preload="metadata"${reelPoster ? ` poster="${esc(reelPoster)}"` : ''}>
      <source src="${esc(reel)}" type="video/mp4" />
      Your browser does not support embedded video.
    </video>
  </div>
</div>`
    : '';

  const cmdPalette = `<div id="cmdPalette" class="cmd-backdrop" role="dialog" aria-modal="true" aria-label="Quick jump palette" aria-hidden="true">
  <div class="cmd-card">
    <div class="cmd-head">
      <input id="cmdInput" class="cmd-input" type="search" placeholder="Jump to section, project, or action…" aria-label="Quick jump search" autocomplete="off" />
      <button id="cmdClose" type="button" class="icon-btn" aria-label="Close quick jump">${ICONS.x}</button>
    </div>
    <ul id="cmdList" class="cmd-list" role="listbox"></ul>
    <div class="cmd-foot">
      <span>↑↓ navigate · Enter run</span>
      <span>Esc close</span>
    </div>
  </div>
</div>`;

  return [projectModal, caseStudy, reelModal, cmdPalette].filter(Boolean).join('\n\n');
}
