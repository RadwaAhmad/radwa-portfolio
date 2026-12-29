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
  }, { threshold: 0, rootMargin: '0px 0px -6% 0px' });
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
    if (document.querySelector('dialog.viewer[open]')) return;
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

  /* 8b. Screens sections: device toggle + state list, one screen at a time */
  document.querySelectorAll('#screens .wrap').forEach((wrap) => {
    const figs = [...wrap.querySelectorAll('.shots > .shot-fig')];
    if (figs.length < 2) return;
    const devOf = (f) => (f.querySelector('.shot--desk, .shot--wide') ? 'd' : 'm');
    const groups = { m: figs.filter((f) => devOf(f) === 'm'), d: figs.filter((f) => devOf(f) === 'd') };
    const both = groups.m.length && groups.d.length;
    const sv = document.createElement('div'); sv.className = 'sv'; sv.dataset.viewerGroup = '';
    sv.innerHTML = `<div class="sv__head">${both ? '<div class="seg" role="group" aria-label="Device"><button type="button" data-v="m">Mobile</button><button type="button" data-v="d">Desktop</button></div>' : ''}<span class="sv__count" aria-live="polite"></span></div>
      <div class="sv__body"><div class="sv__list" role="tablist" aria-label="Screens"></div>
      <div class="sv__stage"><button type="button" class="sv__arrow sv__arrow--prev" aria-label="Previous screen">←</button><div class="sv__screens"></div><button type="button" class="sv__arrow sv__arrow--next" aria-label="Next screen">→</button></div></div>`;
    const list = sv.querySelector('.sv__list'), screens = sv.querySelector('.sv__screens'), count = sv.querySelector('.sv__count');
    figs.forEach((f) => { f.classList.remove('reveal'); f.classList.add('sv__fig'); f.dataset.dev = devOf(f); screens.appendChild(f); });
    const first = wrap.querySelector('.shots'); first.before(sv); wrap.querySelectorAll('.shots').forEach((g) => g.remove());
    const st = { dev: groups.m.length ? 'm' : 'd', i: 0 };
    const render = () => {
      const g = groups[st.dev];
      sv.dataset.dev = st.dev;
      sv.querySelectorAll('.seg button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.v === st.dev));
      list.innerHTML = g.map((f, i) => `<button type="button" role="tab" aria-selected="${i === st.i}"><span>${String(i + 1).padStart(2, '0')}</span>${f.querySelector('figcaption').innerHTML}</button>`).join('');
      list.querySelectorAll('button').forEach((b, i) => b.addEventListener('click', () => { st.i = i; render(); }));
      figs.forEach((f) => { f.hidden = f !== g[st.i]; });
      count.textContent = `${st.i + 1} / ${g.length}`;
      sv.querySelector('.sv__arrow--prev').disabled = st.i === 0;
      sv.querySelector('.sv__arrow--next').disabled = st.i === g.length - 1;
      const on = list.querySelector('[aria-selected="true"]'); if (on) list.scrollTo({ left: on.offsetLeft - 16, behavior: 'smooth' });
      requestAnimationFrame(() => window.dispatchEvent(new Event('resize')));
    };
    sv.querySelectorAll('.seg button').forEach((b) => b.addEventListener('click', () => { st.dev = b.dataset.v; st.i = 0; render(); }));
    sv.querySelector('.sv__arrow--prev').addEventListener('click', () => { if (st.i > 0) { st.i--; render(); } });
    sv.querySelector('.sv__arrow--next').addEventListener('click', () => { if (st.i < groups[st.dev].length - 1) { st.i++; render(); } });
    render();
  });

  /* 9. Long screenshots: hover zones (top = up, bottom = down, middle = stop) + click-to-zoom viewer */
  const shots = [...document.querySelectorAll('.shot')];
  const canHover = matchMedia('(hover: hover) and (pointer: fine)').matches;
  shots.forEach((el, idx) => {
    const img = el.querySelector('img'); if (!img) return;
    const st = { off: 0, max: 0, speed: 0, raf: 0 };
    const apply = () => { img.style.transform = `translateY(${-st.off}px)`;
      el.classList.toggle('at-top', st.off <= 1); el.classList.toggle('at-bottom', st.off >= st.max - 1); };
    const measure = () => {
      if (el.classList.contains('shot--wide')) return;
      st.max = Math.max(0, img.getBoundingClientRect().height - el.getBoundingClientRect().height);
      el.classList.toggle('is-long', st.max > 8); st.off = Math.min(st.off, st.max); apply();
    };
    const tick = () => {
      st.off = Math.min(st.max, Math.max(0, st.off + st.speed)); apply();
      st.raf = (st.speed < 0 && st.off > 0) || (st.speed > 0 && st.off < st.max) ? requestAnimationFrame(tick) : 0;
    };
    img.addEventListener('load', measure); measure();
    window.addEventListener('resize', measure);
    if (canHover) {
      el.addEventListener('mousemove', (e) => {
        if (!el.classList.contains('is-long')) return;
        const r = el.getBoundingClientRect(); const y = (e.clientY - r.top) / r.height;
        const zone = 0.35; const fast = Math.max(6, st.max / 220);
        st.speed = y < zone ? -fast * (1 - y / zone) - 1 : y > 1 - zone ? fast * ((y - (1 - zone)) / zone) + 1 : 0;
        el.dataset.zone = st.speed < 0 ? 'up' : st.speed > 0 ? 'down' : 'mid';
        if (st.speed && !st.raf) st.raf = requestAnimationFrame(tick);
      });
      el.addEventListener('mouseleave', () => { st.speed = 0; delete el.dataset.zone; });
      el.addEventListener('wheel', (e) => {
        if (!el.classList.contains('is-long') || e.ctrlKey) return;
        const next = Math.min(st.max, Math.max(0, st.off + e.deltaY));
        if (next === st.off) return; // at an end: let the page scroll
        e.preventDefault(); st.off = next; apply();
      }, { passive: false });
    }
    el.tabIndex = 0; el.setAttribute('role', 'button');
    el.setAttribute('aria-label', `Open ${img.alt || 'screen'} in zoom viewer`);
    el.addEventListener('click', () => openViewer(el));
    el.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openViewer(el); } });
  });

  let vList = shots;
  let viewer, vImg, vStage, vCap, vPct, vIdx = 0, vZoom = 1, vBase = 0;
  function buildViewer() {
    viewer = document.createElement('dialog'); viewer.className = 'viewer';
    viewer.innerHTML = `<div class="viewer__bar"><span class="viewer__cap"></span>
      <div class="viewer__tools"><button type="button" data-z="-" aria-label="Zoom out">−</button><span class="viewer__pct">100%</span>
      <button type="button" data-z="+" aria-label="Zoom in">+</button><button type="button" data-z="fit">Fit</button>
      <button type="button" data-v="prev" aria-label="Previous screen">←</button><button type="button" data-v="next" aria-label="Next screen">→</button>
      <button type="button" data-v="close" aria-label="Close">✕</button></div></div>
      <div class="viewer__stage"><img alt=""></div>`;
    document.body.append(viewer);
    vImg = viewer.querySelector('img'); vStage = viewer.querySelector('.viewer__stage');
    vCap = viewer.querySelector('.viewer__cap'); vPct = viewer.querySelector('.viewer__pct');
    viewer.addEventListener('click', (e) => {
      const z = e.target.closest('[data-z]')?.dataset.z, v = e.target.closest('[data-v]')?.dataset.v;
      if (z === '+') setZoom(vZoom * 1.25); else if (z === '-') setZoom(vZoom / 1.25); else if (z === 'fit') setZoom(1);
      else if (v === 'close') viewer.close(); else if (v === 'prev') show(vIdx - 1); else if (v === 'next') show(vIdx + 1);
      else if (e.target === vStage) viewer.close();
    });
    viewer.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight') { e.preventDefault(); show(vIdx + 1); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); show(vIdx - 1); }
      else if (e.key === '+' || e.key === '=') setZoom(vZoom * 1.25);
      else if (e.key === '-') setZoom(vZoom / 1.25);
      else if (e.key === '0') setZoom(1);
      e.stopPropagation();
    });
    vStage.addEventListener('wheel', (e) => { if (!e.ctrlKey && !e.metaKey) return; e.preventDefault(); setZoom(vZoom * (e.deltaY < 0 ? 1.1 : 1 / 1.1), e); }, { passive: false });
    vImg.addEventListener('dblclick', (e) => setZoom(vZoom > 1.4 ? 1 : 2, e));
    let drag = null;
    vStage.addEventListener('pointerdown', (e) => { if (vZoom <= 1 || e.pointerType !== 'mouse') return; drag = { x: e.clientX, y: e.clientY, l: vStage.scrollLeft, t: vStage.scrollTop }; vStage.classList.add('is-drag'); e.preventDefault(); });
    window.addEventListener('pointermove', (e) => { if (!drag) return; vStage.scrollLeft = drag.l - (e.clientX - drag.x); vStage.scrollTop = drag.t - (e.clientY - drag.y); });
    window.addEventListener('pointerup', () => { drag = null; vStage?.classList.remove('is-drag'); });
    viewer.addEventListener('close', () => { document.documentElement.classList.remove('viewer-open'); vList[vIdx]?.focus({ preventScroll: true }); });
  }
  function setZoom(z, e) {
    const old = vZoom; vZoom = Math.min(4, Math.max(1, z));
    const r = vStage.getBoundingClientRect();
    const px = e ? e.clientX - r.left : r.width / 2, py = e ? e.clientY - r.top : r.height / 2;
    const cx = (vStage.scrollLeft + px) / old, cy = (vStage.scrollTop + py) / old;
    if (old === 1 && vZoom > 1) vBase = vImg.getBoundingClientRect().width;
    vStage.classList.toggle('is-zoomed', vZoom > 1); vImg.style.width = vZoom > 1 ? `${vBase * vZoom}px` : '';
    vStage.scrollLeft = cx * vZoom - px; vStage.scrollTop = cy * vZoom - py;
    vPct.textContent = `${Math.round(vZoom * 100)}%`;
  }
  function show(i) {
    vIdx = (i + vList.length) % vList.length;
    const src = vList[vIdx].querySelector('img');
    vImg.src = src.currentSrc || src.src; vImg.alt = src.alt;
    vCap.textContent = vList[vIdx].closest('figure')?.querySelector('figcaption')?.textContent || src.alt;
    const wide = src.naturalWidth > src.naturalHeight * 0.9 || vList[vIdx].classList.contains('shot--desk');
    vStage.classList.toggle('is-phone', !wide);
    vZoom = 1; vImg.style.width = ''; vStage.classList.remove('is-zoomed'); vPct.textContent = '100%';
    vStage.scrollTo(0, 0);
    viewer.querySelectorAll('[data-v="prev"],[data-v="next"]').forEach((b) => (b.hidden = vList.length < 2));
  }
  function openViewer(el) {
    if (!viewer) buildViewer();
    const g = el.closest('[data-viewer-group]');
    vList = g ? shots.filter((s) => g.contains(s)) : shots.filter((s) => !s.closest('[data-viewer-group]'));
    show(vList.indexOf(el)); document.documentElement.classList.add('viewer-open'); viewer.showModal();
  }

  /* 10. Flow explorer: two segmented toggles pick one of 4 filmstrips */
  document.querySelectorAll('.flowx').forEach((fx) => {
    const state = { flow: 'ind', view: 'm' };
    const render = () => {
      fx.querySelectorAll('.seg button').forEach((b) => {
        const on = state[b.dataset.k] === b.dataset.v; b.setAttribute('aria-pressed', on);
      });
      fx.querySelectorAll('.flowx__panel').forEach((p) => { p.hidden = p.dataset.flow !== state.flow || p.dataset.view !== state.view; });
      const cur = fx.querySelector('.flowx__panel:not([hidden]) .flowx__strip'); if (cur) cur.scrollLeft = 0;
    };
    fx.addEventListener('click', (e) => {
      const b = e.target.closest('.seg button'); if (b) { state[b.dataset.k] = b.dataset.v; render(); return; }
      const a = e.target.closest('[data-strip]'); if (!a) return;
      const strip = fx.querySelector('.flowx__panel:not([hidden]) .flowx__strip');
      strip?.scrollBy({ left: (a.dataset.strip === 'next' ? 1 : -1) * strip.clientWidth * 0.8, behavior: 'smooth' });
    });
    render();
  });

  /* 11. Annotated screens: pins and notes highlight each other */
  document.querySelectorAll('[data-annot]').forEach((a) => {
    const set = (n) => a.querySelectorAll('[data-pin]').forEach((el) => el.classList.toggle('is-on', el.dataset.pin === n));
    a.addEventListener('mouseover', (e) => { const t = e.target.closest('[data-pin]'); if (t) set(t.dataset.pin); });
    a.addEventListener('focusin', (e) => { const t = e.target.closest('[data-pin]'); if (t) set(t.dataset.pin); });
    a.addEventListener('click', (e) => { const t = e.target.closest('.pin'); if (t) set(t.dataset.pin); });
    a.addEventListener('mouseleave', () => set(''));
  });

  updateHud();
})();
