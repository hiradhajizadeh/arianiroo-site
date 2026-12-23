/* ابزار مشترک صحنه‌های سه‌بعدی: مدیریت رندر، سازه‌ی مشبک دکل، سیم‌ها */
(function () {
  'use strict';
  const T = window.THREE;
  const stages = [];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');

  /**
   * یک صحنه می‌سازد که فقط وقتی دیده می‌شود رندر می‌شود.
   * build({scene,camera,renderer}) باید تابع frame(t,dt) برگرداند.
   * اگر WebGL در دسترس نباشد null برمی‌گرداند.
   */
  function stage(host, opts, build) {
    if (!T || !host) return null;
    let renderer;
    try {
      renderer = new T.WebGLRenderer({ antialias: true, alpha: !!opts.alpha, powerPreference: 'high-performance' });
    } catch (e) { host.classList.add('no-webgl'); return null; }

    const small = innerWidth < 760;
    const maxRatio = 1.5;
    let ratio = Math.min(devicePixelRatio || 1, maxRatio);
    renderer.setPixelRatio(ratio);
    renderer.debug.checkShaderErrors = false; /* منتظر گزارش کارت گرافیک نمی‌مانیم */
    if (opts.shadow) {
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = T.PCFSoftShadowMap;
    }
    const canvas = renderer.domElement;
    canvas.setAttribute('aria-hidden', 'true');
    host.prepend(canvas);

    const scene = new T.Scene();
    const camera = new T.PerspectiveCamera(opts.fov || 35, 1, .1, opts.far || 600);
    const api = { scene, camera, renderer, canvas, host, small, reduced: reduced.matches, w: 1, h: 1, dirty: true };
    const parts = build(api);

    let visible = false, ready = false, raf = 0, last = 0, time = 0;
    let sum = 0, seen = 0, before = 0, settled = false;
    const setRatio = r => { ratio = r; renderer.setPixelRatio(r); renderer.setSize(api.w, api.h, false); };
    function resize() {
      const w = host.clientWidth, h = host.clientHeight;
      if (!w || !h || (w === api.w && h === api.h)) return;
      api.w = w; api.h = h;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      if (parts.resize) parts.resize(w, h);
      camera.updateProjectionMatrix();
      api.dirty = true;
      if (!raf && ready && visible) loop(performance.now());
    }
    function loop(now) {
      raf = 0;
      if (!visible || !ready || document.hidden) return;
      /* هنگام جابه‌جایی کادر، ماکت ثابت می‌ماند تا حرکت صفحه کاملاً نرم باشد */
      if (window.Frames && Frames.busy) { last = now; raf = requestAnimationFrame(loop); return; }
      const raw = (now - last) / 1000;
      const dt = Math.min(Math.max(raw, 0), .05);
      last = now;
      if (!api.reduced) time += dt;
      parts.frame(time, dt);
      renderer.render(scene, camera);
      /* اگر دستگاه کند بود، وضوح به‌صورت خودکار کم می‌شود تا روان بماند */
      if (!settled && raw < .2 && ++seen > 30) {
        sum += raw;
        if (seen === 90) {
          const avg = sum / 60;
          if (before && avg > before * .88) { setRatio(ratio + .25); settled = true; } /* کم‌کردن وضوح سودی نداشت؛ برگرد */
          else if (avg > .024 && ratio >= 1.25) { before = avg; setRatio(ratio - .25); }
          else settled = true;
          sum = 0; seen = 0;
        }
      }
      raf = requestAnimationFrame(loop);
    }
    function wake() { if (!raf && ready && visible && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(loop); } }

    new ResizeObserver(resize).observe(host);
    new IntersectionObserver(es => {
      visible = es[es.length - 1].isIntersecting;
      wake();
    }, { rootMargin: '-2px' }).observe(host);
    document.addEventListener('visibilitychange', wake);
    reduced.addEventListener('change', e => { api.reduced = e.matches; });
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); host.classList.add('no-webgl'); });
    canvas.addEventListener('webglcontextrestored', () => { host.classList.remove('no-webgl'); wake(); });

    resize();
    /* شیدرها موازی و بدون قفل کردن صفحه آماده می‌شوند؛ بعد صحنه نمایان می‌شود */
    const begin = () => {
      if (ready) return;
      if (window.Frames && Frames.busy) { setTimeout(begin, 60); return; }
      ready = true;
      parts.frame(0, 0);
      renderer.render(scene, camera);
      host.classList.add('is-ready');
      wake();
      if (done) done();
    };
    let done = null;
    api.ready = new Promise(r => { done = r; });
    parts.frame(0, 0);
    renderer.compileAsync(scene, camera).then(begin, begin);
    setTimeout(begin, 4000);
    Object.assign(api, parts);
    stages.push(api);
    return api;
  }

  /* مجموعه‌ای از تیرها [ax,ay,az,bx,by,bz,ضخامت] را در یک draw call می‌کشد */
  const UP = T && new T.Vector3(0, 1, 0);
  function beams(list, material, round) {
    const geo = round ? new T.CylinderGeometry(.5, .5, 1, 8) : new T.BoxGeometry(1, 1, 1);
    const mesh = new T.InstancedMesh(geo, material, list.length);
    const a = new T.Vector3(), b = new T.Vector3(), d = new T.Vector3(), q = new T.Quaternion(), m = new T.Matrix4();
    list.forEach((v, i) => {
      a.set(v[0], v[1], v[2]); b.set(v[3], v[4], v[5]);
      d.subVectors(b, a);
      const len = d.length();
      q.setFromUnitVectors(UP, d.divideScalar(len));
      m.compose(a.add(b).multiplyScalar(.5), q, new T.Vector3(v[6], len, v[6]));
      mesh.setMatrixAt(i, m);
    });
    mesh.frustumCulled = false;
    return mesh;
  }

  /* دکل مشبک خطوط انتقال؛ ارتفاع ۱۰ واحد. arms نقطه‌ی اتصال سیم‌هاست */
  const ARMS = [[1.9, 6.2], [2.35, 7.35], [1.75, 8.5]];
  function tower(k) {
    k = k || 1;
    const out = [];
    const half = y => y < 5.6 ? 1.25 - (1.25 - .42) * (y / 5.6) : .42 - .16 * ((y - 5.6) / 3.6);
    const C = [[1, 1], [1, -1], [-1, -1], [-1, 1]];
    const push = (x1, y1, z1, x2, y2, z2, t) => out.push([x1, y1, z1, x2, y2, z2, t * k]);
    const L = [0, 1.7, 3.1, 4.25, 5.1, 5.75, 6.5, 7.25, 8, 8.7, 9.2];
    for (let i = 0; i < L.length - 1; i++) {
      const y0 = L[i], y1 = L[i + 1], h0 = half(y0), h1 = half(y1);
      for (let c = 0; c < 4; c++) {
        const p = C[c], n = C[(c + 1) % 4];
        push(p[0] * h0, y0, p[1] * h0, p[0] * h1, y1, p[1] * h1, .1);
        push(p[0] * h0, y0, p[1] * h0, n[0] * h1, y1, n[1] * h1, .05);
        push(n[0] * h0, y0, n[1] * h0, p[0] * h1, y1, p[1] * h1, .05);
        push(p[0] * h1, y1, p[1] * h1, n[0] * h1, y1, n[1] * h1, .05);
      }
    }
    for (const p of C) push(p[0] * half(9.2), 9.2, p[1] * half(9.2), 0, 10, 0, .07);
    for (const [w, y] of ARMS) for (const s of [-1, 1]) {
      const h = half(y);
      for (const z of [-1, 1]) {
        push(s * h, y, z * h, s * w, y + .08, 0, .065);
        push(s * h, y + .52, z * h, s * w, y + .08, 0, .055);
        push(s * h, y + .52, z * h, s * (h + w) / 2, y + .04, z * h / 2, .04);
      }
      push(s * w, y + .08, 0, s * w, y - .5, 0, .11); /* مقره */
    }
    return out;
  }
  const attach = [];
  for (const [w, y] of ARMS) for (const s of [-1, 1]) attach.push([s * w, y - .5]);
  attach.push([0, 10]);

  const lerp = (a, b, t) => a + (b - a) * t;
  const ease = t => 1 - Math.pow(1 - Math.min(Math.max(t, 0), 1), 4);

  /* اول متن صفحه نمایش داده می‌شود، بعد صحنه ساخته می‌شود */
  const afterPaint = fn => { let d = 0; const go = () => { if (!d) { d = 1; fn(); } }; requestAnimationFrame(() => setTimeout(go, 0)); setTimeout(go, 400); };

  window.Kit3D = { afterPaint, stages, stage, beams, tower, attach, lerp, ease };
})();
