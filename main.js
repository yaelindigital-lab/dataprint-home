// Data Print homepage – entrance reveals, swatch fan, header menu, small shop demo
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Headings: split into letters so they "print" one by one when revealed
  if (!reduce) {
    document.querySelectorAll('.hero__title, .h2, .final__title, .works__cta p, .cat__title, .step h3, .post h3').forEach(h => {
      const walker = document.createTreeWalker(h, NodeFilter.SHOW_TEXT);
      const nodes = [];
      while (walker.nextNode()) nodes.push(walker.currentNode);
      let i = 0;
      nodes.forEach(n => {
        const frag = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach(part => {
          if (!part) return;
          if (/^\s+$/.test(part)) { frag.append(part); return; }
          const word = document.createElement('span');
          word.className = 'tw-w';
          for (const ch of part) {
            const c = document.createElement('span');
            c.className = 'tw-c';
            c.textContent = ch;
            c.style.setProperty('--c', i++);
            word.append(c);
          }
          frag.append(word);
        });
        n.replaceWith(frag);
      });
      h.style.setProperty('--step', Math.min(70, 1600 / Math.max(i, 1)) + 'ms');
      h.classList.add('tw');
    });
  }

  // Reveal elements as they enter the viewport (after the fonts are in, so the letters print in the real typeface)
  const items = document.querySelectorAll('[data-r]');
  if (reduce || !('IntersectionObserver' in window)) {
    items.forEach(el => el.classList.add('in'));
  } else {
    const io = new IntersectionObserver(entries => {
      entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
    const start = () => items.forEach(el => io.observe(el));
    Promise.race([document.fonts ? document.fonts.ready : Promise.resolve(), new Promise(r => setTimeout(r, 1500))]).then(start);
  }

  // Contact buttons open a WhatsApp / email chooser
  const dlg = document.getElementById('contact-dialog');
  if (dlg && dlg.showModal) {
    document.querySelectorAll('[data-contact]').forEach(a => a.addEventListener('click', e => {
      e.preventDefault();
      dlg.showModal();
    }));
    dlg.addEventListener('click', e => {
      if (e.target === dlg || e.target.closest('[data-close]')) dlg.close();
    });
    dlg.querySelectorAll('.contact__opt').forEach(a => a.addEventListener('click', () => dlg.close()));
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

  // Video button: play the YouTube video in a lightbox
  const vdlg = document.getElementById('video-dialog');
  const vbox = vdlg?.querySelector('.video-dlg__frame');
  if (vdlg && vdlg.showModal) {
    document.querySelectorAll('[data-video]').forEach(a => a.addEventListener('click', e => {
      e.preventDefault();
      const id = encodeURIComponent(a.dataset.video);
      vbox.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&playsinline=1" title="העשייה שלנו" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>`;
      vdlg.showModal();
    }));
    vdlg.addEventListener('click', e => { if (e.target === vdlg || e.target.closest('[data-close]')) vdlg.close(); });
    vdlg.addEventListener('close', () => { vbox.innerHTML = ''; });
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
