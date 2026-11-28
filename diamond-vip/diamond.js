(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const ease = (t) => 1 - Math.pow(1 - t, 3);
  const $ = (s) => document.querySelector(s);
  const $$ = (s) => [...document.querySelectorAll(s)];
  const root = document.documentElement;
  const nav = $('#nav');
  const hero = $('[data-pin="dhero"]');
  const photo = $('[data-pin="photo"]');
  const parallax = $$('[data-speed]');

  const pinProgress = (el) => {
    const r = el.getBoundingClientRect();
    const total = r.height - innerHeight;
    return total > 0 ? clamp(-r.top / total) : 0;
  };

  // mobile menu
  const menuBtn = $('.menu-btn'), menu = $('#menu');
  if (menuBtn && menu) {
    const set = (open) => {
      menuBtn.setAttribute('aria-expanded', String(open));
      menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
      menu.classList.toggle('open', open);
    };
    menuBtn.addEventListener('click', () => set(menuBtn.getAttribute('aria-expanded') !== 'true'));
    menu.addEventListener('click', (e) => { if (e.target.closest('a')) set(false); });
    addEventListener('keydown', (e) => { if (e.key === 'Escape') set(false); });
  }

  // reveal on enter, staggered within each group
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      const sibs = [...e.target.parentElement.querySelectorAll(':scope > .fade-up')];
      e.target.style.transitionDelay = `${Math.min(6, Math.max(0, sibs.indexOf(e.target))) * 90}ms`;
      e.target.classList.add('in');
      io.unobserve(e.target);
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
  $$('.fade-up').forEach((el) => io.observe(el));

  // prices count up
  const counter = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      const el = e.target, end = +el.dataset.price, t0 = performance.now();
      const fmt = (n) => n.toLocaleString('en-US');
      const step = (t) => {
        const k = clamp((t - t0) / 1400);
        el.textContent = fmt(Math.round(ease(k) * end / 10) * 10);
        if (k < 1) requestAnimationFrame(step); else el.textContent = fmt(end);
      };
      if (!reduce) requestAnimationFrame(step);
      counter.unobserve(el);
    });
  }, { threshold: 0.6 });
  $$('[data-price]').forEach((el) => counter.observe(el));

  // spotlight + tilt on desktop
  if (fine && !reduce) {
    $$('.tier').forEach((card) => {
      card.addEventListener('pointermove', (e) => {
        const r = card.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        card.style.setProperty('--mx', `${x * 100}%`);
        card.style.setProperty('--my', `${y * 100}%`);
        card.style.setProperty('--ry', `${(x - 0.5) * 8}deg`);
        card.style.setProperty('--rx', `${(0.5 - y) * 8}deg`);
      });
      card.addEventListener('pointerleave', () => { card.style.setProperty('--rx', '0deg'); card.style.setProperty('--ry', '0deg'); });
    });
  }

  // mobile carousel dots (pricing)
  const tiers = $('#tiers');
  const dots = $$('.dots span');
  if (tiers && dots.length) {
    const setDot = () => {
      const mid = tiers.scrollLeft + tiers.clientWidth / 2;
      let best = 0, bestD = Infinity;
      [...tiers.children].forEach((c, i) => { const d = Math.abs(c.offsetLeft + c.offsetWidth / 2 - mid); if (d < bestD) { bestD = d; best = i; } });
      dots.forEach((d, i) => d.classList.toggle('on', i === best));
    };
    tiers.addEventListener('scroll', setDot, { passive: true });
    setDot();
  }

  // booking form
  const form = $('#book-form');
  if (form) {
    const pick = (want) => {
      [...form.pkg.options].forEach((o) => { if (o.text.toLowerCase().startsWith(want.toLowerCase())) o.selected = true; });
    };
    $$('[data-pick]').forEach((a) => a.addEventListener('click', () => {
      pick(a.dataset.pick);
      const box = $('#book .contact');
      box.classList.remove('flash'); void box.offsetWidth; box.classList.add('flash');
    }));
    const want = new URLSearchParams(location.search).get('package');
    if (want) pick(want);
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!form.reportValidity()) return;
      const pkg = form.pkg.value;
      const lines = [`Package: ${pkg}`];
      if (form.date.value) lines.push(`Event date: ${form.date.value}`);
      if (form.message.value) lines.push('', form.message.value);
      lines.push('', `— ${form.name.value} (${form.email.value})`);
      location.href = `mailto:dvips175@gmail.com?subject=${encodeURIComponent(`Booking request: ${pkg.split(' —')[0]}`)}&body=${encodeURIComponent(lines.join('\n'))}`;
    });
    const tag = $('.concept');
    if (tag) new IntersectionObserver(([e]) => tag.classList.toggle('hide', e.isIntersecting), { threshold: 0.2 }).observe($('#book'));
  }

  let ticking = false;
  const frame = () => {
    ticking = false;
    const max = document.body.scrollHeight - innerHeight;
    root.style.setProperty('--sp', max > 0 ? (scrollY / max).toFixed(4) : 0);
    nav.classList.toggle('scrolled', scrollY > 30);
    if (reduce) return;
    if (hero) hero.style.setProperty('--p', pinProgress(hero).toFixed(4));
    if (photo) {
      const pp = pinProgress(photo);
      photo.style.setProperty('--p', pp.toFixed(4));
      photo.style.setProperty('--e', ease(clamp(pp / 0.7)).toFixed(4));
    }
    parallax.forEach((el) => {
      const r = el.getBoundingClientRect();
      if (r.bottom < -200 || r.top > innerHeight + 200) return;
      el.style.translate = `0 ${((r.top + r.height / 2 - innerHeight / 2) * +el.dataset.speed).toFixed(1)}px`;
    });
  };
  const request = () => { if (!ticking) { ticking = true; requestAnimationFrame(frame); } };
  addEventListener('scroll', request, { passive: true });
  addEventListener('resize', request);
  frame();
})();
