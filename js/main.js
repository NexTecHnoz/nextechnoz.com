(() => {
  'use strict';

  const BASE_TITLE = document.title;
  const panels = [...document.querySelectorAll('.panel')];
  const navLinks = [...document.querySelectorAll('#sections [data-panel]')];
  const content = document.getElementById('content');
  const menuToggle = document.getElementById('menu-toggle');
  const sections = document.getElementById('sections');
  const isDesktop = window.matchMedia('(min-width: 1024px)');

  /* ---------- panel switching (hash-routed, so links, back button and refresh all work) ---------- */

  function panelIdFromHash() {
    const id = decodeURIComponent(location.hash.slice(1));
    return panels.some((p) => p.id === id) ? id : 'about';
  }

  function show(id) {
    panels.forEach((p) => p.classList.toggle('is-active', p.id === id));
    navLinks.forEach((a) => {
      if (a.dataset.panel === id) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    });
    const active = navLinks.find((a) => a.dataset.panel === id);
    const label = active ? active.textContent.trim() : '';
    document.title = id === 'about' ? BASE_TITLE : `${label} | NexTecH`;
    content.scrollTop = 0;
    loadEditor(id);
  }

  document.addEventListener('click', (e) => {
    const link = e.target.closest('a[data-panel]');
    if (!link || e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    if (minimized) restore();
    const id = link.dataset.panel;
    if (panelIdFromHash() !== id || !location.hash) history.pushState(null, '', `#${id}`);
    show(id);
    if (!isDesktop.matches) {
      setMenu(false);
      content.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  });

  window.addEventListener('popstate', () => show(panelIdFromHash()));

  /* ---------- mobile menu ---------- */

  function setMenu(open) {
    menuToggle.setAttribute('aria-expanded', String(open));
    sections.classList.toggle('hidden', !open);
  }
  menuToggle.addEventListener('click', () => setMenu(menuToggle.getAttribute('aria-expanded') !== 'true'));

  /* ---------- search ---------- */

  const search = document.getElementById('search');
  const noResults = document.getElementById('no-results');
  const separators = [...sections.querySelectorAll('.sep')];

  function runSearch() {
    const q = search.value.trim().toLowerCase();
    const hit = (a) => !q || `${a.textContent} ${document.getElementById(a.dataset.panel).textContent}`.toLowerCase().includes(q);
    let first = null;
    navLinks.forEach((a) => {
      const li = a.parentElement;
      const kids = [...li.querySelectorAll('ul a[data-panel]')];
      const visible = hit(a) || kids.some(hit);      // a parent stays while any child matches
      li.classList.toggle('hidden', !visible);
      if (visible && !first) first = a;
    });
    separators.forEach((s) => s.classList.toggle('hidden', !!q));
    noResults.classList.toggle('hidden', !!first);
    if (q && !isDesktop.matches) setMenu(true);
    return first;
  }

  search.addEventListener('input', runSearch);
  search.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { search.value = ''; runSearch(); }
    if (e.key === 'Enter') {
      const first = runSearch();
      if (first) first.click();
    }
  });

  /* ---------- draggable windows (title bar only, desktop layouts) ---------- */

  const win = document.getElementById('window');
  const desk = document.getElementById('desktop');

  function makeDraggable(el, handle, area) {
    let dx = 0, dy = 0, drag = null;
    const place = (x, y) => {
      dx = x; dy = y;
      el.style.setProperty('--dx', `${x}px`);
      el.style.setProperty('--dy', `${y}px`);
    };
    handle.addEventListener('pointerdown', (e) => {
      if (!isDesktop.matches || e.button !== 0 || e.target.closest('button')) return;
      const r = el.getBoundingClientRect();
      const d = area();
      const baseLeft = r.left - dx;
      const baseTop = r.top - dy;
      drag = {
        sx: e.clientX - dx, sy: e.clientY - dy,
        // keep at least part of the title bar inside the area
        minX: d.left - r.width + 120 - baseLeft, maxX: d.right - 120 - baseLeft,
        minY: d.top - baseTop, maxY: d.bottom - 48 - baseTop,
      };
      handle.setPointerCapture(e.pointerId);
      el.classList.add('is-dragging');
    });
    handle.addEventListener('pointermove', (e) => {
      if (!drag) return;
      place(
        Math.min(drag.maxX, Math.max(drag.minX, e.clientX - drag.sx)),
        Math.min(drag.maxY, Math.max(drag.minY, e.clientY - drag.sy))
      );
    });
    const end = () => { drag = null; el.classList.remove('is-dragging'); };
    handle.addEventListener('pointerup', end);
    handle.addEventListener('pointercancel', end);
    handle.addEventListener('dblclick', () => place(0, 0));   // double-click the title bar to reset
    window.addEventListener('resize', () => place(0, 0));
  }

  makeDraggable(win, document.getElementById('titlebar'), () => desk.getBoundingClientRect());

  /* ---------- minimize to / restore from the FileMaker dock icon ---------- */

  const dockFm = document.getElementById('dock-fm');
  const dockImg = dockFm.querySelector('img');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let minimized = false;
  let anim = null;

  // where the window has to shrink to / grow from: the dock icon's centre
  function toDock() {
    const w = win.getBoundingClientRect();
    const i = dockImg.getBoundingClientRect();
    const dxp = i.left + i.width / 2 - (w.left + w.width / 2);
    const dyp = i.top + i.height / 2 - (w.top + w.height / 2);
    return `translate(${dxp}px, ${dyp}px) scale(0.04)`;
  }

  function minimize() {
    if (minimized) return;
    minimized = true;
    win.style.animation = 'none';            // drop the page-load entrance animation
    if (anim) anim.cancel();
    dockFm.setAttribute('aria-label', 'Restore FileMaker Pro window');
    const hide = () => { win.classList.add('is-minimized'); if (anim) anim.cancel(); anim = null; };
    if (reduceMotion.matches) return hide();
    anim = win.animate(
      [{ transform: 'none', opacity: 1 }, { transform: toDock(), opacity: 0.15 }],
      { duration: 450, easing: 'cubic-bezier(0.5, 0, 0.9, 0.4)', fill: 'forwards' }
    );
    anim.onfinish = hide;
  }

  function restore() {
    if (!minimized) return;
    minimized = false;
    if (anim) anim.cancel();
    win.classList.remove('is-minimized');
    dockFm.setAttribute('aria-label', 'FileMaker Pro window');
    if (!isDesktop.matches) win.scrollIntoView({ behavior: 'smooth', block: 'start' });
    if (reduceMotion.matches) return;
    anim = win.animate(
      [{ transform: toDock(), opacity: 0.15 }, { transform: 'none', opacity: 1 }],
      { duration: 450, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' }
    );
    anim.onfinish = () => { anim = null; };
  }

  document.getElementById('minimize').addEventListener('click', minimize);
  dockFm.addEventListener('click', (e) => {
    e.preventDefault();
    if (minimized) return restore();
    // window already open: just give the icon a little hop, like a real dock
    dockImg.classList.remove('dock-launch');
    dockImg.style.animationDelay = '0s';
    void dockImg.offsetWidth;
    dockImg.classList.add('dock-launch');
  });

  /* ---------- HTML editor window (opened from the dock) ---------- */

  const editWin = document.getElementById('editor-window');
  const editor = document.getElementById('html-editor');
  const editorTarget = document.getElementById('html-target');
  const dockHtml = document.getElementById('dock-html');
  const htmlDot = document.getElementById('html-dot');
  const htmlImg = dockHtml.querySelector('img');
  const originals = new Map(panels.map((p) => [p.id, p.innerHTML]));
  let editing = null;                        // id of the section the editor is bound to
  let editorOpen = false;
  let editAnim = null;

  makeDraggable(editWin, document.getElementById('editor-titlebar'),
    () => ({ left: 0, top: 0, right: window.innerWidth, bottom: window.innerHeight }));

  // strip the common leading indentation so the source reads naturally in a small box
  function dedent(html) {
    const lines = html.replace(/\t/g, '  ').split('\n');
    while (lines.length && !lines[0].trim()) lines.shift();
    while (lines.length && !lines[lines.length - 1].trim()) lines.pop();
    const indent = Math.min(...lines.filter((l) => l.trim()).map((l) => l.match(/^ */)[0].length));
    return lines.map((l) => l.slice(Math.min(indent, l.match(/^ */)[0].length))).join('\n');
  }

  function loadEditor(id) {
    editing = id;
    editor.value = dedent(document.getElementById(id).innerHTML);
    editor.scrollTop = 0;
    editor.scrollLeft = 0;
    const link = navLinks.find((a) => a.dataset.panel === id);
    editorTarget.textContent = link ? `· ${link.textContent.trim()}` : '';
  }

  editor.addEventListener('input', () => {
    if (editing) document.getElementById(editing).innerHTML = editor.value;   // live preview
  });

  document.getElementById('html-reset').addEventListener('click', () => {
    if (!editing) return;
    document.getElementById(editing).innerHTML = originals.get(editing);
    loadEditor(editing);
  });

  // where the editor shrinks to / grows from: the HTML dock icon
  function toHtmlIcon() {
    const w = editWin.getBoundingClientRect();
    const i = htmlImg.getBoundingClientRect();
    const dxp = i.left + i.width / 2 - (w.left + w.width / 2);
    const dyp = i.top + i.height / 2 - (w.top + w.height / 2);
    return `translate(${dxp}px, ${dyp}px) scale(0.04)`;
  }

  function openEditor() {
    if (editorOpen) { editor.focus(); return; }
    editorOpen = true;
    if (editAnim) editAnim.cancel();
    editWin.classList.remove('is-closed');
    dockHtml.setAttribute('aria-expanded', 'true');
    htmlDot.classList.remove('opacity-0');
    if (!reduceMotion.matches) {
      editAnim = editWin.animate(
        [{ transform: toHtmlIcon(), opacity: 0.15 }, { transform: 'none', opacity: 1 }],
        { duration: 350, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' }
      );
    }
    editor.focus({ preventScroll: true });
  }

  function closeEditor() {
    if (!editorOpen) return;
    editorOpen = false;
    dockHtml.setAttribute('aria-expanded', 'false');
    htmlDot.classList.add('opacity-0');
    if (editAnim) editAnim.cancel();
    const hide = () => { editWin.classList.add('is-closed'); if (editAnim) editAnim.cancel(); editAnim = null; };
    if (reduceMotion.matches) return hide();
    editAnim = editWin.animate(
      [{ transform: 'none', opacity: 1 }, { transform: toHtmlIcon(), opacity: 0.15 }],
      { duration: 300, easing: 'cubic-bezier(0.5, 0, 0.9, 0.4)', fill: 'forwards' }
    );
    editAnim.onfinish = hide;
    dockHtml.focus({ preventScroll: true });
  }

  document.getElementById('editor-close').addEventListener('click', closeEditor);
  dockHtml.addEventListener('click', (e) => { e.preventDefault(); openEditor(); });
  editWin.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeEditor(); });

  /* ---------- menu-bar clock, footer year, placeholder icon ---------- */

  const clock = document.getElementById('clock');
  function tick() {
    const parts = Object.fromEntries(
      new Intl.DateTimeFormat(undefined, { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })
        .formatToParts(new Date()).map((p) => [p.type, p.value])
    );
    clock.textContent = `${parts.weekday} ${parts.month} ${parts.day}  ${parts.hour}:${parts.minute} ${parts.dayPeriod || ''}`.trim();
  }
  tick();
  setInterval(tick, 15000);

  document.getElementById('year').textContent = new Date().getFullYear();
  document.getElementById('screenshots').addEventListener('click', (e) => e.preventDefault());

  /* ---------- light / dark toggle (the initial state is set by the inline script in <head>) ---------- */

  const root = document.documentElement;
  const themeToggle = document.getElementById('theme-toggle');
  const themeColor = document.querySelector('meta[name="theme-color"]');

  function syncTheme() {
    const dark = root.classList.contains('dark');
    themeToggle.setAttribute('aria-pressed', String(dark));
    if (themeColor) themeColor.content = dark ? '#1c1c1e' : '#e2e8f0';
  }
  themeToggle.addEventListener('click', () => {
    const dark = !root.classList.contains('dark');
    root.classList.toggle('dark', dark);
    try { localStorage.setItem('theme', dark ? 'dark' : 'light'); } catch (e) {}
    syncTheme();
  });
  syncTheme();

  /* ---------- go ---------- */
  show(panelIdFromHash());
})();
