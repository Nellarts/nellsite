(function () {
  /* ---- edit me: your accounts. Write the name only; empty ones stay hidden. ---- */
  const CONTACT = { instagram: 'inellarts', behance: '', tiktok: '', x: '', linkedin: '', whatsapp: '', email: '' };

  const root = document.documentElement, $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, touch = matchMedia('(hover: none)').matches;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), part = (p, a, b) => clamp((p - a) / (b - a)), ease = t => t * t * (3 - 2 * t);
  const store = { get: k => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { } } };

  /* one loop; each piece runs only while it is on screen */
  const jobs = [];
  const io = new IntersectionObserver(es => es.forEach(e => { const j = jobs.find(j => j.el === e.target); if (j) j.on = e.isIntersecting; }), { rootMargin: '10% 0px' });
  const job = (el, fn) => { if (el) { jobs.push({ el, fn, on: false }); io.observe(el); } };
  let last = performance.now(), covered = false; // covered: the menu hides the page, so the page rests
  const frame = now => { const dt = Math.min(now - last, 250); last = now; for (const j of jobs) if (j.on && (!covered || j.top)) j.fn(dt, now); requestAnimationFrame(frame); };
  requestAnimationFrame(frame);
  /* how far a tall section has travelled past its pinned frame */
  const travel = el => { const r = el.getBoundingClientRect(); return clamp(-r.top / Math.max(1, r.height - innerHeight)); };
  const smooth = () => { let v = null; return (t, dt) => v = v === null || calm ? t : v + (t - v) * (1 - Math.exp(-dt / 90)); };

  /* ---- language ---- */
  const swaps = $$('[data-en]').map(el => ({ el, ar: el.innerHTML, en: el.dataset.en }));
  const langHooks = [];
  let lang = store.get('nell-lang') || 'ar';
  const setLang = l => {
    lang = l; store.set('nell-lang', l); root.lang = l; root.dir = l === 'ar' ? 'rtl' : 'ltr';
    swaps.forEach(s => { s.el.innerHTML = s[l]; });
    const b = $('.lang'); if (b) { b.textContent = l === 'ar' ? 'EN' : 'عربي'; b.setAttribute('aria-label', l === 'ar' ? 'English' : 'العربية'); }
    lampText(); langHooks.forEach(f => f());
  };

  /* ---- light switch ---- */
  let night = store.get('nell-light') === 'off';
  const lampText = () => { const s = $('.lamp span'); if (!s) return; s.textContent = lang === 'ar' ? (night ? 'شغّل النور' : 'أطفئ النور') : (night ? 'Light on' : 'Light off'); $('.lamp').setAttribute('aria-label', s.textContent); };
  const setLight = off => { night = off; root.dataset.light = off ? 'off' : 'on'; store.set('nell-light', off ? 'off' : 'on'); lampText(); };
  $('.lamp')?.addEventListener('click', () => setLight(!night));
  $('.lang')?.addEventListener('click', () => { const y = scrollY / root.scrollHeight; setLang(lang === 'ar' ? 'en' : 'ar'); scrollTo(0, y * root.scrollHeight); });

  /* ---- accounts: in the menu and in the contact section ---- */
  const LINKS = [['instagram', 'https://www.instagram.com/', 'Instagram'], ['behance', 'https://www.behance.net/', 'Behance'], ['tiktok', 'https://www.tiktok.com/@', 'TikTok'], ['x', 'https://x.com/', 'X'], ['linkedin', 'https://www.linkedin.com/in/', 'LinkedIn'], ['whatsapp', 'https://wa.me/', 'WhatsApp'], ['email', 'mailto:', '']].filter(l => CONTACT[l[0]]);
  $$('.ways, .mine').forEach(box => LINKS.forEach(([k, base, name]) => {
    const a = document.createElement('a'), v = CONTACT[k].replace(/^@/, '');
    a.href = base + (k === 'whatsapp' ? v.replace(/\D/g, '') : v);
    a.textContent = LINKS.length === 1 && k !== 'whatsapp' && k !== 'email' ? '@' + v : name || v;
    if (name) a.setAttribute('aria-label', name + (k === 'whatsapp' ? '' : ' @' + v));
    if (k !== 'email') { a.target = '_blank'; a.rel = 'noopener'; }
    if (box.matches('.ways')) a.className = 'link';
    box.append(a);
  }));

  /* ---- header takes the colour of whatever is under it ---- */
  let menuOpen = false;
  const top = $('.top'), toned = $$('[data-tone]');
  const tone = () => {
    let cur = toned[0];
    for (const s of toned) { const r = s.getBoundingClientRect(); if (r.top <= 34 && r.bottom > 34) cur = s; }
    if (cur) top.style.color = menuOpen ? '#B7D1EA' : cur.dataset.tone;
    top.classList.toggle('bare', !menuOpen && !!$('.hero') && scrollY < innerHeight * 1.5);
  };
  addEventListener('scroll', tone, { passive: true }); addEventListener('resize', tone);

  /* ---- menu: soft window light rests behind the word you point at ---- */
  const menu = $('.menu'), burger = $('.burger');
  if (menu && burger) {
    const rows = $('.rows', menu), glow = $('.glow', menu), rest = $$('main, footer, .skip'), still = e => e.preventDefault();
    let hot = null, q = null, leaving = false, timer, down = null;
    $$('li', rows).forEach((l, i) => l.style.setProperty('--i', i));
    const label = () => burger.setAttribute('aria-label', lang === 'ar' ? (menuOpen ? 'أغلق القائمة' : 'افتح القائمة') : (menuOpen ? 'Close menu' : 'Open menu'));
    langHooks.push(label);
    const aim = a => { if (leaving || a === hot) return; hot?.classList.remove('hot'); hot = a; hot?.classList.add('hot'); rows.classList.toggle('aim', !!hot); glow.classList.toggle('on', !!hot); };
    const set = on => {
      if (on === menuOpen) return;
      menuOpen = on; clearTimeout(timer); leaving = false; aim(null);
      menu.classList.toggle('on', on); top.classList.toggle('open', on); burger.setAttribute('aria-expanded', on); label(); tone();
      menu.inert = !on; rest.forEach(e => e.inert = on); $('.tools').inert = on;
      for (const e of [menu, top]) for (const n of ['wheel', 'touchmove']) on ? e.addEventListener(n, still, { passive: false }) : e.removeEventListener(n, still);
      if (on) { q = null; j.on = true; timer = setTimeout(() => covered = true, 700); }
      else { covered = false; timer = setTimeout(() => j.on = false, 700); }
    };
    menu.inert = true;
    burger.addEventListener('click', () => set(!menuOpen));
    addEventListener('pageshow', e => { if (e.persisted) set(false); });
    addEventListener('keydown', e => {
      if (!menuOpen) return;
      if (e.key === 'Escape') { set(false); burger.focus(); return; }
      const as = $$('a', menu), i = as.indexOf(document.activeElement), step = { ArrowDown: 1, ArrowUp: -1 }[e.key];
      if (step) { e.preventDefault(); as[i < 0 ? (step > 0 ? 0 : as.length - 1) : (i + step + as.length) % as.length].focus(); }
      else if (['PageDown', 'PageUp', 'Home', 'End'].includes(e.key) || (e.key === ' ' && !e.target.closest('button'))) e.preventDefault();
    });
    /* mouse, finger drag and keyboard all aim the same light */
    const at = e => document.elementFromPoint(e.clientX, e.clientY)?.closest('.rows a') || null;
    menu.addEventListener('pointermove', e => aim(at(e)), { passive: true });
    menu.addEventListener('pointerdown', e => { down = [at(e), e.pointerType]; aim(at(e)); });
    menu.addEventListener('pointerup', e => { const a = at(e); if (down && down[1] === 'touch' && a && a !== down[0]) a.click(); down = null; });
    menu.addEventListener('dragstart', still);
    menu.addEventListener('focusin', e => { if (e.target.matches(':focus-visible')) aim(e.target.closest('.rows a')); });
    menu.addEventListener('click', e => {
      const a = e.target.closest('.rows a'); if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return;
      if (a.hasAttribute('aria-current')) { e.preventDefault(); set(false); scrollTo(0, 0); return; }
      aim(a); leaving = true;
    });
    const j = { el: menu, top: true, on: false, fn: (dt, now) => {
      if (!hot && !q) return;
      const r = (hot || q.a).getBoundingClientRect(), W = glow.offsetWidth, H = glow.offsetHeight, wide = clamp((r.width * 1.35) / W, .7, 2.2);
      const g = [r.left + r.width / 2 + (calm ? 0 : Math.sin(now / 2100) * 14), r.top + r.height / 2, wide];
      if (!q) q = [...g]; q.a = hot || q.a;
      const k = calm ? 1 : 1 - Math.exp(-dt / 260); for (let i = 0; i < 3; i++) q[i] += (g[i] - q[i]) * k;
      glow.style.transform = `translate(${q[0] - W / 2}px, ${q[1] - H / 2}px) skewY(7deg) scaleX(${q[2]})`;
    } };
    jobs.push(j);
  }

  /* ---- things arrive softly, once ---- */
  if (!calm) {
    const io2 = new IntersectionObserver((es, o) => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); o.unobserve(e.target); } }));
    $$('.studies header, .strip, .svc > h2, .svc > p, .find h2, .values .tx, .duo .tag, .brief p, .play h2, .play > p, .hello h1, .go, .show h1').forEach(e => { e.classList.add('rise'); io2.observe(e); });
  }

  /* ---- a scene you light by moving ---- */
  const lightBy = (scene, box) => {
    let idle = 1e4;
    const go = e => { if (scene.zoom > .3) return; const w = scene.world(e.clientX, e.clientY); scene.aim = [clamp(w[0], -5.2, 5.2) * .92, clamp(w[1], -3.4, 3.4)]; idle = 0; };
    box.addEventListener('pointermove', go, { passive: true }); box.addEventListener('pointerdown', go, { passive: true });
    return (dt, now) => { idle += dt; if (idle > 3500 && !calm) scene.aim = [Math.cos(now / 3600) * -3.6, 1.7 + Math.sin(now / 2500) * 1.1]; scene.night += ((scene.inverse ? !night : night) - scene.night) * (1 - Math.exp(-dt / 240)); };
  };

  /* ---- hero: written in the dark, then the window opens ---- */
  const hero = $('.hero');
  if (hero) {
    const cv = $('canvas', hero), words = $('.words', hero), hint = $('.hint', hero);
    let scene;
    try { scene = new NellScene(cv); } catch (e) { cv.remove(); hero.classList.add('lit'); console.warn('Scene off:', e.message); }
    if (scene) {
      $('.flat', hero).remove(); cv.classList.add('on');
      const stir = lightBy(scene, $('.pin', hero)), s = smooth();
      let ready = false, t = calm || scrollY > innerHeight * .4 ? 1e5 : -250, moved = 0;
      scene.night = night ? 1 : 0;
      addEventListener('resize', () => scene.resize());
      hero.addEventListener('pointermove', e => { if (touch) return; moved += Math.abs(e.movementX) + Math.abs(e.movementY); hint.style.transform = `translate(${clamp(e.clientX + 22, 0, innerWidth - 190)}px, ${e.clientY + 18}px)`; hint.classList.toggle('on', ready && !calm && moved < 1800 && scrollY < 40); }, { passive: true });
      job(hero, (dt, now) => {
        t += Math.min(dt, 100);
        scene.write = clamp(t / 2300); scene.write = scene.write < 1 ? ease(scene.write) * .999 : 1;
        const o = part(t, 2050, 3700); scene.sun = 1 - Math.pow(1 - o, 3); scene.rise = Math.max(.001, 1 - Math.pow(1 - part(t, 2200, 4000), 4));
        if (t > 2900 && !hero.classList.contains('lit')) { hero.classList.add('lit'); ready = true; }
        const p = s(travel(hero), dt);
        scene.zoom = ease(part(p, .03, .86)); scene.flat = ease(part(p, .56, .84));
        words.style.opacity = 1 - part(p, .03, .16); if (p > .04) hint.classList.remove('on');
        const d = p > .4 ? 'var(--on-mark)' : 'var(--ink)'; if (hero.dataset.tone !== d) { hero.dataset.tone = d; tone(); }
        stir(dt, now); scene.draw(dt);
      });
    }
  }

  /* ---- words light up as you read. Whole words only: Arabic letters stay joined ---- */
  const origin = $('.origin');
  if (origin) {
    let ws = [];
    const split = () => {
      $$('p', origin).forEach(p => {
        const walk = document.createTreeWalker(p, NodeFilter.SHOW_TEXT), ns = []; while (walk.nextNode()) ns.push(walk.currentNode);
        ns.forEach(n => { const f = document.createDocumentFragment(); n.textContent.split(/(\s+)/).forEach(x => { if (!x.trim()) return f.append(x); const s = document.createElement('span'); s.className = 'w'; s.textContent = x; f.append(s); }); n.replaceWith(f); });
      }); ws = $$('.w', origin);
    };
    langHooks.push(split);
    job(origin, () => { const line = innerHeight * .72; ws.forEach(w => { const r = w.getBoundingClientRect(); const rtl = root.dir === 'rtl', x = rtl ? 1 - r.right / innerWidth : r.left / innerWidth; w.classList.toggle('l', r.top + x * innerHeight * .12 < line); }); });
  }

  /* ---- toffee: one set, ten products, hard cuts ---- */
  const shots = [['كوكيز محشي شوكولاتة', 'Chocolate-filled cookie'], ['قهوة سوداء', 'Black coffee'], ['كوكيز محشي كريمة بيضاء', 'White cream cookie'], ['قهوة باردة', 'Iced coffee'], ['رول بالصوص الأبيض', 'Roll with white glaze'], ['قهوة باردة، كوب عنابي', 'Iced coffee, rust cup'], ['مقرمشات بالكراميل', 'Caramel crunch'], ['قهوة سوداء، كوب عنابي', 'Black coffee, rust cup'], ['كيك بالكريمة', 'Cream-topped cake'], ['قهوة باردة، كوب أبيض', 'Iced coffee, white cup']];
  const frames = box => {
    const fs = $$('.f', box), name = $('.nm', box); let cur = -1, asked = false;
    const load = () => { if (asked) return; asked = true; fs.forEach(f => { if (f.dataset.src) f.src = f.dataset.src; }); };
    new IntersectionObserver((e, o) => { if (e[0].isIntersecting) { load(); o.disconnect(); } }, { rootMargin: '150% 0px' }).observe(box);
    const show = i => { i = clamp(i, 0, fs.length - 1); if (i === cur || (cur >= 0 && !fs[i].complete)) return; cur = i; fs.forEach((f, k) => f.classList.toggle('on', k === i)); name.textContent = shots[i][lang === 'ar' ? 0 : 1]; };
    langHooks.push(() => { if (cur >= 0) name.textContent = shots[cur][lang === 'ar' ? 0 : 1]; });
    return show;
  };
  const p1 = $('.duo .p1');
  if (p1) {
    const show = frames(p1); show(0); let tick = 0, n = 0;
    job(p1, dt => { if (calm) return; tick += dt; if (tick > 3400) { tick = 0; n = (n + 1) % 10; show(n); } });
  }
  $$('.duo .fade').forEach(p3 => {
    const fs = $$('.f', p3); let tick = 0, n = 0;
    new IntersectionObserver((e, o) => { if (e[0].isIntersecting) { fs.forEach(f => { if (f.dataset.src) f.src = f.dataset.src; }); o.disconnect(); } }, { rootMargin: '150% 0px' }).observe(p3);
    job(p3, dt => { if (calm) return; tick += dt; if (tick < 4600) return; tick = 0; const m = (n + 1) % fs.length; if (!fs[m].src || !fs[m].complete) return; fs[n].classList.remove('on'); fs[n = m].classList.add('on'); });
  });
  const reel = $('.reel');
  if (reel) {
    const show = frames(reel); show(0); let used = false, tick = 0, n = 0;
    reel.addEventListener('pointermove', e => { used = true; show(Math.floor(e.clientX / innerWidth * 9.99)); }, { passive: true });
    reel.addEventListener('keydown', e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { used = true; n = (n + d + 10) % 10; show(n); } });
    job(reel, dt => { if (used || calm) return; tick += dt; if (tick > 650) { tick = 0; n = (n + 1) % 10; show(n); } });
  }

  /* ---- the mark written by scroll ---- */
  const ink = el => {
    const pen = $('.pen', el), pts = NELL_SPLINE(NELL_MARK.pen, 3), tm = $('.tm', el);
    pen.setAttribute('d', 'M' + pts.map(p => p.map(v => v.toFixed(1)).join(' ')).join('L'));
    const L = pen.getTotalLength(); pen.style.strokeDasharray = L + 1;
    return w => { pen.style.strokeDashoffset = (L + 1) * (1 - w); tm.style.opacity = w >= .995 ? 1 : 0; };
  };
  const p2 = $('.duo .p2');
  if (p2) { const put = ink(p2); let t = 0; p2.addEventListener('pointerenter', () => { if (t > 4200) t = 0; }); job(p2, dt => { const r = p2.getBoundingClientRect(); if (r.top < innerHeight * .6) t += dt; put(calm ? 1 : ease(clamp(t / 3600))); }); }
  $$('.draw').forEach(el => {
    const put = ink(el), g = $('.guides', el), s = smooth();
    job(el, dt => { const p = s(calm ? 1 : travel(el), dt); put(part(p, .02, .78)); g.style.translate = `${(p - .5) * -9}vw 0`; });
  });

  /* ---- drag the light studies ---- */
  const strip = $('.strip');
  if (strip) {
    const row = $('.row', strip), one = [...row.children];
    one.forEach(f => { const c = f.cloneNode(true); c.setAttribute('aria-hidden', 'true'); row.append(c); const i = swaps.find(s => s.el === $('figcaption', f)); if (i) swaps.push({ el: $('figcaption', c), ar: i.ar, en: i.en }); });
    const imgs = $$('img', row); let x = 0, v = 0, down = null, half = 1, lastY = scrollY;
    strip.addEventListener('pointerdown', e => { down = e.clientX; v = 0; strip.setPointerCapture(e.pointerId); });
    strip.addEventListener('pointermove', e => { if (down === null) return; const d = e.clientX - down; down = e.clientX; x += d; v = v * .6 + d * .4; });
    const up = () => { down = null; }; strip.addEventListener('pointerup', up); strip.addEventListener('pointercancel', up);
    strip.addEventListener('keydown', e => { const d = { ArrowRight: -1, ArrowLeft: 1 }[e.key]; if (d) { e.preventDefault(); v = d * 26; } });
    job(strip, dt => {
      half = row.scrollWidth / 2; const k = dt / 16.7;
      v += (scrollY - lastY) * -.012; lastY = scrollY;
      if (down === null) { x += (v - (calm ? 0 : .55)) * k; v *= Math.pow(.95, k); }
      x = ((x % half) - half) % half; row.style.transform = `translate3d(${x}px,0,0)`;
      imgs.forEach(i => { const r = i.parentNode.getBoundingClientRect(); if (r.right > 0 && r.left < innerWidth) i.style.transform = `translateX(${-15 * clamp((r.left + r.width) / (innerWidth + r.width))}%)`; });
    });
  }

  /* ---- services open under the pointer, or at mid-screen on touch ---- */
  const svc = $$('.svc');
  if (svc.length) {
    const open = s => svc.forEach(o => o.classList.toggle('is', o === s));
    if (touch) svc.forEach(s => { new IntersectionObserver(es => { if (es[0].isIntersecting) s.classList.add('is'); }, { rootMargin: '0px 0px -35% 0px' }).observe(s); });
    else { open(svc[0]); svc.forEach(s => s.addEventListener('pointerenter', () => open(s))); }
  }

  /* ---- detail finder: a grid of squares that magnify what is under them ---- */
  const det = $('.detail');
  if (det) {
    const img = $('img', det), Z = 2.6, tiles = new Map(), spots = [[.3, .62], [.565, .55], [.77, .73], [.27, .84], [.88, .78], [.53, .8], [.09, .58]]; let xl, step = 0, touched = 0;
    new IntersectionObserver((e, o) => { if (e[0].isIntersecting) { xl = new Image(); xl.src = img.dataset.xl; o.disconnect(); } }, { rootMargin: '120% 0px' }).observe(det);
    const at = (cx, cy, hold) => {
      const r = det.getBoundingClientRect(), s = r.width / Math.max(3, Math.round(r.width / 230)), c = Math.floor((cx - r.left) / s), q = Math.floor((cy - r.top) / s), k = c + ':' + q;
      let t = tiles.get(k);
      if (!t) {
        const ar = img.naturalWidth / img.naturalHeight || 1.35, W = Math.max(r.width, r.height * ar), H = W / ar, ox = (r.width - W) / 2, oy = r.height - H;
        const px = (c + .5) * s - ox, py = (q + .5) * s - oy, el = document.createElement('div'); el.className = 't';
        Object.assign(el.style, { left: c * s + 'px', top: q * s + 'px', width: s + 1 + 'px', height: s + 1 + 'px', backgroundImage: `url("${xl && xl.complete ? xl.src : img.currentSrc || img.src}")`, backgroundSize: `${W * Z}px ${H * Z}px`, backgroundPosition: `${s / 2 - px * Z}px ${s / 2 - py * Z}px` });
        det.append(el); t = { el }; tiles.set(k, t);
      }
      if (t.keep && !hold) return; clearTimeout(t.id);
      if (hold) { t.keep = !t.keep; if (t.keep) return; }
      t.id = setTimeout(() => { t.el.remove(); tiles.delete(k); }, 1300);
    };
    det.addEventListener('pointermove', e => { touched = performance.now(); at(e.clientX, e.clientY); }, { passive: true });
    det.addEventListener('click', e => { touched = performance.now(); at(e.clientX, e.clientY, true); });
    addEventListener('resize', () => { tiles.forEach(t => { clearTimeout(t.id); t.el.remove(); }); tiles.clear(); });
    job(det, (dt, now) => { if (calm || now - touched < 2600) return; const r = det.getBoundingClientRect(); if (Math.abs(r.top) > innerHeight * .5) return; const i = Math.floor(now / 520); if (i === step) return; step = i; const ar = img.naturalWidth / img.naturalHeight || 1.35, W = Math.max(r.width, r.height * ar), p = spots[i % spots.length]; at(r.left + (r.width - W) / 2 + p[0] * W, r.bottom - (1 - p[1]) * W / ar); });
  }

  /* ---- closing scene: knock the ball around the letters ---- */
  const close = $('.close');
  if (close) {
    const cv = $('canvas', close); let sc;
    const wake = new IntersectionObserver(e => { if (!e[0].isIntersecting) return; wake.disconnect(); try { sc = new NellScene(cv, { lift: .3 }); } catch (x) { cv.remove(); return; } start(); }, { rootMargin: '100% 0px' }); wake.observe(close);
    const start = () => {
      sc.inverse = true; sc.night = night ? 0 : 1; const small = innerWidth < 700;
      const b = sc.ball = { x: sc.hw * .86, y: sc.cy + sc.hh * .1, r: small ? .62 : .42, vx: 0, vy: 0 }, stir = lightBy(sc, close), ask = $('.ask', close); let mp = null, mv = [0, 0], thrown = false;
      addEventListener('resize', () => sc.resize());
      const mv_ = e => { const w = sc.world(e.clientX, e.clientY); if (mp) mv = [(w[0] - mp[0]) * .5 + mv[0] * .5, (w[1] - mp[1]) * .5 + mv[1] * .5]; mp = w; };
      close.addEventListener('pointermove', mv_, { passive: true }); close.addEventListener('pointerdown', e => { mp = null; mv_(e); }, { passive: true }); close.addEventListener('pointerleave', () => mp = null); close.addEventListener('pointerup', e => { if (e.pointerType !== 'mouse') mp = null; });
      job(close, (dt, now) => {
        if (!thrown && close.getBoundingClientRect().top < innerHeight * .35) { thrown = true; b.vx = -.06; b.vy = -.028; }
        const n = 4, k = Math.min(dt, 40) / 16.7 / n;
        for (let i = 0; i < n; i++) {
          if (mp) { const dx = b.x - mp[0], dy = b.y - mp[1], d = Math.hypot(dx, dy) || 1e-3, m = b.r + .1; if (d < m) { const ux = dx / d, uy = dy / d; b.x = mp[0] + ux * m; b.y = mp[1] + uy * m; const p = Math.max(.012, mv[0] * ux + mv[1] * uy) - (b.vx * ux + b.vy * uy); if (p > 0) { b.vx += ux * p; b.vy += uy * p; } } }
          b.x += b.vx * k; b.y += b.vy * k;
          const f = sc.f.sample, d = f(b.x, b.y), m = b.r + .02;
          if (d < m) { const e = .03; let gx = f(b.x + e, b.y) - f(b.x - e, b.y), gy = f(b.x, b.y + e) - f(b.x, b.y - e); const g = Math.hypot(gx, gy) || 1; gx /= g; gy /= g; b.x += gx * (m - d); b.y += gy * (m - d); const vn = b.vx * gx + b.vy * gy; if (vn < 0) { b.vx -= 1.78 * vn * gx; b.vy -= 1.78 * vn * gy; } }
          const X = sc.hw * .97 - b.r, T = sc.cy + sc.hh * .97 - b.r, B = sc.cy - sc.hh + 2 * sc.hh * (ask.offsetHeight + 34) / close.offsetHeight + b.r;
          if (Math.abs(b.x) > X) { b.x = Math.sign(b.x) * X; b.vx *= -.8; } if (b.y > T) { b.y = T; b.vy *= -.8; } if (b.y < B) { b.y = B; b.vy *= -.8; }
        }
        const sp = Math.hypot(b.vx, b.vy); if (sp > .32) { b.vx *= .32 / sp; b.vy *= .32 / sp; }
        const fr = Math.pow(.988, dt / 16.7); b.vx *= fr; b.vy *= fr; mv = [mv[0] * .7, mv[1] * .7];
        stir(dt, now); sc.draw(dt);
      });
    };
  }

  /* ---- work: four panes, slow dissolves, then one picture ---- */
  const show = $('.show');
  if (show) {
    const win = $('.win', show), panes = $$('.pane', win).map(el => ({ el, im: $$(':scope > img', el), n: 0 })), first = $('.first', show), s = smooth();
    let tick = 0, turn = 0, m = [0, 0], c = [0, 0], over = null;
    addEventListener('load', () => $$('img[data-src]', win).forEach(i => { i.src = i.dataset.src; }));
    const cut = p => { const n = (p.n + 1) % p.im.length; if (!p.im[n].src || !p.im[n].complete) return; p.im[p.n].classList.remove('on'); p.im[p.n = n].classList.add('on'); };
    show.addEventListener('pointermove', e => {
      m = [e.clientX / innerWidth * 2 - 1, e.clientY / innerHeight * 2 - 1];
      const p = panes.find(p => { const r = p.el.getBoundingClientRect(); return e.clientX > r.left && e.clientX < r.right && e.clientY > r.top && e.clientY < r.bottom; });
      if (p && p !== over) { cut(p); tick = 0; } over = p || null;
    }, { passive: true });
    job(show, (dt, now) => {
      const p = s(travel(show), dt), k = ease(part(p, .06, .72)), W = innerWidth, H = innerHeight, small = W < 700, k1 = 1 - Math.exp(-dt / 420);
      const idle = calm ? 0 : Math.sin(now / 3200) * .35;
      c[0] += (m[0] + idle - c[0]) * k1; c[1] += (m[1] - c[1]) * k1;
      const w0 = W * (small ? .82 : .6), h0 = H * (small ? .44 : .5), mix = (a, b) => a + (b - a) * k, w = mix(w0, W), h = mix(h0, H), lean = (4.5 + c[0] * 1.6) * (1 - k);
      Object.assign(win.style, { width: w + 'px', height: h + 'px', left: mix((W - w0) / 2, 0) + 'px', top: mix(H * (small ? .17 : .15), 0) + 'px', transform: `translate(${c[0] * 22 * (1 - k)}px, ${c[1] * 12 * (1 - k)}px) skewY(${lean}deg)` });
      win.style.setProperty('--gap', mix(small ? 6 : 10, 0) + 'px');
      win.classList.toggle('one', k > .4);
      if (k <= .4) panes.forEach((q, i) => { const d = i % 2 ? 1 : -1; q.im[q.n].style.transform = `skewY(${-lean}deg) scale(1.36) translate(${-c[0] * 2.4}%, ${-c[1] * 3 + d * idle * 4}%)`; });
      first.classList.toggle('on', p > .7);
      const tn = k > .82 ? '#F3DEB7' : 'var(--ink)'; if (show.dataset.tone !== tn) { show.dataset.tone = tn; tone(); }
      if (calm || k > .4) return; tick += dt; if (tick > 1500) { tick = 0; cut(panes[[0, 3, 1, 2][turn++ % 4]]); }
    });
  }

  /* ---- about: move the sun, the shadow answers ---- */
  const sky = $('.sky');
  if (sky) {
    const disc = $('.disc', sky), cast = $('.cast', sky); let to = null, at = [.2, .4], idle = 1e4;
    const go = e => { const r = sky.getBoundingClientRect(); to = [(e.clientX - r.left) / r.width, clamp((e.clientY - r.top) / r.height, .29, .56)]; idle = 0; };
    sky.addEventListener('pointermove', go, { passive: true }); sky.addEventListener('pointerdown', go, { passive: true });
    job(sky, (dt, now) => {
      idle += dt; if (!to || (idle > 3200 && !calm)) { const a = calm ? .8 : now / 5200; to = [.5 + Math.cos(a) * .36, .4 - Math.sin(a) * .1]; }
      const k = 1 - Math.exp(-dt / 420); at[0] += (to[0] - at[0]) * k; at[1] += (to[1] - at[1]) * k;
      const W = sky.offsetWidth, H = sky.offsetHeight, d = disc.offsetWidth;
      disc.style.transform = `translate(${at[0] * W - d / 2}px, ${at[1] * H - d / 2}px)`;
      const low = part(at[1], .29, .56), len = .38 + low * .75, slip = clamp((at[0] - .5) * 1.5, -.8, .8);
      cast.style.transform = `matrix(1, 0, ${slip * len}, ${-len}, 0, 0)`;
    });
  }

  /* ---- about: tools with weight. A small rigid-body solver: convex hulls, contacts, friction ---- */
  const pit = $('.pit');
  if (pit) {
    let W = pit.offsetWidth, H = pit.offsetHeight, held = null, begun = false, acc = 0;
    const cross = (a, b) => a[0] * b[1] - a[1] * b[0], sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
    const wrap = ps => { ps = ps.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]); const half = l => { const o = []; for (const p of l) { while (o.length > 1 && cross(sub(o[o.length - 1], o[o.length - 2]), sub(p, o[o.length - 2])) <= 0) o.pop(); o.push(p); } o.pop(); return o; }; return [...half(ps), ...half(ps.slice().reverse())]; };
    const bodies = $$('.tool', pit).map(el => ({ el, vb: +el.dataset.w, at: el.dataset.at.split(',').map(Number), raw: wrap(el.dataset.hull.split(' ').map(p => p.split(',').map(Number))), vx: 0, vy: 0, w: 0 }));
    const fit = () => {
      const s = clamp(Math.sqrt(W * H) / 1050, .56, 1.25);
      for (const b of bodies) {
        const h = b.raw.map(p => [p[0] * s, p[1] * s]); let A = 0, cx = 0, cy = 0, I = 0;
        h.forEach((p, i) => { const n = h[(i + 1) % h.length], c = cross(p, n); A += c / 2; cx += (p[0] + n[0]) * c / 6; cy += (p[1] + n[1]) * c / 6; });
        b.c = [cx / A, cy / A]; b.h = h.map(p => sub(p, b.c)); b.r = Math.max(...b.h.map(p => Math.hypot(...p)));
        b.h.forEach((p, i) => { const n = b.h[(i + 1) % h.length], c = cross(p, n); I += c * (p[0] * p[0] + p[0] * n[0] + n[0] * n[0] + p[1] * p[1] + p[1] * n[1] + n[1] * n[1]) / 12; });
        b.im = 1 / A; b.ii = 1 / I; b.el.style.width = b.vb * s + 'px'; b.el.style.transformOrigin = `${b.c[0]}px ${b.c[1]}px`;
      }
    };
    fit(); bodies.forEach((b, i) => { b.x = W * b.at[0]; b.y = -b.r - H * .1 + b.at[1] * H; b.a = (i * 1.7 % 1 - .5) * 1.1; });
    const place = b => { const c = Math.cos(b.a), s = Math.sin(b.a); b.p = b.h.map(p => [b.x + p[0] * c - p[1] * s, b.y + p[0] * s + p[1] * c]); };
    /* least-overlap axis of a against b: [overlap, edge index, normal] */
    const face = (a, b) => { let best = [-1e9]; for (let i = 0; i < a.p.length; i++) { const p = a.p[i], e = sub(a.p[(i + 1) % a.p.length], p), l = Math.hypot(...e), n = [e[1] / l, -e[0] / l]; let m = 1e9; for (const v of b.p) m = Math.min(m, (v[0] - p[0]) * n[0] + (v[1] - p[1]) * n[1]); if (m > best[0]) best = [m, i, n]; if (m > 0) break; } return best; };
    const touchPair = (a, b, out) => {
      const f = face(a, b); if (f[0] > 0) return; const g = face(b, a); if (g[0] > 0) return;
      const flip = g[0] > f[0] + .1, R = flip ? b : a, I = flip ? a : b, [, i, n] = flip ? g : f;
      let k = 0, m = 1e9; I.p.forEach((p, q) => { const e = sub(I.p[(q + 1) % I.p.length], p), l = Math.hypot(...e), d = (e[1] * n[0] - e[0] * n[1]) / l; if (d < m) { m = d; k = q; } });
      const p0 = R.p[i], p1 = R.p[(i + 1) % R.p.length], l = Math.hypot(...sub(p1, p0)), t = [-n[1], n[0]]; let s = [I.p[k], I.p[(k + 1) % I.p.length]];
      const clip = (o, sg) => { const d = s.map(v => ((v[0] - o[0]) * t[0] + (v[1] - o[1]) * t[1]) * sg), r = []; s.forEach((v, q) => { if (d[q] >= 0) r.push(v); }); if (d[0] * d[1] < 0) { const u = d[0] / (d[0] - d[1]); r.push([s[0][0] + (s[1][0] - s[0][0]) * u, s[0][1] + (s[1][1] - s[0][1]) * u]); } s = r; };
      const dir = cross([1, 0], [0, 1]) && ((p1[0] - p0[0]) * t[0] + (p1[1] - p0[1]) * t[1] > 0 ? 1 : -1); clip(p0, dir); if (s.length) clip(p1, -dir);
      for (const v of s) { const d = -((v[0] - p0[0]) * n[0] + (v[1] - p0[1]) * n[1]); if (d > 0) out.push({ a, b, n: flip ? [-n[0], -n[1]] : n, p: v, d }); }
    };
    const walls = (b, out) => b.p.forEach(v => { if (v[1] > H) out.push({ a: null, b, n: [0, -1], p: v, d: v[1] - H }); if (v[0] < 0) out.push({ a: null, b, n: [1, 0], p: v, d: -v[0] }); if (v[0] > W) out.push({ a: null, b, n: [-1, 0], p: v, d: v[0] - W }); });
    const none = { x: 0, y: 0, vx: 0, vy: 0, w: 0, im: 0, ii: 0 };
    const kick = (c, x, y) => { const { A, B, ra, rb } = c; A.vx -= x * A.im; A.vy -= y * A.im; A.w -= (ra[0] * y - ra[1] * x) * A.ii; B.vx += x * B.im; B.vy += y * B.im; B.w += (rb[0] * y - rb[1] * x) * B.ii; };
    const rel = c => [c.B.vx - c.B.w * c.rb[1] - c.A.vx + c.A.w * c.ra[1], c.B.vy + c.B.w * c.rb[0] - c.A.vy - c.A.w * c.ra[0]];
    const mass = (c, u) => { const p = cross(c.ra, u), q = cross(c.rb, u); return 1 / (c.A.im + c.B.im + p * p * c.A.ii + q * q * c.B.ii); };
    const step = h => {
      for (const b of bodies) {
        b.vy += 1700 * h;
        if (held && held.b === b) { const c = Math.cos(b.a), s = Math.sin(b.a), r = [held.l[0] * c - held.l[1] * s, held.l[0] * s + held.l[1] * c]; const go = [(held.to[0] - b.x - r[0]) * 11, (held.to[1] - b.y - r[1]) * 11], v = [b.vx - b.w * r[1], b.vy + b.w * r[0]], z = r[0] * r[0] + r[1] * r[1], m = .32 / (b.im + b.ii * z), x = (go[0] - v[0]) * m, y = (go[1] - v[1]) * m; b.vx += x * b.im; b.vy += y * b.im; b.w += (r[0] * y - r[1] * x) * b.ii; b.w *= .985; }
        const v = Math.hypot(b.vx, b.vy); if (v > 3200) { b.vx *= 3200 / v; b.vy *= 3200 / v; } b.w = clamp(b.w, -14, 14); place(b);
      }
      const cs = [];
      for (let i = 0; i < bodies.length; i++) { walls(bodies[i], cs); for (let k = i + 1; k < bodies.length; k++) { const a = bodies[i], b = bodies[k]; if (Math.hypot(a.x - b.x, a.y - b.y) < a.r + b.r) touchPair(a, b, cs); } }
      for (const c of cs) { c.A = c.a || none; c.B = c.b; c.ra = sub(c.p, [c.A.x, c.A.y]); c.rb = sub(c.p, [c.B.x, c.B.y]); c.t = [-c.n[1], c.n[0]]; c.mn = mass(c, c.n); c.mt = mass(c, c.t); c.jn = c.jt = 0; const v = rel(c), u = v[0] * c.n[0] + v[1] * c.n[1]; c.up = u < -160 ? -u * .16 : 0; }
      for (let i = 0; i < 8; i++) for (const c of cs) {
        let v = rel(c), o = c.jn; c.jn = Math.max(0, o - (v[0] * c.n[0] + v[1] * c.n[1] - c.up) * c.mn); o = c.jn - o; kick(c, c.n[0] * o, c.n[1] * o);
        v = rel(c); o = c.jt; const f = .5 * c.jn; c.jt = clamp(o - (v[0] * c.t[0] + v[1] * c.t[1]) * c.mt, -f, f); o = c.jt - o; kick(c, c.t[0] * o, c.t[1] * o);
      }
      for (const b of bodies) { b.x += b.vx * h; b.y += b.vy * h; b.a += b.w * h; b.vx *= .9994; b.w *= .998; }
      for (const c of cs) { const m = Math.max(0, c.d - .5) * .22 / (c.A.im + c.B.im); if (c.a) { c.a.x -= c.n[0] * m * c.a.im; c.a.y -= c.n[1] * m * c.a.im; } c.b.x += c.n[0] * m * c.b.im; c.b.y += c.n[1] * m * c.b.im; if (!held && Math.hypot(c.b.vx, c.b.vy) < 14 && Math.abs(c.b.w) < .1) { c.b.vx *= .9; c.b.vy *= .9; c.b.w *= .86; } }
    };
    const paint = () => bodies.forEach(b => { b.el.style.transform = `translate(${(b.x - b.c[0]).toFixed(2)}px, ${(b.y - b.c[1]).toFixed(2)}px) rotate(${b.a.toFixed(4)}rad)`; });
    const spot = e => { const r = pit.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    bodies.forEach(b => {
      b.el.addEventListener('pointerdown', e => { e.preventDefault(); const p = spot(e), d = [p[0] - b.x, p[1] - b.y], c = Math.cos(-b.a), s = Math.sin(-b.a); held = { b, l: [d[0] * c - d[1] * s, d[0] * s + d[1] * c], to: p }; b.el.setPointerCapture(e.pointerId); pit.append(b.el); });
      b.el.addEventListener('pointermove', e => { if (held && held.b === b) held.to = spot(e); });
      for (const n of ['pointerup', 'pointercancel']) b.el.addEventListener(n, () => { if (held && held.b === b) held = null; });
    });
    addEventListener('resize', () => { const w = W; W = pit.offsetWidth; H = pit.offsetHeight; fit(); bodies.forEach(b => { b.x *= W / w; b.y = Math.min(b.y, H - b.r * .5); }); });
    paint();
    job(pit, dt => {
      if (!begun) { if (pit.getBoundingClientRect().top > innerHeight * .55) return; begun = true; if (calm) for (let i = 0; i < 1500; i++) step(1 / 240); }
      acc = Math.min(acc + dt / 1000, .05); while (acc >= 1 / 240) { step(1 / 240); acc -= 1 / 240; } paint();
    });
  }

  /* ---- contact: finish the sentence, take it with you ---- */
  const hello = $('.hello');
  if (hello) {
    const picks = $$('.pick', hello).map(b => ({ b, n: 0, ar: b.dataset.ar.split('|'), en: b.dataset.enList.split('|') })), send = $('.send', hello);
    const way = CONTACT.whatsapp ? 'whatsapp' : CONTACT.email ? 'email' : 'instagram'; let back;
    const word = (p, move) => { const s = document.createElement('span'); s.textContent = p[lang][p.n]; if (move) s.className = 'in'; p.b.replaceChildren(s); };
    const name = () => send.textContent = { whatsapp: ['أرسلها واتساب', 'Send on WhatsApp'], email: ['أرسلها بالإيميل', 'Send by email'], instagram: ['انسخ الرسالة وافتح إنستغرام', 'Copy it and open Instagram'] }[way][lang === 'ar' ? 0 : 1];
    picks.forEach(p => { p.b.setAttribute('aria-live', 'polite'); p.b.addEventListener('click', () => { p.n = (p.n + 1) % p.ar.length; word(p, true); }); });
    langHooks.push(() => { picks.forEach(p => word(p)); name(); });
    send.addEventListener('click', async () => {
      const text = $('h1', hello).textContent.replace(/\s+/g, ' ').trim() + '.', q = encodeURIComponent(text);
      if (way === 'whatsapp') return void open('https://wa.me/' + CONTACT.whatsapp.replace(/\D/g, '') + '?text=' + q, '_blank', 'noopener');
      if (way === 'email') return void (location.href = 'mailto:' + CONTACT.email + '?body=' + q);
      let ok = true; try { await navigator.clipboard.writeText(text); } catch { ok = false; }
      send.textContent = ok ? (lang === 'ar' ? 'نُسخت. الصقها في الرسالة' : 'Copied. Paste it in the message') : (lang === 'ar' ? 'افتح إنستغرام' : 'Open Instagram');
      clearTimeout(back); back = setTimeout(name, 3500);
      open('https://www.instagram.com/' + CONTACT.instagram, '_blank', 'noopener');
    });
  }

  /* ---- case pages ---- */
  $$('.full img, .pair img').forEach(i => job(i.parentNode, () => { if (calm) return; const r = i.parentNode.getBoundingClientRect(); i.style.transform = `translateY(${clamp((r.top + r.height) / (innerHeight + r.height)) * -16 + 8}%)`; }));
  $$('.colours button').forEach(b => { const c = $('code', b), t = c.textContent; b.addEventListener('click', async () => { try { await navigator.clipboard.writeText(t); c.textContent = lang === 'ar' ? 'نُسخ' : 'Copied'; } catch { } setTimeout(() => c.textContent = t, 1200); }); });
  const f2 = $('.flip2'); f2?.addEventListener('click', e => { const r = f2.getBoundingClientRect(); if (e.clientX || e.clientY) { f2.style.setProperty('--x', e.clientX - r.left + 'px'); f2.style.setProperty('--y', e.clientY - r.top + 'px'); } f2.dataset.tone = f2.classList.toggle('off') ? '#B7D1EA' : '#301728'; tone(); });

  setLight(night); setLang(lang); tone();
})();
