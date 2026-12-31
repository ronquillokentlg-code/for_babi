/* Shared effects: hand-drawn flowers, page transitions, and each page's behaviour. */
(function () {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const page = document.body.dataset.page;
  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = a => a[Math.random() * a.length | 0];
  const TAU = Math.PI * 2;

  /* ---------- flower sprites (drawn once, stamped many times) ---------- */
  function sprite(kind, c1, c2) {
    const s = 160, c = document.createElement('canvas'); c.width = c.height = s;
    const g = c.getContext('2d'); g.translate(s / 2, s / 2);
    const grad = g.createRadialGradient(0, 0, 4, 0, 0, 74);
    grad.addColorStop(0, c2); grad.addColorStop(1, c1);
    const ring = (n, fn, off) => { for (let i = 0; i < n; i++) { g.save(); g.rotate(i / n * TAU + (off || 0)); g.beginPath(); fn(); g.fill(); g.restore(); } };
    g.fillStyle = grad; g.shadowColor = 'rgba(120,30,60,.22)'; g.shadowBlur = 6;
    if (kind === 'sakura') {
      ring(5, () => { g.moveTo(0, 0); g.bezierCurveTo(-44, -22, -40, -74, -11, -72); g.lineTo(0, -60); g.lineTo(11, -72); g.bezierCurveTo(40, -74, 44, -22, 0, 0); });
    } else if (kind === 'daisy') {
      ring(16, () => g.ellipse(0, -44, 9, 30, 0, 0, TAU));
    } else if (kind === 'rose') {
      ring(6, () => g.arc(0, -36, 36, 0, TAU));
      g.shadowBlur = 8; g.fillStyle = c2; ring(5, () => g.arc(0, -22, 27, 0, TAU), .5);
      g.fillStyle = c1; ring(4, () => g.arc(0, -12, 19, 0, TAU), 1);
      g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 3; g.beginPath();
      for (let t = 0; t < 14; t += .2) g.lineTo(Math.cos(t) * t * 1.6, Math.sin(t) * t * 1.6); g.stroke();
    } else if (kind === 'tulip') {
      g.beginPath(); g.moveTo(-46, -50); g.lineTo(-22, -22); g.lineTo(0, -62); g.lineTo(22, -22); g.lineTo(46, -50);
      g.bezierCurveTo(62, 30, 30, 56, 0, 56); g.bezierCurveTo(-30, 56, -62, 30, -46, -50); g.fill();
    } else { /* petal */
      g.beginPath(); g.moveTo(0, 55); g.bezierCurveTo(-60, 10, -38, -62, 0, -40); g.bezierCurveTo(38, -62, 60, 10, 0, 55); g.fill();
    }
    if (kind === 'sakura' || kind === 'daisy') {
      g.fillStyle = '#ffc94d'; g.beginPath(); g.arc(0, 0, kind === 'daisy' ? 20 : 11, 0, TAU); g.fill();
      g.fillStyle = '#d9822b'; ring(7, () => g.arc(0, -9, 2.5, 0, TAU));
    }
    return c;
  }
  const blooms = [
    sprite('sakura', '#ffb3c6', '#fff0f4'), sprite('sakura', '#f7a1c4', '#ffe3ef'),
    sprite('rose', '#d8335b', '#ee6f8b'), sprite('rose', '#f2849e', '#ffb7c5'), sprite('rose', '#f4a261', '#ffd0a8'),
    sprite('daisy', '#ffffff', '#ffe9ee'), sprite('daisy', '#c9a7f0', '#efe2ff'), sprite('daisy', '#ffd166', '#fff0b8'),
    sprite('tulip', '#e5486d', '#ff9ab0'), sprite('tulip', '#b56ad6', '#e3b5f5')
  ];
  const petals = [sprite('petal', '#ff9fb5', '#ffd9e2'), sprite('petal', '#e75a7c', '#ffabbd'), sprite('petal', '#ffc2a8', '#ffe6da')];

  /* ---------- canvas ---------- */
  const cv = document.getElementById('fx'), ctx = cv.getContext('2d');
  let W, H;
  function size() {
    const d = Math.min(devicePixelRatio || 1, 2);
    W = document.body.clientWidth; H = document.body.clientHeight; cv.width = W * d; cv.height = H * d; ctx.setTransform(d, 0, 0, d, 0, 0);
  }
  size();
  /* screen position -> position inside the phone */
  const local = (x, y) => { const r = document.body.getBoundingClientRect(); return [x - r.left, y - r.top]; };

  let parts = [], plants = [];
  function stamp(img, x, y, r, a, alpha, flip) {
    ctx.save(); ctx.globalAlpha = alpha; ctx.translate(x, y); ctx.rotate(a); ctx.scale(flip || 1, 1);
    ctx.drawImage(img, -r, -r, r * 2, r * 2); ctx.restore();
  }
  function drifting(anyHeight) {
    return { img: pick(petals), x: rand(0, W), y: anyHeight ? rand(0, H) : -20, vx: rand(-.3, .5), vy: rand(.4, 1.1), r: rand(5, 11), a: rand(0, TAU), va: rand(-.02, .02), phase: rand(0, TAU), loop: true };
  }
  function burst(x, y, n, power) {
    for (let i = 0; i < n; i++) {
      const a = rand(0, TAU), v = rand(2, power || 14);
      parts.push({ img: Math.random() < .65 ? pick(blooms) : pick(petals), x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 5, r: rand(8, 28), a: rand(0, TAU), va: rand(-.12, .12), g: .16, drag: .975, phase: rand(0, TAU) });
    }
  }
  function rain(n) {
    for (let i = 0; i < n; i++) parts.push({ img: Math.random() < .5 ? pick(blooms) : pick(petals), x: rand(0, W), y: rand(-H * 1.2, -30), vx: rand(-.6, .6), vy: rand(1.6, 4), r: rand(8, 22), a: rand(0, TAU), va: rand(-.05, .05), phase: rand(0, TAU) });
  }
  function plant(x, y, r, delay) {
    plants.push({ x, y, r, born: performance.now() + delay, img: pick(blooms), bend: rand(-40, 40), phase: rand(0, TAU), tilt: rand(-.4, .4) });
    plants.sort((a, b) => a.y - b.y);
  }
  function drawPlant(p, now) {
    const t = calm ? 9999 : (now - p.born) / 1000; if (t < 0) return;
    const grow = Math.min(t / 1.1, 1), e = 1 - Math.pow(1 - grow, 3);
    const sway = calm ? 0 : Math.sin(now / 900 + p.phase) * 5;
    const bx = p.x - p.bend, by = H + 10;
    const hx = bx + (p.bend + sway) * e, hy = by + (p.y - by) * e;
    ctx.strokeStyle = '#6d9f65'; ctx.lineWidth = Math.max(2, p.r / 9); ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(bx, by); ctx.quadraticCurveTo(bx, (by + hy) / 2, hx, hy); ctx.stroke();
    if (grow > .5) { ctx.fillStyle = '#86b874'; ctx.beginPath(); ctx.ellipse(bx + 10, (by + hy) / 2 + 20, p.r * .5 * e, p.r * .18 * e, -.6, 0, TAU); ctx.fill(); }
    const b = Math.max(0, Math.min((t - .8) / .8, 1));
    const spring = b === 1 ? 1 : 1 - Math.pow(2, -9 * b) * Math.cos(b * 11);
    if (b > 0) stamp(p.img, hx, hy, p.r * spring, p.tilt + sway * .02 + (1 - b) * -2, 1);
  }
  function frame(now) {
    ctx.clearRect(0, 0, W, H);
    for (const p of plants) drawPlant(p, now);
    parts = parts.filter(p => {
      if (p.drag) { p.vx *= p.drag; p.vy *= p.drag; }
      if (p.g) { p.vy += p.g; if (p.vy > 3) p.vy = 3; }
      p.x += p.vx + Math.sin(now / 700 + p.phase) * .5; p.y += p.vy; p.a += p.va;
      if (p.y > H + 40) { if (!p.loop) return false; p.y = -20; p.x = rand(0, W); }
      stamp(p.img, p.x, p.y, p.r, p.a, p.loop ? .7 : .97, p.loop ? Math.cos(now / 600 + p.phase) : 1);
      return true;
    });
    requestAnimationFrame(frame);
  }
  if (!calm) { for (let i = 0; i < Math.min(28, W / 30); i++) parts.push(drifting(true)); }

  /* ---------- page transitions ---------- */
  function go(url) {
    if (calm) { location.href = url; return; }
    document.body.classList.add('leaving'); setTimeout(() => location.href = url, 280);
  }
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href]');
    if (!a || e.metaKey || e.ctrlKey || e.shiftKey || a.hasAttribute('data-open')) return;
    e.preventDefault(); if (!calm) burst(...local(e.clientX, e.clientY), 7, 6); go(a.getAttribute('href'));
  });
  addEventListener('pageshow', () => document.body.classList.remove('leaving'));

  /* ---------- arrows / swipe on photo, video and letter pages ---------- */
  function steps(prev, next) {
    addEventListener('keydown', e => { if (e.key === 'ArrowLeft') prev(); if (e.key === 'ArrowRight') next(); });
    let x = null;
    addEventListener('touchstart', e => x = e.target.closest('video') ? null : e.touches[0].clientX, { passive: true });
    addEventListener('touchend', e => { if (x === null) return; const d = e.changedTouches[0].clientX - x; if (d > 60) prev(); if (d < -60) next(); }, { passive: true });
  }
  const prevLink = document.querySelector('[data-prev]'), nextLink = document.querySelector('[data-next]');
  if (prevLink && nextLink) {
    steps(() => go(prevLink.getAttribute('href')), () => go(nextLink.getAttribute('href')));
    addEventListener('keydown', e => { if (e.key === 'Escape') go(document.querySelector('[data-back]').getAttribute('href')); });
  }

  /* ---------- envelope ---------- */
  const env = document.querySelector('[data-open]');
  if (env) env.addEventListener('click', e => {
    e.preventDefault(); env.classList.add('open');
    const b = env.getBoundingClientRect(); if (!calm) burst(...local(b.left + b.width / 2, b.top + b.height / 2), 40, 10);
    setTimeout(() => go(env.getAttribute('href')), calm ? 0 : 1400);
  });
  addEventListener('pageshow', () => env && env.classList.remove('open'));

  /* ---------- letter: split into screen-sized pages, so nothing scrolls ---------- */
  if (page === 'read') {
    const box = document.getElementById('page'), text = document.getElementById('letter').content.textContent.trim();
    const prev = document.getElementById('prev'), next = document.getElementById('next'), count = document.getElementById('count'), done = document.getElementById('done');
    let pages = [], at = 0;
    function paginate() {
      const words = text.match(/\S+\s*/g); pages = []; let cur = '';
      for (const w of words) {
        box.textContent = (cur + w).trimEnd();
        if (box.scrollHeight > box.clientHeight + 1 && cur) { pages.push(cur.trimEnd()); cur = w; } else cur += w;
      }
      pages.push(cur.trimEnd()); at = Math.min(at, pages.length - 1); show(1);
    }
    function show(dir) {
      box.textContent = pages[at]; box.style.setProperty('--dir', dir);
      box.classList.remove('turn'); void box.offsetWidth; box.classList.add('turn');
      count.textContent = (at + 1) + ' of ' + pages.length;
      prev.disabled = at === 0;
      next.hidden = at === pages.length - 1; done.hidden = !next.hidden;
    }
    const back = () => { if (at > 0) { at--; show(-1); } };
    const fwd = () => { if (at < pages.length - 1) { at++; show(1); } };
    prev.onclick = back; next.onclick = fwd; steps(back, fwd);
    document.fonts.ready.then(() => {
      paginate();
      let t; addEventListener('resize', () => { clearTimeout(t); t = setTimeout(paginate, 150); });
    });
  }

  /* ---------- the gift ---------- */
  const gift = document.getElementById('gift');
  if (gift) {
    let opened = false;
    const open = () => {
      if (opened) return; opened = true; gift.classList.add('open');
      if (calm) { location.href = 'garden.html'; return; }
      const b = gift.getBoundingClientRect(), [x, y] = local(b.left + b.width / 2, b.top + b.height * .4);
      burst(x, y, 160, 18);
      setTimeout(() => burst(x, y, 140, 22), 450);
      setTimeout(() => { burst(W * .2, H * .35, 70); burst(W * .8, H * .3, 70); rain(180); }, 900);
      setTimeout(() => document.querySelector('.flash').classList.add('on'), 2600);
      setTimeout(() => location.href = 'garden.html', 3300);
    };
    gift.addEventListener('click', open);
    document.getElementById('openGift').addEventListener('click', open);
    addEventListener('pageshow', e => { if (e.persisted) location.reload(); });
  }

  /* ---------- the garden ---------- */
  if (page === 'garden') {
    const sow = () => {
      plants = [];
      const n = Math.round(Math.min(320, Math.max(150, W / 4.5)));
      const base = Math.min(34, Math.max(20, W / 30));
      for (let i = 0; i < n; i++) {
        const depth = Math.random();
        plant((i + Math.random()) / n * (W + 40) - 20, H - 24 - Math.pow(depth, 1.3) * H * .44, rand(base * .6, base * 1.35), rand(0, 2600) + (1 - depth) * 500);
      }
    };
    sow(); if (!calm) { rain(220); setTimeout(() => burst(W / 2, H * .4, 120, 18), 1500); }
    cv.addEventListener('pointerdown', e => {
      const [x, y] = local(e.clientX, e.clientY);
      burst(x, y, 18, 8); plant(x, y, rand(24, 44), 0);
      if (plants.length > 600) plants.shift();
    });
    document.getElementById('more').addEventListener('click', () => {
      if (calm) { sow(); return; }
      rain(200); burst(W * .15, H * .7, 60, 16); burst(W * .85, H * .7, 60, 16);
    });
    let lw = W, t; addEventListener('resize', () => { clearTimeout(t); t = setTimeout(() => { if (Math.abs(W - lw) > 80) { lw = W; sow(); } }, 200); });
  }

  addEventListener('resize', size);
  requestAnimationFrame(frame);
})();
