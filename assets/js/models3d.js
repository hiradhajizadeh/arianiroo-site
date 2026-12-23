/* شش ماکت سه‌بعدی برای شش حوزه‌ی فعالیت؛ همه با کد ساخته می‌شوند، بدون فایل مدل */
(function () {
  'use strict';
  if (!window.THREE || !window.Kit3D) return;
  const T = THREE, K = Kit3D;

  window.createModels = function (host) {
    return K.stage(host, { alpha: true, shadow: true, fov: 26, far: 200 }, api => {
      const { scene, camera, canvas, small } = api;
      const white = new T.MeshStandardMaterial({ color: 0xf4efed, roughness: .78 });
      const soft = new T.MeshStandardMaterial({ color: 0xd9cfcd, roughness: .85 });
      const red = new T.MeshStandardMaterial({ color: 0xc2142c, roughness: .6 });
      const dark = new T.MeshStandardMaterial({ color: 0x4d0a17, roughness: .45, metalness: .2 });
      white.side = T.DoubleSide;

      scene.add(new T.HemisphereLight(0xffffff, 0x9a3a48, 1.55));
      const sun = new T.DirectionalLight(0xfff3ea, 2.7);
      sun.position.set(-11, 17, 9);
      sun.castShadow = true;
      sun.shadow.mapSize.setScalar(1024);
      Object.assign(sun.shadow.camera, { left: -11, right: 11, top: 12, bottom: -9, near: 4, far: 46 });
      sun.shadow.bias = -.0005; sun.shadow.normalBias = .03;
      scene.add(sun);

      const mesh = (geo, mat, x, y, z) => { const m = new T.Mesh(geo, mat); m.position.set(x || 0, y || 0, z || 0); m.castShadow = m.receiveShadow = true; return m; };
      const box = (w, h, d, mat, x, y, z) => mesh(new T.BoxGeometry(w, h, d), mat, x, y + h / 2, z);
      const cyl = (r1, r2, h, mat, x, y, z, s) => mesh(new T.CylinderGeometry(r1, r2, h, s || 28), mat, x, y + h / 2, z);
      const beam = (list, mat, round) => { const b = K.beams(list, mat, round); b.castShadow = b.receiveShadow = true; return b; };
      const pipe = (pts, r, mat) => mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p)), false, 'catmullrom', .05), pts.length * 12, r, 8), mat);
      const spin = [];

      const turn = new T.Group();
      scene.add(turn);
      const base = mesh(new T.CylinderGeometry(6.1, 6.1, .35, 96), soft, 0, -.175, 0);
      const rim = mesh(new T.CylinderGeometry(6.25, 6.25, .12, 96), red, 0, -.36, 0);
      turn.add(base, rim);

      const build = [
        /* ۱ تولید نیرو: برج خنک‌کن، سالن توربین، دودکش */
        g => {
          const prof = [];
          for (let i = 0; i <= 24; i++) { const y = i / 24 * 5; prof.push(new T.Vector2(Math.sqrt(1.06 * 1.06 + Math.pow((y - 3.8) * .33, 2)), y)); }
          for (const [x, z] of [[-2.9, -1.8], [.1, -3.1]]) {
            const c = mesh(new T.LatheGeometry(prof, 48), white, x, .35, z); g.add(c);
            const legs = [];
            for (let i = 0; i < 20; i++) { const a = i / 20 * 6.283, b = a + .157, r = 1.64; legs.push([x + Math.cos(a) * r, 0, z + Math.sin(a) * r, x + Math.cos(b) * r, .4, z + Math.sin(b) * r, .06]); }
            g.add(beam(legs, soft));
            g.add(mesh(new T.TorusGeometry(prof[24].x, .05, 8, 48).rotateX(Math.PI / 2), red, x, 5.35, z));
          }
          g.add(box(4.4, 1.7, 2.1, white, -1, 0, 2.1), box(4.4, .16, 2.3, red, -1, 1.7, 2.1), box(1.5, 2.6, 1.7, soft, 2.3, 0, 2.1));
          for (let i = 0; i < 7; i++) g.add(box(.3, .8, .06, dark, -2.8 + i * .6, .5, 3.16));
          for (const x of [3.1, 4.2]) { g.add(cyl(.2, .3, 5, white, x, 0, -.6), cyl(.215, .225, .45, red, x, 4.2, -.6), cyl(.23, .24, .4, red, x, 3.2, -.6)); g.add(box(.9, 1.1, 1.2, soft, x, 0, -.6)); }
          g.add(pipe([[2.3, 1.3, 1.3], [2.3, 1.3, .3], [3.1, 1.3, -.2]], .13, red), pipe([[-1.6, .5, 1.1], [-1.6, .5, .3], [-2.3, .5, -.3]], .14, red), pipe([[-.3, .5, 1.1], [-.3, .5, -.6], [0, .5, -1.6]], .14, red));
        },
        /* ۲ تجدیدپذیر: توربین بادی و آرایه‌ی خورشیدی */
        g => {
          const s = new T.Shape(); s.moveTo(-.06, 0); s.quadraticCurveTo(-.24, .5, -.16, .9); s.lineTo(-.03, 2.35); s.lineTo(.04, 2.35); s.lineTo(.08, 0);
          const bg = new T.ExtrudeGeometry(s, { depth: .05, bevelEnabled: false });
          for (const [x, z, k] of [[-2.7, -2.4, 1.12], [.7, -3.6, .92], [3.5, -1.7, .82]]) {
            const w = new T.Group();
            w.add(cyl(.09, .2, 5, white, 0, 0, 0), box(.32, .34, .85, white, 0, 4.9, -.05), mesh(new T.SphereGeometry(.2, 20, 14), red, 0, 5.07, .45));
            const r = new T.Group();
            for (let i = 0; i < 3; i++) { const b = mesh(bg, white); b.rotation.z = i * 2.0944; r.add(b); }
            r.position.set(0, 5.07, .48); spin.push(r);
            w.add(r); w.scale.setScalar(k); w.position.set(x, 0, z);
            g.add(w);
          }
          const posts = [], lines = [];
          for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) {
            const x = -3.1 + c * 2.0 + (r % 2 ? .12 : 0), z = -.4 + r * 1.35;
            if (Math.hypot(x, z) > 5.1) continue;
            const p = mesh(new T.BoxGeometry(1.8, .06, 1), dark, x, .62, z); p.rotation.x = .5; g.add(p);
            const f = mesh(new T.BoxGeometry(1.88, .03, 1.08), white, x, .595, z); f.rotation.x = .5; g.add(f);
            for (const d of [-.6, .6]) posts.push([x + d, 0, z, x + d, .6, z, .06]);
            for (let i = 1; i < 6; i++) { const u = x - .9 + i * .3, dy = Math.sin(.5) * .5, dz = Math.cos(.5) * .5; lines.push([u, .665 + dy, z - dz, u, .665 - dy, z + dz, .016]); }
            lines.push([x - .9, .665, z, x + .9, .665, z, .016]);
          }
          g.add(beam(posts, soft), beam(lines, white));
        },
        /* ۳ پست انتقال: ترانسفورماتور، گنتری و شینه */
        g => {
          for (const x of [-1.9, 1.9]) {
            g.add(box(2.1, 1.5, 1.4, white, x, .2, 1.2), box(2.3, .2, 1.6, soft, x, 0, 1.2), box(2.2, .1, 1.5, red, x, 1.7, 1.2));
            for (let i = 0; i < 9; i++) g.add(box(.07, 1.2, .42, soft, x - .85 + i * .21, .35, 2.15));
            const tank = mesh(new T.CylinderGeometry(.25, .25, 1.6, 24), white, x, 2.35, 1.75); tank.rotation.z = Math.PI / 2; g.add(tank);
            for (let i = -1; i <= 1; i++) {
              const bx = x + i * .62;
              g.add(cyl(.06, .08, 1.25, soft, bx, 1.8, .95));
              for (let d = 0; d < 6; d++) g.add(cyl(.09, .17 - d * .008, .09, red, bx, 1.88 + d * .16, .95, 16));
            }
          }
          const L = [], bar = [];
          for (const z of [-1.1, -3.6]) {
            for (const x of [-4, 0, 4]) if (Math.hypot(x, z) < 5.6) {
              for (const [a, b] of [[-.2, -.2], [.2, -.2], [.2, .2], [-.2, .2]]) L.push([x + a, 0, z + b, x + a * .6, 4.3, z + b * .6, .055]);
              for (let i = 0; i < 9; i++) { const y = i * .47, s = i % 2 ? 1 : -1; L.push([x - .19 * s, y, z + .2, x + .18 * s, y + .47, z + .18, .03], [x - .19 * s, y, z - .2, x + .18 * s, y + .47, z - .18, .03]); }
            }
            const X = z === -1.1 ? 4 : 4;
            for (const [y, w] of [[4.05, -.13], [4.05, .13], [4.35, 0]]) L.push([-X, y, z + w, X, y, z + w, .05]);
            for (let i = 0; i < 20; i++) { const u = -X + i * .4; L.push([u, 4.05, z - .13, u + .2, 4.35, z, .028], [u + .2, 4.35, z, u + .4, 4.05, z + .13, .028]); }
          }
          for (let i = 0; i < 6; i++) {
            const x = -3.2 + i * 1.28;
            for (let k = 0; k < 9; k++) { const a = k / 9, b = (k + 1) / 9, y = t => 3.85 - 4 * .28 * t * (1 - t); bar.push([x, y(a), -1.1 - a * 2.5, x, y(b), -1.1 - b * 2.5, .035]); }
            bar.push([x, 3.85, -1.1, i < 3 ? -1.9 + (i - 1) * .62 : 1.9 + (i - 4) * .62, 3.08, .95, .035]);
          }
          g.add(beam(L, white), beam(bar, red));
        },
        /* ۴ شبکه: خط انتقال و تیر توزیع */
        g => {
          const t = K.tower(1.25), L = [], W = [], S = .62, P = [[-2.9, -2.9], [.4, .3], [3.5, 3.3]], a = -Math.PI / 4, ca = Math.cos(a), sa = Math.sin(a);
          const rot = (x, y, z, p) => [x * S * ca + z * S * sa + p[0], y * S, -x * S * sa + z * S * ca + p[1]];
          P.forEach((p, i) => { if (i < 2) for (const b of t) L.push([...rot(b[0], b[1], b[2], p), ...rot(b[3], b[4], b[5], p), b[6] * S]); });
          for (const k of K.attach) {
            const A = rot(k[0], k[1], 0, P[0]), B = rot(k[0], k[1], 0, P[1]);
            for (let i = 0; i < 14; i++) { const f = u => [K.lerp(A[0], B[0], u), K.lerp(A[1], B[1], u) - 2 * u * (1 - u), K.lerp(A[2], B[2], u)]; W.push([...f(i / 14), ...f((i + 1) / 14), .035]); }
          }
          const poles = [[-4.3, 1.6], [-2.2, 3.1], [-.1, 4.6]];
          for (const [x, z] of poles) { L.push([x, 0, z, x, 2.5, z, .12], [x - .35, 2.35, z + .5, x + .35, 2.35, z - .5, .07]); g.add(box(.36, .5, .3, red, x + .22, 1.5, z)); }
          for (let i = 0; i < 2; i++) for (const o of [-1, 0, 1]) {
            const [a0, b0] = [poles[i], poles[i + 1]], f = u => [K.lerp(a0[0], b0[0], u) + o * .3, 2.42 - .9 * u * (1 - u), K.lerp(a0[1], b0[1], u) - o * .43];
            for (let s = 0; s < 8; s++) W.push([...f(s / 8), ...f((s + 1) / 8), .025]);
          }
          g.add(beam(L, white), beam(W, red));
          for (const [x, z, h] of [[3.3, -2.6, 1.1], [4.3, -1.4, .7], [2.2, -3.9, .8]]) g.add(box(.95, h, .95, soft, x, 0, z), box(1.05, .08, 1.05, red, x, h, z));
        },
        /* ۵ صنایع: ستون تقطیر، مخزن کروی و پایپ‌رک */
        g => {
          for (const [x, z, r, h] of [[-3.1, -2, .55, 5.4], [-1.6, -2.9, .4, 4.3], [-.4, -2.4, .3, 6]]) {
            g.add(cyl(r, r, h, white, x, .2, z), mesh(new T.SphereGeometry(r, 28, 14, 0, 6.3, 0, 1.571), white, x, h + .2, z), cyl(r + .18, r + .18, .2, soft, x, 0, z));
            for (const f of [.4, .62, .84]) g.add(cyl(r + .16, r + .16, .06, red, x, h * f, z));
          }
          for (const [x, z] of [[2.3, -2.4], [4.1, -.7]]) {
            g.add(mesh(new T.SphereGeometry(1.05, 40, 26), white, x, 1.6, z), mesh(new T.TorusGeometry(1.06, .035, 8, 48).rotateX(1.571), red, x, 1.6, z));
            const l = []; for (let i = 0; i < 8; i++) { const a = i * .785; l.push([x + Math.cos(a), 0, z + Math.sin(a), x + Math.cos(a) * .98, 1.55, z + Math.sin(a) * .98, .09]); } g.add(beam(l, soft));
          }
          for (const [x, z] of [[-3.3, 2.7], [-1.3, 3.8]]) g.add(cyl(.9, .9, 1.2, white, x, 0, z, 40), mesh(new T.ConeGeometry(.95, .25, 40), red, x, 1.325, z));
          const R = [];
          for (let i = 0; i < 6; i++) { const x = -3.7 + i * 1.5; R.push([x, 0, .1, x, 1.7, .1, .09], [x, 0, 1.1, x, 1.7, 1.1, .09], [x, 1.1, .1, x, 1.1, 1.1, .08], [x, 1.65, .1, x, 1.65, 1.1, .08]); }
          g.add(beam(R, soft));
          const PP = []; [.25, .5, .75, .97].forEach((d, i) => { PP.push([-4, 1.78, d, 4.1, 1.78, d, .12 + (i % 2) * .05], [-4, 1.22, d, 4.1, 1.22, d, .1]); });
          g.add(beam(PP, red, true));
          g.add(pipe([[-3.1, 2.4, -1.5], [-3.1, 2.4, -.2], [-3.1, 1.8, .3]], .09, red), pipe([[2.3, .6, -1.4], [2.3, .9, -.4], [2.3, 1.75, .3]], .09, red));
          g.add(box(2.6, 1.1, 1.5, white, 1.9, 0, 2.9), box(2.7, .1, 1.6, red, 1.9, 1.1, 2.9));
          for (let i = 0; i < 4; i++) g.add(cyl(.17, .17, .35, soft, 1 + i * .6, 1.2, 2.9, 18));
        },
        /* ۶ ساختمان و تأسیسات: سازه‌ی باز با طبقات و تجهیزات بام */
        g => {
          const col = [], F = 7, H = .82, X = [-1.8, -.6, .6, 1.8], Z = [-1.4, 0, 1.4], ox = -1, oz = -.6;
          for (let f = 0; f <= F; f++) g.add(box(4.1, .12, 3.3, white, ox, f * H, oz));
          for (const x of X) for (const z of Z) col.push([x + ox, 0, z + oz, x + ox, F * H, z + oz, .14]);
          for (let f = 0; f < F; f++) { const s = f % 2 ? 1 : -1; col.push([ox - .6 * s, f * H + .1, oz + 1.4, ox + .6 * s, (f + 1) * H, oz + 1.4, .07]); }
          g.add(beam(col, soft), box(1, F * H + .7, .9, red, ox + .1, 0, oz - .2));
          for (let f = 0; f < F; f++) for (let i = 0; i < 6; i++) if (f < 4 || i < 3) g.add(box(.56, H - .16, .04, dark, ox - 1.7 + i * .68, f * H + .12, oz - 1.6), box(.04, H - .16, .48, i % 3 ? white : dark, ox - 2, f * H + .12, oz - 1.35 + i * .54));
          for (const [x, z] of [[-2.2, .4], [-1.2, .5]]) g.add(box(.8, .5, .8, soft, x, F * H + .12, z), cyl(.26, .26, .12, red, x, F * H + .62, z));
          g.add(box(3.2, 1.7, 2.6, white, 3, 0, 1.6), box(3.3, .12, 2.7, red, 3, 1.7, 1.6));
          for (let i = 0; i < 5; i++) g.add(box(.42, .9, .05, dark, 1.85 + i * .58, .45, 2.9));
          const ducts = [[1.95, 2.05, .9, 4.2, 2.05, .9, .3], [2.3, 2.05, .9, 2.3, 2.05, 2.5, .22], [3.6, 2.05, .9, 3.6, 2.05, 2.5, .22]];
          g.add(beam(ducts, soft));
          for (const [x, z] of [[3.3, -2.4], [-3.6, 2.7], [-2.2, 3.7], [2.2, -3.6]]) g.add(cyl(.05, .06, .5, soft, x, 0, z, 8), mesh(new T.IcosahedronGeometry(.45, 1), white, x, .85, z));
        }
      ];

      /* هر ماکت فقط وقتی لازم شد ساخته می‌شود */
      const groups = [];
      const get = i => {
        if (!groups[i]) { groups[i] = new T.Group(); build[i](groups[i]); groups[i].scale.y = .001; groups[i].visible = false; turn.add(groups[i]); }
        return groups[i];
      };
      let cur = 0, shown = -1, p = 0, rot = -.5, vel = 0, drag = null, dist = 34;
      get(0);
      canvas.style.touchAction = 'pan-y'; canvas.style.cursor = 'grab';
      canvas.addEventListener('pointerdown', e => { drag = e.clientX; canvas.style.cursor = 'grabbing'; });
      addEventListener('pointermove', e => { if (drag === null) return; vel = (e.clientX - drag) * .006; rot += vel; drag = e.clientX; }, { passive: true });
      const end = () => { drag = null; canvas.style.cursor = 'grab'; };
      addEventListener('pointerup', end); addEventListener('pointercancel', end);

      return {
        show(i) { cur = i; get(i); },
        /* ماکت را از پیش می‌سازد تا اولین کلیک روی آن مکث نداشته باشد */
        warm(i) { const g = get(i), v = g.visible; g.visible = true; const c = api.renderer.compileAsync(scene, camera); g.visible = v; return c; },
        resize(w, h) { const k = Math.tan(13 * Math.PI / 180); dist = Math.max(7.1 / (k * w / h), 6.3 / k); },
        frame(t, dt) {
          if (shown !== cur) {
            p = api.reduced ? 0 : p - dt * 5;
            if (shown < 0 || p <= 0) { if (shown >= 0) groups[shown].visible = false; shown = cur; groups[shown].visible = true; p = 0; }
          } else p = api.reduced ? 1 : Math.min(1, p + dt * 1.25);
          groups[shown].scale.y = Math.max(.001, K.ease(p));
          if (drag === null && !api.reduced) { vel *= Math.exp(-dt * 3); rot += vel * dt * 30 + dt * .14; }
          turn.rotation.y = rot;
          for (const r of spin) r.rotation.z = -t * 1.3;
          camera.position.set(0, dist * .42, dist * .9);
          camera.lookAt(0, 1.8, 0);
        }
      };
    });
  };
})();
