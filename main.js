// Data Print homepage – entrance reveals, swatch fan, header menu, small shop demo
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce) document.querySelectorAll('video[autoplay]').forEach(v => { v.removeAttribute('autoplay'); v.pause(); });

  // Headings: split into words that are revealed one after another, right to left like a brush stroke
  if (!reduce) {
    document.querySelectorAll('.hero__title, .chero__title, .phero__title, .ihero__title, .h2, .final__title').forEach(h => {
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
          word.textContent = part;
          word.style.setProperty('--w', i++);
          word.style.setProperty('--tc', getComputedStyle(n.parentElement).color);
          frag.append(word);
        });
        n.replaceWith(frag);
      });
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

  // Forms that send to FormSubmit (upload dialog, upload page, contact page): validate, post as AJAX, show a thank-you
  const OK = ['pdf', 'ai', 'eps', 'psd', 'tif', 'tiff', 'jpg', 'jpeg', 'png', 'svg'];
  const MAX = 10 * 1024 * 1024;
  const PICK = 'גררו לכאן קובץ או לחצו לבחירה';
  const bindSend = box => {
    const form = box.querySelector('form');
    const done = box.querySelector('.upl__done');
    const drop = box.querySelector('.upl__drop');
    const file = box.querySelector('input[type=file]');
    const nameEl = box.querySelector('.js-upl-name');
    const err = box.querySelector('.upl__err');
    const send = box.querySelector('[type=submit]');
    const label = send.firstChild.textContent;
    const fail = msg => { err.textContent = msg; err.hidden = !msg; };
    const checkFile = () => {
      if (!file) return '';
      const f = file.files[0];
      drop.classList.remove('is-ok', 'is-bad');
      if (!f) { nameEl.textContent = PICK; return 'בחרו קובץ לשליחה.'; }
      nameEl.textContent = f.name;
      const ext = f.name.split('.').pop().toLowerCase();
      let msg = '';
      if (!OK.includes(ext)) msg = `הפורמט ‎.${ext} לא מתאים לדפוס. אפשר לשלוח PDF, AI, EPS, PSD, TIFF, JPG, PNG או SVG.`;
      else if (f.size > MAX) msg = `הקובץ שוקל ${(f.size / 1048576).toFixed(1)}MB, והמקסימום כאן הוא 10MB. קבצים גדולים שלחו בוואטסאפ או ב־WeTransfer.`;
      drop.classList.add(msg ? 'is-bad' : 'is-ok');
      return msg;
    };
    const reset = () => {
      form.reset(); form.hidden = false; done.hidden = true; fail('');
      if (drop) { drop.classList.remove('is-ok', 'is-bad'); nameEl.textContent = PICK; }
      send.disabled = false; send.classList.remove('is-busy');
      form.querySelectorAll('.is-bad').forEach(i => i.classList.remove('is-bad'));
    };
    if (file) {
      file.addEventListener('change', () => fail(checkFile()));
      ['dragenter', 'dragover'].forEach(t => drop.addEventListener(t, () => drop.classList.add('is-over')));
      ['dragleave', 'drop'].forEach(t => drop.addEventListener(t, () => drop.classList.remove('is-over')));
    }
    box.querySelectorAll('[data-again]').forEach(b => b.addEventListener('click', reset));
    form.addEventListener('submit', e => {
      e.preventDefault();
      const fileMsg = checkFile();
      let bad = null;
      form.querySelectorAll('input[required]:not([type=file]), textarea[required], input[type=email]').forEach(i => {
        const no = !i.checkValidity(); i.classList.toggle('is-bad', no); if (no && !bad) bad = i;
      });
      if (fileMsg || bad) {
        fail(fileMsg || 'מלאו שם וטלפון תקינים כדי שנוכל לחזור אליכם.');
        (fileMsg ? drop : bad).scrollIntoView({ block: 'center', behavior: 'smooth' });
        if (bad && !fileMsg) bad.focus();
        return;
      }
      const subj = form.querySelector('[name=_subject]');
      const prod = form.querySelector('.js-upl-product');
      if (subj) subj.value = `${form.dataset.subject || 'פנייה מהאתר'}: ${prod && prod.value ? prod.value + ' · ' : ''}${form.querySelector('[name=שם]').value}`;
      const page = form.querySelector('.js-upl-page'); if (page) page.value = location.href;
      fail(''); send.disabled = true; send.classList.add('is-busy');
      send.firstChild.textContent = 'שולחים…';
      const ctrl = new AbortController();
      const guard = setTimeout(() => ctrl.abort(), 90000);
      // FormSubmit's AJAX endpoint answers with JSON, so a failure is reported instead of a silent hang
      fetch(form.action.replace('formsubmit.co/', 'formsubmit.co/ajax/'), { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' }, signal: ctrl.signal })
        .then(r => r.json().catch(() => ({})).then(j => ({ ok: r.ok, j })))
        .then(({ ok, j }) => {
          if (!ok || String(j.success) === 'false') throw new Error(j.message || 'send failed');
          form.hidden = true; done.hidden = false;
        })
        .catch(() => fail('השליחה לא הצליחה כרגע. נסו שוב בעוד כמה דקות, או פנו אלינו בוואטסאפ.'))
        .finally(() => { clearTimeout(guard); send.disabled = false; send.classList.remove('is-busy'); send.firstChild.textContent = label; });
    });
    return reset;
  };
  document.querySelectorAll('[data-send]').forEach(bindSend);
  const up = document.getElementById('upload-dialog');
  if (up && up.showModal) {
    const reset = bindSend(up.querySelector('.upl__box'));
    const done = up.querySelector('.upl__done');
    const prod = up.querySelector('.js-upl-product');
    document.querySelectorAll('[data-upload]').forEach(a => a.addEventListener('click', e => {
      e.preventDefault();
      if (!done.hidden) reset();
      if (a.dataset.product) prod.value = a.dataset.product;
      up.showModal();
    }));
    up.addEventListener('click', e => { if (e.target === up || e.target.closest('[data-close]')) up.close(); });
  }

  // Generic filter chips: <div class="chips-filter" data-target=".selector"> with buttons[data-filter]
  document.querySelectorAll('.chips-filter').forEach(bar => bar.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || b.classList.contains('is-on')) return;
    bar.querySelectorAll('button').forEach(x => { x.classList.toggle('is-on', x === b); x.setAttribute('aria-pressed', x === b); });
    const f = b.dataset.filter;
    document.querySelectorAll(bar.dataset.target).forEach((c, i) => {
      const show = f === '*' || (c.dataset.tag || '').split('|').includes(f);
      c.classList.toggle('is-hidden', !show);
      c.classList.remove('is-pop');
      if (show) { c.classList.add('in'); void c.offsetWidth; c.style.animationDelay = (i % 3) * 60 + 'ms'; c.classList.add('is-pop'); }
    });
  }));

  // FAQ page: live search and topic links
  const faqSearch = document.querySelector('.faqx__search input');
  if (faqSearch) {
    const items = [...document.querySelectorAll('.faqx__group .faq__item')];
    const empty = document.querySelector('.faqx__empty');
    faqSearch.addEventListener('input', () => {
      const q = faqSearch.value.trim();
      let any = false;
      items.forEach(it => { const hit = !q || it.textContent.includes(q); it.hidden = !hit; if (hit) any = true; if (q && hit) it.open = true; });
      document.querySelectorAll('.faqx__group').forEach(g => { g.hidden = ![...g.querySelectorAll('.faq__item')].some(i => !i.hidden); });
      empty.hidden = any;
    });
  }
  const topics = document.querySelectorAll('.faqx__topics a');
  if (topics.length && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => es.forEach(en => {
      if (en.isIntersecting) topics.forEach(a => a.classList.toggle('is-on', a.getAttribute('href') === '#' + en.target.id));
    }), { rootMargin: '-30% 0px -60% 0px' });
    document.querySelectorAll('.faqx__group').forEach(g => io.observe(g));
  }

  // Article: highlight the current section in the table of contents
  const toc = document.querySelectorAll('.toc a');
  if (toc.length && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => es.forEach(en => {
      if (en.isIntersecting) toc.forEach(a => a.classList.toggle('is-on', a.getAttribute('href') === '#' + en.target.id));
    }), { rootMargin: '-20% 0px -70% 0px' });
    document.querySelectorAll('.art__body h2[id]').forEach(h => io.observe(h));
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
        if (/\b(is-still|a11y-motion)\b/.test(document.documentElement.className)) return;
        k = (k - 1 + sws.length) % sws.length;
        sws[k].classList.add('is-lift');
      };
      setTimeout(() => { if (!stopped) timer = setInterval(tick, 2200); }, 2000);
      fan.addEventListener('pointerenter', () => { stopped = true; clearInterval(timer); sws.forEach(s => s.classList.remove('is-lift')); });
    }
  }

  // Pause-all-motion button (WCAG 2.2.2): only on pages that have moving content
  const movers = document.querySelectorAll('.marquee__track, .clients__track, #fan, video[autoplay]');
  if (movers.length && !reduce) {
    const ico = on => on
      ? '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M8 5v14l11-7z" fill="currentColor"/></svg>'
      : '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M7 5h4v14H7zM13 5h4v14h-4z" fill="currentColor"/></svg>';
    const btn = document.createElement('button');
    btn.type = 'button'; btn.className = 'still';
    const paint = on => {
      btn.setAttribute('aria-pressed', on);
      btn.innerHTML = ico(on) + (on ? 'הפעלת תנועה' : 'עצירת תנועה');
    };
    paint(false);
    btn.addEventListener('click', () => {
      const on = document.documentElement.classList.toggle('is-still');
      paint(on);
      document.querySelectorAll('video[autoplay]').forEach(v => on ? v.pause() : v.play().catch(() => {}));
    });
    document.body.append(btn);
  }

  // Widget "stop motion" also stops what CSS can't: background videos (the fan checks the class itself)
  if (!reduce) {
    const vids = [...document.querySelectorAll('video[autoplay]')];
    let was = false;
    new MutationObserver(() => {
      const still = /\b(is-still|a11y-motion)\b/.test(document.documentElement.className);
      if (still !== was) { was = still; vids.forEach(v => still ? v.pause() : v.play().catch(() => {})); }
    }).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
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
  const closeMenu = () => {
    hdr.classList.remove('is-open'); burger?.setAttribute('aria-expanded', 'false');
    burger?.setAttribute('aria-label', 'פתיחת תפריט');
  };
  document.querySelectorAll('.hdr__nav a').forEach(a => a.addEventListener('click', closeMenu));
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && hdr?.classList.contains('is-open')) { closeMenu(); burger?.focus(); }
  });

  // Mega menu: opens on hover (with a short grace period) or keyboard focus, desktop only
  const megaItem = document.querySelector('.hdr__item--mega');
  if (megaItem && hdr) {
    const trigger = megaItem.querySelector('.hdr__trigger');
    const desk = matchMedia('(min-width: 1025px)');
    let timer;
    const setMega = on => {
      clearTimeout(timer);
      hdr.classList.toggle('is-mega', on);
      trigger.setAttribute('aria-expanded', on);
    };
    megaItem.addEventListener('mouseenter', () => { if (desk.matches) { clearTimeout(timer); timer = setTimeout(() => setMega(true), 60); } });
    megaItem.addEventListener('mouseleave', () => { clearTimeout(timer); timer = setTimeout(() => setMega(false), 220); });
    megaItem.addEventListener('focusin', () => desk.matches && setMega(true));
    megaItem.addEventListener('focusout', e => { if (!megaItem.contains(e.relatedTarget)) setMega(false); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && hdr.classList.contains('is-mega')) { setMega(false); trigger.focus(); } });
    megaItem.querySelectorAll('.mega a').forEach(a => a.addEventListener('click', () => setMega(false)));
  }

  // Product page: tabs (arrow keys move between them) and gallery thumbnails
  const tabs = [...document.querySelectorAll('.ptabs__bar [role="tab"]')];
  const pick = tab => tabs.forEach(t => {
    const on = t === tab;
    t.setAttribute('aria-selected', on);
    t.tabIndex = on ? 0 : -1;
    document.getElementById(t.getAttribute('aria-controls')).hidden = !on;
  });
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => pick(t));
    t.addEventListener('keydown', e => {
      const step = { ArrowLeft: 1, ArrowRight: -1 }[e.key];  // RTL: left = next
      if (!step) return;
      e.preventDefault();
      const next = tabs[(i + step + tabs.length) % tabs.length];
      pick(next); next.focus();
    });
  });
  const galImg = document.querySelector('.pgal__img');
  document.querySelectorAll('.pgal__th').forEach((th, i, all) => th.addEventListener('click', () => {
    all.forEach(x => x.classList.toggle('is-on', x === th));
    galImg.src = th.dataset.src;
    galImg.classList.remove('is-swap'); void galImg.offsetWidth; galImg.classList.add('is-swap');
    const n = document.querySelector('.pgal__count b'); if (n) n.textContent = i + 1;
  }));

  // Count-up for numbers ("98%", "4.9", "9/10")
  const ease = t => 1 - Math.pow(1 - t, 3);
  const countTo = (el, to, dec = 0, from = 0, dur = 1600) => {
    if (reduce) { el.textContent = to.toFixed(dec); return; }
    const t0 = performance.now();
    const step = now => {
      const t = Math.min(1, (now - t0) / dur);
      el.textContent = (from + (to - from) * ease(t)).toFixed(dec);
      if (t < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  const stats = document.querySelector('.stats');
  if (stats) {
    const nums = [...stats.querySelectorAll('.stat b')].map(b => {
      const tn = [...b.childNodes].find(n => n.nodeType === 3 && /\d/.test(n.textContent));
      const m = tn.textContent.match(/^(\d+(?:\.\d+)?)(.*)$/);
      const span = document.createElement('span');
      const dec = (m[1].split('.')[1] || '').length;
      span.textContent = (0).toFixed(dec);
      tn.replaceWith(span, m[2]);
      return { span, to: parseFloat(m[1]), dec };
    });
    const run = () => nums.forEach((n, i) => setTimeout(() => countTo(n.span, n.to, n.dec), i * 120));
    if (reduce || !('IntersectionObserver' in window)) run();
    else {
      const sio = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { sio.disconnect(); setTimeout(run, 300); } }, { threshold: .35 });
      sio.observe(stats);
    }
  }

  // Door-sign designer: live text, font, colour and size (with price)
  const input = document.getElementById('sign-text');
  const plateBox = document.querySelector('.plate');
  const plate = plateBox?.querySelector('b');
  const price = document.querySelector('.js-price');
  input?.addEventListener('input', () => { plate.textContent = input.value || 'משפחת כהן'; });
  document.querySelectorAll('.designer .chips').forEach(group => {
    group.addEventListener('click', e => {
      const opt = e.target.closest('button'); if (!opt || opt.classList.contains('is-on')) return;
      group.querySelectorAll('button').forEach(c => { c.classList.toggle('is-on', c === opt); c.setAttribute('aria-pressed', c === opt); });
      const key = group.dataset.group;
      plateBox.dataset[key] = opt.dataset.v;
      if (key === 'font') { plateBox.classList.remove('is-swap'); void plateBox.offsetWidth; plateBox.classList.add('is-swap'); }
      if (key === 'size' && price) countTo(price, +opt.dataset.price, 0, +price.textContent, 500);
    });
  });

  // Category pages: product filters
  document.querySelectorAll('.pfilters').forEach(bar => bar.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || b.classList.contains('is-on')) return;
    bar.querySelectorAll('button').forEach(x => { x.classList.toggle('is-on', x === b); x.setAttribute('aria-pressed', x === b); });
    const f = b.dataset.filter;
    document.querySelectorAll('.pgrid .pcard').forEach((c, i) => {
      const show = f === '*' || c.dataset.tag === f;
      c.classList.toggle('is-hidden', !show);
      c.classList.remove('is-pop');
      if (show) { c.classList.add('in'); void c.offsetWidth; c.style.animationDelay = (i % 3) * 60 + 'ms'; c.classList.add('is-pop'); }
    });
  }));

  // Category pages: "read more" in the SEO block
  document.querySelectorAll('.seo__btn').forEach(btn => btn.addEventListener('click', () => {
    const more = btn.parentElement.querySelector('.seo__more');
    const open = btn.getAttribute('aria-expanded') !== 'true';
    more.hidden = !open;
    btn.setAttribute('aria-expanded', open);
    btn.firstChild.textContent = open ? 'הצגת פחות ' : 'קראו עוד ';
  }));

  // Review markers (yellow = developer-written copy awaiting approval): hidden unless the URL has ?review
  const tbc = document.querySelectorAll('.tbc').length;
  if (tbc && /[?&]review\b/.test(location.search)) {
    document.documentElement.classList.add('show-tbc');
    const key = document.createElement('div');
    key.className = 'tbc-key';
    key.innerHTML = `<span>מסומן בצהוב: תוכן שהוספתי, לאישור (${tbc})</span>`;
    document.body.append(key);
  }

  // Works filters (visual state only)
  document.querySelectorAll('.filters button').forEach(b => b.addEventListener('click', () => {
    const on = !b.classList.contains('is-on');
    b.parentElement.querySelectorAll('button').forEach(x => x.classList.remove('is-on'));
    b.classList.toggle('is-on', on);
  }));

  // File-prep: spine width calculator (soft perfect binding) – formula from Data Print's print-file guide
  document.querySelectorAll('[data-spine]').forEach(box => {
    const f = box.querySelector('form'), num = n => +String(n).replace(',', '.') || 0;
    const fmt = n => (Math.round(n * 10) / 10).toLocaleString('he-IL', { maximumFractionDigits: 1 });
    const calc = () => {
      const pages = num(f.pages.value), um = num(f.paper.value), w = num(f.w.value), h = num(f.h.value);
      const spine = pages / 2 * um / 1000 + 0.5;
      box.querySelector('[data-out="spine"]').textContent = pages ? `${fmt(spine)} מ"מ` : '–';
      box.querySelector('[data-out="cover"]').textContent = pages && w && h ? `${fmt(2 * w + spine + 6)} × ${fmt(h + 6)} מ"מ` : '–';
    };
    f.addEventListener('input', calc); calc();
  });
})();
