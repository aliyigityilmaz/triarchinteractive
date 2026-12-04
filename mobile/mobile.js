/* ═══════════════════════════════════════════════════════════
   TRIARCH MOBILE — mobile.js
   Everything game-related is filled from data/play-games.json
   (refreshed from Google Play by a GitHub Action): the featured
   carousel, new releases, the catalog and the details dialog.
═══════════════════════════════════════════════════════════ */

(function () {
  const BASE = '../';
  const ROTATE_MS = 6000;
  const NEW_DAYS = 45;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const $ = (id) => document.getElementById(id);
  const asset = (p) => (p ? BASE + p : null);
  const slug = (t) => String(t || '').toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
  function el(tag, className, text) {
    const n = document.createElement(tag);
    if (className) n.className = className;
    if (text != null) n.textContent = text;
    return n;
  }
  function img(src, w, h, lazy) {
    const i = el('img');
    i.src = src;
    i.alt = '';
    if (w) i.width = w;
    if (h) i.height = h;
    if (lazy) i.loading = 'lazy';
    return i;
  }
  function track(name, game) {
    if (typeof gtag === 'function') gtag('event', name, { game_name: game });
  }

  /* ── HEADER + MENU ────────────────────────────────────── */
  const header = $('mHeader');
  const onScroll = () => header.classList.toggle('scrolled', window.scrollY > 30);
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  const menuBtn = $('menuBtn');
  const nav = $('mNav');
  const setMenu = (open) => {
    nav.classList.toggle('open', open);
    header.classList.toggle('menu-open', open);
    menuBtn.setAttribute('aria-expanded', String(open));
    menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  };
  menuBtn.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
  nav.querySelectorAll('a').forEach((a) => a.addEventListener('click', () => setMenu(false)));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setMenu(false); });

  /* ── REVEAL ───────────────────────────────────────────── */
  const io = 'IntersectionObserver' in window
    ? new IntersectionObserver((entries) => entries.forEach((en) => {
        if (en.isIntersecting) { en.target.classList.add('on'); io.unobserve(en.target); }
      }), { threshold: 0.08 })
    : null;
  const reveal = (n) => (io ? io.observe(n) : n.classList.add('on'));
  document.querySelectorAll('.rise').forEach(reveal);

  /* ── ANALYTICS ────────────────────────────────────────── */
  document.addEventListener('click', (e) => {
    const a = e.target.closest('[data-game], [data-gp]');
    if (!a) return;
    if (a.dataset.game) track('select_game', a.dataset.game);
    if (a.dataset.gp) track('google_play_click', a.dataset.gp);
  });

  /* ── DETAILS DIALOG ───────────────────────────────────── */
  const dialog = $('gameDialog');
  function openGame(g) {
    $('gdArt').src = g.feature || g.icon;
    $('gdIcon').src = g.icon;
    $('gdGenre').textContent = g.genre || 'Game';
    $('gdTitle').textContent = g.title;
    $('gdSummary').textContent = g.summary || '';
    const play = $('gdPlay');
    play.href = g.url;
    play.dataset.gp = slug(g.title);
    const shots = $('gdShots');
    shots.textContent = '';
    g.shots.forEach((s, i) => {
      const im = img(s, 405, 720, true);
      im.alt = g.title + ' screenshot ' + (i + 1);
      shots.appendChild(im);
    });
    shots.hidden = g.shots.length === 0;
    track('view_game', slug(g.title));
    if (typeof dialog.showModal === 'function') dialog.showModal();
    else window.open(g.url, '_blank', 'noopener');
  }
  $('gdClose').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); });

  /* ── DATA ─────────────────────────────────────────────── */
  if (!window.TriarchData) return;

  TriarchData.load(BASE).then((data) => {
    document.querySelectorAll('[data-dev]').forEach((a) => { a.href = data.developerUrl; });

    const games = data.games.filter((g) => g.icon).map((g) => ({
      ...g,
      feature: asset(g.feature),
      shots: (g.screenshots || []).map(asset)
    }));
    if (!games.length) {
      const p = el('p', 'catalog-empty', 'Our games are on ');
      const a = el('a', null, 'Google Play');
      a.href = data.developerUrl;
      p.append(a, '.');
      $('catalog').appendChild(p);
      return;
    }
    document.querySelectorAll('[data-count="live"]').forEach((n) => { n.textContent = games.length; });

    const newest = TriarchData.newest(games);
    const popular = TriarchData.byInstalls(games);
    const isNew = (g) => g.released && (Date.now() - Date.parse(g.released + 'T00:00:00Z')) / 864e5 <= NEW_DAYS;

    /* Featured carousel (most downloaded first) */
    const featured = popular.filter((g) => g.feature);
    const rail = $('rail');
    const hero = document.querySelector('.hero');
    const art = $('showArt');
    let current = 0;
    let timer = null;

    function show(i, fromUser) {
      current = (i + featured.length) % featured.length;
      const g = featured[current];
      art.classList.add('out');
      const next = new Image();
      next.onload = next.onerror = () => {
        art.src = g.feature;
        art.classList.remove('out');
      };
      next.src = g.feature;
      hero.style.setProperty('--art', 'url("' + g.feature + '")');
      const link = $('showLink');
      link.href = g.url;
      link.dataset.gp = slug(g.title);
      link.setAttribute('aria-label', g.title + ' on Google Play');
      $('showIcon').src = g.icon;
      $('showGenre').textContent = 'Featured · ' + (g.genre || 'Game');
      $('showTitle').textContent = g.title;
      $('showSummary').textContent = g.summary || '';
      rail.querySelectorAll('button').forEach((b, j) => {
        b.setAttribute('aria-current', String(j === current));
        if (j === current) {
          const bar = b.querySelector('.bar');
          bar.style.animation = 'none';
          void bar.offsetWidth;
          bar.style.animation = '';
        }
      });
      if (fromUser) restart();
    }
    function restart() {
      clearInterval(timer);
      if (!reducedMotion && featured.length > 1) timer = setInterval(() => show(current + 1), ROTATE_MS);
    }

    rail.style.setProperty('--rail-time', ROTATE_MS + 'ms');
    featured.forEach((g, i) => {
      const b = el('button');
      b.type = 'button';
      b.title = g.title;
      b.setAttribute('aria-label', 'Feature ' + g.title);
      b.append(img(g.icon, 64, 64), el('span', 'bar'));
      b.addEventListener('click', () => show(i, true));
      rail.appendChild(b);
    });
    const pause = () => { clearInterval(timer); rail.classList.add('paused'); };
    const resume = () => { rail.classList.remove('paused'); restart(); };
    const showcase = document.querySelector('.showcase');
    [rail, showcase].forEach((n) => {
      n.addEventListener('mouseenter', pause);
      n.addEventListener('mouseleave', resume);
      n.addEventListener('focusin', pause);
      n.addEventListener('focusout', resume);
    });
    $('showMore').addEventListener('click', () => openGame(featured[current]));
    if (featured.length) { show(0); restart(); }

    /* New releases */
    const latest = $('latestGrid');
    newest.filter((g) => g.feature).slice(0, 3).forEach((g) => {
      const card = el('button', 'latest-card rise');
      card.type = 'button';
      card.setAttribute('aria-label', 'Details: ' + g.title);
      const a = el('div', 'art');
      a.appendChild(img(g.feature, 1024, 500, true));
      const info = el('div', 'info');
      const t = el('div');
      t.append(el('h3', null, g.title), el('span', null, g.genre || 'Game'));
      info.append(img(g.icon, 48, 48, true), t);
      card.append(a, info);
      if (isNew(g)) card.appendChild(el('span', 'new', 'NEW'));
      card.addEventListener('click', () => openGame(g));
      latest.appendChild(card);
      reveal(card);
    });

    /* Catalog */
    const catalog = $('catalog');
    const tiles = new Map();
    games.forEach((g) => {
      const t = el('button', 'tile');
      t.type = 'button';
      t.dataset.genre = g.genre || 'Game';
      t.setAttribute('aria-label', 'Details: ' + g.title);
      const ic = el('span', 'tile-icon');
      ic.appendChild(img(g.icon, 256, 256, true));
      const label = el('span');
      label.append(el('b', null, g.title), el('small', null, g.genre || 'Game'));
      t.append(ic, label);
      t.addEventListener('click', () => openGame(g));
      tiles.set(g.id, t);
    });
    const orders = {
      newest: newest,
      popular: popular,
      az: games.slice().sort((a, b) => a.title.localeCompare(b.title))
    };
    const render = (key) => orders[key].forEach((g) => catalog.appendChild(tiles.get(g.id)));
    render('newest');
    $('sort').addEventListener('change', (e) => render(e.target.value));

    const counts = {};
    games.forEach((g) => { const k = g.genre || 'Game'; counts[k] = (counts[k] || 0) + 1; });
    const bar = $('filters');
    bar.querySelector('[data-genre="all"]').appendChild(el('span', null, String(games.length)));
    Object.keys(counts).sort((a, b) => counts[b] - counts[a] || a.localeCompare(b)).forEach((genre) => {
      const b = el('button', null, genre);
      b.type = 'button';
      b.dataset.genre = genre;
      b.setAttribute('aria-pressed', 'false');
      b.appendChild(el('span', null, String(counts[genre])));
      bar.appendChild(b);
    });
    bar.addEventListener('click', (e) => {
      const btn = e.target.closest('button');
      if (!btn) return;
      bar.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
      tiles.forEach((t) => { t.hidden = btn.dataset.genre !== 'all' && t.dataset.genre !== btn.dataset.genre; });
    });

    /* Studio collage: one screenshot from three different games */
    const collage = $('collage');
    const picks = popular.filter((g) => g.shots.length).slice(0, 3);
    if (collage && picks.length === 3) {
      collage.querySelectorAll('img').forEach((im, i) => { im.src = picks[i].shots[0]; });
    }
  });
})();
