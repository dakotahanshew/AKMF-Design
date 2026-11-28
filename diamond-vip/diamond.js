(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const ease = (t) => 1 - Math.pow(1 - t, 3);
  const root = document.documentElement;
  const nav = document.getElementById('nav');
  const hero = document.querySelector('[data-pin="dhero"]');
  const photo = document.querySelector('[data-pin="photo"]');

  const pinProgress = (el) => {
    const r = el.getBoundingClientRect();
    const total = r.height - innerHeight;
    return total > 0 ? clamp(-r.top / total) : 0;
  };

  // reveal on enter, staggered
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      const sibs = [...e.target.parentElement.querySelectorAll(':scope > .fade-up')];
      e.target.style.transitionDelay = `${Math.max(0, sibs.indexOf(e.target)) * 110}ms`;
      e.target.classList.add('in');
      io.unobserve(e.target);
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
  document.querySelectorAll('.fade-up').forEach((el) => io.observe(el));

  // prices count up when the cards arrive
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
  document.querySelectorAll('[data-price]').forEach((el) => counter.observe(el));

  // spotlight + tilt on desktop
  if (fine && !reduce) {
    document.querySelectorAll('.tier').forEach((card) => {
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

  // mobile carousel dots
  const tiers = document.getElementById('tiers');
  const dots = [...document.querySelectorAll('.dots span')];
  const setDot = () => {
    const cards = [...tiers.children];
    const mid = tiers.scrollLeft + tiers.clientWidth / 2;
    let best = 0, bestD = Infinity;
    cards.forEach((c, i) => { const d = Math.abs(c.offsetLeft + c.offsetWidth / 2 - mid); if (d < bestD) { bestD = d; best = i; } });
    dots.forEach((d, i) => d.classList.toggle('on', i === best));
  };
  tiers.addEventListener('scroll', setDot, { passive: true });
  setDot();

  // "Book X" buttons preselect the package
  const form = document.getElementById('book-form');
  document.querySelectorAll('[data-pick]').forEach((a) => a.addEventListener('click', () => {
    const want = a.dataset.pick;
    [...form.pkg.options].forEach((o) => { if (o.text.startsWith(want)) o.selected = true; });
    const box = document.querySelector('#book .contact');
    box.classList.remove('flash'); void box.offsetWidth; box.classList.add('flash');
  }));

  let ticking = false;
  const frame = () => {
    ticking = false;
    const max = document.body.scrollHeight - innerHeight;
    root.style.setProperty('--sp', max > 0 ? (scrollY / max).toFixed(4) : 0);
    nav.classList.toggle('scrolled', scrollY > 30);
    if (reduce) return;
    hero.style.setProperty('--p', pinProgress(hero).toFixed(4));
    const pp = pinProgress(photo);
    photo.style.setProperty('--p', pp.toFixed(4));
    photo.style.setProperty('--e', ease(clamp(pp / 0.7)).toFixed(4));
  };
  const request = () => { if (!ticking) { ticking = true; requestAnimationFrame(frame); } };
  addEventListener('scroll', request, { passive: true });
  addEventListener('resize', request);
  frame();

  // hide the concept tag at the booking form
  const tag = document.querySelector('.concept');
  new IntersectionObserver(([e]) => tag.classList.toggle('hide', e.isIntersecting), { threshold: 0.2 })
    .observe(document.getElementById('book'));

  // booking: opens the visitor's mail app with everything filled in
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!form.reportValidity()) return;
    const lines = [`Package: ${form.pkg.value}`, form.date.value ? `Event date: ${form.date.value}` : '', '', form.message.value, '', `— ${form.name.value} (${form.email.value})`].filter((l, i) => l !== '' || i > 1);
    location.href = `mailto:dvips175@gmail.com?subject=${encodeURIComponent(`Booking request: ${form.pkg.value.split(' —')[0]} package`)}&body=${encodeURIComponent(lines.join('\n'))}`;
  });
})();
