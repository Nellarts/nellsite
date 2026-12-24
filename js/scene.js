/* nell — the lit wall. A raymarched relief of the mark, lit through a window by the visitor. */
(function () {
  const M = window.NELL_MARK, S = 2, PAD = 60, U = 100;
  let field;

  function spline(pts, step) {
    const out = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[Math.max(i - 1, 0)], b = pts[i], c = pts[i + 1], d = pts[Math.min(i + 2, pts.length - 1)];
      const n = Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / step);
      for (let k = 0; k < n; k++) {
        const t = k / n, t2 = t * t, t3 = t2 * t;
        out.push([0, 1].map(j => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t2 + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t3)));
      }
    }
    out.push(pts[pts.length - 1]);
    return out;
  }
  window.NELL_SPLINE = spline;

  // exact euclidean distance transform, one axis at a time
  function edt(g, w, h) {
    const n = Math.max(w, h), f = new Float64Array(n), v = new Int32Array(n), z = new Float64Array(n + 1);
    const pass = (o, st, len) => {
      for (let q = 0; q < len; q++) f[q] = g[o + q * st];
      let k = 0; v[0] = 0; z[0] = -1e20; z[1] = 1e20;
      for (let q = 1; q < len; q++) {
        let s;
        do { const r = v[k]; s = (f[q] - f[r] + q * q - r * r) / (q - r) / 2; } while (s <= z[k] && --k > -1);
        k++; v[k] = q; z[k] = s; z[k + 1] = 1e20;
      }
      for (let q = 0, k2 = 0; q < len; q++) { while (z[k2 + 1] < q) k2++; const r = v[k2]; g[o + q * st] = f[r] + (q - r) * (q - r); }
    };
    for (let x = 0; x < w; x++) pass(x, w, h);
    for (let y = 0; y < h; y++) pass(y * w, 1, w);
  }

  function buildField() {
    if (field) return field;
    const w = Math.round((M.w + PAD * 2) * S), h = Math.round((M.h + PAD * 2) * S);
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const x = c.getContext('2d', { willReadFrequently: true });
    x.setTransform(S, 0, 0, S, PAD * S, PAD * S);
    x.fill(new Path2D(M.path), 'evenodd'); x.fill(new Path2D(M.tm));
    const px = x.getImageData(0, 0, w, h).data, N = w * h;
    const outer = new Float64Array(N), inner = new Float64Array(N);
    for (let i = 0; i < N; i++) {
      const a = px[i * 4 + 3] / 255, d = .5 - a;
      outer[i] = a === 1 ? 0 : a === 0 ? 1e20 : Math.max(0, d) ** 2;
      inner[i] = a === 0 ? 0 : a === 1 ? 1e20 : Math.max(0, -d) ** 2;
    }
    edt(outer, w, h); edt(inner, w, h);
    const data = new Float32Array(N * 2); let best = 0, bi = 0;
    for (let i = 0; i < N; i++) {
      const d = (Math.sqrt(outer[i]) - Math.sqrt(inner[i])) / S / U;
      data[i * 2] = d; if (d < best) { best = d; bi = i; }
    }
    // soften texel steps so edges stay clean when the camera flies in
    const tmp = new Float32Array(N);
    for (let pass = 0; pass < 2; pass++) for (const st of [1, w]) {
      for (let i = 0; i < N; i++) tmp[i] = data[i * 2];
      for (let i = st; i < N - st; i++) data[i * 2] = (tmp[i - st] + 2 * tmp[i] + tmp[i + st]) / 4;
    }
    // when does the pen first reach each point?
    const route = spline(M.pen, 1), R = 18 * S;
    route.forEach((p, k) => {
      const cx = (p[0] + PAD) * S, cy = (p[1] + PAD) * S, t = (k + 1) / route.length * .96;
      for (let yy = Math.max(0, cy - R | 0); yy < Math.min(h, cy + R); yy++)
        for (let xx = Math.max(0, cx - R | 0); xx < Math.min(w, cx + R); xx++)
          if ((xx - cx) ** 2 + (yy - cy) ** 2 < R * R) { const i = (yy * w + xx) * 2 + 1; if (!data[i]) data[i] = t; }
    });
    for (let yy = (20 + PAD) * S; yy < (57 + PAD) * S; yy++) for (let xx = (674 + PAD) * S; xx < (738 + PAD) * S; xx++) data[(yy * w + xx) * 2 + 1] = .98;
    for (let i = 0; i < N; i++) if (!data[i * 2 + 1] && data[i * 2] < .06) data[i * 2 + 1] = .96;
    const toWorld = i => [((i % w) / S - PAD - M.w / 2) / U, -(((i / w) | 0) / S - PAD - M.h / 2) / U];
    const sample = (wx, wy) => {
      const fx = Math.min(w - 1, Math.max(0, (wx * U + M.w / 2 + PAD) * S)), fy = Math.min(h - 1, Math.max(0, (-wy * U + M.h / 2 + PAD) * S));
      const ex = wx - ((fx / S - PAD - M.w / 2) / U), ey = wy + ((fy / S - PAD - M.h / 2) / U);
      return data[((fy | 0) * w + (fx | 0)) * 2] + Math.hypot(ex, ey);
    };
    return field = { w, h, data, core: toWorld(bi), sample, length: route.length / U };
  }

  const VS = `#version 300 es
in vec2 p; void main(){ gl_Position = vec4(p,0.,1.); }`;
  const FS = `#version 300 es
precision highp float;
uniform sampler2D uF; uniform vec2 uRes, uHalf, uSkew; uniform vec3 uCam, uL;
uniform float uWrite, uRise, uSun, uFlat, uLen, uPane; uniform vec4 uBall;
uniform vec3 cWL, cWS, cML, cMS, cB; out vec4 o;
const float FOV = .38;
float mark(vec2 p){
  vec2 q = clamp(p, -uHalf + .01, uHalf - .01);
  vec2 s = texture(uF, vec2(q.x, -q.y) / uHalf * .5 + .5).rg;
  float d = s.r + length(p - q);
  if (uWrite < 1.) d = max(d, (s.g - uWrite) * uLen);
  return d;
}
float z0(){ return .30 * uRise; } float z1(){ return z0() + .02 + .22 * uRise; }
float map(vec3 p){
  float a = z0(), b = z1(), r = min(.022, (b - a) * .3);
  vec2 w = vec2(mark(p.xy) + r, abs(p.z - (a + b) * .5) - (b - a) * .5 + r);
  return min(max(w.x, w.y), 0.) + length(max(w, 0.)) - r;
}
float pane(vec2 q, float s){
  q.y += q.x * .24;
  vec2 g = vec2(1.62, 1.18), h = vec2(.74, .52);
  vec2 c = vec2(clamp(floor(q.x / g.x), -1., 0.) + .5, clamp(floor(q.y / g.y + .5), -1., 1.)) * g;
  vec2 e = abs(q - c) - h;
  return smoothstep(s, -s, max(e.x, e.y));
}
// the ball is exact geometry; only the thin slab holding the letters is marched
float ballShade(vec3 p, vec3 v){
  if (uBall.w <= 0.) return 1.;
  vec3 o = p - uBall.xyz; float b = dot(o, v), h = b * b - dot(o, o) + uBall.w * uBall.w;
  if (-b < 0.) return 1.;
  float d = sqrt(max(0., uBall.w * uBall.w - h)) - uBall.w, t = -b - sqrt(max(h, 0.));
  return t < 0. ? 1. : smoothstep(0., 1., 9. * d / max(t, .02));
}
float shadow(vec3 p, bool ball){
  vec3 v = uL - p; float L = length(v); v /= L;
  float s = ball ? 1. : ballShade(p, v);
  float a = max(.02, (z0() - .04 - p.z) / v.z), b = min(L, (z1() + .01 - p.z) / v.z);
  if (b <= a || s < .01) return s;
  if (mark((p + v * (a + b) * .5).xy) > length(v.xy) * (b - a) * .5 + b / 12. + .02) return s;
  float t = a, r = 1.;
  for (int i = 0; i < 30; i++){
    float d = map(p + v * t);
    r = min(r, 15. * d / t + .02);
    if (r < .03 || t > b) break;
    t += clamp(d * .7, .009, .2);
  }
  return s * smoothstep(0., 1., clamp(r, 0., 1.));
}
void main(){
  vec2 uv = (gl_FragCoord.xy - .5 * uRes) / uRes.x * 2. * FOV;
  vec3 ro = vec3(uCam.xy + uSkew, uCam.z), rd = normalize(vec3(uv - uSkew / uCam.z, -1.));
  float tw = ro.z / -rd.z, t = max(0., (ro.z - z1() - .002) / -rd.z), te = min(tw, (ro.z - z0() + .002) / -rd.z), tb = 1e5;
  bool hit = false, ball = false;
  if (mark((ro + rd * (t + te) * .5).xy) < length(rd.xy) * (te - t) * .5 + .02)
    for (int i = 0; i < 64; i++){
      float d = map(ro + rd * t);
      if (i == 63 && d < .01) hit = true;
      if (d < max(.0003, .00013 * t)){ hit = true; break; }
      t += d * (uWrite < 1. ? .7 : .92);
      if (t > te) break;
    }
  if (uBall.w > 0.){
    vec3 oc = ro - uBall.xyz; float b = dot(oc, rd), h = b * b - dot(oc, oc) + uBall.w * uBall.w;
    if (h > 0.){ tb = -b - sqrt(h); if (!hit || tb < t){ ball = true; hit = true; t = tb; } }
  }
  vec3 p = ro + rd * (hit ? t : tw), n = vec3(0., 0., 1.);
  if (ball) n = normalize(p - uBall.xyz);
  else if (hit){ vec2 e = vec2(.004, -.004);
    n = normalize(e.xyy * map(p + e.xyy) + e.yyx * map(p + e.yyx) + e.yxy * map(p + e.yxy) + e.xxx * map(p + e.xxx)); }
  vec3 l = normalize(uL - p);
  float win = pane((mix(p.xy, uL.xy, .22)) * vec2(.62, .72) * uPane, .07 * uPane) * uSun;
  float s = shadow(p + n * .012, ball);
  vec3 col;
  if (!hit){
    float ao = 1.;
    if (uBall.w > 0.) ao *= mix(.55, 1., smoothstep(0., uBall.w * 1.5, length(p.xy - uBall.xy)));
    float near = .10 * exp(-dot(p.xy - uL.xy, p.xy - uL.xy) * .12) * s;
    col = mix(cWS, cWL, clamp((win * .92 + .08 * uSun) * s + near, 0., 1.) * ao) * mix(1., ao, .5);
  } else {
    float nl = max(dot(n, l), 0.);
    vec3 r = reflect(rd, n);
    if (ball){
      float f = pow(1. - max(dot(n, -rd), 0.), 3.);
      col = cB * (.28 + .9 * nl * mix(.35, 1., s)) + cWL * f * .35;
      vec2 k = (r.xy / max(r.z, .05) - l.xy / max(l.z, .2)) * .95;
      col += r.z > .05 ? vec3(.34) * pane(k, .06) * uSun : vec3(0.);
    } else {
      float face = smoothstep(.75, 1., n.z);
      float v = mix(clamp(nl * 1.1, 0., 1.) * .55, 1., face) * mix(.42, 1., win * s);
      col = mix(cMS, cML, v);
      col += cML * pow(max(dot(r, l), 0.), 18.) * .5 * (1. - face) * s;
    }
  }
  col = mix(col, cML, uFlat);
  float dn = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);
  o = vec4(col + (dn - .5) / 200. * (1. - uFlat), 1.);
}`;

  const hex = h => [1, 3, 5].map(i => parseInt(h.substr(i, 2), 16) / 255);
  const PAL = {
    day:   { cWL: '#B7D1EA', cWS: '#7790B2', cML: '#821D1B', cMS: '#3A0B0D', cB: '#301728' },
    night: { cWL: '#4A2840', cWS: '#1D0C17', cML: '#B7D1EA', cMS: '#4C5F7C', cB: '#821D1B' }
  };
  for (const k in PAL) for (const j in PAL[k]) PAL[k][j] = hex(PAL[k][j]);

  class Scene {
    constructor(canvas, opt) {
      const gl = this.gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
      if (!gl) throw new Error('no webgl2');
      this.c = canvas; this.opt = opt || {}; this.f = buildField();
      const mk = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
      const pr = gl.createProgram(); gl.attachShader(pr, mk(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, mk(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr);
      if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr));
      gl.useProgram(pr); this.u = n => (this['$' + n] ||= gl.getUniformLocation(pr, n));
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0); gl.bindAttribLocation(pr, 0, 'p'); gl.vertexAttribPointer(gl.getAttribLocation(pr, 'p'), 2, gl.FLOAT, false, 0, 0);
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG16F, this.f.w, this.f.h, 0, gl.RG, gl.FLOAT, this.f.data);
      for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
      gl.uniform2f(this.u('uHalf'), this.f.w / S / U / 2, this.f.h / S / U / 2);
      gl.uniform1f(this.u('uLen'), this.f.length);
      this.q = 1; this.slow = 0;
      Object.assign(this, { write: 1, rise: 1, sun: 1, flat: 0, zoom: 0, night: 0, light: [-3, 2.4], aim: [-3, 2.4], skew: [0, 0], ball: null });
      this.resize();
    }
    resize() {
      const r = this.c.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 1.5, Math.sqrt(1.5e6 / Math.max(1, r.width * r.height))) * this.q;
      this.vw = r.width; this.vh = r.height;
      this.c.width = Math.max(1, r.width * d | 0); this.c.height = Math.max(1, r.height * d | 0);
      this.gl.viewport(0, 0, this.c.width, this.c.height);
      this.D = 3.66 / (r.width < 700 ? .93 : .86) / .38 + .5;
      this.cy = this.opt.cy ?? -.2;
      if (this.opt.lift) this.cy = -this.opt.lift * .38 * this.D * r.height / r.width;
      this.hw = .38 * this.D; this.hh = this.hw * r.height / r.width;
      if (this.drawn) this.draw(0); // resizing wipes the canvas: repaint before the browser shows it
    }
    world(x, y) { const r = this.c.getBoundingClientRect(); return [((x - r.left) / r.width * 2 - 1) * this.hw, -((y - r.top) / r.height * 2 - 1) * this.hh + this.cy]; }
    draw(dt) {
      // keep it fluid on slower GPUs by trading resolution
      if (dt > 21 && dt < 200) { if (++this.slow > 24 && this.q > .62) { this.q *= .8; this.slow = 0; this.resize(); } } else this.slow = Math.max(0, this.slow - .5);
      const gl = this.gl, k = 1 - Math.exp(-dt / 160), u = this.u;
      for (const i of [0, 1]) { this.light[i] += (this.aim[i] - this.light[i]) * k; this.skew[i] = this.light[i] * .14 * (1 - this.zoom); }
      const near = .55, dist = Math.exp(Math.log(this.D - near) * (1 - this.zoom) + Math.log(.022 * Math.min(1, this.vw / this.vh)) * this.zoom), f = dist / (this.D - near), core = this.f.core;
      gl.uniform2f(u('uRes'), this.c.width, this.c.height);
      gl.uniform2f(u('uSkew'), this.skew[0], this.skew[1]);
      gl.uniform3f(u('uCam'), core[0] * (1 - f), core[1] * (1 - f) + this.cy * f, dist + near);
      gl.uniform3f(u('uL'), this.light[0], this.light[1], 3.1);
      for (const [n, v] of [['uWrite', this.write], ['uRise', this.rise], ['uSun', this.sun], ['uFlat', this.flat]]) gl.uniform1f(u(n), v);
      gl.uniform1f(u('uPane'), this.vw < this.vh ? .6 : 1);
      const b = this.ball; gl.uniform4f(u('uBall'), b ? b.x : 0, b ? b.y : 0, b ? b.r : 0, b ? b.r : 0);
      for (const n in PAL.day) { const a = PAL.day[n], z = PAL.night[n], t = this.night; gl.uniform3f(u(n), a[0] + (z[0] - a[0]) * t, a[1] + (z[1] - a[1]) * t, a[2] + (z[2] - a[2]) * t); }
      gl.drawArrays(gl.TRIANGLES, 0, 3); this.drawn = true;
    }
  }
  window.NellScene = Scene;
})();
