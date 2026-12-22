/* Accueil : relief réel de la Corse en WebGL2, éclairé par la position réelle du soleil.
   Données : assets/relief/corse.bin (altitudes sur une grille de 250 m, voir build_relief.py).
   Sans WebGL2, l'image assets/relief/corse.jpg posée en fond (css) reste visible. */
(async () => {
  const fig = document.getElementById("hx-visual");
  const canvas = document.getElementById("hx-canvas");
  if (!fig || !canvas) return;
  const $ = (id) => document.getElementById(id);
  const slider = $("hx-time"), live = $("hx-live"), sunText = $("hx-sun"), xyText = $("hx-xy"), zText = $("hx-readout");
  const tr = (k) => (window.BukaLabI18n ? window.BukaLabI18n.t(k) : k);
  const en = () => window.BukaLabI18n?.lang === "en";
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // grille (sortie de build_relief.py)
  const W = 450, H = 865, STEP = 0.25; // km
  const WEST = 8.36542, EAST = 9.7292, NORTH = 43.15367, SOUTH = 41.20688;
  const WK = W * STEP, HK = H * STEP, EX = 4; // relief x 4
  const PLACES = [
    { n: "Monte Cinto", d: "2 706 m", lat: 42.3797, lon: 8.9458 },
    { n: "Monte Incudine", d: "2 134 m", lat: 41.8494, lon: 9.2056, minor: 1 },
    { n: "Bastia", lat: 42.7006, lon: 9.4502 },
    { n: "Ajaccio", lat: 41.9192, lon: 8.7386 },
  ];
  const RAD = Math.PI / 180;

  /* ---- soleil : azimut et hauteur au centre de l'île (NOAA, précision ~0,1°) ---- */
  function sunAt(date, lat = 42.15, lon = 9.1) {
    const d = date / 864e5 - 10957.5; // jours depuis J2000
    const g = (357.529 + 0.98560028 * d) * RAD, q = 280.459 + 0.98564736 * d;
    const L = (q + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * RAD, e = (23.439 - 3.6e-7 * d) * RAD;
    const ra = Math.atan2(Math.cos(e) * Math.sin(L), Math.cos(L)), dec = Math.asin(Math.sin(e) * Math.sin(L));
    const ha = ((18.697374558 + 24.06570982441908 * d) * 15 + lon) * RAD - ra, p = lat * RAD;
    return {
      el: Math.asin(Math.sin(p) * Math.sin(dec) + Math.cos(p) * Math.cos(dec) * Math.cos(ha)) / RAD,
      az: (Math.atan2(-Math.sin(ha), Math.tan(dec) * Math.cos(p) - Math.sin(p) * Math.cos(ha)) / RAD + 360) % 360,
    };
  }
  // minutes écoulées depuis minuit, heure de Corse
  const clock = (d) => {
    const o = {};
    new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Paris", hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" }).formatToParts(d).forEach((p) => (o[p.type] = +p.value));
    return o.hour * 60 + o.minute + o.second / 60;
  };
  let minute = clock(new Date()), isLive = true;
  const dateFor = (m) => { const now = new Date(); return new Date(now.getTime() + (m - clock(now)) * 6e4); };

  function sunLabel() {
    const s = sunAt(dateFor(minute)), m = Math.min(1439, Math.floor(minute));
    const hh = String(Math.floor(m / 60)).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0");
    const num = (v, k) => v.toLocaleString(en() ? "en-GB" : "fr-FR", { minimumFractionDigits: k, maximumFractionDigits: k });
    const txt = s.el > -0.83
      ? tr("relief.sun").replace("{el}", num(s.el, 1)).replace("{az}", num(s.az, 0))
      : tr(s.el > -12 ? "relief.twilight" : "relief.night");
    sunText.textContent = `${hh} · ${txt}`;
    slider.setAttribute("aria-valuetext", sunText.textContent);
    live.classList.toggle("is-on", isLive);
    live.setAttribute("aria-pressed", String(isLive));
  }

  const gl = canvas.getContext("webgl2", { antialias: true, alpha: false, powerPreference: "low-power" });
  if (!gl || !("DecompressionStream" in window) || !gl.getExtension("EXT_color_buffer_half_float") && !gl.getExtension("EXT_color_buffer_float")) return;

  /* ---- données ---- */
  let z;
  try {
    const r = await fetch("assets/relief/corse.bin?v=1");
    if (!r.ok) return;
    const b = new Uint8Array(await new Response(r.body.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer());
    const n = W * H;
    if (b.length !== 2 * n) return;
    z = new Float32Array(n);
    for (let j = 0, i = 0; j < H; j++) for (let x = 0, a = 0; x < W; x++, i++) { a = (a + (b[i] | (b[n + i] << 8))) << 16 >> 16; z[i] = a; }
  } catch (_) { return; }

  // distance à la côte (km), en mer : transformée par chanfrein
  const dist = new Float32Array(W * H);
  for (let i = 0; i < z.length; i++) dist[i] = z[i] > 0 ? 0 : 1e4;
  const relax = (i, k, c) => { if (dist[k] + c < dist[i]) dist[i] = dist[k] + c; };
  for (let j = 1; j < H; j++) for (let x = 1; x < W - 1; x++) { const i = j * W + x; relax(i, i - 1, 1); relax(i, i - W, 1); relax(i, i - W - 1, 1.414); relax(i, i - W + 1, 1.414); }
  for (let j = H - 2; j >= 0; j--) for (let x = W - 2; x > 0; x--) { const i = j * W + x; relax(i, i + 1, 1); relax(i, i + W, 1); relax(i, i + W + 1, 1.414); relax(i, i + W - 1, 1.414); }

  /* ---- programmes ---- */
  const HEAD = `#version 300 es
precision highp float; precision highp sampler2D;
uniform sampler2D T; const vec2 G=vec2(${W}.,${H}.); const float STEP=${STEP}; const float EX=${EX}.;
`;
  const prog = (vs, fs) => {
    const p = gl.createProgram();
    [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].forEach(([t, s]) => {
      const o = gl.createShader(t); gl.shaderSource(o, HEAD + s); gl.compileShader(o);
      if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o));
      gl.attachShader(p, o);
    });
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const u = {};
    for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name; u[n] = gl.getUniformLocation(p, n); }
    return { p, u };
  };

  // ombres portées : marche vers le soleil dans la grille, recalculée seulement quand l'heure change
  const shadow = prog(
    `out vec2 uv; void main(){ vec2 q=vec2((gl_VertexID<<1)&2,gl_VertexID&2); uv=q; gl_Position=vec4(q*2.-1.,0.,1.); }`,
    `in vec2 uv; out vec4 o; uniform vec3 S;
    void main(){
      float h0=texture(T,uv).r*.001+.004, len=length(S.xz), lit=1.;
      if(S.y<=0.001){ o=vec4(0.); return; }
      vec2 dir=S.xz/len; float slope=S.y/len, d=.3;
      for(int i=0;i<90;i++){
        vec2 q=uv+dir*d/(G*STEP); float h=h0+slope*d;
        if(h>2.75||q.x<0.||q.y<0.||q.x>1.||q.y>1.) break;
        lit=min(lit,.5+(h-texture(T,q).r*.001)/(d*.022));
        if(lit<=0.) break;
        d*=1.055; d+=.06;
      }
      o=vec4(vec3(clamp(lit,0.,1.)),1.);
    }`);

  const land = prog(
    `uniform mat4 M; out vec2 uv; out vec3 P;
    void main(){ ivec2 c=ivec2(gl_VertexID%${W},gl_VertexID/${W}); uv=(vec2(c)+.5)/G; float h=texelFetch(T,c,0).r;
      P=vec3((uv.x-.5)*G.x*STEP,h*.001*EX,(uv.y-.5)*G.y*STEP); gl_Position=M*vec4(P,1.); }`,
    `in vec2 uv; in vec3 P; out vec4 o; uniform sampler2D SH; uniform vec3 S; uniform float day; uniform float px;
    vec3 ramp(float h){
      vec3 c=mix(vec3(.173,.42,.40),vec3(.435,.604,.525),smoothstep(0.,350.,h));
      c=mix(c,vec3(.827,.78,.627),smoothstep(350.,850.,h)); c=mix(c,vec3(.80,.56,.353),smoothstep(850.,1450.,h));
      c=mix(c,vec3(.725,.345,.173),smoothstep(1450.,2000.,h)); return mix(c,vec3(.965,.93,.87),smoothstep(2050.,2500.,h)); }
    float iso(float h,float e,float w){ float f=h/e; float d=abs(fract(f-.5)-.5)/max(fwidth(f),1e-4); return 1.-smoothstep(w-.5,w+.5,d); }
    void main(){
      vec4 t=texture(T,uv); if(t.b<.5) discard;
      vec2 e=1./G; float k=2.2*.001/(2.*STEP);
      vec3 n=normalize(vec3((texture(T,uv-vec2(e.x,0.)).r-texture(T,uv+vec2(e.x,0.)).r)*k,1.,(texture(T,uv-vec2(0.,e.y)).r-texture(T,uv+vec2(0.,e.y)).r)*k));
      vec3 a=ramp(t.r);
      float sh=texture(SH,uv).r, l=max(dot(n,S),0.)*sh/(.30+.70*max(S.y,0.));
      float low=1.-smoothstep(.05,.42,S.y);
      vec3 warm=mix(vec3(1.,.98,.94),vec3(1.12,.76,.50),low);
      vec3 jour=a*(vec3(.20,.25,.30)*(.55+.45*n.y)+warm*l*.98);
      // nuit : ombrage conventionnel des cartes, lumière au nord-ouest, courbes de niveau visibles
      float c=max(dot(n,normalize(vec3(-.62,.62,-.62))),0.);
      vec3 nuit=mix(a,vec3(.23,.45,.55),.72)*(.07+.86*c*c);
      float g=iso(t.r,400.,.5)*smoothstep(1.5,.4,px*.9);
      nuit+=vec3(.23,.56,.63)*g*.42; jour*=1.-.13*g;
      o=vec4(pow(mix(nuit,jour,day),vec3(.94)),1.);
    }`);

  const sea = prog(
    `uniform mat4 M; out vec2 uv; out vec3 P;
    void main(){ vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1); uv=q; P=vec3((q.x-.5)*G.x*STEP,0.,(q.y-.5)*G.y*STEP); gl_Position=M*vec4(P,1.); }`,
    `in vec2 uv; in vec3 P; out vec4 o; uniform float t; uniform float day;
    void main(){
      vec3 bg=vec3(.059,.106,.141); vec4 q=texture(T,uv); float d=q.g*STEP;
      vec2 b=min(uv,1.-uv)*G*STEP; float edge=smoothstep(0.,6.,min(b.x,b.y));
      float f=sqrt(d)*2.1-t*.10, w=fwidth(f);
      float l=(1.-smoothstep(.4,1.4,abs(fract(f-.5)-.5)/max(w,1e-4)))*exp(-d*.24)*edge;
      vec3 c=bg+vec3(.09,.21,.25)*exp(-d*.42)*edge*(.55+.45*day)+vec3(.23,.56,.63)*l*.6;
      o=vec4(c,1.);
    }`);

  /* ---- textures et maillage ---- */
  const tex = (unit, w, h, internal, format, type, data) => {
    const t = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, internal, w, h, 0, format, type, data);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  };
  const px4 = new Float32Array(W * H * 4);
  for (let i = 0; i < z.length; i++) { px4[4 * i] = z[i]; px4[4 * i + 1] = Math.min(dist[i], 400); px4[4 * i + 2] = z[i] > 0 ? 1 : 0; }
  tex(0, W, H, gl.RGBA16F, gl.RGBA, gl.FLOAT, px4);
  const shTex = tex(1, W, H, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, null);
  const fbo = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, shTex, 0);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);

  const idx = [];
  for (let j = 0; j < H - 1; j++) for (let x = 0; x < W - 1; x++) {
    const i = j * W + x;
    if (z[i] || z[i + 1] || z[i + W] || z[i + W + 1]) idx.push(i, i + W, i + 1, i + 1, i + W, i + W + 1);
  }
  gl.bindVertexArray(gl.createVertexArray());
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(idx), gl.STATIC_DRAW);
  const count = idx.length;

  /* ---- caméra ---- */
  const norm = (a) => { const l = Math.hypot(...a); return a.map((v) => v / l); };
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const PITCH = 47 * RAD, FOV = 26 * RAD, HOME = -0.12; // yaw 0 = vue depuis l'ouest, nord à gauche
  let yaw = HOME, vw = 0, vh = 0, cam = null;
  // points extrêmes de la côte : l'île doit tenir dans le cadre quel que soit l'angle
  const rim = [];
  for (let j = 0; j < H; j += 6) {
    let l = -1, r = -1;
    for (let x = 0; x < W; x++) if (z[j * W + x] > 0) { if (l < 0) l = x; r = x; }
    if (l >= 0) [l, r].forEach((x) => rim.push([(x / W - 0.5) * WK, (j / H - 0.5) * HK]));
  }
  function camera() {
    const f = 1 / Math.tan(FOV / 2), fx = (f * vh) / vw, cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(PITCH), sp = Math.sin(PITCH);
    const F = [cy * cp, -sp, -sy * cp], R = [sy, 0, cy], U = cross(R, F);
    // plus petite distance qui convient, et recentrage de l'image (décentrement)
    const fit = (D) => {
      let x0 = 9, x1 = -9, y0 = 9, y1 = -9;
      for (const [x, k] of rim) {
        const d = D + F[0] * x + F[2] * k, X = ((R[0] * x + R[2] * k) * fx) / d, Y = ((U[0] * x + U[2] * k) * f) / d;
        if (X < x0) x0 = X; if (X > x1) x1 = X; if (Y < y0) y0 = Y; if (Y > y1) y1 = Y;
      }
      return { ok: x1 - x0 < 1.8 && y1 - y0 < 1.5, ox: -(x0 + x1) / 2, oy: -(y0 + y1) / 2 - 0.03 };
    };
    let lo = 130, hi = 1400;
    for (let i = 0; i < 14; i++) { const m = (lo + hi) / 2; if (fit(m).ok) hi = m; else lo = m; }
    const D = hi, { ox, oy } = fit(D), eye = F.map((v) => -v * D), n = 20, r = 2200;
    const A = (r + n) / (n - r), B = (2 * r * n) / (n - r), m = new Float32Array(16);
    for (let i = 0; i < 3; i++) { m[4 * i] = R[i] * fx + ox * F[i]; m[4 * i + 1] = U[i] * f + oy * F[i]; m[4 * i + 2] = -F[i] * A; m[4 * i + 3] = F[i]; }
    const e = dot(F, eye);
    m[12] = -dot(R, eye) * fx - ox * e; m[13] = -dot(U, eye) * f - oy * e; m[14] = e * A + B; m[15] = -e;
    cam = { m, eye, F, R, U, f, fx, ox, oy, km: (2 * D) / f / vh };
  }
  const zAt = (x, k) => { const c = Math.floor((x / WK + 0.5) * W), r = Math.floor((k / HK + 0.5) * H); return c < 0 || r < 0 || c >= W || r >= H ? -1 : z[r * W + c]; };
  const place = (lat, lon) => { const x = ((lon - WEST) / (EAST - WEST) - 0.5) * WK, k = ((NORTH - lat) / (NORTH - SOUTH) - 0.5) * HK; return [x, (Math.max(zAt(x, k), 0) / 1000) * EX, k]; };

  /* ---- repères ---- */
  const box = $("hx-places");
  PLACES.forEach((p) => {
    p.p = place(p.lat, p.lon);
    p.el = document.createElement("span");
    p.el.className = "hx-place" + (p.d ? " is-peak" : "") + (p.minor ? " is-minor" : "");
    p.el.innerHTML = `<b>${p.n}</b>${p.d ? `<i>${p.d}</i>` : ""}`;
    box.appendChild(p.el);
  });

  /* ---- rendu ---- */
  let sunDrawn = null, t = 0;
  function draw() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) { canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); }
    vw = w; vh = h; camera();
    const s = sunAt(dateFor(minute)), el = s.el * RAD, az = s.az * RAD;
    const S = [Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el)];
    const k = Math.max(0, Math.min(1, (s.el + 1) / 5)), day = k * k * (3 - 2 * k);
    if (sunDrawn === null || Math.abs(sunDrawn - minute) > 0.75) {
      sunDrawn = minute;
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.viewport(0, 0, W, H); gl.disable(gl.DEPTH_TEST);
      gl.useProgram(shadow.p); gl.uniform1i(shadow.u.T, 0); gl.uniform3fv(shadow.u.S, S); gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    }
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0.059, 0.106, 0.141, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.disable(gl.DEPTH_TEST);
    gl.useProgram(sea.p); gl.uniform1i(sea.u.T, 0); gl.uniformMatrix4fv(sea.u.M, false, cam.m); gl.uniform1f(sea.u.t, t); gl.uniform1f(sea.u.day, day);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.enable(gl.DEPTH_TEST);
    gl.useProgram(land.p); gl.uniform1i(land.u.T, 0); gl.uniform1i(land.u.SH, 1); gl.uniformMatrix4fv(land.u.M, false, cam.m);
    gl.uniform3fv(land.u.S, S); gl.uniform1f(land.u.day, day); gl.uniform1f(land.u.px, cam.km / dpr);
    gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_INT, 0);

    PLACES.forEach((p) => {
      const v = p.p.map((q, i) => q - cam.eye[i]), d = dot(v, cam.F);
      p.el.style.transform = `translate(${((dot(v, cam.R) * cam.fx / d + cam.ox + 1) / 2 * w).toFixed(1)}px, ${((1 - dot(v, cam.U) * cam.f / d - cam.oy) / 2 * h).toFixed(1)}px)`;
    });
  }

  /* ---- altitude sous le curseur ---- */
  const fmt = (lat, lon) => `${lat.toFixed(3)}°N · ${lon.toFixed(3)}°E`;
  function pick(e) {
    if (!cam) return;
    const r = canvas.getBoundingClientRect(), nx = ((e.clientX - r.left) / r.width) * 2 - 1 - cam.ox, ny = 1 - ((e.clientY - r.top) / r.height) * 2 - cam.oy;
    const v = norm([0, 1, 2].map((i) => cam.F[i] + (cam.R[i] * nx) / cam.fx + (cam.U[i] * ny) / cam.f));
    if (v[1] >= 0) return;
    let s = (12 - cam.eye[1]) / v[1];
    const end = -cam.eye[1] / v[1];
    let x, k, a = 0;
    for (; ; s += 0.12) {
      if (s > end) s = end;
      x = cam.eye[0] + v[0] * s; k = cam.eye[2] + v[2] * s; a = zAt(x, k);
      if (s === end || (a / 1000) * EX >= cam.eye[1] + v[1] * s) break;
    }
    if (a < 0) return;
    xyText.textContent = fmt(NORTH - (k / HK + 0.5) * (NORTH - SOUTH), WEST + (x / WK + 0.5) * (EAST - WEST));
    zText.textContent = a > 0 ? `z = ${a.toLocaleString(en() ? "en-GB" : "fr-FR")} m` : tr("relief.sea");
  }

  /* ---- interactions ---- */
  let drag = null, idle = 0, sweep = null, dirty = true;
  canvas.addEventListener("pointerdown", (e) => { drag = { x: e.clientX, yaw }; canvas.setPointerCapture(e.pointerId); fig.classList.add("is-drag"); pick(e); });
  canvas.addEventListener("pointermove", (e) => {
    if (drag) { yaw = drag.yaw + (e.clientX - drag.x) * 0.007; idle = 0; dirty = true; }
    pick(e);
  });
  ["pointerup", "pointercancel"].forEach((n) => canvas.addEventListener(n, () => { drag = null; idle = 0; fig.classList.remove("is-drag"); }));
  slider.addEventListener("input", () => { sweep = null; isLive = false; minute = +slider.value; sunLabel(); dirty = true; });
  live.addEventListener("click", () => { sweep = null; isLive = true; minute = clock(new Date()); slider.value = minute; sunLabel(); dirty = true; });
  window.addEventListener("bukalab-lang", sunLabel);
  window.addEventListener("resize", () => { dirty = true; });
  let seen = true;
  if ("IntersectionObserver" in window) new IntersectionObserver((es) => { seen = es[es.length - 1].isIntersecting; }).observe(fig);
  canvas.addEventListener("webglcontextlost", () => { fig.classList.remove("is-ready"); seen = false; });

  // à l'ouverture, la journée défile de l'aube jusqu'à maintenant
  const now0 = minute;
  if (!reduce) {
    let dawn = 0;
    while (dawn < 720 && sunAt(dateFor(dawn)).el < -2) dawn += 5;
    if (now0 > dawn + 60) { sweep = { from: dawn, to: now0, t: 0 }; minute = dawn; }
  }

  let last = 0, phase = 0;
  function loop(now) {
    const dt = last ? Math.min((now - last) / 1000, 0.05) : 0;
    last = now;
    if (seen && canvas.offsetParent !== null && !document.body.classList.contains("intro-on")) {
      if (sweep) {
        sweep.t = Math.min(1, sweep.t + dt / 4.5);
        const q = sweep.t, e = q < 0.5 ? 2 * q * q : 1 - Math.pow(-2 * q + 2, 2) / 2;
        minute = sweep.from + (sweep.to - sweep.from) * e;
        if (q === 1) sweep = null;
        slider.value = minute; sunLabel();
      } else if (isLive && Math.abs(clock(new Date()) - minute) > 1) {
        minute = clock(new Date()); slider.value = minute; sunLabel(); dirty = true;
      }
      if (!reduce) {
        t += dt; idle += dt;
        if (!drag && idle > 0.6) { phase += dt * 0.16; yaw += Math.cos(phase) * dt * 0.06; }
        draw();
      } else if (dirty) { draw(); dirty = false; }
    }
    requestAnimationFrame(loop);
  }
  slider.value = minute;
  sunLabel();
  draw();
  fig.classList.add("is-ready");
  requestAnimationFrame(loop);
})();
console.log("%c· BukaLab ·%c\nLire le code source : signe de curiosité.\nIl existe un carnet. Les courbes de niveau savent où.", "color:#c4622d;font-weight:bold", "color:#5b6670");
