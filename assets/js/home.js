/* رفتارهای صفحه‌ی اصلی */
(function () {
  'use strict';
  const { fa, esc, counts, NOT_PROVINCE } = App;
  const $ = s => document.querySelector(s);
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* جمله‌ی معرفی با اسکرول پررنگ می‌شود */
  const st = $('#statement');
  if (st && !calm) {
    st.innerHTML = st.textContent.trim().split(/\s+/).map(w => `<span>${esc(w)}</span>`).join(' ');
    const words = [...st.children];
    let tick = false;
    const paint = () => {
      tick = false;
      const r = st.getBoundingClientRect();
      const n = (innerHeight * .95 - r.top) / (innerHeight * .4) * words.length;
      words.forEach((w, i) => w.classList.toggle('on', i < n));
    };
    addEventListener('scroll', () => { if (!tick) { tick = true; requestAnimationFrame(paint); } }, { passive: true });
    addEventListener('resize', paint);
    paint();
  }

  /* نقشه */
  const provs = Object.entries(counts).filter(([k]) => !NOT_PROVINCE.includes(k)).sort((a, b) => b[1] - a[1]);
  $('#n-all').textContent = fa(PROJECTS.length);
  $('#n-prov').textContent = fa(provs.length);
  $('#n-client').textContent = fa(new Set(PROJECTS.map(p => p.c).filter(Boolean)).size);
  const link = n => 'projects.html?p=' + encodeURIComponent(n);
  const max = provs[0][1];
  const list = $('#prov-list'), card = $('#prov-card');
  list.innerHTML = provs.slice(0, 6).map(([n, c]) =>
    `<li><button type="button" data-p="${esc(n)}"><span>${esc(n)}</span><i style="--w:${c / max * 100}%"></i><b>${fa(c)}</b></button></li>`).join('');
  let map = null, chosen = null;
  function choose(name) {
    chosen = name && name !== chosen ? name : null;
    if (map) map.select(chosen);
    if (!chosen) { card.hidden = true; list.hidden = false; return; }
    const ps = PROJECTS.filter(p => p.p === chosen);
    card.innerHTML = `<h3>${esc(chosen)}</h3>` + (ps.length
      ? `<p>${fa(ps.length)} پروژه</p><ul>${ps.slice(0, 3).map(p => `<li>${esc(p.t)}</li>`).join('')}</ul>
         <a class="btn" href="${link(chosen)}">پروژه‌های ${esc(chosen)}</a>`
      : '<p>در فهرست فعلی پروژه‌ای برای این استان ثبت نشده است.</p>') +
      '<button type="button" class="text-btn" data-back>بازگشت به فهرست استان‌ها</button>';
    card.hidden = false; list.hidden = true;
  }
  list.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (b) { choose(b.dataset.p); card.querySelector('[data-back]').focus({ preventScroll: true }); }
  });
  card.addEventListener('click', e => { if (e.target.closest('[data-back]')) { choose(null); list.querySelector('button').focus({ preventScroll: true }); } });

  /* حوزه‌های فعالیت */
  const tabs = [...document.querySelectorAll('.field')];
  let models = null;
  function open(i) {
    tabs.forEach((d, k) => {
      d.classList.toggle('is-open', k === i);
      d.querySelector('button').setAttribute('aria-expanded', k === i);
      d.querySelector('.field-body').inert = k !== i;
    });
    if (models) models.show(i);
  }
  tabs.forEach((d, i) => d.querySelector('button').addEventListener('click', () => open(i)));
  open(0);

  /* صحنه‌ها در زمان بیکاری مرورگر ساخته می‌شوند تا وسط اسکرول مکثی نباشد؛
     اگر کاربر زودتر رسید، همان لحظه ساخته می‌شوند */
  const idle = window.requestIdleCallback ? fn => requestIdleCallback(fn, { timeout: 2500 }) : fn => setTimeout(fn, 200);
  const queue = [];
  const near = (el, fn) => {
    let done = false;
    const go = () => {
      if (done) return;
      if (moving()) { setTimeout(go, 80); return; }
      done = true; io.disconnect(); return fn();
    };
    const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) go(); }, { rootMargin: '0px' });
    io.observe(el);
    queue.push(go);
  };
  /* یکی‌یکی و با فاصله؛ و نه وقتی کاربر در حال حرکت است */
  let touched = 0;
  for (const ev of ['wheel', 'keydown', 'pointerdown', 'touchmove']) addEventListener(ev, () => { touched = performance.now(); }, { passive: true });
  const moving = () => !!(window.Frames && Frames.busy);
  const next = () => {
    if (!queue.length) return;
    if (moving() || performance.now() - touched < 700) { setTimeout(next, 250); return; }
    idle(() => { Promise.resolve(queue.shift()()).then(() => setTimeout(next, 120)); });
  };
  if (document.readyState === 'complete') setTimeout(next, 300); else addEventListener('load', () => setTimeout(next, 600));
  const D = window.Dioramas || {};
  const scene = (id, make, then) => near($(id), () => { const s = make && make($(id)); if (s && then) then(s); return s && s.ready; });
  scene('#chain-stage', D.energyChain);
  near($('#map-stage'), () => {
    if (!window.createMap) return;
    map = createMap($('#map-stage'), { theme: 'light', counts, labels: innerWidth > 700 ? 5 : 2, onSelect: choose });
    if (map && chosen) map.select(chosen);
    return map && map.ready;
  });
  near($('#model-stage'), () => {
    if (!window.createModels) return;
    models = createModels($('#model-stage'));
    if (!models) return;
    models.show(Math.max(0, tabs.findIndex(t => t.classList.contains('is-open'))));
    for (let i = 1; i < tabs.length; i++) queue.push(() => models.warm(i));
    return models.ready;
  });

  /* سیاه‌بیشه: تولید یا ذخیره */
  let pump = null, mode = 'gen';
  const modes = [...document.querySelectorAll('[data-mode]')];
  modes.forEach(b => b.addEventListener('click', () => {
    mode = b.dataset.mode;
    modes.forEach(x => x.setAttribute('aria-pressed', x === b));
    if (pump) pump.mode(mode);
  }));
  scene('#pump-stage', D.pumpedStorage, s => { pump = s; s.mode(mode); });

  /* ساخت دکل: بار اول که دیده شود از صفر ساخته می‌شود */
  let mast = null, at = 3;
  const steps = [...document.querySelectorAll('[data-step]')];
  steps.forEach((b, i) => b.addEventListener('click', () => {
    at = i;
    steps.forEach(x => x.setAttribute('aria-pressed', x === b));
    if (mast) mast.step(i);
  }));
  scene('#tower-stage', D.towerBuild, s => {
    mast = s; s.step(at);
    if (calm) return;
    const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { io.disconnect(); s.restart(); } }, { threshold: .5 });
    io.observe($('#tower-stage'));
  });
  scene('#wire-stage', D.conductor);
})();
