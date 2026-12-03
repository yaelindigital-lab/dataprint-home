// Data Print homepage – entrance reveals, swatch fan, header menu, small shop demo
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Reveal elements as they enter the viewport
  const items = document.querySelectorAll('[data-r]');
  if (reduce || !('IntersectionObserver' in window)) {
    items.forEach(el => el.classList.add('in'));
  } else {
    const io = new IntersectionObserver(entries => {
      entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
    items.forEach(el => io.observe(el));
  }

  // Swatch fan: open on load, then lift one swatch at a time until the visitor interacts
  const fan = document.getElementById('fan');
  if (fan) {
    const sws = [...fan.querySelectorAll('.sw')];
    requestAnimationFrame(() => setTimeout(() => fan.classList.add('is-open'), reduce ? 0 : 350));
    if (!reduce) {
      let k = sws.length, timer = null, stopped = false;
      const tick = () => {
        sws.forEach(s => s.classList.remove('is-lift'));
        k = (k - 1 + sws.length) % sws.length;
        sws[k].classList.add('is-lift');
      };
      setTimeout(() => { if (!stopped) timer = setInterval(tick, 2200); }, 2000);
      fan.addEventListener('pointerenter', () => { stopped = true; clearInterval(timer); sws.forEach(s => s.classList.remove('is-lift')); });
    }
  }

  // Mobile / tablet menu
  const hdr = document.querySelector('.hdr');
  const burger = document.querySelector('.hdr__burger');
  burger?.addEventListener('click', () => {
    const open = hdr.classList.toggle('is-open');
    burger.setAttribute('aria-expanded', open);
    burger.setAttribute('aria-label', open ? 'סגירת תפריט' : 'פתיחת תפריט');
  });
  document.querySelectorAll('.hdr__nav a').forEach(a => a.addEventListener('click', () => {
    hdr.classList.remove('is-open'); burger?.setAttribute('aria-expanded', 'false');
  }));

  // Door-sign demo: live text + chip toggles
  const input = document.getElementById('sign-text');
  const plate = document.querySelector('.plate b');
  input?.addEventListener('input', () => { plate.textContent = input.value || 'משפחת כהן'; });
  const fonts = { 'בולד': '"Discovery", sans-serif', 'כתב יד': '"Yael", cursive', 'צר': '"Heebo", sans-serif', 'עדין': '"Playpen Sans Hebrew", cursive' };
  document.querySelectorAll('.chips').forEach(group => {
    group.addEventListener('click', e => {
      const chip = e.target.closest('.chip'); if (!chip) return;
      group.querySelectorAll('.chip').forEach(c => c.classList.toggle('is-on', c === chip));
      if (group.dataset.group === 'font') plate.style.fontFamily = fonts[chip.textContent.trim()];
    });
  });

  // Works filters (visual state only)
  document.querySelectorAll('.filters button').forEach(b => b.addEventListener('click', () => {
    const on = !b.classList.contains('is-on');
    b.parentElement.querySelectorAll('button').forEach(x => x.classList.remove('is-on'));
    b.classList.toggle('is-on', on);
  }));
})();
