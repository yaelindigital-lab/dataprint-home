// Data Print homepage – entrance reveals, swatch fan, header menu, small shop demo
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Headings: split into letters so they "print" one by one when revealed
  if (!reduce) {
    document.querySelectorAll('.hero__title, .chero__title, .phero__title, .h2, .final__title').forEach(h => {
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
      h.style.setProperty('--step', Math.min(45, 1100 / Math.max(i, 1)) + 'ms');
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

  // File upload: validate format/size on the client, post to FormSubmit through a hidden iframe, show a thank-you
  const up = document.getElementById('upload-dialog');
  if (up && up.showModal) {
    const form = up.querySelector('.upl__form');
    const done = up.querySelector('.upl__done');
    const drop = up.querySelector('.upl__drop');
    const file = up.querySelector('#upl-file');
    const nameEl = up.querySelector('.js-upl-name');
    const err = up.querySelector('.upl__err');
    const send = up.querySelector('.upl__send');
    const OK = ['pdf', 'ai', 'eps', 'psd', 'tif', 'tiff', 'jpg', 'jpeg', 'png', 'svg'];
    const MAX = 10 * 1024 * 1024;
    const pick = 'גררו לכאן קובץ או לחצו לבחירה';
    const fail = msg => { err.textContent = msg; err.hidden = !msg; };
    const checkFile = () => {
      const f = file.files[0];
      drop.classList.remove('is-ok', 'is-bad');
      if (!f) { nameEl.textContent = pick; return 'בחרו קובץ לשליחה.'; }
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
      drop.classList.remove('is-ok', 'is-bad'); nameEl.textContent = pick;
      send.disabled = false; send.classList.remove('is-busy');
      form.querySelectorAll('.is-bad').forEach(i => i.classList.remove('is-bad'));
    };
    document.querySelectorAll('[data-upload]').forEach(a => a.addEventListener('click', e => {
      e.preventDefault();
      if (!done.hidden) reset();
      form.querySelector('.js-upl-product').value = a.dataset.product || form.querySelector('.js-upl-product').value;
      form.querySelector('.js-upl-page').value = location.href;
      up.showModal();
    }));
    up.addEventListener('click', e => { if (e.target === up || e.target.closest('[data-close]')) up.close(); });
    file.addEventListener('change', () => fail(checkFile()));
    ['dragenter', 'dragover'].forEach(t => drop.addEventListener(t, () => drop.classList.add('is-over')));
    ['dragleave', 'drop'].forEach(t => drop.addEventListener(t, () => drop.classList.remove('is-over')));
    form.addEventListener('submit', e => {
      const fileMsg = checkFile();
      let bad = null;
      form.querySelectorAll('input[required]:not([type=file])').forEach(i => {
        const no = !i.checkValidity(); i.classList.toggle('is-bad', no); if (no && !bad) bad = i;
      });
      const mail = form.querySelector('[type=email]');
      if (!mail.checkValidity()) { mail.classList.add('is-bad'); bad = bad || mail; }
      if (fileMsg || bad) {
        e.preventDefault();
        fail(fileMsg || 'מלאו שם וטלפון תקינים כדי שנוכל לחזור אליכם.');
        (fileMsg ? drop : bad).scrollIntoView({ block: 'center', behavior: 'smooth' });
        if (bad && !fileMsg) bad.focus();
        return;
      }
      form.querySelector('[name=_subject]').value = `קובץ חדש לדפוס: ${form.querySelector('.js-upl-product').value || 'ללא מוצר'} · ${form.querySelector('[name=שם]').value}`;
      e.preventDefault();
      fail(''); send.disabled = true; send.classList.add('is-busy');
      send.firstChild.textContent = 'שולחים…';
      const stop = () => { send.disabled = false; send.classList.remove('is-busy'); send.firstChild.textContent = 'שליחת הקובץ'; };
      const ctrl = new AbortController();
      const guard = setTimeout(() => ctrl.abort(), 90000);
      // FormSubmit's AJAX endpoint answers with JSON, so a failure is reported instead of a silent hang
      fetch(form.action.replace('formsubmit.co/', 'formsubmit.co/ajax/'), { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' }, signal: ctrl.signal })
        .then(r => r.json().catch(() => ({})).then(j => ({ ok: r.ok, j })))
        .then(({ ok, j }) => {
          if (!ok || String(j.success) === 'false') throw new Error(j.message || 'send failed');
          form.hidden = true; done.hidden = false;
        })
        .catch(() => fail('השליחה לא הצליחה כרגע. נסו שוב בעוד כמה דקות, או שלחו את הקובץ בוואטסאפ.'))
        .finally(() => { clearTimeout(guard); stop(); });
    });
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
})();
