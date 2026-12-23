/* چهار ماکت بزرگ صفحه‌ی اصلی: زنجیره‌ی انرژی، نیروگاه تلمبه‌ذخیره‌ای، ساخت دکل، برش هادی */
(function () {
  'use strict';
  if (!window.THREE || !window.Kit3D) return;
  const T = THREE, K = Kit3D, PI = Math.PI;

  /* صحنه‌ی مشترک: نور، مواد، چرخش با موس، برچسب‌ها */
  function diorama(host, o, build) {
    return K.stage(host, { alpha: true, shadow: true, fov: 24, far: 240 }, api => {
      const { scene, camera, canvas, small } = api;
      const std = (color, roughness, extra) => new T.MeshStandardMaterial(Object.assign({ color, roughness }, extra));
      const M = {
        white: std(0xf4efed, .78, { side: T.DoubleSide }), soft: std(0xd6cccA, .85), grey: std(0xa99c9b, .8),
        red: std(0xb8122a, .6), dark: std(0x4d0a17, .45, { metalness: .2 }), rock: std(0x8d5a60, .95), cut: std(0x6b2430, .95),
        water: std(0x7fa9bd, .18, { metalness: .15 }), glow: new T.MeshBasicMaterial({ color: 0xff5a4a })
      };
      scene.add(new T.HemisphereLight(0xffffff, o.dark ? 0x9a3a48 : 0xb9a6a6, o.dark ? 1.55 : 1.75));
      const sun = new T.DirectionalLight(0xfff3ea, o.dark ? 2.7 : 2.3);
      sun.position.set(-11, 18, 11);
      sun.castShadow = true;
      sun.shadow.mapSize.setScalar(small ? 1024 : 2048);
      const R = o.radius;
      Object.assign(sun.shadow.camera, { left: -R * 1.5, right: R * 1.5, top: R * 1.5, bottom: -R * 1.5, near: 2, far: 60 });
      sun.shadow.bias = -.0005; sun.shadow.normalBias = .03;
      scene.add(sun);
      /* اجسام ثابت‌اند و دوربین می‌چرخد؛ پس سایه فقط هنگام تغییر دوباره حساب می‌شود */
      const sm = api.renderer.shadowMap;
      sm.autoUpdate = false; sm.needsUpdate = true;

      const root = new T.Group();
      scene.add(root);
      const mesh = (geo, mat, x, y, z) => { const m = new T.Mesh(geo, mat); m.position.set(x || 0, y || 0, z || 0); m.castShadow = m.receiveShadow = true; root.add(m); return m; };
      const kit = {
        T, M, root, mesh, api,
        shadow() { sm.needsUpdate = true; },
        box: (w, h, d, mat, x, y, z) => mesh(new T.BoxGeometry(w, h, d), mat, x, y + h / 2, z),
        cyl: (a, b, h, mat, x, y, z, s) => mesh(new T.CylinderGeometry(a, b, h, s || 28), mat, x, y + h / 2, z),
        beams(list, mat, round) { const b = K.beams(list, mat, round); b.castShadow = b.receiveShadow = true; root.add(b); return b; },
        curve: pts => new T.CatmullRomCurve3(pts.map(p => new T.Vector3(p[0], p[1], p[2]))),
        tube: (c, r, mat, n) => mesh(new T.TubeGeometry(c, n || 40, r, 8), mat),
        slab(w, d, r, h, mat, y) {
          const s = new T.Shape(), a = w / 2, b = d / 2;
          s.moveTo(-a + r, -b); s.lineTo(a - r, -b); s.absarc(a - r, -b + r, r, -PI / 2, 0); s.lineTo(a, b - r); s.absarc(a - r, b - r, r, 0, PI / 2);
          s.lineTo(-a + r, b); s.absarc(-a + r, b - r, r, PI / 2, PI); s.lineTo(-a, -b + r); s.absarc(-a + r, -b + r, r, PI, PI * 1.5);
          const g = new T.ExtrudeGeometry(s, { depth: h, bevelEnabled: false, curveSegments: 10 }); g.rotateX(-PI / 2);
          return mesh(g, mat, 0, y, 0);
        },
        /* گوی‌های نورانی که روی یک مسیر حرکت می‌کنند */
        runners(curve, n, r, mat) {
          const g = new T.SphereGeometry(r, 12, 8), a = [];
          for (let i = 0; i < n; i++) { const m = new T.Mesh(g, mat || M.glow); root.add(m); a.push(m); }
          return p => a.forEach((m, i) => { let u = (p + i / n) % 1; if (u < 0) u += 1; curve.getPointAt(u, m.position); });
        }
      };
      const parts = build(kit) || {};

      const layer = document.createElement('div');
      layer.className = 'map-labels';
      const tags = (parts.labels || []).map(([text, x, y, z]) => { const el = document.createElement('span'); el.textContent = text; layer.append(el); return { el, p: new T.Vector3(x, y, z) }; });
      if (tags.length) host.append(layer);

      let rot = o.rot || 0, rotT = rot, drag = null, dist = 40;
      const v = new T.Vector3();
      canvas.style.touchAction = 'pan-y'; canvas.style.cursor = 'grab';
      canvas.addEventListener('pointerdown', e => { drag = { x: e.clientX, r: rotT }; canvas.style.cursor = 'grabbing'; });
      addEventListener('pointermove', e => { if (drag) rotT = Math.max(o.rot - o.swing, Math.min(o.rot + o.swing, drag.r - (e.clientX - drag.x) * .006)); }, { passive: true });
      const end = () => { drag = null; canvas.style.cursor = 'grab'; };
      addEventListener('pointerup', end); addEventListener('pointercancel', end);

      return Object.assign({}, parts, {
        resize(w, h) { const k = Math.tan(12 * PI / 180); dist = Math.max(R / (k * w / h), o.half / k); tags.forEach(g => { g.half = g.el.offsetWidth / 2 + 6; }); },
        frame(t, dt) {
          const k = api.reduced ? 1 : 1 - Math.exp(-dt * 6);
          rot += (rotT + (api.reduced ? 0 : Math.sin(t * .3) * o.sway) - rot) * k;
          const c = Math.cos(o.tilt);
          camera.position.set(Math.sin(rot) * dist * c, o.y + Math.sin(o.tilt) * dist, Math.cos(rot) * dist * c);
          camera.lookAt(0, o.y, 0);
          if (parts.tick) parts.tick(t, dt);
          if (tags.length) {
            camera.updateMatrixWorld();
            for (const g of tags) { v.copy(g.p).project(camera); const x = Math.max(g.half, Math.min(api.w - g.half, (v.x + 1) / 2 * api.w)); g.el.style.transform = `translate(${x.toFixed(1)}px,${((1 - v.y) / 2 * api.h).toFixed(1)}px) translate(-50%,-100%)`; }
          }
        }
      });
    });
  }

  const place = (list, s, x, y, z, a) => {
    const c = Math.cos(a), n = Math.sin(a), f = (px, py, pz) => [px * s * c + pz * s * n + x, py * s + y, -px * s * n + pz * s * c + z];
    return list.map(b => [...f(b[0], b[1], b[2]), ...f(b[3], b[4], b[5]), b[6] * s]);
  };
  const catenary = (A, B, sag, n) => Array.from({ length: n + 1 }, (_, i) => { const u = i / n; return [K.lerp(A[0], B[0], u), K.lerp(A[1], B[1], u) - 4 * sag * u * (1 - u), K.lerp(A[2], B[2], u)]; });
  const chain = (pts, r) => pts.slice(1).map((p, i) => [...pts[i], ...p, r]);

  /* ۱) از نیروگاه تا شهر */
  function energyChain(host) {
    return diorama(host, { radius: 8.3, half: 4.7, y: 1.5, tilt: .5, rot: -.38, swing: .9, sway: .07 }, k => {
      const { M, box, cyl, mesh, beams } = k;
      k.slab(14.6, 9.4, 1.3, .42, M.soft, -.42);
      k.slab(14.9, 9.7, 1.4, .1, M.red, -.54);
      /* تپه‌ها و توربین‌های بادی */
      const hill = (x, z, r, h) => { const m = mesh(new T.SphereGeometry(1, 40, 20, 0, 2 * PI, 0, PI / 2), M.white, x, 0, z); m.scale.set(r, h, r * .72); };
      hill(-1.7, -3.1, 1.9, .85); hill(.6, -3.3, 1.5, .6); hill(2.6, -3.2, 1.8, .75);
      const bs = new T.Shape(); bs.moveTo(-.05, 0); bs.lineTo(-.12, .4); bs.lineTo(-.02, 1.45); bs.lineTo(.03, 1.45); bs.lineTo(.06, 0);
      const bg = new T.ShapeGeometry(bs), rotors = [];
      for (const [x, y, z, s] of [[-1.7, .8, -3.1, 1], [.6, .55, -3.3, .86], [2.6, .7, -3.2, .95]]) {
        cyl(.05 * s, .1 * s, 2.9 * s, M.white, x, y, z, 14); box(.17, .18, .42, M.red, x, y + 2.84 * s, z);
        const r = new T.Group();
        for (let i = 0; i < 3; i++) { const b = new T.Mesh(bg, M.white); b.rotation.z = i * 2.0944; r.add(b); }
        r.position.set(x, y + 2.93 * s, z + .25); r.scale.setScalar(s); k.root.add(r); rotors.push(r);
      }
      /* نیروگاه */
      const prof = []; for (let i = 0; i <= 20; i++) { const y = i / 20 * 2.7; prof.push(new T.Vector2(Math.sqrt(.56 * .56 + Math.pow((y - 2.05) * .34, 2)), y)); }
      for (const [x, z] of [[-6, -2.4], [-4.3, -3.1]]) { mesh(new T.LatheGeometry(prof, 40), M.white, x, .02, z); mesh(new T.TorusGeometry(prof[20].x, .035, 8, 40).rotateX(PI / 2), M.red, x, 2.72, z); }
      box(2.5, 1, 1.2, M.white, -5.2, 0, -.4); box(2.55, .1, 1.3, M.red, -5.2, 1, -.4); box(.8, 1.5, .95, M.soft, -3.5, 0, -.4);
      for (let i = 0; i < 6; i++) box(.2, .42, .04, M.dark, -6.2 + i * .4, .3, .21);
      for (const x of [-6.5, -5.9]) { cyl(.11, .15, 2.6, M.white, x, 0, -1.3, 18); cyl(.125, .13, .28, M.red, x, 2.1, -1.3, 18); }
      /* نیروگاه خورشیدی */
      for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) { const p = mesh(new T.BoxGeometry(.92, .04, .52), M.dark, -6 + c * 1.04, .32, 1.75 + r * .82); p.rotation.x = .5; box(.05, .28, .05, M.grey, -6 + c * 1.04, 0, 1.75 + r * .82); }
      /* خط انتقال */
      const S = .36, A = PI / 2 - .12, P = [[-2.1, .35], [.75, .02], [3.4, -.35]], unit = K.tower(1.5);
      beams(P.flatMap(p => place(unit, S, p[0], 0, p[1], A)), M.white);
      const at = (w, p) => { const c = Math.cos(A), n = Math.sin(A); return [w[0] * S * c + p[0], w[1] * S, -w[0] * S * n + p[1]]; };
      const wires = [], runs = [];
      K.attach.forEach((w, i) => {
        const pts = [...catenary([-3.4, 1.45, -.4 + (i % 3 - 1) * .2], at(w, P[0]), .12, 8), ...catenary(at(w, P[0]), at(w, P[1]), .3, 12).slice(1), ...catenary(at(w, P[1]), at(w, P[2]), .3, 12).slice(1), ...catenary(at(w, P[2]), [4.45, 1.05, -.45 + (i % 3 - 1) * .2], .1, 8).slice(1)];
        wires.push(...chain(pts, .022));
        if (i % 2 === 0 && i < 6) runs.push(k.runners(k.curve(pts), 5, .062));
      });
      beams(wires, M.red);
      /* پست برق */
      box(1.5, .06, 1.5, M.grey, 4.75, 0, -.5); box(.62, .6, .48, M.white, 4.75, .06, -.5); box(.66, .06, .52, M.red, 4.75, .66, -.5);
      for (let i = -1; i <= 1; i++) cyl(.03, .05, .4, M.red, 4.75 + i * .19, .7, -.5, 10);
      /* شهر: ارتفاع‌ها ثابت و از پیش تعیین‌شده */
      const H = [1.1, 1.9, 1.3, 2.5, 1.5, .9, 1.7, 1.2, .8, 1.4, 1, .7];
      let n = 0; const win = [];
      for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) {
        const x = 2.5 + c * 1.08, z = 1.45 + r * 1.02, h = H[n++], w = .72;
        box(w, h, w, n % 3 ? M.white : M.soft, x, 0, z); box(w * .5, .1, w * .5, M.red, x, h, z);
        for (let y = .25; y < h - .12; y += .27) win.push([x - w * .36, y, z + w / 2, x + w * .36, y, z + w / 2, .045], [x + w / 2, y, z - w * .36, x + w / 2, y, z + w * .36, .045]);
      }
      beams(win, M.dark);
      for (const [x, z] of [[-1.4, 2.6], [-.7, 3.5], [.3, 2.9], [1.2, 3.6], [-1.6, 3.9], [.5, 1.7]]) { cyl(.03, .04, .28, M.grey, x, 0, z, 8); mesh(new T.IcosahedronGeometry(.26, 1), M.white, x, .48, z); }
      return {
        labels: [['تولید', -5.2, 3.75, -2.6], ['انتقال', .75, 3.9, 0], ['مصرف', 5.7, 2.9, 1.4]],
        tick(t) { runs.forEach((r, i) => r(t * .09 + i * .07)); rotors.forEach((r, i) => { r.rotation.z = -t * 1.1 - i; }); }
      };
    });
  }

  /* ۲) نیروگاه تلمبه‌ذخیره‌ای؛ برش کوه */
  function pumpedStorage(host) {
    return diorama(host, { dark: true, radius: 7.7, half: 4.6, y: 3.2, tilt: .24, rot: .2, swing: .55, sway: .06 }, k => {
      const { M, box, cyl, mesh } = k, D = 4.4;
      const ex = (pts, d, mat, z) => { const s = new T.Shape(); pts.forEach((p, i) => i ? s.lineTo(p[0], p[1]) : s.moveTo(p[0], p[1])); return mesh(new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }), mat, 0, 0, z); };
      const top = [[-7.2, 5.5], [-6.7, 6.15], [-6.3, 6.05], [-6, 5.05], [-3.4, 5.05], [-3.05, 6.1], [-2.4, 6.3], [-1.6, 5.5], [-.7, 5], [.2, 3.85], [1.3, 3.2], [2.1, 2.2], [2.7, 1.15], [6.3, 1.15], [6.6, 2.05], [7.2, 2.3]];
      ex([[-7.2, -.6], ...top, [7.2, -.6]], D, M.white, -D);
      /* لایه‌ی برش جلوی کوه */
      ex([[-7.2, -.6], ...top.map(p => [p[0], p[1] - .16]), [7.2, -.6]], .12, M.cut, 0);
      for (const y of [.35, 1.6, 2.9, 4.1]) { /* لایه‌های زمین */
        const xs = []; for (let x = -7; x <= 7; x += .25) { let i = 0; while (i < top.length - 2 && top[i + 1][0] < x) i++; const a = top[i], b = top[i + 1], h = a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]); const yy = y + Math.sin(x * .55 + y) * .2; if (yy < h - .4) xs.push([x, yy, .125]); else if (xs.length) break; }
        if (xs.length > 2) k.beams(chain(xs, .035), M.rock);
      }
      box(2.62, .7, D + .02, M.water, -4.7, 5.06, -D / 2 + .06);
      box(3.62, .5, D + .02, M.water, 4.5, 1.16, -D / 2 + .06);
      box(.26, 1.35, D + .2, M.red, -3.15, 5, -D / 2 + .1); box(.28, 1.1, D + .2, M.red, 6.42, 1.15, -D / 2 + .1);
      /* مسیر آب */
      const path = k.curve([[-4.2, 5.2, .3], [-3.7, 4.5, .34], [-3.3, 4.1, .34], [-1.6, 2.2, .34], [-.2, .72, .34], [.5, .5, .34], [1.6, .5, .34], [2.7, .62, .34], [3.5, 1.25, .3]]);
      k.tube(path, .23, new T.MeshStandardMaterial({ color: 0x9fd0e6, roughness: .2, transparent: true, opacity: .42, depthWrite: false }), 90).castShadow = false;
      const flow = k.runners(path, 15, .115, new T.MeshBasicMaterial({ color: 0xd8f1fb }));
      flow(0);
      /* غار نیروگاه با واحد توربین و ژنراتور */
      box(2.3, 1.95, .2, M.dark, .75, .1, .16); box(2.4, .1, .34, M.red, .75, 2.05, .2); box(2.4, .08, .5, M.soft, .75, .1, .3);
      const spin = [];
      for (const x of [.2, 1.3]) {
        cyl(.35, .4, .34, M.white, x, .28, .62); cyl(.06, .06, .5, M.grey, x, .6, .62, 12);
        const g = cyl(.36, .36, .5, M.red, x, 1.02, .62, 20); const cap = cyl(.2, .26, .14, M.white, x, 1.52, .62);
        for (let i = 0; i < 6; i++) { const f = new T.Mesh(new T.BoxGeometry(.05, .5, .06), M.white); f.position.set(Math.cos(i * PI / 3) * .37, 0, Math.sin(i * PI / 3) * .37); g.add(f); }
        spin.push(g); cap.castShadow = false;
      }
      /* خط برق روی دامنه */
      const u = K.tower(1.5), t1 = [-.9, 5.05, -2.6], S = .24;
      k.beams([...place(u, S, t1[0], t1[1], t1[2], PI / 2), ...place(u, S, 2.35, 1.8, -2.6, PI / 2), ...place(u, S, 6.9, 2.15, -2.6, PI / 2)], M.white);
      const w = []; for (const a of K.attach) { const p = q => [q[0], q[1] + a[1] * S, q[2] - a[0] * S]; w.push(...chain(catenary(p(t1), p([2.35, 1.8, -2.6]), .2, 10), .02), ...chain(catenary(p([2.35, 1.8, -2.6]), p([6.9, 2.15, -2.6]), .25, 10), .02)); }
      k.beams(w, M.red);
      for (const [x, y, z] of [[-6.8, 6.05, -2.2], [-2.5, 6.2, -1.2], [-2.2, 6.05, -3.2], [-1.3, 5.3, -1.2], [.7, 3.5, -1.1], [.4, 3.65, -3.4]]) { cyl(.03, .04, .22, M.grey, x, y, z, 8); mesh(new T.ConeGeometry(.22, .6, 10), M.soft, x, y + .46, z); }
      let dir = 1, d = 1, p = 0;
      return {
        labels: [['مخزن بالا', -4.7, 6.9, 0], ['توربین و ژنراتور', .75, 2.4, .6], ['مخزن پایین', 4.6, 2.35, 0]],
        mode(m) { dir = m === 'pump' ? -1 : 1; },
        tick(t, dt) {
          d += (dir - d) * (1 - Math.exp(-dt * 2.5));
          if (!k.api.reduced) p += dt * .075 * d;
          flow(p);
          for (const g of spin) g.rotation.y += k.api.reduced ? 0 : dt * 4 * d;
        }
      };
    });
  }

  /* ۳) ساخت دکل در چهار مرحله */
  function towerBuild(host) {
    return diorama(host, { radius: 5.9, half: 5.9, y: 3.3, tilt: .27, rot: -.5, swing: 1.2, sway: .12 }, k => {
      const { M, box, cyl } = k;
      cyl(5.2, 5.2, .32, M.soft, 0, -.32, 0, 90); cyl(5.35, 5.35, .1, M.red, 0, -.42, 0, 90);
      /* مرحله‌ی ۱: نقشه و جانمایی */
      const plan = [];
      for (let i = -4; i <= 4; i++) { const h = Math.sqrt(4.8 * 4.8 - i * i); plan.push([i, .01, -h, i, .01, h, .022], [-h, .01, i, h, .01, i, .022]); }
      k.beams(plan, M.grey);
      const q = .98, C = [[q, q], [q, -q], [-q, -q], [-q, q]];
      k.beams(C.map((c, i) => [c[0], .03, c[1], C[(i + 1) % 4][0], .03, C[(i + 1) % 4][1], .06]), M.red);
      /* مرحله‌ی ۲: فونداسیون */
      const feet = C.map(c => box(.62, .42, .62, M.white, c[0], 0, c[1]));
      /* مرحله‌ی ۳ و ۴: اسکلت از پایین به بالا */
      const parts = place(K.tower(1.15), .74, 0, .36, 0, 0).sort((a, b) => (a[1] + a[4]) - (b[1] + b[4]));
      const steel = k.beams(parts, M.white);
      const wires = [];
      for (const a of K.attach) for (const s of [-1, 1]) wires.push(...chain(catenary([a[0] * .74, a[1] * .74 + .36, 0], [a[0] * .74, a[1] * .74 + .1, s * 4.7], .12, 9), .034));
      const w = k.beams(wires, M.red);
      const runs = K.attach.slice(0, 6).map(a => { const f = s => [a[0] * .74, a[1] * .74 + (s ? .1 : .36), s * 4.7]; return k.runners(k.curve([...catenary(f(-1), f(0), .12, 9), ...catenary(f(0), f(1), .12, 9).slice(1)]), 3, .075); });
      const lights = k.root.children.slice(-18);
      /* جرثقیل */
      const crane = [], X = 3.35, Z = -1.2, tip = [.85, 8.3, -.55];
      const foot = [X - .1, 1, Z], N = 13, off = [[-.16, -.16], [.16, -.16], [.16, .16], [-.16, .16]];
      const pt = (i, o) => { const u = i / N, s = 1 - u * .6; return [K.lerp(foot[0], tip[0], u) + o[0] * s, K.lerp(foot[1], tip[1], u) + o[0] * .3 * s, K.lerp(foot[2], tip[2], u) + o[1] * s]; };
      for (let i = 0; i < N; i++) off.forEach((o, j) => crane.push([...pt(i, o), ...pt(i + 1, o), .045], [...pt(i, o), ...pt(i + 1, off[(j + 1) % 4]), .026]));
      crane.push([...tip, tip[0], 7.75, tip[2], .025], [X + .75, 1.7, Z + .1, ...tip, .025]);
      k.beams(crane, M.red);
      box(1.35, .72, 1, M.white, X + .25, .5, Z); box(.5, .6, .42, M.dark, X - .25, .62, Z + .46); box(.42, .62, .95, M.grey, X + .98, .55, Z);
      for (const z of [-.5, .5]) box(1.75, .42, .34, M.dark, X + .2, .02, Z + z);
      for (let i = 0; i < 4; i++) box(1.5, .1, .14, M.white, -3.1, .02 + i * .11, 1.6 + (i % 2) * .1);
      box(1.1, .7, .75, M.white, -3, 0, -1.9); box(1.16, .08, .8, M.red, -3, .7, -1.9);

      const GOAL = [[0, 0, 0], [1, .1, 0], [1, .8, 0], [1, 1, 1]];
      let step = 3, a = [1, 1, 1], last = '';
      const N2 = parts.length;
      return {
        step(i) { step = i; },
        restart() { a = [0, 0, 0]; },
        tick(t, dt) {
          const g = GOAL[step], e = k.api.reduced ? 1 : dt;
          for (let i = 0; i < 3; i++) {
            /* بالا رفتن: هر مرحله منتظر مرحله‌ی قبل می‌ماند */
            if (g[i] > a[i] && i && a[i - 1] < g[i - 1]) continue;
            const m = (i === 1 ? .5 : 1.8) * e; a[i] += k.api.reduced ? g[i] - a[i] : Math.max(-m, Math.min(m, g[i] - a[i])); }
          const key = a.map(x => x.toFixed(3)).join();
          if (key !== last) {
            last = key;
            feet.forEach(f => { f.scale.y = Math.max(.001, a[0]); f.position.y = .21 * a[0]; f.visible = a[0] > .01; });
            steel.count = Math.round(N2 * a[1]); steel.visible = steel.count > 0;
            w.visible = a[2] > .5;
            k.shadow();
          }
          lights.forEach(m => { m.visible = a[2] > .95; });
          runs.forEach((r, i) => r(t * .16 + i * .11));
        }
      };
    });
  }

  /* ۴) برش هادی آلومینیوم-فولاد (ACSR) */
  function conductor(host) {
    return diorama(host, { radius: 6.4, half: 4, y: -.2, tilt: .34, rot: .62, swing: 1.1, sway: .1 }, k => {
      const { M } = k, r = .36;
      const alu = new T.MeshStandardMaterial({ color: 0xe9e4e3, roughness: .34, metalness: .35 });
      const alu2 = new T.MeshStandardMaterial({ color: 0xcdc4c3, roughness: .36, metalness: .35 });
      const L0 = -5.6;
      const strand = (R, a0, len, twist, mat) => {
        const n = Math.max(6, Math.round(len * 5)), pts = [];
        for (let i = 0; i <= n; i++) { const x = L0 + len * i / n, a = a0 + twist * (x - L0); pts.push(new T.Vector3(x, Math.cos(a) * R, Math.sin(a) * R)); }
        const c = new T.CatmullRomCurve3(pts);
        k.mesh(new T.TubeGeometry(c, n * 2, r * .985, 12), mat);
        const s0 = k.mesh(new T.CircleGeometry(r * .985, 20), mat, pts[0].x, pts[0].y, pts[0].z);
        s0.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), c.getTangent(0).negate());
        const e = k.mesh(new T.CircleGeometry(r * .985, 20), mat, pts[n].x, pts[n].y, pts[n].z); /* سر بریده‌شده */
        e.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), c.getTangent(1));
      };
      strand(0, 0, 11.2, 0, M.red);
      for (let i = 0; i < 6; i++) strand(2 * r, i * PI / 3, 10.4, .2, M.red);
      for (let i = 0; i < 12; i++) strand(4 * r, i * PI / 6, 8.2, -.19, i % 2 ? alu : alu2);
      for (let i = 0; i < 18; i++) strand(6 * r, i * PI / 9, 5.2, .17, i % 2 ? alu : alu2);
      k.root.rotation.z = .1;
      return { labels: [['مغزی فولادی؛ تحمل کشش', 4.5, 2.1, 0], ['رشته‌های آلومینیومی؛ عبور جریان', -1.6, 2.95, 0]] };
    });
  }

  window.Dioramas = { energyChain, pumpedStorage, towerBuild, conductor };
})();
