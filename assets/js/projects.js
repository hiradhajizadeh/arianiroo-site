/* صفحه‌ی پروژه‌ها: فیلتر، جست‌وجو، نقشه و پنجره‌ی جزئیات */
(function () {
  'use strict';
  const { fa, norm, esc, counts, NOT_PROVINCE, figure, img } = App;
  const $ = s => document.querySelector(s);
  const PAGE = 12, FIT = 8; /* FIT: تعداد کارت در هر کادر روی نمایشگر بزرگ */
  const framed = window.Frames ? Frames.mq : { matches: false, addEventListener() {} };
  const q = $('#q'), fP = $('#f-p'), fC = $('#f-c'), chips = $('#chips'), grid = $('#grid'), more = $('#more'),
    count = $('#count'), empty = $('#empty'), clear = $('#clear'), dlg = $('#detail');
  const data = PROJECTS.map((p, k) => ({ ...p, n: k + 1, s: norm([p.t, p.p, p.c, ...p.f].join(' ')), fig: figure(p.t) }));
  const byId = Object.fromEntries(data.map(p => [p.id, p]));
  const tally = get => {
    const o = {};
    for (const p of data) for (const k of get(p)) if (k) o[k] = (o[k] || 0) + 1;
    return Object.entries(o).sort((a, b) => b[1] - a[1]);
  };
  const fields = tally(p => p.f), clients = tally(p => [p.c]), provs = tally(p => [p.p]);

  const state = { q: '', f: '', p: '', c: '', view: 'grid', shown: PAGE, page: 0 };
  let list = data, map = null, now = null;

  const byName = (a, b) => a[0].localeCompare(b[0], 'fa');
  const opts = (el, all, arr) => {
    el.innerHTML = `<option value="">${all}</option>` + [...arr].sort(byName).map(([k, n]) => `<option value="${esc(k)}">${esc(k)} (${fa(n)})</option>`).join('');
  };
  opts(fP, 'همهٔ محل‌ها', provs);
  opts(fC, 'همهٔ کارفرمایان', clients);
  chips.innerHTML = [['', data.length], ...fields].map(([k, n]) =>
    `<button type="button" data-f="${esc(k)}">${esc(k || 'همه')} <small>${fa(n)}</small></button>`).join('');

  /* وضعیت فیلترها در نشانی صفحه می‌ماند تا قابل اشتراک باشد */
  function read() {
    const u = new URLSearchParams(location.search);
    const ok = (arr, k) => arr.some(x => x[0] === u.get(k)) ? u.get(k) : '';
    Object.assign(state, { q: u.get('q') || '', f: ok(fields, 'f'), p: ok(provs, 'p'), c: ok(clients, 'c'), view: u.get('view') === 'list' ? 'list' : 'grid', shown: PAGE });
    q.value = state.q;
  }
  function save(id) {
    const u = new URLSearchParams();
    for (const k of ['q', 'f', 'p', 'c']) if (state[k]) u.set(k, state[k]);
    if (state.view === 'list') u.set('view', 'list');
    const s = u.toString();
    try { history.replaceState(null, '', location.pathname + (s ? '?' + s : '') + (id ? '#' + id : '')); } catch (e) { /* نشانی به‌روز نمی‌شود ولی صفحه کار می‌کند */ }
  }

  const cardHTML = p => `<li class="card"><a href="#${esc(p.id)}" data-id="${esc(p.id)}">
    <span class="shot"><img src="${img(p.n)}" alt="" width="600" height="375" loading="lazy" decoding="async"></span>
    <span class="meta">${esc(p.p)}${p.f[0] ? ' · ' + esc(p.f[0]) : ''}</span>
    <strong>${esc(p.t)}</strong>
    <span class="foot">${p.fig ? `<b>${p.fig.v} <small>${p.fig.u}</small></b>` : ''}${p.c ? `<span>${esc(p.c)}</span>` : ''}</span></a></li>`;

  function render(append) {
    const terms = norm(state.q).split(' ').filter(Boolean);
    list = data.filter(p => (!state.f || p.f.includes(state.f)) && (!state.p || p.p === state.p) && (!state.c || p.c === state.c) && terms.every(t => p.s.includes(t)));
    const fit = framed.matches, pages = Math.max(1, Math.ceil(list.length / FIT));
    state.page = Math.max(0, Math.min(pages - 1, state.page));
    const have = fit ? state.page * FIT : append ? grid.children.length : 0;
    const html = list.slice(have, fit ? have + FIT : state.shown).map(cardHTML).join('');
    if (append) grid.insertAdjacentHTML('beforeend', html); else grid.innerHTML = html;
    grid.classList.toggle('is-list', state.view === 'list');
    const left = Math.max(0, list.length - state.shown);
    more.hidden = fit || !left;
    $('#pager').hidden = !fit || pages < 2;
    $('#pg-pos').textContent = `صفحهٔ ${fa(state.page + 1)} از ${fa(pages)}`;
    $('#pg-prev').disabled = !state.page;
    $('#pg-next').disabled = state.page >= pages - 1;
    more.textContent = `نمایش ${fa(Math.min(PAGE, left))} پروژهٔ دیگر`;
    empty.hidden = !!list.length;
    count.textContent = list.length ? `${fa(list.length)} پروژه` : 'پروژه‌ای پیدا نشد';
    clear.hidden = !(state.q || state.f || state.p || state.c);
    fP.value = state.p; fC.value = state.c;
    chips.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.f === state.f));
    document.querySelectorAll('[data-view]').forEach(b => b.setAttribute('aria-pressed', b.dataset.view === state.view));
    if (map) map.select(state.p);
  }
  const set = o => { Object.assign(state, o, { shown: PAGE, page: 0 }); save(); render(); };

  let timer;
  const search = () => { clearTimeout(timer); set({ q: q.value.trim() }); };
  q.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(search, 140); });
  $('#filters').addEventListener('submit', e => { e.preventDefault(); search(); });
  fP.addEventListener('change', () => set({ p: fP.value }));
  fC.addEventListener('change', () => set({ c: fC.value }));
  chips.addEventListener('click', e => { const b = e.target.closest('button'); if (b) set({ f: b.dataset.f }); });
  document.querySelectorAll('[data-view]').forEach(b => b.addEventListener('click', () => { state.view = b.dataset.view; save(); render(); }));
  const reset = () => { clearTimeout(timer); q.value = ''; set({ q: '', f: '', p: '', c: '' }); q.focus({ preventScroll: true }); };
  clear.addEventListener('click', reset);
  $('#empty-clear').addEventListener('click', reset);
  more.addEventListener('click', () => {
    const at = grid.children.length;
    state.shown += PAGE; render(true);
    const el = grid.children[at];
    if (el) el.querySelector('a').focus({ preventScroll: true });
  });

  const turn = d => { state.page += d; render(); };
  $('#pg-prev').addEventListener('click', () => turn(-1));
  $('#pg-next').addEventListener('click', () => turn(1));
  framed.addEventListener('change', () => render());

  /* پنجره‌ی جزئیات */
  function show(id) {
    const p = byId[id];
    if (!p) return;
    now = p;
    const i = list.indexOf(p);
    const row = (k, v) => v ? `<div><dt>${k}</dt><dd>${v}</dd></div>` : '';
    $('#d-body').innerHTML = `<div class="d-img"><img src="${img(p.n, 1)}" style="background-image:url('${img(p.n)}')" alt="${esc(p.t)}" width="1360" height="765"></div>
      <div class="d-text"><h2 id="d-title">${esc(p.t)}</h2><dl>
      ${row('محل اجرا', esc(p.p))}${row('حوزهٔ فعالیت', p.f.map(esc).join('، '))}${row('کارفرما', esc(p.c))}${p.fig ? row(p.fig.u === 'کیلوولت' ? 'سطح ولتاژ' : 'ظرفیت', p.fig.v + ' ' + p.fig.u) : ''}</dl>
      <a class="btn" href="tel:+982192001300">گفت‌وگو دربارهٔ پروژهٔ مشابه</a></div>`;
    $('#d-prev').disabled = i <= 0;
    $('#d-next').disabled = i < 0 || i >= list.length - 1;
    $('#d-pos').textContent = i >= 0 ? `${fa(i + 1)} از ${fa(list.length)}` : '';
    if (!dlg.open) dlg.showModal();
    dlg.scrollTop = 0;
    save(p.id);
  }
  const step = d => {
    const i = list.indexOf(now) + d, p = list[i];
    if (!p) return;
    if (framed.matches && Math.floor(i / FIT) !== state.page) { state.page = Math.floor(i / FIT); render(); }
    show(p.id);
  };
  grid.addEventListener('click', e => {
    const a = e.target.closest('a[data-id]');
    if (!a || e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault(); show(a.dataset.id);
  });
  $('#d-prev').addEventListener('click', () => step(-1));
  $('#d-next').addEventListener('click', () => step(1));
  dlg.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') step(1); if (e.key === 'ArrowRight') step(-1); });
  dlg.addEventListener('click', e => { if (e.target === dlg || e.target.closest('[data-close]')) dlg.close(); });
  dlg.addEventListener('close', () => { now = null; save(); });
  const fromHash = () => { const id = location.hash.slice(1); if (byId[id]) show(id); };
  addEventListener('hashchange', fromHash);

  read(); render();
  /* اگر با فیلتر یا نشانی یک پروژه آمده‌ایم، مستقیم سراغ فهرست می‌رویم */
  if (window.Frames && (state.q || state.f || state.p || state.c || byId[location.hash.slice(1)])) Frames.go($('#list'), true);
  fromHash();

  /* نقشه بعد از نمایش فهرست ساخته می‌شود تا محتوا منتظر آن نماند */
  if (window.createMap) Kit3D.afterPaint(() => {
    map = createMap($('#map-stage'), {
      theme: 'crimson', counts, labels: innerWidth > 700 ? 4 : 2,
      onSelect(name) { if (!counts[name]) return; const on = state.p !== name; set({ p: on ? name : '' }); if (on && window.Frames) Frames.go($('#list')); }
    });
    if (map) map.select(state.p);
  });
})();
