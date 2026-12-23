/* هر موضوع در یک کادر: چرخ موس و صفحه‌کلید، نرم از یک کادر به کادر بعد می‌روند.
   فقط روی نمایشگرهای بزرگ فعال است؛ روی موبایل اسکرول کاملاً عادی است. */
(function () {
  'use strict';
  const mq = matchMedia('(min-width:1000px) and (min-height:600px)');
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const els = [...document.querySelectorAll('[data-frame]')];
  if (!els.length) return;
  const top = i => Math.min(Math.round(els[i].getBoundingClientRect().top + scrollY), document.documentElement.scrollHeight - innerHeight);
  const current = () => { let b = 0, d = 1e9; els.forEach((e, i) => { const k = Math.abs(top(i) - scrollY); if (k < d) { d = k; b = i; } }); return b; };
  const jump = y => scrollTo({ top: y, behavior: 'instant' });

  let raf = 0, busy = false;
  function stop() { cancelAnimationFrame(raf); busy = false; }
  function go(i, now) {
    i = Math.max(0, Math.min(els.length - 1, i));
    stop();
    const a = scrollY, b = top(i), dist = Math.abs(b - a);
    if (dist < 1) return;
    if (now || calm.matches) { jump(b); return; }
    const time = Math.min(1000, 560 + dist * .16), t0 = performance.now();
    busy = true;
    const step = t => {
      const u = Math.min(1, Math.max(0, (t - t0) / time));
      const e = 1 - Math.pow(1 - Math.pow(u, 1.2), 3.4); /* شروع فوری، توقف نرم */
      jump(a + (b - a) * e);
      if (u < 1) raf = requestAnimationFrame(step); else busy = false;
    };
    raf = requestAnimationFrame(step);
  }
  const move = d => {
    const i = current(), off = scrollY - top(i);
    /* اگر بین دو کادر ایستاده‌ایم، اول همان کادرِ سمت حرکت کامل می‌شود */
    go(Math.abs(off) > 4 && Math.sign(off) !== d ? i : i + d);
  };
  const blocked = () => !mq.matches || document.querySelector('dialog[open]');

  let lastT = 0, lastD = 0, sum = 0;
  addEventListener('wheel', e => {
    if (e.ctrlKey || blocked() || Math.abs(e.deltaX) > Math.abs(e.deltaY) || !e.deltaY) return;
    e.preventDefault();
    const now = e.timeStamp, d = Math.abs(e.deltaY) * (e.deltaMode ? 33 : 1);
    const gap = now - lastT, fresh = gap > 400 || (gap > 160 && d >= lastD);
    /* حرکت تازه: ضربه‌ی قوی‌تر روی تاچ‌پد، یا چرخ موس که مقدار ثابت می‌فرستد */
    const again = d > lastD * 1.6 + 6 || (d >= 60 && d === lastD);
    lastT = now; lastD = d;
    if (busy) { sum = null; return; }
    if (fresh) sum = 0; else if (!again && sum === null) return; /* دنباله‌ی حرکت تاچ‌پد نادیده گرفته می‌شود */
    sum = (sum || 0) + d;
    if (sum >= 24) { sum = null; move(Math.sign(e.deltaY)); }
  }, { passive: false });

  addEventListener('keydown', e => {
    if (blocked() || e.defaultPrevented || e.ctrlKey || e.altKey || e.metaKey) return;
    const el = e.target;
    if (el.closest && el.closest('input,select,textarea')) return;
    const k = e.key;
    let d = k === 'PageDown' || k === 'ArrowDown' ? 1 : k === 'PageUp' || k === 'ArrowUp' ? -1 : 0;
    if (k === ' ' && !el.closest('button,a')) d = e.shiftKey ? -1 : 1;
    if (k === 'Home') { e.preventDefault(); go(0); return; }
    if (k === 'End') { e.preventDefault(); go(els.length - 1); return; }
    if (d) { e.preventDefault(); if (!busy) move(d); }
  });
  addEventListener('pointerdown', () => { if (busy) stop(); });

  /* نشانگر کادرها */
  const nav = document.createElement('nav');
  nav.className = 'dots'; nav.setAttribute('aria-label', 'بخش‌های صفحه');
  const dots = els.map((e, i) => {
    const b = document.createElement('button');
    b.type = 'button'; b.setAttribute('aria-label', e.dataset.frame);
    const s = document.createElement('span'); s.textContent = e.dataset.frame; b.append(s);
    b.addEventListener('click', () => go(i));
    nav.append(b);
    return b;
  });
  document.body.append(nav);
  let at = -1, tick = 0;
  const mark = () => {
    tick = 0;
    const i = current();
    if (i === at) return;
    at = i;
    dots.forEach((b, k) => { if (k === i) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); });
    nav.classList.toggle('on-dark', els[i].classList.contains('on-dark'));
  };
  addEventListener('scroll', () => { if (!tick) tick = requestAnimationFrame(mark); }, { passive: true });
  mark();

  /* با تغییر اندازه‌ی پنجره، روی همان کادر می‌مانیم */
  let timer;
  addEventListener('resize', () => { const i = at; clearTimeout(timer); timer = setTimeout(() => { if (mq.matches && !busy && !document.querySelector('dialog[open]')) go(i, true); }, 120); });

  window.Frames = { go: (el, now) => { const i = els.indexOf(el); if (i >= 0 && mq.matches) go(i, now); }, mq, get busy() { return busy; } };
})();
