/* صحنه‌ی اول صفحه‌ی اصلی: خط انتقال نیرو در غروب، با جریان نور روی سیم‌ها */
(function () {
  'use strict';
  const host = document.getElementById('hero-stage');
  if (!host || !window.THREE || !window.Kit3D) return;
  const T = THREE, K = Kit3D;

  const SKY = `
    varying vec3 vP;
    void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }`;
  const SKYF = `
    varying vec3 vP;
    uniform vec3 sun;
    void main(){
      vec3 d = normalize(vP);
      float h = max(d.y, 0.);
      vec3 c = mix(vec3(.80,.20,.19), vec3(.53,.03,.085), smoothstep(0.,.13,h));
      c = mix(c, vec3(.25,.0,.04), smoothstep(.09,.50,h));
      float s = max(dot(d, normalize(sun)), 0.);
      c += vec3(.62,.36,.26) * pow(s, 26.) * .62;
      c += vec3(.45,.25,.18) * pow(s, 260.) * .7;
      c = mix(c, vec3(1.,.90,.82), smoothstep(.99905,.99935,s));
      float n = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898,78.233))) * 43758.5453);
      gl_FragColor = vec4(c + (n - .5) / 160., 1.);
    }`;

  K.afterPaint(() => K.stage(host, { fov: 34, far: 900 }, api => {
    const { scene, camera, small } = api;
    api.renderer.outputColorSpace = T.LinearSRGBColorSpace;
    const FOG = new T.Color(.74, .16, .165);
    scene.fog = new T.Fog(FOG, 26, 215);

    /* آسمان و خورشید */
    const sunDir = new T.Vector3(-46, 21, -190);
    const sky = new T.Mesh(new T.SphereGeometry(600, 32, 20),
      new T.ShaderMaterial({ vertexShader: SKY, fragmentShader: SKYF, side: T.BackSide, depthWrite: false, fog: false, uniforms: { sun: { value: sunDir } } }));
    scene.add(sky);

    /* رشته‌کوه‌ها: هر لایه دورتر، روشن‌تر */
    const ridge = (z, base, amp, seed, color) => {
      const s = new T.Shape(), W = 340, N = 120;
      s.moveTo(-W, -8);
      for (let i = 0; i <= N; i++) {
        const x = -W + 2 * W * i / N, u = x * .021 + seed;
        const y = base + amp * (Math.abs(Math.sin(u)) * .55 + Math.abs(Math.sin(u * 2.3 + seed)) * .28 + Math.abs(Math.sin(u * 5.1)) * .11 + Math.sin(u * 13.7) * .025);
        s.lineTo(x, y);
      }
      s.lineTo(W, -8);
      const m = new T.Mesh(new T.ShapeGeometry(s), new T.MeshBasicMaterial({ color, fog: false }));
      m.position.z = z;
      scene.add(m);
    };
    ridge(-330, 1, 34, 1.3, new T.Color(.66, .125, .14));
    ridge(-270, -1, 25, 4.1, new T.Color(.53, .07, .1));
    ridge(-215, -2, 15, 7.7, new T.Color(.38, .03, .065));

    /* زمین */
    const g = new T.PlaneGeometry(700, 330, small ? 60 : 110, small ? 40 : 70);
    g.rotateX(-Math.PI / 2);
    const gp = g.attributes.position;
    const groundY = (x, z) => Math.sin(x * .05 + 1) * .7 + Math.sin(z * .07) * .6 + Math.sin(x * .13 + z * .09) * .35;
    for (let i = 0; i < gp.count; i++) gp.setY(i, groundY(gp.getX(i), gp.getZ(i) - 130));
    const ground = new T.Mesh(g, new T.MeshBasicMaterial({ color: new T.Color(.105, .002, .018) }));
    ground.position.z = -130;
    scene.add(ground);

    /* دو خط موازی دکل */
    const dark = new T.MeshBasicMaterial({ color: new T.Color(.085, .0, .014) });
    const parts = [], lines = [
      { x: -3.2, dx: .1, z0: 6, step: 24, n: small ? 7 : 9 },
      { x: 25, dx: .15, z0: -14, step: 25, n: small ? 6 : 8 }
    ];
    const unit = K.tower(1.05), wires = [];
    for (const l of lines) {
      const pos = [];
      for (let i = 0; i < l.n; i++) {
        const z = l.z0 - i * l.step, x = l.x + (z - l.z0) * l.dx;
        pos.push([x, groundY(x, z) - .15, z]);
      }
      for (const p of pos) for (const b of unit)
        parts.push([b[0] + p[0], b[1] + p[1], b[2] + p[2], b[3] + p[0], b[4] + p[1], b[5] + p[2], b[6]]);
      pos.unshift([l.x + l.step * l.dx, pos[0][1], l.z0 + l.step]);
      K.attach.forEach((a, wi) => {
        const pts = [], sag = a[0] === 0 ? .9 : 1.5;
        for (let i = 0; i < pos.length - 1; i++) {
          const A = pos[i], B = pos[i + 1];
          for (let s = 0; s < 14; s++) {
            const t = s / 14;
            pts.push(new T.Vector3(K.lerp(A[0], B[0], t) + a[0], K.lerp(A[1], B[1], t) + a[1] - sag * 4 * t * (1 - t), K.lerp(A[2], B[2], t)));
          }
        }
        const e = pos[pos.length - 1];
        pts.push(new T.Vector3(e[0] + a[0], e[1] + a[1], e[2]));
        wires.push({ pts, live: a[0] !== 0, off: wi * .37 + l.x });
      });
    }
    scene.add(K.beams(parts, dark));

    /* سیم‌ها با پالس نور */
    const wireMat = off => new T.ShaderMaterial({
      uniforms: { t: { value: 0 }, off: { value: off }, live: { value: 1 }, fc: { value: FOG } },
      vertexShader: `varying float u; varying float d;
        void main(){ u = uv.x; vec4 m = modelViewMatrix * vec4(position,1.); d = -m.z; gl_Position = projectionMatrix * m; }`,
      fragmentShader: `uniform float t, off, live; uniform vec3 fc; varying float u; varying float d;
        void main(){
          float p = fract(u * 2.6 - t * .16 + off);
          float glow = pow(p, 16.) * live;
          float f = smoothstep(26., 215., d);
          vec3 c = mix(vec3(.10,.0,.02), fc, f);
          c = mix(c, vec3(1.,.93,.84), glow * (1. - f * .55));
          gl_FragColor = vec4(c, 1.);
        }`
    });
    const mats = [];
    for (const w of wires) {
      const curve = new T.CatmullRomCurve3(w.pts);
      const m = wireMat(w.off);
      m.uniforms.live.value = w.live ? 1 : 0;
      mats.push(m);
      const mesh = new T.Mesh(new T.TubeGeometry(curve, w.pts.length * 2, w.live ? .042 : .026, 4), m);
      mesh.frustumCulled = false;
      scene.add(mesh);
    }

    /* توربین‌های بادی روی تپه‌های دور */
    const rotors = [];
    const tm = new T.MeshBasicMaterial({ color: new T.Color(.42, .045, .08), fog: false });
    const blade = new T.Shape();
    blade.moveTo(-.12, 0); blade.lineTo(-.26, 1.3); blade.lineTo(-.03, 7.2); blade.lineTo(.1, 7.2); blade.lineTo(.14, 0);
    const bg = new T.ShapeGeometry(blade);
    [[-93, 13, 1.3], [-76, 12, 1.05], [34, 13, 1.25], [52, 14, 1.0], [70, 12, 1.15]].forEach(([x, h, s], i) => {
      const o = new T.Group();
      const mast = new T.Mesh(new T.CylinderGeometry(.12, .3, h + 8, 8), tm);
      mast.position.y = (h + 8) / 2 - 8;
      const r = new T.Group();
      for (let k = 0; k < 3; k++) { const b = new T.Mesh(bg, tm); b.rotation.z = k * Math.PI * 2 / 3; r.add(b); }
      tm.side = T.DoubleSide;
      r.position.set(0, h, .4); r.rotation.z = i;
      o.add(mast, r);
      o.scale.setScalar(s);
      o.position.set(x, 2, -205);
      scene.add(o);
      rotors.push(r);
    });

    let mx = 0, my = 0, sx = 0, sy = 0, sc = 0;
    if (matchMedia('(hover:hover)').matches) addEventListener('pointermove', e => {
      mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5;
    }, { passive: true });
    const look = new T.Vector3();
    let base = { x: 5.4, y: 2.5, z: 24, ly: 13.5 }, tx = 3.5;

    return {
      resize(w, h) {
        const tall = w / h < .85;
        camera.fov = tall ? 50 : 34;
        base = tall ? { x: 3.6, y: 2.2, z: 27, ly: 9 } : { x: 5.4, y: 2.5, z: 24, ly: 13.5 };
        tx = tall ? -4.5 : 3.5;
      },
      frame(t, dt) {
        const k = api.reduced ? 1 : 1 - Math.exp(-dt * 4);
        const target = api.reduced ? 0 : Math.min(scrollY / Math.max(innerHeight, 1), 1.2);
        sx += (mx - sx) * k; sy += (my - sy) * k; sc += (target - sc) * k;
        camera.position.set(base.x + sx * 1.6 - sc * 1.2, base.y - sy * .7 + sc * 6.5, base.z - sc * 15);
        look.set(tx + sx * 5 - sc * 3, base.ly - sc * 6, -40);
        camera.lookAt(look);
        sky.position.copy(camera.position);
        for (const m of mats) m.uniforms.t.value = t;
        for (const r of rotors) r.rotation.z -= api.reduced ? 0 : dt * .5;
      }
    };
  }));
})();
