// Door-sign shop: designer page, cart (localStorage), checkout and thank-you.
// Payment is not connected yet: checkout emails the order (FormSubmit) and goes to the thank-you page.
(() => {
  const KEY = 'dp-cart';
  const FONTS = { bold: 'בולד', hand: 'כתב יד', classic: 'קלאסי', narrow: 'צר', round: 'עגול', light: 'עדין' };
  const COLORS = { white: 'לבן', black: 'שחור', wood: 'עץ', mint: 'מנטה', magenta: "מג'נטה", silver: 'כסוף' };
  const SIZES = { s: ['20×10', 149], m: ['30×12', 189], l: ['40×15', 229] };
  // the cart is stored in the browser and can be edited there, so every item is checked and priced from SIZES again
  const clean = it => it && typeof it === 'object' && FONTS[it.font] && COLORS[it.color] && SIZES[it.size] && typeof it.text === 'string'
    ? { ...it, text: it.text.slice(0, 60), sub: typeof it.sub === 'string' ? it.sub.slice(0, 60) : '', qty: Math.min(99, Math.max(1, Math.floor(+it.qty) || 1)), price: SIZES[it.size][1] }
    : null;
  const load = () => { try { const c = JSON.parse(localStorage.getItem(KEY)); return Array.isArray(c) ? c.map(clean).filter(Boolean) : []; } catch { return []; } };
  const save = c => { localStorage.setItem(KEY, JSON.stringify(c)); badge(); };
  const esc = s => String(s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  const money = n => n.toLocaleString('he-IL');
  const desc = it => `פונט: ${FONTS[it.font]} · גודל: ${SIZES[it.size][0]} ס"מ · צבע: ${COLORS[it.color]} · "${it.text}${it.sub ? ' / ' + it.sub : ''}"`;
  const mini = it => `<span class="door door--mini" aria-hidden="true"><i class="door__frame"></i><img class="door__knob" src="assets/0e0a4.svg" alt=""><span class="plate" data-font="${it.font}" data-color="${it.color}"><b>${esc(it.text)}</b></span></span>`;

  // header cart badge
  function badge() {
    const n = load().reduce((s, it) => s + it.qty, 0);
    document.querySelectorAll('.hdr__cart').forEach(a => { a.href = 'cart.html'; a.dataset.count = n || ''; a.setAttribute('aria-label', n ? `סל קניות, ${n} פריטים` : 'סל קניות'); });
  }
  badge();

  // read a designer's current choices (homepage mini designer or the shop page)
  function read(root) {
    const plate = root.querySelector('.plate');
    const text = (root.querySelector('[name="text"], #sign-text')?.value || '').trim() || 'משפחת כהן';
    const subIn = root.querySelector('[name="sub"]');
    const sub = subIn ? subIn.value.trim() : '';
    const { font = 'bold', color = 'white', size = 's' } = plate.dataset;
    return { text, sub, font: FONTS[font] ? font : 'bold', color: COLORS[color] ? color : 'white', size: SIZES[size] ? size : 's', price: SIZES[size] ? SIZES[size][1] : 149 };
  }

  // shop page designer
  const des = document.querySelector('.sdes');
  if (des) {
    const plate = des.querySelector('.plate');
    const b = plate.querySelector('b'), s = plate.querySelector('span');
    const text = des.querySelector('[name="text"]'), sub = des.querySelector('[name="sub"]');
    const price = des.querySelector('.js-price');
    const sync = () => { const demo = !text.value.trim() && !sub.value.trim(); b.textContent = text.value.trim() || 'משפחת כהן'; s.textContent = sub.value.trim() || (demo ? 'ברוכים הבאים' : ''); s.hidden = !s.textContent; };
    const pick = (group, v) => {
      const opt = group.querySelector(`[data-v="${v}"]`); if (!opt) return;
      group.querySelectorAll('button').forEach(x => { x.classList.toggle('is-on', x === opt); x.setAttribute('aria-pressed', x === opt); });
      plate.dataset[group.dataset.group] = v;
      if (group.dataset.group === 'size') price.textContent = opt.dataset.price;
      if (group.dataset.group === 'font') { plate.classList.remove('is-swap'); void plate.offsetWidth; plate.classList.add('is-swap'); }
    };
    des.querySelectorAll('[data-group]').forEach(g => g.addEventListener('click', e => { const o = e.target.closest('button'); if (o) pick(g, o.dataset.v); }));
    text.addEventListener('input', sync); sub.addEventListener('input', sync);
    // editing an item from the cart
    const edit = new URLSearchParams(location.search).get('edit');
    const item = edit && load().find(it => it.id === edit);
    if (item) {
      text.value = item.text; sub.value = item.sub;
      ['font', 'size', 'color'].forEach(k => pick(des.querySelector(`[data-group="${k}"]`), item[k]));
      des.querySelector('.js-add-lbl').textContent = 'עדכון בסל';
    } else { sub.value = ''; }
    sync();
  }

  // add to cart (shop page and homepage mini designer)
  document.addEventListener('click', e => {
    const btn = e.target.closest('[data-add]'); if (!btn) return;
    const root = btn.closest('[data-designer]'); if (!root) return;
    const cart = load(), it = read(root);
    const edit = new URLSearchParams(location.search).get('edit');
    const old = edit && cart.find(x => x.id === edit);
    if (old) Object.assign(old, it); else cart.push({ id: Date.now().toString(36), qty: 1, ...it });
    save(cart);
    location.href = 'cart.html';
  });

  // cart page
  const cartEl = document.querySelector('[data-cart]');
  if (cartEl) {
    const list = cartEl.querySelector('.js-cart-list');
    const render = () => {
      const cart = load();
      const sum = cart.reduce((s, it) => s + it.price * it.qty, 0);
      list.innerHTML = cart.map(it => `<li class="citem" data-id="${it.id}">
          ${mini(it)}
          <div class="citem__txt"><b>שלט לדלת</b><span>${esc(desc(it))}</span>
            <span class="citem__act"><a href="shop.html?edit=${it.id}">עריכה</a><button type="button" data-rm>הסרה</button></span></div>
          <div class="qty"><button type="button" data-q="1" aria-label="הוספת יחידה">+</button><output>${it.qty}</output><button type="button" data-q="-1" aria-label="הורדת יחידה">−</button></div>
          <b class="citem__price" dir="ltr">${money(it.price * it.qty)} ₪</b></li>`).join('');
      cartEl.querySelector('.cart__empty').hidden = cart.length > 0;
      cartEl.querySelector('.cart__more').hidden = !cart.length;
      cartEl.querySelectorAll('.js-sub, .js-total').forEach(x => { x.textContent = money(sum); });
      cartEl.querySelector('.js-go').classList.toggle('is-off', !cart.length);
    };
    list.addEventListener('click', e => {
      const li = e.target.closest('.citem'); if (!li) return;
      let cart = load(); const it = cart.find(x => x.id === li.dataset.id); if (!it) return;
      if (e.target.closest('[data-rm]')) cart = cart.filter(x => x !== it);
      const q = e.target.closest('[data-q]');
      if (q) { it.qty += +q.dataset.q; if (it.qty < 1) cart = cart.filter(x => x !== it); }
      save(cart); render();
    });
    render();
  }

  // checkout page
  const co = document.querySelector('[data-checkout]');
  if (co) {
    const cart = load();
    if (!cart.length) { location.replace('cart.html'); return; }
    const sum = cart.reduce((s, it) => s + it.price * it.qty, 0);
    co.querySelector('.js-co-items').innerHTML = cart.map(it => `<li>${mini(it)}<span><b>שלט לדלת${it.qty > 1 ? ' ×' + it.qty : ''}</b><small>${esc(it.text)} · ${SIZES[it.size][0]} · ${COLORS[it.color]}</small></span><em dir="ltr">${money(it.price * it.qty)} ₪</em></li>`).join('');
    co.querySelectorAll('.js-sub, .js-total').forEach(x => { x.textContent = money(sum); });
    const addr = co.querySelector('.js-addr');
    co.querySelectorAll('.ship input').forEach(r => r.addEventListener('change', () => {
      co.querySelectorAll('.ship').forEach(l => l.classList.toggle('is-on', l.contains(r) ? r.checked : !r.checked));
      const home = r.value.includes('הבית') && r.checked;
      addr.hidden = !home; addr.querySelector('input').required = home;
      co.querySelector('.js-ship').textContent = home ? 'בתיאום' : 'חינם (איסוף)';
    }));
    co.querySelector('.js-coupon').addEventListener('click', () => {
      const m = co.querySelector('.js-coupon-msg'), v = co.querySelector('[name="קופון"]').value.trim();
      m.hidden = false; m.textContent = v ? 'הקוד לא נמצא. בדקו את הקוד ונסו שוב.' : 'הקלידו קוד קופון.';
    });
    const err = co.querySelector('.js-co-err');
    co.addEventListener('submit', async e => {
      e.preventDefault();
      const bad = [...co.querySelectorAll('input[required]')].filter(i => !i.checkValidity());
      co.querySelectorAll('input').forEach(i => i.classList.toggle('is-bad', bad.includes(i)));
      if (bad.length) { err.hidden = false; err.textContent = 'נא למלא שם, טלפון ואימייל תקינים' + (addr.hidden ? '.' : ' וכתובת למשלוח.'); bad[0].focus(); return; }
      err.hidden = true;
      const no = 'DP-' + String(Date.now()).slice(-5);
      const fd = new FormData(co);
      const data = Object.fromEntries(fd);
      data._subject = `הזמנה חדשה מהחנות ${no}: ${data['שם']}`;
      data._template = 'table'; data._captcha = 'false';
      data['מספר הזמנה'] = no;
      data['פריטים'] = cart.map(it => `${it.qty}× שלט לדלת – ${desc(it)} – ${it.price * it.qty} ₪`).join('\n');
      data['סה"כ'] = sum + ' ₪';
      if (data._honey) return; // bot trap filled in
      const btn = co.querySelector('[type=submit]'); btn.disabled = true;
      let ok = false;
      try {
        const r = await fetch(co.action.replace('formsubmit.co/', 'formsubmit.co/ajax/'), { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(data), signal: AbortSignal.timeout ? AbortSignal.timeout(20000) : undefined });
        const j = await r.json().catch(() => ({}));
        ok = r.ok && String(j.success) !== 'false';
      } catch { ok = false; }
      if (!ok) {
        // keep the cart and tell the customer, so an order is never lost quietly
        btn.disabled = false;
        err.hidden = false;
        err.innerHTML = 'ההזמנה לא נשלחה. הסל נשמר - נסו שוב בעוד כמה דקות, או <a href="https://wa.me/97235703020" target="_blank" rel="noopener">שלחו לנו את ההזמנה בוואטסאפ</a>.';
        err.scrollIntoView({ block: 'center' });
        return;
      }
      sessionStorage.setItem('dp-order', JSON.stringify({ no, mail: data['אימייל'] }));
      localStorage.removeItem(KEY);
      location.href = 'thank-you.html';
    });
  }

  // thank-you page
  const tyNo = document.querySelector('.js-ty-no');
  if (tyNo) {
    let o = null; try { o = JSON.parse(sessionStorage.getItem('dp-order')); } catch {}
    if (o) {
      tyNo.textContent = '#' + o.no;
      document.querySelector('.js-ty-mail').textContent = o.mail;
      document.querySelector('.js-ty-wa').href = 'https://wa.me/97235703020?text=' + encodeURIComponent(`היי, יש לי שאלה על הזמנה ${o.no}`);
    } else document.querySelector('.ty__meta').hidden = true;
  }
})();
