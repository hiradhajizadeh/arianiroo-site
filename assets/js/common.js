/* توابع و رفتارهای مشترک هر دو صفحه */
(function () {
  'use strict';
  const fa = n => String(n).replace(/\d/g, d => '۰۱۲۳۴۵۶۷۸۹'[d]);
  const en = s => String(s).replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d));
  /* یکسان‌سازی متن فارسی برای جست‌وجو (ي/ی، ك/ک، نیم‌فاصله، اعداد) */
  const norm = s => en(s).replace(/[\u064B-\u065F\u0670]/g, '').replace(/ي/g, 'ی').replace(/ك/g, 'ک').replace(/ۀ/g, 'ه').replace(/[أإآ]/g, 'ا')
    .replace(/[\u200c\u200f\s\-–ـ]+/g, ' ').toLowerCase().trim();
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const counts = window.PROJECTS ? PROJECTS.reduce((o, p) => (o[p.p] = (o[p.p] || 0) + 1, o), {}) : {};
  const NOT_PROVINCE = ['سراسری', 'برون مرزی'];
  /* ظرفیت یا سطح ولتاژ را از عنوان پروژه بیرون می‌کشد */
  const figure = t => {
    const all = [...t.matchAll(/([\d۰-۹]+(?:\/[\d۰-۹]+)?)\s*(مگاوات|مگاوار|کیلوولت)/g)];
    if (!all.length) return null;
    const val = m => parseFloat(en(m[1]).replace('/', '.'));
    const mw = all.filter(m => m[2] === 'مگاوات').sort((a, b) => val(b) - val(a))[0];
    const m = mw || all[0];
    return { v: fa(m[1]), u: m[2] };
  };
  /* عکس هر پروژه: شماره‌ی ردیف آن در data/projects.js (001.webp و ...) */
  const img = (n, big) => `assets/img/${big ? 'l' : 's'}/${String(n).padStart(3, '0')}.webp`;
  /* اعداد لاتین عنوان‌ها فارسی می‌شوند، به‌جز کدهایی مثل RM3 */
  if (window.PROJECTS) for (const p of PROJECTS) p.t = p.t.replace(/[A-Za-z]*\d+/g, m => /^\d/.test(m) ? fa(m) : m);
  window.App = { fa, norm, esc, counts, NOT_PROVINCE, figure, img };

  /* سربرگ */
  const head = document.querySelector('.head');
  const onScroll = () => head.classList.toggle('is-solid', scrollY > 40);
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* منوی موبایل */
  const btn = document.getElementById('menu-btn'), menu = document.getElementById('menu');
  btn.addEventListener('click', () => menu.showModal());
  menu.addEventListener('click', e => { if (e.target === menu || e.target.closest('a,[data-close]')) menu.close(); });
  matchMedia('(min-width: 1000px)').addEventListener('change', e => { if (e.matches && menu.open) menu.close(); });

  /* اگر عکسی بارگذاری نشد، قاب شکسته دیده نشود */
  document.addEventListener('error', e => { if (e.target.tagName === 'IMG') e.target.classList.add('is-broken'); }, true);
})();
