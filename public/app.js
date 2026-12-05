(() => {
  const $ = (id) => document.getElementById(id);
  const FIELDS = ['businessName', 'product', 'description', 'price', 'offer'];
  const EXAMPLE = {
    businessName: 'Sweet Crumbs by Priya',
    product: 'Homemade celebration cakes',
    description: 'Eggless chocolate truffle and pineapple cakes, baked fresh at home in Pune with real butter.',
    price: '₹650 per kg',
    offer: '10% off on weekend orders placed by Friday',
  };
  const state = { languages: [], lang: 'Marathi', tone: 'Friendly', festival: null, festivalOn: true, tab: 'instagram', result: null, busy: false };

  // ---------- Setup ----------
  function makeChips(container, values, current, label, onPick) {
    container.replaceChildren(
      ...values.map((v) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'chip';
        b.textContent = label(v);
        b.setAttribute('aria-pressed', String(v === current));
        b.addEventListener('click', () => {
          onPick(v);
          container.querySelectorAll('.chip').forEach((c) => c.setAttribute('aria-pressed', String(c === b)));
        });
        return b;
      })
    );
  }

  async function loadOptions() {
    let opts;
    try {
      opts = await (await fetch('/api/options')).json();
    } catch {
      opts = { languages: [{ name: 'Marathi', native: 'मराठी' }], tones: ['Friendly'], festival: null };
    }
    state.opts = opts;
    state.languages = opts.languages;
    makeChips($('langs'), opts.languages.map((l) => l.name), state.lang, (n) => `${n} · ${nativeOf(n)}`, (v) => (state.lang = v));
    makeChips($('tones'), opts.tones, state.tone, (v) => v, (v) => (state.tone = v));
    if (opts.festival) {
      state.festival = opts.festival;
      $('festival-field').hidden = false;
      renderFestival();
    }
  }
  const nativeOf = (name) => state.languages.find((l) => l.name === name)?.native || name;

  function renderFestival() {
    const f = state.festival;
    const b = $('festival');
    b.setAttribute('aria-pressed', String(state.festivalOn));
    b.textContent = state.festivalOn ? `${f.name} ${f.emoji}` : `${f.name} (off)`;
  }
  $('festival').addEventListener('click', () => {
    state.festivalOn = !state.festivalOn;
    renderFestival();
  });

  const counter = document.querySelector('.field-count[data-for="description"]');
  const updateCounter = () => (counter.textContent = `${$('description').value.length}/600`);
  $('description').addEventListener('input', updateCounter);

  $('example').addEventListener('click', () => {
    for (const f of FIELDS) $(f).value = EXAMPLE[f];
    updateCounter();
    $('form-error').hidden = true;
    toast('Example filled in');
  });

  // ---------- Flow ----------
  const views = { form: $('view-form'), gen: $('view-gen'), error: $('view-error'), results: $('view-results') };
  const tools = { order: $('view-order'), review: $('view-review') };
  function show(name) {
    state.view = name;
    for (const t of Object.values(tools)) t.hidden = true;
    document.querySelector('.steps').hidden = false;
    for (const [k, el] of Object.entries(views)) el.hidden = k !== name;
    const idx = { form: 0, gen: 1, error: 1, results: 2 }[name];
    ['s1', 's2', 's3'].forEach((id, i) => ($(id).className = i < idx ? 'done' : i === idx ? 'active' : ''));
    $('sticky').classList.toggle('show', name === 'results');
    window.scrollTo({ top: 0 });
  }

  function formData() {
    const d = {};
    for (const f of FIELDS) d[f] = $(f).value.trim();
    d.language = state.lang;
    d.tone = state.tone;
    d.festival = state.festival && state.festivalOn ? state.festival.name : '';
    return d;
  }

  $('form').addEventListener('submit', (e) => {
    e.preventDefault();
    const d = formData();
    const missing = [!d.businessName && 'business name', !d.product && 'product or service'].filter(Boolean);
    if (missing.length) {
      $('form-error').textContent = `Please add your ${missing.join(' and ')}, or tap “Try example”.`;
      $('form-error').hidden = false;
      $(!d.businessName ? 'businessName' : 'product').focus();
      return;
    }
    $('form-error').hidden = true;
    generate(d);
  });

  let lastRequest = null;
  async function generate(d) {
    if (state.busy) return;
    state.busy = true;
    lastRequest = d;
    show('gen');
    const hints = ['Reading your offer…', 'Writing in English…', `Writing in ${d.language}…`, 'Picking hashtags…', 'Finding the best time to post…', 'Planning your week…'];
    let i = 0;
    $('gen-hint').textContent = hints[0];
    const hintTimer = setInterval(() => ($('gen-hint').textContent = hints[(i = (i + 1) % hints.length)]), 1800);
    const start = performance.now();
    let raf;
    const tick = () => {
      // Eases towards 92% while waiting; jumps to 100% when the answer arrives.
      setProgress(92 * (1 - Math.exp(-(performance.now() - start) / 7000)));
      raf = requestAnimationFrame(tick);
    };
    tick();

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 90_000);
    try {
      const res = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(d),
        signal: controller.signal,
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body.error || 'Could not create posts right now. Please try again.');
      cancelAnimationFrame(raf);
      setProgress(100);
      await new Promise((r) => setTimeout(r, 250));
      state.result = body;
      state.tab = 'instagram';
      show('results');
      selectTab('instagram', false);
      $('results-title').focus({ preventScroll: true });
    } catch (err) {
      $('error-text').textContent = err.name === 'AbortError' ? 'This is taking too long. Please try again.' : navigator.onLine === false ? 'You seem to be offline. Check your connection and try again.' : err.message;
      show('error');
    } finally {
      cancelAnimationFrame(raf);
      clearInterval(hintTimer);
      clearTimeout(timeout);
      state.busy = false;
    }
  }
  function setProgress(p) {
    $('bar').style.width = p + '%';
    $('progress').setAttribute('aria-valuenow', String(Math.round(p)));
  }

  $('regen').addEventListener('click', () => generate(formData()));
  $('error-retry').addEventListener('click', () => lastRequest && generate(lastRequest));
  for (const id of ['edit', 'sticky-edit', 'error-edit']) $(id).addEventListener('click', () => show('form'));

  // ---------- Tabs ----------
  const tabs = [...document.querySelectorAll('.tab')];
  function moveIndicator() {
    const t = tabs.find((x) => x.getAttribute('aria-selected') === 'true');
    const ind = $('indicator');
    ind.style.width = t.offsetWidth + 'px';
    ind.style.transform = `translateX(${t.offsetLeft - 4}px)`;
  }
  function selectTab(name, focus = true) {
    state.tab = name;
    tabs.forEach((t) => {
      const on = t.dataset.tab === name;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
      if (on) {
        $('panel').setAttribute('aria-labelledby', t.id);
        if (focus) t.focus();
      }
    });
    moveIndicator();
    renderPanel();
  }
  tabs.forEach((t) => t.addEventListener('click', () => selectTab(t.dataset.tab)));
  document.querySelector('.tabs').addEventListener('keydown', (e) => {
    const i = tabs.findIndex((t) => t.dataset.tab === state.tab);
    if (e.key === 'ArrowRight') selectTab(tabs[(i + 1) % tabs.length].dataset.tab);
    if (e.key === 'ArrowLeft') selectTab(tabs[(i + tabs.length - 1) % tabs.length].dataset.tab);
  });
  window.addEventListener('resize', () => !views.results.hidden && moveIndicator());

  // ---------- Rendering (textContent only: model output is never parsed as HTML) ----------
  function el(tag, attrs = {}, ...kids) {
    const n = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (k === 'class') n.className = v;
      else if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
      else n.setAttribute(k, v);
    }
    n.append(...kids.filter((k) => k !== null && k !== undefined));
    return n;
  }

  function postCard(channel, which, delay) {
    const r = state.result;
    const isEn = which === 'english';
    const title = `${channel === 'instagram' ? 'Instagram' : 'WhatsApp'} · ${isEn ? 'English' : `${r.languageNative} (${r.language})`}`;
    const ta = el('textarea', { 'aria-label': title, maxlength: '2200' });
    ta.value = r[channel][which];
    const count = el('span', { class: 'count' });
    const update = () => {
      count.textContent = `${ta.value.length} characters`;
      r[channel][which] = ta.value;
    };
    ta.addEventListener('input', update);
    update();

    const copyBtn = el('button', {
      type: 'button',
      class: 'btn small copy',
      onclick: async () => {
        const ok = await copyText(ta.value, ta);
        copyBtn.textContent = ok ? '✓ Copied' : 'Select & copy';
        copyBtn.classList.toggle('copied', ok);
        toast(ok ? 'Copied to clipboard' : 'Copy blocked: text selected, press Ctrl/Cmd+C');
        setTimeout(() => {
          copyBtn.textContent = 'Copy';
          copyBtn.classList.remove('copied');
        }, 1600);
      },
    }, 'Copy');
    const btns = el('div', { class: 'btns' }, copyBtn);
    if (navigator.share) {
      btns.append(el('button', { type: 'button', class: 'btn small ghost', onclick: () => navigator.share({ text: ta.value }).catch(() => {}) }, 'Share'));
    }
    if (channel === 'whatsapp') {
      btns.append(el('button', { type: 'button', class: 'btn small wa', onclick: () => window.open('https://wa.me/?text=' + encodeURIComponent(ta.value), '_blank', 'noopener') }, 'Share on WhatsApp'));
    }
    const card = el('article', { class: 'card post' }, el('h3', {}, title), ta, el('div', { class: 'bar' }, count, btns));
    card.style.animationDelay = `${delay}ms`;
    return card;
  }

  function renderPanel() {
    const r = state.result;
    const panel = $('panel');
    panel.replaceChildren();
    panel.classList.remove('panel');
    void panel.offsetWidth;
    panel.classList.add('panel');

    if (state.tab === 'week') {
      if (!r.weekPlan.length) return panel.append(el('p', { class: 'hint' }, 'No week plan this time. Tap Regenerate to try again.'));
      panel.append(
        el('div', { class: 'meta' }, el('span', { class: 'badge' }, '👉 Swipe to see all 7 days')),
        el('div', { class: 'week' }, ...r.weekPlan.map((d, i) => {
          const c = el('article', { class: 'card day' }, el('div', { class: 'dname' }, d.day), el('h4', {}, d.title), el('p', {}, d.idea), el('span', { class: 'badge' }, d.channel === 'WhatsApp' ? '💬 WhatsApp' : '📸 Instagram'));
          c.style.animationDelay = `${i * 60}ms`;
          return c;
        }))
      );
      return;
    }

    const best = r.bestTime[state.tab];
    panel.append(
      el('div', { class: 'meta' },
        best ? el('span', { class: 'badge time' }, `⏰ Best time to ${state.tab === 'instagram' ? 'post' : 'send'}: ${best}`) : null,
        r.festival && state.festival ? el('span', { class: 'badge' }, `${state.festival.emoji} ${r.festival} touch on`) : null)
    );
    const pair = el('div', { class: 'pair' }, postCard(state.tab, 'english', 0), postCard(state.tab, 'regional', 120));
    panel.append(pair);
    if (state.tab === 'instagram' && r.hashtags.length) {
      const areas = () => [...pair.querySelectorAll('textarea')];
      const addTags = (tags) =>
        areas().forEach((ta) => {
          const missing = tags.filter((t) => !ta.value.includes(t));
          if (!missing.length) return;
          const v = ta.value.replace(/\s+$/, '');
          ta.value = v + (/#\S+$/.test(v) ? ' ' : '\n\n') + missing.join(' ');
          ta.dispatchEvent(new Event('input'));
        });
      const chips = r.hashtags.map((tag) =>
        el('button', { type: 'button', class: 'chip small', 'aria-pressed': String(areas()[0].value.includes(tag)), onclick: () => { addTags([tag]); sync(); } }, tag)
      );
      const sync = () => chips.forEach((c) => c.setAttribute('aria-pressed', String(areas()[0].value.includes(c.textContent))));
      const addAll = el('button', { type: 'button', class: 'btn small primary', onclick: () => { addTags(r.hashtags); sync(); toast('Hashtags added to both captions'); } }, `＃ Add all ${r.hashtags.length} hashtags`);
      panel.append(
        el('div', { class: 'tags-head' }, el('p', { class: 'tags-title' }, 'Hashtags: tap one, or add them all to both captions'), addAll),
        el('div', { class: 'chips' }, ...chips)
      );
    }
  }

  async function copyText(text, ta) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      ta.focus();
      ta.select();
      try {
        return document.execCommand('copy');
      } catch {
        return false;
      }
    }
  }

  let toastTimer;
  function toast(msg) {
    const t = $('toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('show'), 1800);
  }

  // ---------- Tools: mode switcher ----------
  const modes = [...document.querySelectorAll('.mode')];
  function setMode(mode) {
    modes.forEach((m) => m.setAttribute('aria-pressed', String(m.dataset.mode === mode)));
    if (mode === 'posts') return show(state.view || 'form');
    for (const el of Object.values(views)) el.hidden = true;
    for (const [k, el] of Object.entries(tools)) el.hidden = k !== mode;
    document.querySelector('.steps').hidden = true;
    $('sticky').classList.remove('show');
    // Reuse the business name from the posts form.
    const biz = $('businessName').value.trim();
    for (const id of ['order-business', 'review-business']) if (biz && !$(id).value.trim()) $(id).value = biz;
    window.scrollTo({ top: 0 });
  }
  modes.forEach((m) => m.addEventListener('click', () => setMode(m.dataset.mode)));

  async function postJson(url, data, timeoutMs = 60_000) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(data), signal: controller.signal });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body.error || 'Something went wrong. Please try again.');
      return body;
    } catch (err) {
      if (err.name === 'AbortError') throw new Error('This is taking too long. Please try again.');
      if (navigator.onLine === false) throw new Error('You seem to be offline. Check your connection and try again.');
      throw err;
    } finally {
      clearTimeout(timer);
    }
  }
  const friendly = (msg) =>
    msg.replace(/\bphone\b/g, 'WhatsApp number').replace(/\bbusinessName\b/g, 'business name').replace(/\breview is required\b/, 'please paste the review').replace(/^\w/, (c) => c.toUpperCase());
  function flashCopy(btn, ok, label) {
    btn.textContent = ok ? '✓ Copied' : 'Select & copy';
    btn.classList.toggle('copied', ok);
    toast(ok ? 'Copied to clipboard' : 'Copy blocked: text selected, press Ctrl/Cmd+C');
    setTimeout(() => {
      btn.textContent = label;
      btn.classList.remove('copied');
    }, 1600);
  }
  const counterFor = (input, out, max) => {
    const u = () => ($(out).textContent = `${$(input).value.length}/${max}`);
    $(input).addEventListener('input', u);
    u();
  };

  // ---------- Tool: WhatsApp order link + QR (no message is ever sent) ----------
  counterFor('order-message', 'order-count', 300);
  $('order-example').addEventListener('click', () => {
    $('order-business').value = EXAMPLE.businessName;
    $('order-phone').value = '+91 98765 43210';
    $('order-message').value = "Hi Sweet Crumbs! I'd like to order a cake for this weekend.";
    $('order-message').dispatchEvent(new Event('input'));
    $('order-error').hidden = true;
    toast('Example filled in (sample number)');
  });
  let orderUrl = '';
  $('order-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = $('order-create');
    if (!$('order-phone').value.trim()) {
      $('order-error').textContent = 'Please add your WhatsApp number with the country code, e.g. +91 98765 43210.';
      $('order-error').hidden = false;
      return $('order-phone').focus();
    }
    btn.disabled = true;
    try {
      const r = await postJson('/api/order-link', { businessName: $('order-business').value, phone: $('order-phone').value, message: $('order-message').value });
      orderUrl = r.link;
      const qr = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(r.qrSvg);
      $('order-qr').src = qr;
      $('order-download').href = qr;
      $('order-link').value = r.link;
      $('order-phone-out').textContent = r.phone;
      $('order-message-out').textContent = r.message;
      $('order-error').hidden = true;
      $('order-result').hidden = false;
      $('order-result').scrollIntoView({ block: 'nearest' });
    } catch (err) {
      $('order-error').textContent = friendly(err.message);
      $('order-error').hidden = false;
      $('order-result').hidden = true;
    } finally {
      btn.disabled = false;
    }
  });
  $('order-copy').addEventListener('click', async () => flashCopy($('order-copy'), await copyText($('order-link').value, $('order-link')), 'Copy link'));
  $('order-open').addEventListener('click', () => orderUrl && window.open(orderUrl, '_blank', 'noopener'));

  // ---------- Tool: Google review reply drafts ----------
  const review = { rating: '', language: 'Same as review', tone: 'Warm', busy: false };
  const REVIEW_EXAMPLE = {
    business: 'Sweet Crumbs by Priya',
    reviewer: 'Anjali K.',
    rating: '3',
    text: "The chocolate truffle cake tasted amazing and the kids loved it! But the delivery came 40 minutes late for my daughter's birthday, so we had to cut the cake after the guests started leaving.",
  };
  counterFor('review-text', 'review-count', 1500);
  function renderRatings() {
    makeChips($('review-ratings'), ['', '1', '2', '3', '4', '5'], review.rating, (v) => (v ? '★'.repeat(+v) : 'Not given'), (v) => (review.rating = v));
  }
  function initReviewOptions(opts) {
    const r = opts?.review || { languages: ['Same as review', 'English', 'Marathi'], tones: ['Warm', 'Professional'] };
    makeChips($('review-langs'), r.languages, review.language, (n) => (state.languages.some((l) => l.name === n) ? `${n} · ${nativeOf(n)}` : n), (v) => (review.language = v));
    makeChips($('review-tones'), r.tones, review.tone, (v) => v, (v) => (review.tone = v));
    renderRatings();
  }
  $('review-example').addEventListener('click', () => {
    $('review-business').value = REVIEW_EXAMPLE.business;
    $('review-reviewer').value = REVIEW_EXAMPLE.reviewer;
    $('review-text').value = REVIEW_EXAMPLE.text;
    $('review-text').dispatchEvent(new Event('input'));
    review.rating = REVIEW_EXAMPLE.rating;
    renderRatings();
    $('review-error').hidden = true;
    toast('Example review filled in');
  });
  const updateReplyCount = () => ($('review-reply-count').textContent = `${$('review-reply').value.length} characters`);
  $('review-reply').addEventListener('input', updateReplyCount);

  async function draftReply() {
    if (review.busy) return;
    const data = {
      businessName: $('review-business').value,
      reviewer: $('review-reviewer').value,
      review: $('review-text').value,
      rating: review.rating,
      language: review.language,
      tone: review.tone,
    };
    const missing = [!data.businessName.trim() && 'business name', data.review.trim().length < 3 && 'the review'].filter(Boolean);
    if (missing.length) {
      $('review-error').textContent = `Please add ${missing.join(' and ')}, or tap “Try example”.`;
      $('review-error').hidden = false;
      return $(!data.businessName.trim() ? 'review-business' : 'review-text').focus();
    }
    review.busy = true;
    $('review-create').disabled = $('review-again').disabled = true;
    $('review-error').hidden = true;
    $('review-result').hidden = true;
    $('review-loading').hidden = false;
    $('review-loading').scrollIntoView({ block: 'nearest' });
    try {
      const r = await postJson('/api/review-reply', data);
      $('review-reply').value = r.reply;
      updateReplyCount();
      const s = $('review-sentiment');
      s.textContent = r.sentiment ? `${{ positive: '😊', mixed: '😐', negative: '😟' }[r.sentiment]} ${r.sentiment} review` : '';
      s.className = `badge ${r.sentiment}`;
      s.hidden = !r.sentiment;
      $('review-result').hidden = false;
      $('review-result').scrollIntoView({ block: 'nearest' });
    } catch (err) {
      $('review-error').textContent = friendly(err.message);
      $('review-error').hidden = false;
      $('review-error').scrollIntoView({ block: 'nearest' });
    } finally {
      $('review-loading').hidden = true;
      $('review-create').disabled = $('review-again').disabled = false;
      review.busy = false;
    }
  }
  $('review-form').addEventListener('submit', (e) => {
    e.preventDefault();
    draftReply();
  });
  $('review-again').addEventListener('click', draftReply);
  $('review-copy').addEventListener('click', async () => flashCopy($('review-copy'), await copyText($('review-reply').value, $('review-reply')), 'Copy'));

  updateCounter();
  loadOptions().then(() => initReviewOptions(state.opts));
})();
