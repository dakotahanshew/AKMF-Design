(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const ease = (t) => 1 - Math.pow(1 - t, 3); // easeOutCubic
  const root = document.documentElement;
  const nav = document.getElementById('nav');

  const hero = document.querySelector('[data-pin="hero"]');
  const statement = document.querySelector('[data-pin="statement"]');
  const rail = document.querySelector('[data-pin="rail"]');
  const track = rail.querySelector('.track');
  const parallax = [...document.querySelectorAll('[data-speed]')];

  // progress of a pinned section: 0 when its top hits the viewport top, 1 when its bottom hits the viewport bottom
  const pinProgress = (el) => {
    const r = el.getBoundingClientRect();
    const total = r.height - innerHeight;
    return total > 0 ? clamp(-r.top / total) : 0;
  };

  // split statement into words
  const reveal = statement.querySelector('.reveal-text');
  reveal.innerHTML = reveal.textContent.trim().split(/\s+/).map((w) => `<span class="w">${w}</span> `).join('');
  const words = [...reveal.querySelectorAll('.w')];

  // horizontal rail: section height = viewport + horizontal overflow
  let railDistance = 0;
  const sizeRail = () => {
    railDistance = Math.max(0, track.scrollWidth - innerWidth);
    rail.style.height = reduce ? '' : `${innerHeight + railDistance}px`;
  };

  // fade-up on enter, staggered within each group
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      const sibs = [...e.target.parentElement.querySelectorAll(':scope > .fade-up')];
      e.target.style.transitionDelay = `${Math.max(0, sibs.indexOf(e.target)) * 90}ms`;
      e.target.classList.add('in');
      io.unobserve(e.target);
    });
  }, { threshold: 0.15, rootMargin: '0px 0px -8% 0px' });
  document.querySelectorAll('.fade-up').forEach((el) => io.observe(el));

  // count-up stats
  const counter = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      const el = e.target, end = +el.dataset.count, t0 = performance.now();
      const step = (t) => {
        const k = clamp((t - t0) / 1200);
        el.textContent = Math.round(ease(k) * end);
        if (k < 1) requestAnimationFrame(step);
      };
      if (!reduce) requestAnimationFrame(step);
      counter.unobserve(el);
    });
  }, { threshold: 0.6 });
  document.querySelectorAll('[data-count]').forEach((el) => counter.observe(el));

  let ticking = false;
  const frame = () => {
    ticking = false;
    const y = scrollY;
    const max = document.body.scrollHeight - innerHeight;
    root.style.setProperty('--sp', max > 0 ? (y / max).toFixed(4) : 0);
    nav.classList.toggle('scrolled', y > 30);
    if (reduce) return;

    // hero: expand the photo window, fade the headline
    const hp = pinProgress(hero);
    hero.style.setProperty('--p', hp.toFixed(4));
    hero.style.setProperty('--e', ease(clamp(hp / 0.7)).toFixed(4));

    // statement: light up words in sequence
    const sp = clamp(pinProgress(statement) * 1.15);
    const lit = Math.round(sp * words.length);
    words.forEach((w, i) => w.classList.toggle('on', i < lit));

    // rail: vertical scroll drives horizontal movement
    track.style.setProperty('--tx', `${(-pinProgress(rail) * railDistance).toFixed(1)}px`);

    // gentle parallax
    parallax.forEach((el) => {
      const r = el.getBoundingClientRect();
      if (r.bottom < -200 || r.top > innerHeight + 200) return;
      const offset = (r.top + r.height / 2 - innerHeight / 2) * +el.dataset.speed;
      el.style.translate = `0 ${offset.toFixed(1)}px`;
    });
  };
  const request = () => { if (!ticking) { ticking = true; requestAnimationFrame(frame); } };

  addEventListener('scroll', request, { passive: true });
  addEventListener('resize', () => { sizeRail(); request(); });
  addEventListener('load', () => { sizeRail(); request(); });
  sizeRail();
  frame();

  // hide the concept tag while the contact form is on screen
  const tag = document.querySelector('.concept');
  new IntersectionObserver(([e]) => tag.classList.toggle('hide', e.isIntersecting), { threshold: 0.2 })
    .observe(document.getElementById('contact'));

  // contact form: opens the visitor's mail app with the message filled in
  document.getElementById('contact-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const f = e.target;
    if (!f.reportValidity()) return;
    const body = `${f.message.value}\n\n— ${f.name.value} (${f.email.value})`;
    location.href = `mailto:alaskamediafirm@gmail.com?subject=${encodeURIComponent('Project inquiry from ' + f.name.value)}&body=${encodeURIComponent(body)}`;
  });
})();
