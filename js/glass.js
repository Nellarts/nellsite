/* nell — reeded glass. A picture (or the mark) rests behind upright ribs of glass;
   the ribs under your pointer turn clear, one by one, and settle again behind it. */
(function () {
  const MAX = 48;
  const VS = `#version 300 es
in vec2 p; void main(){ gl_Position = vec4(p, 0., 1.); }`;
  const FS = `#version 300 es
precision highp float;
uniform sampler2D uA, uB; uniform vec4 uBoxA, uBoxB; uniform vec2 uRes, uLod;
uniform float uN, uTurn, uFrom, uShut, uNight, uPlain, uClear[${MAX}];
uniform vec3 uCover, uBack, uInk; out vec4 o;
vec3 look(sampler2D t, vec4 box, float lod, vec2 q, float wide){
  vec4 c = vec4(0.);
  for (int i = -2; i <= 2; i++) c += textureLod(t, (vec2(q.x + float(i) * wide, q.y) - box.xy) / box.zw, lod);
  c /= 5.;
  return uPlain > .5 ? mix(uBack, uInk, c.a) : c.rgb;
}
void main(){
  vec2 q = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y) / uRes;
  float x = q.x * uN, i = min(floor(x), uN - 1.), f = x - i, mid = (i + .5) / uN, px = uN / uRes.x;
  float k = uClear[int(i)], g = f - .5, bend = mix(uPlain > .5 ? 2.1 : 3.1, 1., k);
  vec2 s = vec2(mid + g * bend / uN, q.y);
  float wide = (1. - k) * .0035, away = abs(mid - uFrom);
  float turn = clamp(uTurn * 1.9 - away * .9 / max(uFrom, 1. - uFrom), 0., 1.); turn = turn * turn * (3. - 2. * turn);
  vec3 a = look(uA, uBoxA, uLod.x + (1. - k) * 1.6, s, wide), col = a;
  if (uTurn > 0.) col = mix(a, look(uB, uBoxB, uLod.y + (1. - k) * 1.6, s, wide), smoothstep(f - px, f + px, turn * (1. + 2. * px) - px));
  if (uPlain < .5) col = mix(col, col * vec3(.36, .25, .38) + vec3(.035, .012, .03), uNight);
  float edge = smoothstep(.5, .36, abs(g));
  col *= mix(1. + g * .13 - (1. - edge) * .05, 1., k);
  float shut = clamp(uShut * 1.8 - (1. - q.x) * .8, 0., 1.); shut = shut * shut * (3. - 2. * shut);
  col = mix(col, uCover, smoothstep(f - px, f + px, shut * (1. + 2. * px) - px));
  o = vec4(col, 1.);
}`;
  const hex = h => [1, 3, 5].map(i => parseInt(h.substr(i, 2), 16) / 255);

  window.NellGlass = class {
    /* pics: [{ src, x, y }] — x, y: which part stays in view when the picture is cropped (0..1);
       drop: on wide screens, lower it by this share of the height (plain backdrops only). No pics: the mark itself. */
    constructor(canvas, pics) {
      const gl = this.gl = canvas.getContext('webgl2', { antialias: false, alpha: false });
      if (!gl) throw new Error('no webgl2');
      const pr = gl.createProgram();
      for (const [t, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); gl.attachShader(pr, o); }
      gl.bindAttribLocation(pr, 0, 'p'); gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr));
      gl.useProgram(pr); const at = {}; this.u = n => at[n] ||= gl.getUniformLocation(pr, n);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      Object.assign(this, { c: canvas, pics, plain: !pics, clear: new Float32Array(MAX), x: .5, on: 0, all: false, now: 0, next: -1, turn: 0, from: .5, shut: 0, night: 0, cover: 'wall', tex: [] });
      if (this.plain) this.tex[0] = this.mark();
      this.resize();
    }
    upload(src) {
      const gl = this.gl, t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); gl.generateMipmap(gl.TEXTURE_2D);
      for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
      return { t, w: src.naturalWidth || src.width, h: src.naturalHeight || src.height };
    }
    mark() {
      const M = NELL_MARK, S = 2.7, P = 8, c = document.createElement('canvas'); c.width = (M.w + P * 2) * S; c.height = (M.h + P * 2) * S;
      const x = c.getContext('2d'); x.setTransform(S, 0, 0, S, P * S, P * S); x.fill(new Path2D(M.path), 'evenodd'); x.fill(new Path2D(M.tm));
      return this.upload(c);
    }
    async load(i) {
      if (this.tex[i]) return; const im = new Image(); im.src = this.pics[i].src; await im.decode(); this.tex[i] = this.upload(im);
    }
    /* turn the ribs over to another picture, starting from x */
    show(i, x = .5) { if (this.next >= 0 || i === this.now || !this.tex[i]) return false; this.next = i; this.turn = 0; this.from = x; return true; }
    resize() {
      const r = this.c.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2, Math.sqrt(4e6 / Math.max(1, r.width * r.height)));
      this.vw = r.width; this.vh = r.height; this.c.width = Math.max(1, r.width * d | 0); this.c.height = Math.max(1, r.height * d | 0);
      this.n = Math.min(MAX, Math.max(12, Math.round(r.width / (r.width < 700 ? 27 : 46)))); this.gl.viewport(0, 0, this.c.width, this.c.height);
      if (this.drawn) this.draw(0); // resizing wipes the canvas: repaint before the browser shows it
    }
    box(i) {
      const t = this.tex[i], W = this.vw, H = this.vh;
      if (this.plain) { const w = W * (W < 700 ? .94 : .88), h = w * t.h / t.w; return [(W - w) / 2 / W, (H * (W < 700 ? .3 : .36) - h / 2) / H, w / W, h / H, t.w / w]; }
      const p = this.pics[i], s = Math.max(W / t.w, H / t.h), w = t.w * s, h = t.h * s; return [(W - w) * p.x / W, (H - h) * p.y / H + (W > H ? p.drop || 0 : 0), w / W, h / H, 1 / s];
    }
    draw(dt) {
      if (!this.tex[this.now]) return;
      const gl = this.gl, u = this.u, reach = Math.max(2.2, 150 / (this.vw / this.n));
      for (let i = 0; i < this.n; i++) {
        const d = Math.abs(i + .5 - this.x * this.n) / reach, e = Math.min(1, Math.max(0, 1.5 - d)), to = this.all ? 1 : e * e * (3 - 2 * e) * this.on;
        this.clear[i] += (to - this.clear[i]) * (1 - Math.exp(-dt / (to > this.clear[i] ? 130 : 620)));
      }
      if (this.next >= 0) { this.turn += dt / 1500; if (this.turn >= 1) { this.now = this.next; this.next = -1; this.turn = 0; } }
      const b = this.next >= 0 ? this.next : this.now, A = this.box(this.now), B = this.box(b), z = this.vw / this.c.width, lod = q => Math.max(0, Math.log2(q[4] * z));
      const mix = (p, q) => { const a = hex(p), c = hex(q); return a.map((v, i) => v + (c[i] - v) * this.night); };
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.tex[this.now].t); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.tex[b].t);
      gl.uniform1i(u('uA'), 0); gl.uniform1i(u('uB'), 1); gl.uniform4fv(u('uBoxA'), A.slice(0, 4)); gl.uniform4fv(u('uBoxB'), B.slice(0, 4)); gl.uniform2f(u('uLod'), lod(A), lod(B));
      gl.uniform2f(u('uRes'), this.c.width, this.c.height); gl.uniform1fv(u('uClear'), this.clear);
      const t = this.turn;
      for (const [n, v] of [['uN', this.n], ['uTurn', t], ['uFrom', this.from], ['uShut', this.shut], ['uNight', this.night], ['uPlain', this.plain ? 1 : 0]]) gl.uniform1f(u(n), v);
      gl.uniform3fv(u('uCover'), this.cover === 'wall' ? mix('#B7D1EA', '#301728') : mix('#821D1B', '#B7D1EA'));
      gl.uniform3fv(u('uBack'), mix('#301728', '#B7D1EA')); gl.uniform3fv(u('uInk'), mix('#B7D1EA', '#821D1B'));
      gl.drawArrays(gl.TRIANGLES, 0, 3); this.drawn = true;
    }
  };
})();
