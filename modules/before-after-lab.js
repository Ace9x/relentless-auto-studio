/*!
 * Relentless Auto Studio — Before/After Lab ("Same car. Same lights.")
 * Physics-damped comparison curtain + interactive clear-coat micron cross-section.
 * Zero-dependency ES module.
 *
 * Usage:
 *   import { mountBeforeAfterLab } from './modules/before-after-lab.js';
 *   const lab = mountBeforeAfterLab('#lab', {
 *     beforeSrc: 'assets/img/before-scuff-panel.jpg',
 *     afterSrc:  'assets/img/after-refinished-panel.jpg',
 *   });
 * Events (on root): ras:compare-change {position}, ras:layer-select {id, name}
 */

const DEFAULTS = {
  beforeSrc: '',
  afterSrc: '',
  beforeAlt: 'Before: scuffed, damaged panel under studio LED lights (sample photo)',
  afterAlt: 'After: refinished panel, same car, same lights (sample photo)',
  initial: 50,
  aspect: null,
  showHeader: true,
  title: 'Same car. Same lights.',
  showCrossSection: true,
  sampleNote: 'Sample photography. Your estimate uses photos of your own vehicle.',
};

export const CLEAR_COAT_LAYERS = [
  {
    id: 'clear', name: 'Clear Coat', depth: '45–60 μm', range: [45, 60], color: '#dfe9f3',
    detail: 'The transparent top layer that carries the gloss. Wash swirls, light scratches and oxidation live here, and this is where paint correction levels the surface back to a mirror.',
  },
  {
    id: 'base', name: 'OEM Basecoat', depth: '15–25 μm', range: [15, 25], color: '#8b919a',
    detail: 'The colour layer. When a scratch or impact cuts through it, Relentless refinishes and blends the basecoat so the repair matches the panels around it.',
  },
  {
    id: 'primer', name: 'E-Coat & Primer', depth: '25–45 μm', range: [25, 45], color: '#5b6068',
    detail: 'Bonds the colour to the metal and guards against corrosion. After dent repair or panel work, primer is rebuilt and blocked flat before colour goes on.',
  },
  {
    id: 'metal', name: 'Steel / Aluminum Panel', depth: 'Substrate', range: null, color: '#a9b0b8',
    detail: 'The body panel itself. Dents are pulled or massaged back to shape from here, and collision-damaged panels are repaired or replaced before refinishing.',
  },
];

const resolve = (t) => (typeof t === 'string' ? document.querySelector(t) : t);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const reducedMotion = () => window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
let uid = 0;

function template(o, id) {
  const layers = o.layers;
  return `
  <div class="ras-ba__shell">
    ${o.showHeader ? `<div class="ras-ba__head">
      <p class="ras-ba__title">${o.title}</p>
      <p class="ras-ba__sub">Drag the light bar to compare. Same angle, same lighting, so the repair speaks for itself.</p>
    </div>` : ''}
    <div class="ras-ba__stage" data-ba-stage>
      <img class="ras-ba__img ras-ba__img--after" data-ba-after src="${o.afterSrc}" alt="${o.afterAlt}" draggable="false" decoding="async">
      <div class="ras-ba__before-clip" data-ba-clip>
        <img class="ras-ba__img ras-ba__img--before" data-ba-before src="${o.beforeSrc}" alt="${o.beforeAlt}" draggable="false" decoding="async">
      </div>
      <span class="ras-ba__tag ras-ba__tag--before" data-ba-tag-before aria-hidden="true">Before</span>
      <span class="ras-ba__tag ras-ba__tag--after" data-ba-tag-after aria-hidden="true">After</span>
      <div class="ras-ba__divider" data-ba-divider>
        <span class="ras-ba__led" aria-hidden="true"></span>
        <button type="button" class="ras-ba__handle" data-ba-handle role="slider"
          aria-label="Before and after comparison. Use left and right arrow keys."
          aria-orientation="horizontal" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(o.initial)}"
          aria-valuetext="${Math.round(o.initial)}% before visible" id="${id}-handle">
          <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m9.5 7-5 5 5 5"/><path d="m14.5 7 5 5-5 5"/></svg>
        </button>
      </div>
    </div>
    ${o.sampleNote ? `<p class="ras-ba__note">${o.sampleNote}</p>` : ''}
    ${o.showCrossSection ? `
    <section class="ras-ba__coat" aria-labelledby="${id}-coat-title">
      <div class="ras-ba__coat-head">
        <p class="ras-ba__coat-title" id="${id}-coat-title">Inside your clear coat.</p>
        <p class="ras-ba__coat-sub">Tap a layer to see its depth and what Relentless restores there.</p>
      </div>
      <div class="ras-ba__coat-grid">
        <div class="ras-ba__slab" data-ba-slab role="group" aria-label="Paint layers, top to bottom">
          <span class="ras-ba__slab-gloss" aria-hidden="true"></span>
          ${layers.map((l, i) => `
          <button type="button" class="ras-ba__layer ras-ba__layer--${l.id}" data-ba-layer="${l.id}" aria-pressed="${i === 0 ? 'true' : 'false'}" aria-controls="${id}-coat-info">
            <span class="ras-ba__layer-name">${l.name}</span>
            <span class="ras-ba__layer-depth">${l.depth}</span>
          </button>`).join('')}
          <span class="ras-ba__ruler" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i></span>
        </div>
        <div class="ras-ba__info" id="${id}-coat-info" data-ba-info aria-live="polite">
          <p class="ras-ba__info-depth" data-ba-info-depth></p>
          <p class="ras-ba__info-name" data-ba-info-name></p>
          <p class="ras-ba__info-detail" data-ba-info-detail></p>
          <p class="ras-ba__info-foot">Typical OEM paint-system ranges, shown for explanation.</p>
        </div>
      </div>
    </section>` : ''}
  </div>`;
}

export function mountBeforeAfterLab(target, options = {}) {
  const root = resolve(target);
  if (!root) throw new Error('BeforeAfterLab: root not found');
  const o = Object.assign({}, DEFAULTS, options);
  o.layers = o.layers || CLEAR_COAT_LAYERS;
  if (!o.beforeSrc) o.beforeSrc = root.getAttribute('data-before-src') || '';
  if (!o.afterSrc) o.afterSrc = root.getAttribute('data-after-src') || '';
  const id = 'ras-ba-' + (++uid);
  root.classList.add('ras-ba');
  root.innerHTML = template(o, id);

  const stage = root.querySelector('[data-ba-stage]');
  const clip = root.querySelector('[data-ba-clip]');
  const divider = root.querySelector('[data-ba-divider]');
  const handle = root.querySelector('[data-ba-handle]');
  const tagB = root.querySelector('[data-ba-tag-before]');
  const tagA = root.querySelector('[data-ba-tag-after]');
  if (o.aspect) stage.style.aspectRatio = o.aspect;

  const emit = (name, detail) => root.dispatchEvent(new CustomEvent(name, { bubbles: true, detail }));

  /* ---- damped curtain ---- */
  const C = { pos: clamp(o.initial, 0, 100), target: clamp(o.initial, 0, 100), vel: 0, raf: 0, last: 0, dragging: false, pointerId: null, intro: false };
  function render() {
    const p = C.pos;
    clip.style.clipPath = `inset(0 ${(100 - p).toFixed(3)}% 0 0)`;
    divider.style.transform = `translate3d(${(p / 100 * stage.clientWidth).toFixed(2)}px,0,0)`;
    const r = Math.round(p);
    handle.setAttribute('aria-valuenow', String(r));
    handle.setAttribute('aria-valuetext', r + '% before visible');
    root.style.setProperty('--ba-pos', (p / 100).toFixed(4));
    // fade tags as the divider approaches them so they never collide with the light bar
    const w = stage.clientWidth || 1;
    const px = p / 100 * w;
    const bw = tagB.offsetWidth + 24, aw = tagA.offsetWidth + 24;
    tagB.style.opacity = px < bw ? String(clamp((px - 14) / Math.max(1, bw - 14), 0, 1)) : '1';
    tagA.style.opacity = (w - px) < aw ? String(clamp(((w - px) - 14) / Math.max(1, aw - 14), 0, 1)) : '1';
  }
  let lastEmitted = -1;
  function tick(now) {
    const dt = Math.min(0.05, (now - C.last) / 1000 || 0.016); C.last = now;
    if (reducedMotion()) { C.pos = C.target; C.vel = 0; }
    else {
      // critically-ish damped spring
      const k = 170, d = 24;
      const a = (C.target - C.pos) * k - C.vel * d;
      C.vel += a * dt; C.pos += C.vel * dt;
    }
    if (Math.abs(C.target - C.pos) < 0.02 && Math.abs(C.vel) < 0.05) { C.pos = C.target; C.vel = 0; }
    render();
    const r = Math.round(C.pos);
    if (r !== lastEmitted) { lastEmitted = r; emit('ras:compare-change', { position: r }); }
    if (C.pos !== C.target) C.raf = requestAnimationFrame(tick); else C.raf = 0;
  }
  function animate() { if (!C.raf) { C.last = performance.now(); C.raf = requestAnimationFrame(tick); } }
  function setTarget(v, immediate = false) {
    C.userMoved = true;
    C.target = clamp(v, 0, 100);
    if (immediate) { C.pos = C.target; C.vel = 0; render(); const r = Math.round(C.pos); if (r !== lastEmitted) { lastEmitted = r; emit('ras:compare-change', { position: r }); } }
    else animate();
  }

  const posFromEvent = (e) => { const r = stage.getBoundingClientRect(); return ((e.clientX - r.left) / r.width) * 100; };

  function onDown(e) {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    C.dragging = true; C.pointerId = e.pointerId;
    try { stage.setPointerCapture(e.pointerId); } catch (_) {}
    stage.classList.add('is-dragging');
    const onHandle = e.target.closest && e.target.closest('[data-ba-handle]');
    // click-to-jump anywhere on the stage; grabbing the handle keeps relative offset
    if (!onHandle) setTarget(posFromEvent(e));
    C.grabOffset = onHandle ? posFromEvent(e) - C.target : 0;
    handle.focus({ preventScroll: true });
    e.preventDefault();
  }
  function onMove(e) {
    if (!C.dragging || e.pointerId !== C.pointerId) return;
    setTarget(posFromEvent(e) - (C.grabOffset || 0));
  }
  function onUp(e) {
    if (!C.dragging || (e && e.pointerId !== C.pointerId)) return;
    C.dragging = false; stage.classList.remove('is-dragging');
  }
  stage.addEventListener('pointerdown', onDown);
  stage.addEventListener('pointermove', onMove);
  stage.addEventListener('pointerup', onUp);
  stage.addEventListener('pointercancel', onUp);

  function onKey(e) {
    const step = e.shiftKey ? 10 : 2;
    let t = null;
    if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') t = C.target - step;
    else if (e.key === 'ArrowRight' || e.key === 'ArrowUp') t = C.target + step;
    else if (e.key === 'Home') t = 0;
    else if (e.key === 'End') t = 100;
    else if (e.key === 'PageDown') t = C.target - 10;
    else if (e.key === 'PageUp') t = C.target + 10;
    if (t == null) return;
    e.preventDefault(); setTarget(t);
  }
  handle.addEventListener('keydown', onKey);

  /* ---- cross-section ---- */
  let activeLayer = o.layers[0].id;
  const layerBtns = Array.from(root.querySelectorAll('[data-ba-layer]'));
  const info = {
    depth: root.querySelector('[data-ba-info-depth]'),
    name: root.querySelector('[data-ba-info-name]'),
    detail: root.querySelector('[data-ba-info-detail]'),
  };
  function selectLayer(lid, focus = false) {
    const l = o.layers.find(x => x.id === lid); if (!l) return;
    activeLayer = lid;
    layerBtns.forEach(b => { const on = b.dataset.baLayer === lid; b.setAttribute('aria-pressed', on ? 'true' : 'false'); b.classList.toggle('is-active', on); if (on && focus) b.focus(); });
    root.querySelector('[data-ba-slab]')?.setAttribute('data-active', lid);
    if (info.name) {
      info.depth.textContent = l.range ? l.depth.replace('μm', '') .trim() : '';
      info.depth.innerHTML = l.range ? `<span>${l.range[0]}–${l.range[1]}</span><small>μm</small>` : '<span class="ras-ba__info-sub">Substrate</span>';
      info.name.textContent = l.name;
      info.detail.textContent = l.detail;
      const box = root.querySelector('[data-ba-info]');
      box.classList.remove('is-swap'); void box.offsetWidth; box.classList.add('is-swap');
    }
    emit('ras:layer-select', { id: l.id, name: l.name, depth: l.depth });
  }
  layerBtns.forEach((b, i) => {
    b.addEventListener('click', () => selectLayer(b.dataset.baLayer));
    // Selection is by tap/click, focus or keyboard only: synthetic hover from touch
    // emulation (and accidental mouse passes) must never change the inspected layer.
    b.addEventListener('focus', () => selectLayer(b.dataset.baLayer));
    b.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown' || e.key === 'ArrowRight') { e.preventDefault(); const n = layerBtns[(i + 1) % layerBtns.length]; selectLayer(n.dataset.baLayer, true); }
      if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') { e.preventDefault(); const n = layerBtns[(i - 1 + layerBtns.length) % layerBtns.length]; selectLayer(n.dataset.baLayer, true); }
    });
  });
  if (layerBtns.length) selectLayer(activeLayer);

  /* ---- sizing / intro ---- */
  const ro = window.ResizeObserver ? new ResizeObserver(() => render()) : null;
  if (ro) ro.observe(stage); else window.addEventListener('resize', render);
  setTarget(C.pos, true);

  // intro hint: a gentle nudge of the curtain once it scrolls into view (skipped for reduced motion)
  let io = null;
  if (!reducedMotion() && 'IntersectionObserver' in window && o.intro !== false) {
    io = new IntersectionObserver((entries) => {
      if (!entries.some(en => en.isIntersecting) || C.intro) return;
      C.intro = true; io.disconnect();
      const start = C.target;
      const nudge = (v) => { if (C.dragging || C.userMoved) return; C.target = clamp(v, 0, 100); animate(); };
      C.introTimers = [setTimeout(() => nudge(start + 12), 350), setTimeout(() => nudge(start), 1250)];
    }, { threshold: 0.45 });
    io.observe(stage);
  }

  const api = {
    root,
    getPosition: () => Math.round(C.pos),
    getTarget: () => Math.round(C.target),
    setPosition: (v, opts = {}) => setTarget(v, !!opts.immediate),
    getLayer: () => activeLayer,
    selectLayer: (lid) => selectLayer(lid),
    settled: () => new Promise((res) => { const check = () => (C.raf ? requestAnimationFrame(check) : res(Math.round(C.pos))); check(); }),
    destroy() { if (ro) ro.disconnect(); if (io) io.disconnect(); (C.introTimers || []).forEach(clearTimeout); cancelAnimationFrame(C.raf); root.innerHTML = ''; root.classList.remove('ras-ba'); },
  };
  root.__rasBeforeAfterLab = api;
  return api;
}

export default mountBeforeAfterLab;
