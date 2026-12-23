/* نقشه‌ی سه‌بعدی ایران؛ ارتفاع هر استان = تعداد پروژه‌های آن استان */
(function () {
  'use strict';
  if (!window.THREE || !window.Kit3D || !window.IRAN) return;
  const T = THREE, K = Kit3D;
  const fa = n => String(n).replace(/\d/g, d => '۰۱۲۳۴۵۶۷۸۹'[d]);

  const THEMES = {
    light: { low: 0xf6f4f3, mid: 0xd98a92, high: 0x8c0a1c, hot: 0xc4142d, line: 0xb9b1b0, sky: 0xffffff, ground: 0xcfc7c6, amb: 1.7, sun: 2.3, shadow: .2 },
    crimson: { low: 0x7a1526, mid: 0xd0606b, high: 0xfff4ee, hot: 0xffffff, line: 0x3c0410, sky: 0xffe5e0, ground: 0x5a0a18, amb: 1.6, sun: 2.4, shadow: .42 }
  };

  /** createMap(host,{theme,counts,labels,onSelect,onHover}) */
  window.createMap = function (host, o) {
    const th = THEMES[o.theme || 'light'];
    const max = Math.max(1, ...Object.values(o.counts));
    const labels = document.createElement('div');
    labels.className = 'map-labels';
    const tip = document.createElement('div');
    tip.className = 'map-tip';
    tip.hidden = true;

    const map = K.stage(host, { alpha: true, shadow: true, fov: 26, far: 400 }, api => {
      const { scene, camera, canvas, small } = api;
      api.renderer.shadowMap.autoUpdate = false;
      api.renderer.shadowMap.needsUpdate = true;
      const root = new T.Group();
      scene.add(root);

      const hemi = new T.HemisphereLight(th.sky, th.ground, th.amb);
      const sun = new T.DirectionalLight(0xffffff, th.sun);
      sun.position.set(-26, 44, 14);
      sun.castShadow = true;
      sun.shadow.mapSize.setScalar(small ? 1024 : 2048);
      const sc = sun.shadow.camera;
      sc.left = -34; sc.right = 34; sc.top = 30; sc.bottom = -30; sc.near = 10; sc.far = 110;
      sun.shadow.bias = -.0006; sun.shadow.normalBias = .04;
      scene.add(hemi, sun);

      const floor = new T.Mesh(new T.PlaneGeometry(160, 160), new T.ShadowMaterial({ opacity: th.shadow, color: o.theme === 'crimson' ? 0x000000 : 0x2a0008 }));
      floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true;
      root.add(floor);

      const bb = IRAN.bb, cx = (bb[0] + bb[2]) / 2, cy = (bb[1] + bb[3]) / 2, S = 44 / (bb[2] - bb[0]);
      const px = x => (x - cx) * S, pz = y => (y - cy) * S;
      const low = new T.Color(th.low), mid = new T.Color(th.mid), high = new T.Color(th.high), hot = new T.Color(th.hot);
      const lineMat = new T.LineBasicMaterial({ color: th.line });
      const items = [], byName = {}, meshes = [];

      for (const p of IRAN.provinces) {
        const shapes = p.r.map(r => new T.Shape(r.map(v => new T.Vector2(px(v[0]), -pz(v[1])))));
        const geo = new T.ExtrudeGeometry(shapes, { depth: 1, bevelEnabled: false });
        geo.rotateX(-Math.PI / 2);
        const n = o.counts[p.n] || 0, q = n / max;
        const color = n === 0 ? low.clone() : q < .4 ? low.clone().lerp(mid, .35 + q / .4 * .65) : mid.clone().lerp(high, (q - .4) / .6);
        const mat = new T.MeshStandardMaterial({ color, roughness: .82, metalness: 0 });
        const mesh = new T.Mesh(geo, mat);
        mesh.castShadow = mesh.receiveShadow = true;
        const g = new T.Group();
        g.add(mesh);
        for (const r of p.r) {
          const lg = new T.BufferGeometry().setFromPoints(r.map(v => new T.Vector3(px(v[0]), 1.004, pz(v[1]))));
          g.add(new T.LineLoop(lg, lineMat));
        }
        root.add(g);
        const it = { name: p.n, n, g, mesh, mat, color, h: .7 + n / max * 9, k: 0, lift: 0, x: px(p.c[0]), z: pz(p.c[1]), order: 0 };
        it.order = (it.x + 22) / 44;
        mesh.userData = it;
        items.push(it); meshes.push(mesh); byName[p.n] = it;
      }

      /* برچسب دائمی برای پرپروژه‌ترین استان‌ها */
      const tagged = items.filter(i => i.n).sort((a, b) => b.n - a.n).slice(0, o.labels || 0).map(i => {
        const el = document.createElement('span');
        el.textContent = i.name + ' ' + fa(i.n);
        labels.append(el);
        return { i, el, dx: i.name === 'اصفهان' ? -2.4 : 0 };
      });

      let hover = null, sel = null, rotY = 0, rotT = 0, drag = null, moved = false, start = -1, dist = 74;
      const ray = new T.Raycaster(), ptr = new T.Vector2(), v = new T.Vector3();
      const pick = e => {
        const r = canvas.getBoundingClientRect();
        ptr.set((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
        ray.setFromCamera(ptr, camera);
        const hit = ray.intersectObjects(meshes, false)[0];
        return hit ? hit.object.userData : null;
      };
      const setHover = it => {
        if (it === hover) return;
        hover = it;
        canvas.style.cursor = it ? 'pointer' : 'grab';
        if (o.onHover) o.onHover(it && it.name);
      };
      canvas.style.touchAction = 'pan-y';
      canvas.addEventListener('pointerdown', e => { drag = { x: e.clientX, r: rotT }; moved = false; });
      canvas.addEventListener('pointermove', e => {
        if (drag) {
          const d = e.clientX - drag.x;
          if (Math.abs(d) > 5) moved = true;
          if (moved) { rotT = Math.max(-.7, Math.min(.7, drag.r + d * .005)); setHover(null); return; }
        }
        if (e.pointerType === 'mouse') setHover(pick(e));
      });
      const end = () => { drag = null; };
      addEventListener('pointerup', end);
      canvas.addEventListener('pointercancel', end);
      canvas.addEventListener('pointerleave', () => { setHover(null); });
      canvas.addEventListener('click', e => {
        if (moved) return;
        const it = pick(e);
        if (o.onSelect) o.onSelect(it ? it.name : null);
      });

      const place = (el, it, extra, dx) => {
        v.set(it.x + (dx || 0), it.g.scale.y + extra, it.z).applyMatrix4(root.matrixWorld).project(camera);
        el.style.transform = `translate(${((v.x + 1) / 2 * api.w).toFixed(1)}px,${((1 - v.y) / 2 * api.h).toFixed(1)}px) translate(-50%,-100%)`;
      };

      return {
        select(name) { sel = byName[name] || null; },
        resize(w, h) {
          /* فاصله‌ی دوربین طوری که کل نقشه در هر نسبتی جا شود */
          const half = Math.tan(13 * Math.PI / 180);
          dist = Math.max(25.5 / (half * w / h), 23 / half);
        },
        frame(t, dt) {
          if (start < 0) start = t;
          const kk = api.reduced ? 1 : 1 - Math.exp(-dt * 9);
          const el = t - start;
          rotY += (rotT + (api.reduced ? 0 : Math.sin(t * .22) * .055) - rotY) * (api.reduced ? 1 : 1 - Math.exp(-dt * 5));
          /* دوربین می‌چرخد نه نقشه، تا سایه‌ها ثابت بمانند و دوباره حساب نشوند */
          camera.position.set(-Math.sin(rotY) * dist * .673, dist * .74, Math.cos(rotY) * dist * .673);
          camera.lookAt(0, 1.2, .4);
          let changed = false;
          for (const i of items) {
            i.k = api.reduced ? 1 : K.ease((el - i.order * .7) / 1.5);
            const on = i === hover || i === sel;
            i.lift += ((on ? 1 : 0) - i.lift) * kk;
            const sy = .25 + (i.h - .25) * i.k + i.lift * .9;
            if (Math.abs(sy - i.g.scale.y) > .0005) { i.g.scale.y = sy; changed = true; }
            i.mat.color.copy(i.color).lerp(hot, i.lift * .9);
          }
          if (changed) api.renderer.shadowMap.needsUpdate = true;
          root.updateMatrixWorld();
          camera.updateMatrixWorld();
          const cur = hover || sel;
          for (const g of tagged) { g.el.style.opacity = g.i === cur || i0(g.i) ? 0 : 1; place(g.el, g.i, .5, g.dx); }
          if (cur) {
            if (tip.dataset.n !== cur.name) {
              tip.dataset.n = cur.name;
              tip.textContent = cur.name + (cur.n ? ' · ' + fa(cur.n) + ' پروژه' : ' · بدون پروژهٔ ثبت‌شده');
            }
            tip.hidden = false;
            place(tip, cur, .8);
          } else tip.hidden = true;
        }
      };
      function i0(i) { return i.k < .6; }
    });
    if (map) host.append(labels, tip);
    return map;
  };
})();
