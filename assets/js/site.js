/* Radwa Ahmad portfolio: shared interactions (no dependencies) */
(() => {
  const root = document.documentElement;
  const body = document.body;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const chapters = [...document.querySelectorAll('.chapter')];

  /* 1. Theme follows the chapter in the middle of the screen (dark ↔ light shift) */
  const themeIO = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting) {
        body.dataset.theme = e.target.dataset.theme || 'dark';
        current = chapters.indexOf(e.target);
        updateHud();
      }
    });
  }, { rootMargin: '-50% 0px -50% 0px' });
  chapters.forEach((c) => themeIO.observe(c));

  /* 2. Reveal on scroll */
  const revealIO = new IntersectionObserver((entries) => {
    entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('is-in'); revealIO.unobserve(e.target); } });
  }, { threshold: 0.15 });
  document.querySelectorAll('.reveal').forEach((el) => revealIO.observe(el));

  /* 3. Count-up numbers: <span data-count="287" data-decimals="0" data-prefix="" data-suffix="">287</span> */
  const fmt = (n, d) => n.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
  const countIO = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      const el = e.target; countIO.unobserve(el);
      const to = parseFloat(el.dataset.count); const from = parseFloat(el.dataset.from || 0);
      const d = parseInt(el.dataset.decimals || 0, 10);
      const pre = el.dataset.prefix || ''; const suf = el.dataset.suffix || '';
      if (reduce) { el.textContent = pre + fmt(to, d) + suf; return; }
      const dur = 1400; const t0 = performance.now();
      const tick = (t) => {
        const p = Math.min(1, (t - t0) / dur); const eased = 1 - Math.pow(1 - p, 4);
        el.textContent = pre + fmt(from + (to - from) * eased, d) + suf;
        if (p < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
  }, { threshold: 0.6 });
  document.querySelectorAll('[data-count]').forEach((el) => countIO.observe(el));

  /* 4. Before / after slider */
  document.querySelectorAll('.compare').forEach((cmp) => {
    const range = cmp.querySelector('.compare__range');
    const set = (v) => cmp.style.setProperty('--pos', v + '%');
    range.addEventListener('input', () => set(range.value));
    set(range.value);
    // gentle hint animation the first time it is seen
    if (!reduce) {
      const hintIO = new IntersectionObserver(([e]) => {
        if (!e.isIntersecting) return; hintIO.disconnect();
        let t0 = null;
        const anim = (t) => { t0 ??= t; const p = (t - t0) / 1600; if (p > 1) { set(range.value); return; }
          set(50 + Math.sin(p * Math.PI * 2) * 14); requestAnimationFrame(anim); };
        requestAnimationFrame(anim);
      }, { threshold: 0.6 });
      hintIO.observe(cmp);
    }
  });

  /* 5. Tilt on pointer (desktop only) */
  if (!reduce && window.matchMedia('(hover: hover)').matches) {
    document.querySelectorAll('.tilt').forEach((el) => {
      const host = el.closest('[data-tilt-host]') || el;
      host.addEventListener('pointermove', (e) => {
        const r = host.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5; const y = (e.clientY - r.top) / r.height - 0.5;
        el.style.transform = `perspective(900px) rotateY(${x * 14}deg) rotateX(${-y * 12}deg)`;
      });
      host.addEventListener('pointerleave', () => { el.style.transform = ''; });
    });
  }

  /* 6. Tabs (design system gallery) */
  document.querySelectorAll('[role="tablist"]').forEach((list) => {
    const tabs = [...list.querySelectorAll('[role="tab"]')];
    const select = (tab) => {
      tabs.forEach((t) => { const on = t === tab; t.setAttribute('aria-selected', on); t.tabIndex = on ? 0 : -1;
        document.getElementById(t.getAttribute('aria-controls')).hidden = !on; });
    };
    tabs.forEach((t, i) => {
      t.addEventListener('click', () => select(t));
      t.addEventListener('keydown', (e) => {
        if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
        e.preventDefault(); e.stopPropagation();
        const n = tabs[(i + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length]; select(n); n.focus();
      });
    });
  });

  /* 7. Presentation mode: P to toggle, ← → / Space / PageUp/Down to move, N for notes, Esc to exit */
  let current = 0;
  const presentBtn = document.getElementById('presentBtn');
  const hud = document.querySelector('.present-hud');
  const hudCount = document.querySelector('[data-hud-count]');
  const progress = document.querySelector('.progress');
  const notesPanel = document.getElementById('notesPanel');

  function updateHud() {
    if (hudCount) hudCount.textContent = `${current + 1} / ${chapters.length}`;
    if (progress) progress.style.width = `${((current + 1) / chapters.length) * 100}%`;
    if (notesPanel && !notesPanel.hidden) fillNotes();
  }
  function go(i) {
    current = Math.max(0, Math.min(chapters.length - 1, i));
    chapters[current].scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
    updateHud();
  }
  function fillNotes() {
    const src = chapters[current].querySelector('.notes');
    notesPanel.innerHTML = `<h5>Speaker notes · ${current + 1}/${chapters.length}</h5>` + (src ? src.innerHTML : '<p>No notes for this part.</p>');
  }
  function togglePresent(force) {
    const on = force ?? !root.classList.contains('presenting');
    root.classList.toggle('presenting', on);
    if (presentBtn) presentBtn.setAttribute('aria-pressed', on);
    if (!on && notesPanel) notesPanel.hidden = true;
    if (on) { go(current); if (document.fullscreenEnabled && !document.fullscreenElement) root.requestFullscreen?.().catch(() => {}); }
    else if (document.fullscreenElement) document.exitFullscreen?.();
  }
  presentBtn?.addEventListener('click', () => togglePresent());
  hud?.querySelector('[data-prev]')?.addEventListener('click', () => go(current - 1));
  hud?.querySelector('[data-next]')?.addEventListener('click', () => go(current + 1));
  document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && root.classList.contains('presenting')) togglePresent(false); });

  document.addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (/input|textarea|select/i.test(e.target.tagName) && e.target.type !== 'range') return;
    const k = e.key;
    if (k === 'p' || k === 'P') { togglePresent(); return; }
    if (!root.classList.contains('presenting')) return;
    if (e.target.type === 'range') return;
    if (['ArrowRight', 'ArrowDown', 'PageDown', ' '].includes(k)) { e.preventDefault(); go(current + 1); }
    else if (['ArrowLeft', 'ArrowUp', 'PageUp'].includes(k)) { e.preventDefault(); go(current - 1); }
    else if (k === 'Home') { e.preventDefault(); go(0); }
    else if (k === 'End') { e.preventDefault(); go(chapters.length - 1); }
    else if (k === 'Escape') togglePresent(false);
    else if ((k === 'n' || k === 'N') && notesPanel) { notesPanel.hidden = !notesPanel.hidden; if (!notesPanel.hidden) fillNotes(); }
  });

  /* 8. Videos only play while visible */
  const vidIO = new IntersectionObserver((entries) => {
    entries.forEach((e) => { const v = e.target; if (e.isIntersecting && !reduce) v.play().catch(() => {}); else v.pause(); });
  }, { threshold: 0.4 });
  document.querySelectorAll('video[data-autoplay]').forEach((v) => vidIO.observe(v));

  /* 9. Long screenshots: scroll inside their frame on hover (desktop) or tap (touch) */
  const shots = [...document.querySelectorAll('.shot:not(.shot--wide)')];
  const measure = (el) => {
    const img = el.querySelector('img'); if (!img || !img.complete) return;
    const diff = img.getBoundingClientRect().height - el.getBoundingClientRect().height;
    el.classList.toggle('is-long', diff > 8);
    el.style.setProperty('--shift', `${-Math.max(0, diff)}px`);
    el.style.setProperty('--scroll-dur', `${Math.min(9, Math.max(1.5, diff / 450))}s`);
  };
  shots.forEach((el) => {
    const img = el.querySelector('img');
    img?.addEventListener('load', () => measure(el)); measure(el);
    el.tabIndex = 0;
    el.addEventListener('click', () => el.classList.toggle('is-scrolled'));
    el.addEventListener('keydown', (e) => { if (e.key === 'Enter') el.classList.toggle('is-scrolled'); });
  });
  window.addEventListener('resize', () => shots.forEach(measure));

  updateHud();
})();
