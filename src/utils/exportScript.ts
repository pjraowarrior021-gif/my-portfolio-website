export interface ExportScriptOptions {
  projectsJson: string;
  accentJson: string;
  endpointJson: string;
  ownerEmailJson: string;
  bundle: boolean;
}

/**
 * Inline runtime for the standalone export. Kept dependency-free so the
 * exported HTML works from the file system, a static host, or a zip bundle.
 */
export function buildExportScript({
  projectsJson,
  accentJson,
  endpointJson,
  ownerEmailJson,
  bundle,
}: ExportScriptOptions): string {
  return `    const PROJECTS = ${projectsJson};
    const ACCENT = ${accentJson};
    const FORM_ENDPOINT = ${endpointJson};
    const OWNER_EMAIL = ${ownerEmailJson};
    const BUNDLE_MODE = ${bundle ? 'true' : 'false'};

    const track = (name, props) => {
      try { if (typeof window.plausible === 'function') window.plausible(name, props ? { props } : undefined); } catch (e) {}
      try { if (window.umami && typeof window.umami.track === 'function') window.umami.track(name, props); } catch (e) {}
    };
    document.addEventListener('click', (e) => {
      const el = e.target instanceof Element ? e.target.closest('[data-track]') : null;
      if (el) track(el.getAttribute('data-track'));
    });

    function escHtml(str) {
      return String(str || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
    }
    function safeHref(raw) {
      if (!raw) return null;
      var t = String(raw).trim();
      if (!t) return null;
      if (t.charAt(0) === '#') return t;
      try {
        var parsed = new URL(t);
        if (parsed.protocol === 'http:' || parsed.protocol === 'https:' || parsed.protocol === 'mailto:') {
          return parsed.href;
        }
      } catch (e) {}
      return null;
    }
    function makeEl(tag, className, text) {
      const node = document.createElement(tag);
      if (className) node.className = className;
      if (text != null) node.textContent = text;
      return node;
    }

    const root = document.documentElement;
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    try {
      const savedTheme = localStorage.getItem('folio-theme');
      if (savedTheme === 'light' || savedTheme === 'dark') root.setAttribute('data-theme', savedTheme);
    } catch (e) {}

    document.getElementById('themeToggle')?.addEventListener('click', () => {
      const next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      root.setAttribute('data-theme', next);
      try { localStorage.setItem('folio-theme', next); } catch (e) {}
    });

    document.getElementById('printResumeBtn')?.addEventListener('click', () => {
      window.print();
    });

    const contactForm = document.getElementById('contactForm');
    contactForm?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const nameEl = document.getElementById('cfName');
      const emailEl = document.getElementById('cfEmail');
      const msgEl = document.getElementById('cfMsg');
      const statusEl = document.getElementById('cfStatus');
      const submitBtn = contactForm.querySelector('button[type="submit"]');
      const name = nameEl ? nameEl.value : '';
      const email = emailEl ? emailEl.value : '';
      const message = msgEl ? msgEl.value : '';
      if (!statusEl) return;
      statusEl.classList.remove('error');
      if (!FORM_ENDPOINT) {
        if (OWNER_EMAIL) {
          window.location.href = 'mailto:' + OWNER_EMAIL + '?subject=' + encodeURIComponent('Portfolio inquiry from ' + name) + '&body=' + encodeURIComponent(message + '\\n\\nReply to: ' + email);
          statusEl.textContent = 'Opened email draft.';
          track('contact-email-draft');
        }
        return;
      }
      statusEl.textContent = 'Sending...';
      if (submitBtn) submitBtn.disabled = true;
      try {
        const isUrl = FORM_ENDPOINT.indexOf('http://') === 0 || FORM_ENDPOINT.indexOf('https://') === 0;
        const target = isUrl ? FORM_ENDPOINT : 'https://api.web3forms.com/submit';
        const body = isUrl ? { name: name, email: email, message: message } : { access_key: FORM_ENDPOINT, name: name, email: email, message: message };
        const res = await fetch(target, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify(body)
        });
        if (!res.ok) throw new Error('send failed');
        contactForm.reset();
        statusEl.textContent = 'Message sent.';
        track('contact-submit');
      } catch (err) {
        statusEl.textContent = 'Could not send. Please use the email link instead.';
        statusEl.classList.add('error');
      } finally {
        if (submitBtn) submitBtn.disabled = false;
      }
    });

    const copyBtn = document.getElementById('copyEmailBtn');
    copyBtn?.addEventListener('click', async () => {
      const email = copyBtn.getAttribute('data-email') || '';
      const status = document.getElementById('copyStatus');
      if (!email) return;
      try {
        await navigator.clipboard.writeText(email);
        copyBtn.textContent = 'Copied';
        if (status) status.textContent = 'Email address copied';
        setTimeout(() => {
          copyBtn.textContent = 'Copy email';
          if (status) status.textContent = '';
        }, 2000);
      } catch (e) {
        if (status) status.textContent = 'Copy failed. Select the address instead.';
      }
    });

    const workGrid = document.getElementById('workGrid');
    const searchInput = document.getElementById('projectSearch');
    const filterBar = document.getElementById('filterBar');
    const searchEmpty = document.getElementById('searchEmpty');
    let activeCategory = 'All';
    const applyProjectFilter = () => {
      const q = (searchInput ? searchInput.value : '').trim().toLowerCase();
      const cards = Array.from(document.querySelectorAll('#workGrid .project-card'));
      let visibleCount = 0;
      cards.forEach((card) => {
        const cat = card.getAttribute('data-cat') || '';
        const hay = card.getAttribute('data-search') || '';
        const show = (activeCategory === 'All' || cat === activeCategory) && (!q || hay.indexOf(q) !== -1);
        card.style.display = show ? '' : 'none';
        if (show) visibleCount += 1;
      });
      if (searchEmpty) searchEmpty.hidden = visibleCount > 0 || cards.length === 0;
    };
    filterBar?.addEventListener('click', (e) => {
      const btn = e.target instanceof Element ? e.target.closest('.filter-btn') : null;
      if (!btn) return;
      activeCategory = btn.getAttribute('data-cat') || 'All';
      filterBar.querySelectorAll('.filter-btn').forEach((b) => {
        const isActive = b === btn;
        b.classList.toggle('active', isActive);
        b.setAttribute('aria-pressed', isActive ? 'true' : 'false');
      });
      applyProjectFilter();
    });
    searchInput?.addEventListener('input', applyProjectFilter);
    searchInput?.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter') return;
      e.preventDefault();
      document.getElementById('work')?.scrollIntoView({ behavior: prefersReduced ? 'auto' : 'smooth' });
    });

    const bgLandmarks = Array.from(document.querySelectorAll('body > header, body > main, body > section, body > nav'));
    const setBackgroundHidden = (hidden) => {
      bgLandmarks.forEach((el) => {
        if (hidden) el.setAttribute('aria-hidden', 'true');
        else el.removeAttribute('aria-hidden');
      });
    };
    const trapFocus = (container, e) => {
      const focusables = Array.from(container.querySelectorAll('button:not([disabled]), [href], [tabindex]:not([tabindex="-1"])'))
        .filter((el) => el.offsetParent !== null);
      if (focusables.length === 0) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };

    const modal = document.getElementById('projectModal');
    let lastModalTrigger = null;
    let prevBodyOverflow = '';

    const closeModal = () => {
      if (!modal || !modal.classList.contains('open')) return;
      modal.classList.remove('open');
      modal.setAttribute('aria-hidden', 'true');
      document.body.style.overflow = prevBodyOverflow;
      setBackgroundHidden(false);
      if (lastModalTrigger && typeof lastModalTrigger.focus === 'function') lastModalTrigger.focus();
      lastModalTrigger = null;
    };

    const openModal = (idx) => {
      const p = PROJECTS[idx];
      if (!p || !modal) return;
      lastModalTrigger = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      const catEl = document.getElementById('modalCat');
      const titleEl = document.getElementById('modalTitle');
      const summaryEl = document.getElementById('modalSummary');
      const detailsEl = document.getElementById('modalDetails');
      const impactEl = document.getElementById('modalImpact');
      const metaEl = document.getElementById('modalMeta');
      const linksEl = document.getElementById('modalLinks');
      if (catEl) catEl.textContent = p.category || 'Project';
      if (titleEl) titleEl.textContent = p.title || '';
      if (summaryEl) { summaryEl.textContent = p.summary || ''; summaryEl.hidden = !p.summary; }
      if (detailsEl) { detailsEl.textContent = p.details || ''; detailsEl.hidden = !p.details; }
      if (impactEl) { impactEl.textContent = p.impact || ''; impactEl.hidden = !p.impact; }
      if (metaEl) {
        metaEl.innerHTML = '';
        const addRow = (label, value) => {
          if (!value) return;
          const row = makeEl('div', 'modal-meta-row');
          row.appendChild(makeEl('dt', '', label));
          row.appendChild(makeEl('dd', '', value));
          metaEl.appendChild(row);
        };
        addRow('Role', p.role);
        addRow('Tools', (p.tech || '').split(',').map((t) => t.trim()).filter(Boolean).join(', '));
        metaEl.hidden = metaEl.childElementCount === 0;
      }
      if (linksEl) {
        linksEl.innerHTML = '';
        const safeLive = safeHref(p.liveUrl);
        const safeRepo = safeHref(p.repoUrl);
        if (safeLive && /^https?:/i.test(safeLive)) {
          const a = makeEl('a', 'btn-primary', 'Visit live site');
          a.href = safeLive; a.target = '_blank'; a.rel = 'noopener noreferrer'; a.setAttribute('data-track', 'live-demo');
          a.addEventListener('click', closeModal);
          linksEl.appendChild(a);
        }
        if (safeRepo && /^https?:/i.test(safeRepo)) {
          const a = makeEl('a', 'btn-secondary', 'Source code');
          a.href = safeRepo; a.target = '_blank'; a.rel = 'noopener noreferrer'; a.setAttribute('data-track', 'source-code');
          a.addEventListener('click', closeModal);
          linksEl.appendChild(a);
        }
        const hasCase = Boolean((p.challenge || '').trim() || (p.process || '').trim() || (p.outcome || '').trim() || (p.details || '').trim());
        if (hasCase) {
          const caseBtn = makeEl('button', 'modal-link', (p.challenge || p.process || p.outcome) ? 'Read the full case study' : 'Open project details');
          caseBtn.type = 'button';
          caseBtn.setAttribute('data-track', 'case-study-open');
          caseBtn.addEventListener('click', () => {
            closeModal();
            openCaseStudy(idx, { push: true });
          });
          linksEl.appendChild(caseBtn);
        }
        linksEl.hidden = linksEl.childElementCount === 0;
      }
      prevBodyOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      setBackgroundHidden(true);
      modal.classList.add('open');
      modal.setAttribute('aria-hidden', 'false');
      setTimeout(() => document.getElementById('modalClose')?.focus(), 0);
    };

    document.querySelectorAll('[data-modal]').forEach((btn) => {
      btn.addEventListener('click', () => openModal(Number(btn.getAttribute('data-modal'))));
    });
    document.getElementById('modalClose')?.addEventListener('click', closeModal);
    modal?.addEventListener('click', (e) => { if (e.target === modal) closeModal(); });

    const reelModal = document.getElementById('reelModal');
    const reelVideo = document.getElementById('reelVideo');
    let lastReelTrigger = null;
    let prevReelOverflow = '';
    const closeReel = () => {
      if (!reelModal || !reelModal.classList.contains('open')) return;
      reelModal.classList.remove('open');
      reelModal.setAttribute('aria-hidden', 'true');
      document.body.style.overflow = prevReelOverflow;
      setBackgroundHidden(false);
      if (reelVideo) { try { reelVideo.pause(); reelVideo.currentTime = 0; } catch (e) {} }
      if (lastReelTrigger && typeof lastReelTrigger.focus === 'function') lastReelTrigger.focus();
      lastReelTrigger = null;
    };
    const openReel = () => {
      if (!reelModal) return;
      lastReelTrigger = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      prevReelOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      setBackgroundHidden(true);
      reelModal.classList.add('open');
      reelModal.setAttribute('aria-hidden', 'false');
      if (reelVideo && typeof reelVideo.play === 'function') {
        try { const pr = reelVideo.play(); if (pr && typeof pr.catch === 'function') pr.catch(() => {}); } catch (e) {}
      }
      track('reel-open');
      setTimeout(() => document.getElementById('reelClose')?.focus(), 0);
    };
    document.getElementById('reelOpenBtn')?.addEventListener('click', openReel);
    document.getElementById('reelClose')?.addEventListener('click', closeReel);
    reelModal?.addEventListener('click', (e) => { if (e.target === reelModal) closeReel(); });

    const caseEl = document.getElementById('caseStudy');
    const caseBody = document.getElementById('caseBody');
    let caseIndex = -1;
    let casePushed = false;
    let lastCaseTrigger = null;

    const appendCaseBlock = (title, value) => {
      if (!caseBody) return;
      const text = String(value || '').trim();
      if (!text) return;
      const block = makeEl('section', 'case-block');
      block.appendChild(makeEl('h3', '', title));
      const body = makeEl('div', 'case-block-body');
      text.split(/\\n{2,}/).forEach((chunk) => body.appendChild(makeEl('p', '', chunk)));
      block.appendChild(body);
      caseBody.appendChild(block);
    };

    const renderCaseStudy = (p) => {
      if (!caseBody) return;
      caseBody.innerHTML = '';
      const eyebrow = [p.category || 'Case study', p.role || ''].filter(Boolean).join(' / ');
      caseBody.appendChild(makeEl('p', 'case-eyebrow', eyebrow));
      const title = makeEl('h1', 'case-title', p.title || 'Project');
      title.id = 'caseTitle';
      caseBody.appendChild(title);
      if (p.summary) caseBody.appendChild(makeEl('p', 'case-lede', p.summary));
      const actions = makeEl('div', 'case-actions');
      const live = safeHref(p.liveUrl);
      const repo = safeHref(p.repoUrl);
      if (live && /^https?:/i.test(live)) {
        const a = makeEl('a', 'btn-primary', 'Visit live site');
        a.href = live; a.target = '_blank'; a.rel = 'noopener noreferrer'; a.setAttribute('data-track', 'live-demo');
        actions.appendChild(a);
      }
      if (repo && /^https?:/i.test(repo)) {
        const a = makeEl('a', 'link-action', 'Source code');
        a.href = repo; a.target = '_blank'; a.rel = 'noopener noreferrer'; a.setAttribute('data-track', 'source-code');
        actions.appendChild(a);
      }
      if (actions.childElementCount > 0) caseBody.appendChild(actions);
      const tech = (p.tech || '').split(',').map((t) => t.trim()).filter(Boolean);
      if (tech.length > 0) caseBody.appendChild(makeEl('p', 'case-tech', tech.join(', ')));
      if (p.imageUrl) {
        const cover = document.createElement('img');
        cover.className = 'case-cover';
        cover.src = p.imageUrl;
        cover.alt = p.imageAlt || p.title || 'Project cover';
        caseBody.appendChild(cover);
      }
      const metrics = Array.isArray(p.metrics) ? p.metrics.filter((m) => m && (m.label || m.value)) : [];
      if (metrics.length > 0) {
        const grid = makeEl('div', 'case-metrics');
        grid.setAttribute('aria-label', 'Outcomes');
        metrics.forEach((m) => {
          const item = makeEl('div', 'case-metric');
          item.appendChild(makeEl('p', 'case-metric-value', m.value || ''));
          item.appendChild(makeEl('p', 'case-metric-label', m.label || ''));
          grid.appendChild(item);
        });
        caseBody.appendChild(grid);
      }
      appendCaseBlock('The challenge', p.challenge);
      appendCaseBlock('Process', p.process);
      appendCaseBlock('Outcome', p.outcome);
      appendCaseBlock('Technical notes', p.details);
      const video = safeHref(p.videoUrl);
      if (video && /^https?:/i.test(video)) {
        const vid = document.createElement('video');
        vid.className = 'case-video';
        vid.controls = true; vid.muted = true; vid.loop = true; vid.playsInline = true; vid.preload = 'metadata';
        if (p.videoPosterUrl) vid.poster = p.videoPosterUrl;
        const src = document.createElement('source');
        src.src = video; src.type = 'video/mp4';
        vid.appendChild(src);
        vid.appendChild(document.createTextNode('Your browser does not support embedded video.'));
        caseBody.appendChild(vid);
      }
      const gallery = Array.isArray(p.gallery) ? p.gallery.filter((g) => g && g.url) : [];
      if (gallery.length > 0) {
        const grid = makeEl('div', 'case-gallery');
        gallery.forEach((g) => {
          const img = document.createElement('img');
          img.src = g.url; img.alt = g.alt || p.title || 'Project image'; img.loading = 'lazy'; img.decoding = 'async';
          grid.appendChild(img);
        });
        caseBody.appendChild(grid);
      }
      if (PROJECTS.length > 1) {
        const pager = makeEl('nav', 'case-pager');
        pager.setAttribute('aria-label', 'More projects');
        const prevIdx = (caseIndex - 1 + PROJECTS.length) % PROJECTS.length;
        const nextIdx = (caseIndex + 1) % PROJECTS.length;
        const prevBtn = makeEl('button', 'case-pager-btn');
        prevBtn.type = 'button';
        prevBtn.appendChild(makeEl('span', 'case-pager-label', 'Previous project'));
        prevBtn.appendChild(makeEl('span', 'case-pager-title', PROJECTS[prevIdx].title || 'Previous'));
        prevBtn.addEventListener('click', () => openCaseStudy(prevIdx, { push: true }));
        const nextBtn = makeEl('button', 'case-pager-btn next');
        nextBtn.type = 'button';
        nextBtn.appendChild(makeEl('span', 'case-pager-label', 'Next project'));
        nextBtn.appendChild(makeEl('span', 'case-pager-title', PROJECTS[nextIdx].title || 'Next'));
        nextBtn.addEventListener('click', () => openCaseStudy(nextIdx, { push: true }));
        pager.appendChild(prevBtn);
        pager.appendChild(nextBtn);
        caseBody.appendChild(pager);
      }
      if (OWNER_EMAIL) {
        const cta = makeEl('div', 'case-cta');
        cta.appendChild(makeEl('p', '', 'Have a similar problem in mind?'));
        const mail = makeEl('a', 'btn-primary', 'Send an email');
        mail.href = 'mailto:' + OWNER_EMAIL;
        cta.appendChild(mail);
        caseBody.appendChild(cta);
      }
    };

    const openCaseStudy = (idx, opts) => {
      if (BUNDLE_MODE) return;
      const p = PROJECTS[idx];
      if (!p || !caseEl || !caseBody) return;
      if (caseIndex === -1) {
        lastCaseTrigger = document.activeElement instanceof HTMLElement ? document.activeElement : null;
        caseEl.classList.add('open');
        caseEl.setAttribute('aria-hidden', 'false');
        setBackgroundHidden(true);
        document.body.style.overflow = 'hidden';
      }
      caseIndex = idx;
      renderCaseStudy(p);
      caseEl.scrollTop = 0;
      if (opts && opts.push) {
        const targetHash = '#/work/' + p.slug;
        if (location.hash !== targetHash) {
          if (casePushed) history.replaceState({ caseSlug: p.slug }, '', targetHash);
          else { history.pushState({ caseSlug: p.slug }, '', targetHash); casePushed = true; }
        }
      }
      track('case-study-view', { project: p.slug });
      setTimeout(() => document.getElementById('caseBack')?.focus(), 0);
    };

    const closeCaseStudy = (fromHistory) => {
      if (!caseEl || caseIndex === -1) return;
      caseIndex = -1;
      caseEl.classList.remove('open');
      caseEl.setAttribute('aria-hidden', 'true');
      if (caseBody) caseBody.innerHTML = '';
      setBackgroundHidden(false);
      document.body.style.overflow = '';
      if (!fromHistory && location.hash.indexOf('#/work/') === 0) {
        if (casePushed) { casePushed = false; history.back(); }
        else history.replaceState(null, '', location.pathname + location.search);
      }
      casePushed = false;
      if (lastCaseTrigger && typeof lastCaseTrigger.focus === 'function') lastCaseTrigger.focus();
      lastCaseTrigger = null;
    };

    const syncRouteFromLocation = () => {
      if (BUNDLE_MODE) return;
      const match = /^#\\/work\\/([^/?#]+)$/.exec(location.hash);
      if (match) {
        let slug = match[1];
        try { slug = decodeURIComponent(slug); } catch (e) {}
        const idx = PROJECTS.findIndex((p) => p.slug === slug);
        if (idx >= 0) { openCaseStudy(idx, { push: false }); return; }
      }
      closeCaseStudy(true);
    };
    window.addEventListener('popstate', syncRouteFromLocation);
    document.getElementById('caseBack')?.addEventListener('click', () => closeCaseStudy(false));
    document.getElementById('caseClose')?.addEventListener('click', () => closeCaseStudy(false));
    workGrid?.addEventListener('click', (e) => {
      const link = e.target instanceof Element ? e.target.closest('[data-case]') : null;
      if (!link) return;
      e.preventDefault();
      openCaseStudy(Number(link.getAttribute('data-case')), { push: true });
    });

    document.addEventListener('keydown', (e) => {
      if (reelModal && reelModal.classList.contains('open')) {
        if (e.key === 'Escape') { e.preventDefault(); closeReel(); return; }
        if (e.key === 'Tab') { trapFocus(reelModal, e); return; }
      }
      if (caseIndex !== -1 && caseEl) {
        if (e.key === 'Escape') { e.preventDefault(); closeCaseStudy(false); return; }
        if (e.key === 'Tab') { trapFocus(caseEl, e); return; }
        if ((e.key === 'ArrowRight' || e.key === 'ArrowLeft') && PROJECTS.length > 1) {
          const tag = (document.activeElement && document.activeElement.tagName) || '';
          if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
          e.preventDefault();
          const step = e.key === 'ArrowRight' ? 1 : -1;
          openCaseStudy((caseIndex + step + PROJECTS.length) % PROJECTS.length, { push: true });
        }
        return;
      }
      if (!modal || !modal.classList.contains('open')) return;
      if (e.key === 'Escape') { e.preventDefault(); closeModal(); return; }
      if (e.key === 'Tab') trapFocus(modal, e);
    });

    (function initReveal() {
      if (!root.classList.contains('js-reveal')) return;
      const targets = Array.from(document.querySelectorAll('.section, .contact-section'));
      targets.forEach((el) => el.classList.add('reveal'));
      const io = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) { entry.target.classList.add('is-visible'); io.unobserve(entry.target); }
        });
      }, { rootMargin: '0px 0px -8% 0px', threshold: 0.05 });
      targets.forEach((el) => io.observe(el));
    })();

    (function initCmdPalette() {
      const backdrop = document.getElementById('cmdPalette');
      const input = document.getElementById('cmdInput');
      const list = document.getElementById('cmdList');
      const closeBtn = document.getElementById('cmdClose');
      if (!backdrop || !input || !list) return;

      const baseItems = [
        { label: 'Top', group: 'Section', run: () => { window.location.hash = '#top'; } },
        document.getElementById('work') ? { label: 'Selected work', group: 'Section', run: () => { window.location.hash = '#work'; } } : null,
        document.getElementById('notes') ? { label: 'Writing & notes', group: 'Section', run: () => { window.location.hash = '#notes'; } } : null,
        document.getElementById('skills') ? { label: 'Skills', group: 'Section', run: () => { window.location.hash = '#skills'; } } : null,
        document.getElementById('experience') ? { label: 'Experience', group: 'Section', run: () => { window.location.hash = '#experience'; } } : null,
        { label: 'Contact', group: 'Section', run: () => { window.location.hash = '#contact'; } },
        { label: 'Save resume (PDF)', group: 'Action', run: () => { window.print(); } },
        OWNER_EMAIL ? { label: 'Copy email address', group: 'Action', run: () => { try { navigator.clipboard.writeText(OWNER_EMAIL); } catch (e) {} } } : null,
        { label: 'Toggle light / dark theme', group: 'Action', run: () => { document.getElementById('themeToggle')?.click(); } },
      ].filter(Boolean);

      const projectItems = PROJECTS.map((p, idx) => ({
        label: p.title || 'Project',
        group: 'Project',
        run: () => {
          if (BUNDLE_MODE) window.location.href = './projects/' + p.slug + '.html';
          else openCaseStudy(idx, { push: true });
        },
      }));
      const allItems = baseItems.concat(projectItems);
      let filtered = allItems.slice();
      let activeIdx = 0;

      function render() {
        list.innerHTML = '';
        filtered.forEach((item, i) => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'cmd-item';
          btn.setAttribute('role', 'option');
          btn.setAttribute('aria-selected', i === activeIdx ? 'true' : 'false');
          const lbl = document.createElement('span');
          lbl.textContent = item.label;
          const grp = document.createElement('span');
          grp.className = 'cmd-group';
          grp.textContent = item.group;
          btn.appendChild(lbl);
          btn.appendChild(grp);
          btn.addEventListener('click', () => { close(); item.run(); });
          const li = document.createElement('li');
          li.appendChild(btn);
          list.appendChild(li);
        });
      }

      function open() {
        backdrop.classList.add('open');
        backdrop.setAttribute('aria-hidden', 'false');
        input.value = '';
        filtered = allItems.slice();
        activeIdx = 0;
        render();
        setTimeout(() => input.focus(), 10);
      }

      function close() {
        backdrop.classList.remove('open');
        backdrop.setAttribute('aria-hidden', 'true');
      }

      input.addEventListener('input', () => {
        const q = input.value.trim().toLowerCase();
        filtered = q ? allItems.filter((it) => it.label.toLowerCase().includes(q) || it.group.toLowerCase().includes(q)) : allItems.slice();
        activeIdx = 0;
        render();
      });

      closeBtn?.addEventListener('click', close);
      backdrop.addEventListener('click', (e) => { if (e.target === backdrop) close(); });

      window.addEventListener('keydown', (e) => {
        if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
          e.preventDefault();
          if (backdrop.classList.contains('open')) close(); else open();
          return;
        }
        if (!backdrop.classList.contains('open')) return;
        if (e.key === 'Escape') { e.preventDefault(); close(); return; }
        if (e.key === 'ArrowDown' && filtered.length) {
          e.preventDefault();
          activeIdx = (activeIdx + 1) % filtered.length;
          render();
        } else if (e.key === 'ArrowUp' && filtered.length) {
          e.preventDefault();
          activeIdx = (activeIdx - 1 + filtered.length) % filtered.length;
          render();
        } else if (e.key === 'Enter' && filtered[activeIdx]) {
          e.preventDefault();
          const chosen = filtered[activeIdx];
          close();
          chosen.run();
        } else if (e.key === 'Tab') {
          trapFocus(backdrop, e);
        }
      });
    })();

    syncRouteFromLocation();`;
}
