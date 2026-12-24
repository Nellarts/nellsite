/* nell — the mark as one silk line. Hold it anywhere and pull: the strokes between the letters
   lengthen, the letters keep their shape, and it all settles back without a bounce. */
(function () {
  const N = 120, PAD = 12, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  /* the drawing as short curves [x, y, x1, y1, x2, y2, x, y ...]; short enough to follow the stretch */
  const curves = d => {
    const out = []; let sub, x = 0, y = 0, sx = 0, sy = 0, cmd = '', cx, cy;
    const lerp = (a, b) => (a + b) / 2;
    const cubic = (a, b, c, e, f, g, h, i) => {
      if (Math.abs(a - c) + Math.abs(b - e) + Math.abs(c - f) + Math.abs(e - g) + Math.abs(f - h) + Math.abs(g - i) > 14) {
        const p = lerp(a, c), q = lerp(b, e), r = lerp(c, f), s = lerp(e, g), t = lerp(f, h), u = lerp(g, i), v = lerp(p, r), w = lerp(q, s), k = lerp(r, t), l = lerp(s, u), m = lerp(v, k), n = lerp(w, l);
        cubic(a, b, p, q, v, w, m, n); cubic(m, n, k, l, t, u, h, i);
      } else sub.push(c, e, f, g, h, i);
    };
    const to = (a, b, c, e, f, g) => { cubic(x, y, a, b, c, e, f, g); x = f; y = g; };
    const line = (a, b) => to(x + (a - x) / 3, y + (b - y) / 3, x + (a - x) * 2 / 3, y + (b - y) * 2 / 3, a, b);
    for (const [, c, args] of d.matchAll(/([a-zA-Z])([^a-zA-Z]*)/g)) {
      const n = (args.match(/-?(?:\d*\.\d+|\d+)/g) || []).map(Number), up = c.toUpperCase(), rel = c !== up; let i = 0;
      if (up === 'Z') { if (x !== sx || y !== sy) line(sx, sy); cmd = up; continue; }
      do {
        const ox = rel ? x : 0, oy = rel ? y : 0;
        if (up === 'M' && !i) { x = sx = ox + n[i++]; y = sy = oy + n[i++]; out.push(sub = [x, y]); }
        else if (up === 'L' || up === 'M') line(ox + n[i++], oy + n[i++]);
        else if (up === 'H') line(ox + n[i++], y);
        else if (up === 'V') line(x, oy + n[i++]);
        else if (up === 'C') { const q = n.slice(i, i += 6); cx = ox + q[2]; cy = oy + q[3]; to(ox + q[0], oy + q[1], cx, cy, ox + q[4], oy + q[5]); }
        else if (up === 'S') { const q = n.slice(i, i += 4), s = /[CS]/.test(cmd), a = s ? 2 * x - cx : x, b = s ? 2 * y - cy : y; cx = ox + q[0]; cy = oy + q[1]; to(a, b, cx, cy, ox + q[2], oy + q[3]); }
        else if (up === 'Q') { const q = n.slice(i, i += 4), a = ox + q[0], b = oy + q[1], e = ox + q[2], f = oy + q[3]; to(x + (a - x) * 2 / 3, y + (b - y) * 2 / 3, e + (a - e) * 2 / 3, f + (b - f) * 2 / 3, e, f); }
        else throw new Error('path command ' + c);
        cmd = up;
      } while (i < n.length);
    }
    return out;
  };
  /* how willingly each part stretches: the two tails and the joins between letters do, the letters hardly */
  const M = NELL_MARK, step = M.w / N, give = new Float32Array(N + 1), sum = new Float32Array(N + 1);
  for (let i = 0; i <= N; i++) {
    const x = i * step, bump = (c, w) => Math.exp(-(((x - c) / w) ** 2)), tail = t => { t = clamp(t); return t * t * (3 - 2 * t); };
    give[i] = .07 + tail((138 - x) / 70) * tail((x - 8) / 26) + tail((x - 590) / 60) * tail((M.w - 10 - x) / 26) + .9 * bump(296, 22) + .9 * bump(420, 20) + .4 * bump(503, 16);
    if (i) sum[i] = sum[i - 1] + (give[i] + give[i - 1]) / 2 * step;
  }
  const all = sum[N], at = (a, x) => { const t = clamp(x / step, 0, N - .001), i = t | 0; return a[i] + (a[i + 1] - a[i]) * (t - i); };
  /* smooth between nodes, straight on past the ends */
  const bend = (a, x) => {
    const t = clamp(x / step, 0, N - .001), i = t | 0, f = t - i, p = a[Math.max(0, i - 1)], q = a[i], r = a[i + 1], s = a[Math.min(N, i + 2)];
    return .5 * (2 * q + (r - p) * f + (2 * p - 5 * q + 4 * r - s) * f * f + (3 * q - p - 3 * r + s) * f * f * f);
  };
  const soft = (d, m) => m * Math.tanh(d / m), NS = 'http://www.w3.org/2000/svg';

  window.NellSilk = class {
    /* host: the element the mark stands in; field: the area whose pointer it feels */
    constructor(host, field, calm) {
      const svg = this.svg = document.createElementNS(NS, 'svg'), add = (n, o) => { const e = document.createElementNS(NS, n); for (const k in o) e.setAttribute(k, o[k]); return svg.appendChild(e); };
      svg.setAttribute('viewBox', `0 0 ${M.w} ${M.h}`); svg.setAttribute('aria-hidden', 'true');
      this.ink = add('path', { 'fill-rule': 'evenodd' }); this.small = add('path', {}); this.grip = add('rect', { x: -PAD, y: -PAD, width: M.w + PAD * 2, height: M.h + PAD * 2, fill: 'none', 'pointer-events': 'all' });
      Object.assign(this, { host, field, calm, body: curves(M.path), tm: curves(M.tm), u: new Float32Array(N + 1), v: new Float32Array(N + 1), pu: new Float32Array(N + 1), pv: new Float32Array(N + 1),
        held: false, from: M.w / 2, dx: 0, dy: 0, open: 0, near: 0, hx: M.w / 2, hy: M.h / 2, px: M.w / 2, py: M.h / 2, over: false, moved: 0, slow: 0, last: 1e9 });
      host.classList.remove('mark'); host.classList.add('silk'); host.append(svg); this.draw();
      const g = this.grip, unit = e => { const r = host.getBoundingClientRect(), k = M.w / r.width; return [(e.clientX - r.left) * k, (e.clientY - r.top) * k]; };
      field.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { this.over = true; [this.px, this.py] = unit(e); } }, { passive: true });
      field.addEventListener('pointerleave', () => { this.over = false; });
      let a, b, start;
      g.addEventListener('pointerdown', e => {
        if (e.button || this.held) return; g.setPointerCapture(e.pointerId); this.id = e.pointerId; start = [e.clientX, e.clientY]; [a, b] = unit(e); this.moved = 0;
        let i = 0; while (i < N && i * step + this.u[i] < a) i++; // the part under the finger, wherever it has been stretched to
        this.from = i * step; a -= this.u[i]; b -= this.v[i]; this.dx = this.u[i]; this.dy = this.v[i]; this.held = true; host.classList.add('held');
      });
      g.addEventListener('pointermove', e => { if (!this.held || e.pointerId !== this.id) return; const [x, y] = unit(e); this.dx = x - a; this.dy = y - b; this.moved = Math.max(this.moved, Math.hypot(e.clientX - start[0], e.clientY - start[1])); });
      const drop = e => { if (!this.held || e.pointerId !== this.id) return; this.held = false; this.slow = 1; host.classList.remove('held'); };
      for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) g.addEventListener(n, drop);
      g.addEventListener('click', e => { if (this.moved > 5) e.stopPropagation(); });
      g.addEventListener('dragstart', e => e.preventDefault());
    }
    /* open: 0 at rest … 1 with both tails drawn out past the edges of the screen */
    tick(dt) {
      dt = Math.min(dt, 64); const { u, v, pu, pv } = this, r = this.host.getBoundingClientRect(), k = M.w / Math.max(1, r.width), left = r.left * k, right = (innerWidth - r.right) * k;
      const feel = this.over && !this.held && !this.calm ? 1 : 0, ez = t => 1 - Math.exp(-dt / t);
      this.near += (feel - this.near) * ez(feel ? 260 : 520); this.hx += (this.px - this.hx) * ez(190); this.hy += (this.py - this.hy) * ez(190); this.slow *= Math.exp(-dt / 700);
      let x0, dx, dy;
      if (this.held) {
        x0 = this.from; const c = at(sum, x0), side = this.dx > 0 ? c : all - c, room = this.dx > 0 ? right : left;
        dx = soft(this.dx, Math.max(24, Math.min(side * 1.9, room * .96))); dy = soft(this.dy, M.w * .15);
      } else { x0 = clamp(this.hx, 60, M.w - 60); dx = clamp(this.hx - M.w / 2, -M.w * .7, M.w * .7) * .06 * this.near; dy = clamp(this.hy - M.h / 2, -240, 240) * .06 * this.near; }
      const c0 = at(sum, x0), wide = all * .56, reach = Math.max(left, right) * 1.12 * this.open, n = Math.ceil(dt / 6), h = dt / 1000 / n; let stir = 0;
      for (let i = 0; i <= N; i++) {
        const far = Math.min(1, Math.abs(sum[i] - c0) / wide); // measured along the give, so a letter rises whole
        const tu = (dx > 0 ? dx * Math.min(1, sum[i] / Math.max(1, c0)) : dx * Math.min(1, (all - sum[i]) / Math.max(1, all - c0))) + reach * (2 * sum[i] / all - 1);
        const tv = dy * .5 * (1 + Math.cos(Math.PI * far));
        /* the part in hand answers first and the rest follows it, like cloth */
        const w = this.held ? 24 - 13 * far : 8.5 - 3 * this.slow * far, z = this.held || this.calm ? 1 : .86;
        for (let j = 0; j < n; j++) { pu[i] += (w * w * (tu - u[i]) - 2 * z * w * pu[i]) * h; u[i] += pu[i] * h; pv[i] += (w * w * (tv - v[i]) - 2 * z * w * pv[i]) * h; v[i] += pv[i] * h; }
        stir += Math.abs(pu[i]) + Math.abs(pv[i]) + Math.abs(tu - u[i]) + Math.abs(tv - v[i]);
      }
      if (stir > .6 || this.last > .6) this.draw(); this.last = stir;
    }
    draw() {
      const { u, v } = this, f = n => n.toFixed(2), trace = (lines, a, b) => { let d = ''; for (const s of lines) for (let i = 0; i < s.length; i += 2) d += (i ? (i % 6 === 2 ? 'C' : ' ') : 'M') + f(s[i] + a(s[i])) + ' ' + f(s[i + 1] + b(s[i])); return d; };
      this.ink.setAttribute('d', trace(this.body, x => bend(u, x), x => bend(v, x)));
      const a = bend(u, 718), b = bend(v, 718); // the TM travels whole
      this.small.setAttribute('d', trace(this.tm, () => a, () => b));
    }
  };
})();
