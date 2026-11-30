// Particle Swarm, re-told: "¿Cuántos días dura el aceite de la freidora?"
// Classic script: needs the globals THREE, K and registerStyle (lib/stage.js). Sets window.STYLE.
(function () {
  // ---------------------------------------------------------------- content
  // Four populations keep their identity the whole clip: the steel of the fryer, the oil that gets used, the crumbs
  // and water every batch leaves behind, and the fresh oil that replaces it at the end.
  const DURATION = 14;
  const WALL = '#2a5a63';
  const SHARE = { steel: 0.16, oil: 0.42, crumbs: 0.06, fresh: 0.36 };
  const T = { fry: 3.0, dark: 6.0, drain: 9.0, refill: 10.5 };   // the turns of the story (seconds); picture and sound share them

  // ---- drawings on the 960 x 540 frame
  const rr = (ctx, x, y, w, h, r) => { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); };
  const ramp = (ctx, y0, y1, colors) => { const g = ctx.createLinearGradient(0, y0, 0, y1); colors.forEach((c, i) => g.addColorStop(i / (colors.length - 1), c)); return g; };
  // the fryer, cut open: a thick rounded steel tub, open at the top, with rolled rims
  const VAT = { x0: 160, x1: 560, y0: 330, y1: 640, wall: 30 };
  const steel = (ctx) => {
    const { x0, x1, y0, y1, wall } = VAT;
    ctx.fillStyle = ramp(ctx, y0, y1, ['#dfe5ea', '#b8c1c8', '#8d969e']);
    rr(ctx, x0, y0, x1 - x0, y1 - y0, 46); ctx.fill();
    ctx.globalCompositeOperation = 'destination-out';
    rr(ctx, x0 + wall, y0 - 60, x1 - x0 - 2 * wall, y1 - y0 - wall + 60, [0, 0, 24, 24]); ctx.fill();
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = '#eef2f5';
    rr(ctx, x0 - 6, y0 - 6, wall + 12, 16, 8); ctx.fill();
    rr(ctx, x1 - wall - 6, y0 - 6, wall + 12, 16, 8); ctx.fill();
  };
  // the oil in the tub: a wavy surface, rounded at the bottom like the tub
  const OIL = { x0: 192, x1: 528, top: 392, bottom: 608 };
  const oilPath = (ctx) => {
    const { x0, x1, top, bottom } = OIL, r = 22;
    ctx.beginPath(); ctx.moveTo(x0, top);
    for (let x = x0; x <= x1; x += 6) ctx.lineTo(x, top + 4 * Math.sin(x / 26) + 2 * Math.sin(x / 9));
    ctx.lineTo(x1, bottom - r); ctx.quadraticCurveTo(x1, bottom, x1 - r, bottom); ctx.lineTo(x0 + r, bottom); ctx.quadraticCurveTo(x0, bottom, x0, bottom - r); ctx.closePath();
  };
  const oil = (colors) => (ctx) => { oilPath(ctx); ctx.fillStyle = ramp(ctx, OIL.top, OIL.bottom, colors); ctx.fill(); };
  // the used oil, poured off into a waste container on the right (the oil itself takes the container's shape)
  // (vertical cut: the container sits below the fryer, so the old oil drains straight down into it)
  const BK = { top: 760, bottom: 930, x0: 265, x1: 455, b0: 287, b1: 433 };
  const bucketPath = (ctx) => {
    ctx.beginPath(); ctx.moveTo(BK.x0, BK.top);
    for (let x = BK.x0; x <= BK.x1; x += 6) ctx.lineTo(x, BK.top + 3 * Math.sin(x / 20));
    ctx.lineTo(BK.b1, BK.bottom - 18); ctx.quadraticCurveTo(BK.b1, BK.bottom, BK.b1 - 18, BK.bottom); ctx.lineTo(BK.b0 + 18, BK.bottom); ctx.quadraticCurveTo(BK.b0, BK.bottom, BK.b0, BK.bottom - 18); ctx.closePath();
  };
  const usedOil = (ctx) => { bucketPath(ctx); ctx.fillStyle = ramp(ctx, BK.top, BK.bottom, ['#6e3c12', '#4e2a0c', '#341b07']); ctx.fill(); };
  // crumbs and bits of batter: small lumps, most of them sunk to the bottom. `box` is where they lie, `pal` their colours
  const crumbs = (box, pal, seed) => (ctx) => {
    const r = K.rng(seed), [x0, y0, x1, y1] = box;
    for (let i = 0; i < 80; i++) {
      const sink = Math.pow(r(), 0.45), x = r.range(x0, x1), y = y0 + (y1 - y0) * sink, s = r.range(4.5, 10.5);
      ctx.fillStyle = r.pick(pal); ctx.beginPath(); ctx.ellipse(x, y, s * r.range(1, 1.6), s, r.range(0, 3.14), 0, 7); ctx.fill();
    }
  };
  const FRESH_GOLD = ['#ffe07a', '#f7c43c', '#eba51c'];
  const glowLow = (lo, hi) => (x, y) => lo + (hi - lo) * Math.min(1, Math.max(0, (y - OIL.top) / (OIL.bottom - OIL.top)));   // hotter at the bottom, over the burner

  const ABOVE = { cloud: { at: [-0.3, 8.6, 0.5], size: [1.1, 0.35, 0.3] } };          // the next batch, waiting above the frame
  const JUG = { cloud: { at: [0.2, 11.0, 0.6], size: [1.4, 0.5, 0.35] } };             // fresh oil, waiting high above the frame
  const IN_OIL = [OIL.x0 + 12, OIL.top + 30, OIL.x1 - 12, OIL.bottom - 10];
  const IN_BUCKET = [287, 785, 433, 918];
  const LIGHT_CRUMBS = ['#d8a456', '#c48a3a', '#e8c27a', '#a86c2a'];
  const BURNT_CRUMBS = ['#4a2a10', '#3a200c', '#5e3614', '#2c1808'];

  const TARGETS = [
    { id: 'cloud', parts: {
      steel: { cloud: { at: [-0.4, 1.8, 3.5], size: [2.4, 3.4, 2.6] } }, oil: { cloud: { at: [0.3, 1.4, 4.0], size: [2.6, 3.8, 3.0] } },
      crumbs: ABOVE, fresh: JUG } },
    { id: 'fresh', parts: {
      steel: { puff: 0.5, draw: steel },
      oil: { puff: 0.55, restless: 0.006, draw: oil(['#ffd968', '#f2bb36', '#e3a01c']) },
      crumbs: ABOVE, fresh: JUG } },
    { id: 'fry', parts: {
      steel: { puff: 0.5, draw: steel },
      oil: { puff: 0.55, restless: 0.012, glow: glowLow(0.0, 0.45), draw: oil(['#f9cc4e', '#eaa526', '#d98a14']) },
      crumbs: { puff: 0.9, restless: 0.02, draw: crumbs(IN_OIL, LIGHT_CRUMBS, 7) },
      fresh: JUG } },
    { id: 'dark', parts: {
      steel: { puff: 0.5, draw: steel },
      oil: { puff: 0.55, restless: 0.018, glow: glowLow(0.0, 0.25), draw: oil(['#8a4c14', '#5e300c', '#3a1c06']) },
      crumbs: { puff: 0.9, restless: 0.02, draw: crumbs(IN_OIL, BURNT_CRUMBS, 7) },
      fresh: JUG } },
    { id: 'drained', parts: {
      steel: { puff: 0.5, draw: steel },
      oil: { puff: 0.6, restless: 0.004, draw: usedOil },
      crumbs: { puff: 0.9, draw: crumbs(IN_BUCKET, BURNT_CRUMBS, 11) },
      fresh: JUG } },
    { id: 'refill', parts: {
      steel: { puff: 0.5, draw: steel },
      oil: { puff: 0.6, restless: 0.004, draw: usedOil },
      crumbs: { puff: 0.9, draw: crumbs(IN_BUCKET, BURNT_CRUMBS, 11) },
      fresh: { puff: 0.55, restless: 0.005, glow: 0.08, draw: oil(FRESH_GOLD) } } },
  ];

  const FLIGHTS = [
    { to: 'fresh', t0: -1.45, dur: 1.2, spread: 0.6, waves: 3, wave: [-1, 0.3, 0], push: 1.2, flow: 1.4, lift: 5, swirl: 0.5, late: 0.5 },
    // the batches drop in from above, three at a time, while the heat runs up through the oil from the burner
    { to: 'fry', t0: T.fry, dur: 0.85, spread: 1.3, waves: 3, wave: [0, 1, 0], push: 0.25, flow: 0.35, lift: 0.3, swirl: 0, scatter: 0.25, late: 0.3 },
    // days of use: the oil darkens from the bottom up and the crumbs burn
    { to: 'dark', t0: T.dark, dur: 0.9, spread: 1.6, waves: 1, wave: [0, 1, 0], push: 0, flow: 0.1, lift: 0, swirl: 0, scatter: 0.35, late: 0 },
    // drained: the old oil and its crumbs pour out to the right into the waste container
    { to: 'drained', t0: T.drain, dur: 1.1, spread: 0.55, waves: 1, wave: [0.15, -1, 0], push: 0.35, flow: 0.3, lift: 0.4, swirl: 0.05, late: 0.3 },
    // fresh oil pours in from above
    { to: 'refill', t0: T.refill, dur: 1.15, spread: 0.6, waves: 1, wave: [0, -1, 0], push: 0.35, flow: 0.45, lift: 0.8, swirl: 0.1, late: 0.35 },
  ];

  const DIALS = {
    swell: () => 0,
    shake: (t) => K.seg(t, T.fry - 0.2, T.fry + 0.8) * (1 + 0.6 * K.seg(t, T.dark, T.dark + 1.5)) * (1 - K.seg(t, T.drain, T.drain + 0.6)) + 0.4 * K.seg(t, T.refill + 1.2, T.refill + 2.0),
    heat: (t) => K.seg(t, T.fry - 0.3, T.fry + 1.2, K.ease.inOut) * (1 - 0.35 * K.seg(t, T.dark, T.dark + 1.5)) * (1 - K.seg(t, T.drain - 0.2, T.drain + 0.8, K.ease.out)) + 0.45 * K.seg(t, T.refill + 1.3, T.refill + 2.5, K.ease.inOut),
  };

  const CAPTIONS = [
    { t0: 0.3, t1: T.fry - 0.05, text: 'Aceite nuevo en la freidora: limpio y dorado' },
    { t0: T.fry + 0.2, t1: T.dark - 0.05, text: 'A 180 °C, cada tanda suelta agua y migas' },
    { t0: T.dark + 0.2, t1: T.drain - 0.05, text: 'Con los días se oxida y se oscurece' },
    { t0: T.drain + 0.25, t1: 99, text: 'Con más del 25 % de compuestos polares, hay que cambiarlo' },
  ];

  const style = registerStyle({
    id: 'particle-swarm-aceite',
    name: 'Particle Swarm',
    family: 'Flat content made physical',
    topic: '¿Cuántos días dura el aceite de la freidora?',
    duration: DURATION,
    T, CAPTIONS,
    fonts: ['600 62px "Inter"'],
    render: { samples: 96, shutter: 0.45, tone: 'neutral', exposure: 1.0, bloom: 0.25, bloomThreshold: 1.3, vignette: 0.4, grain: 0.004, fov: 30, background: WALL },

    build(S) {
      const { THREE, K, scene, camera, renderer } = S;
      const TW = 256, TH = 240, N = TW * TH;
      const UNIT = 90, FW = 720 / UNIT, FH = 1280 / UNIT;   // vertical: the drawing is 720 x 1280
      const RADIUS = 0.026;
      const PARTS = Object.keys(SHARE), COUNT = PARTS.map((id) => Math.round(N * SHARE[id]));
      COUNT[0] += N - COUNT.reduce((a, b) => a + b, 0);

      // ---------------------------------------------------------------- 1. drawings -> bead positions
      const W = 720, H = 1280, HW = W / 2, HH = H / 2;
      function inflate(px, bridge = 0) {
        let m = new Uint8Array(HW * HH), x0 = HW, x1 = 0, y0 = HH, y1 = 0; const u = new Float32Array(HW * HH);
        for (let y = 1; y < HH - 1; y++) for (let x = 1; x < HW - 1; x++) {
          const i = (2 * y * W + 2 * x) * 4 + 3;
          if (px[i] > 127 && px[i + 4] > 127 && px[i + W * 4] > 127 && px[i + W * 4 + 4] > 127) { m[y * HW + x] = 1; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
        }
        for (let b = 0; b < bridge; b++) {
          const g = m.slice(); x0 = Math.max(1, x0 - 1); y0 = Math.max(1, y0 - 1); x1 = Math.min(HW - 2, x1 + 1); y1 = Math.min(HH - 2, y1 + 1);
          for (let y = y0; y <= y1; y++) for (let x = x0, i = y * HW + x0; x <= x1; x++, i++) if (m[i - 1] || m[i + 1] || m[i - HW] || m[i + HW]) g[i] = 1;
          m = g;
        }
        for (let n = 0; n < 500; n++) for (let y = y0; y <= y1; y++) for (let x = x0, i = y * HW + x0; x <= x1; x++, i++) if (m[i]) u[i] += 1.93 * ((u[i - 1] + u[i + 1] + u[i - HW] + u[i + HW]) / 4 + 1 - u[i]);
        return (i) => 2 * Math.sqrt(u[(Math.floor(i / W) >> 1) * HW + ((i % W) >> 1)]) / UNIT;
      }
      const cache = new Map();   // the same drawing in two targets is sampled once (same places, and faster)
      function sample(tg) {
        const top = new Float32Array(W * H), box = [1e9, 1e9, -1e9, -1e9], all = [];
        PARTS.forEach((id, pi) => {
          const part = tg.parts ? tg.parts[id] : tg, n = COUNT[pi], r = K.rng(20 + pi), pts = [];
          if (part.cloud) {
            const { at, size } = part.cloud;
            for (let i = 0; i < n; i++) pts.push({ x: at[0] + r.gauss() * size[0], y: at[1] + r.gauss() * size[1], z: at[2] + r.gauss() * size[2], w: -r.range(0.3, 0.9), c: null, g: 0 });
          } else {
            const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
            const ctx = cv.getContext('2d', { willReadFrequently: true }); part.draw(ctx, W, H);
            const px = ctx.getImageData(0, 0, W, H).data, ink = [];
            for (let i = 0; i < W * H; i++) if (px[i * 4 + 3] > 127) ink.push(i);
            const key = part.draw.toString() + '|' + part.puff + '|' + part.body + '|' + ink.length + '|' + ink[0] + '|' + ink[ink.length - 1];
            let hfn = cache.get(key);
            if (!hfn) {
              const bulge = part.puff ? inflate(px) : () => 0, whole = part.body ? inflate(px, 3) : () => 0;
              hfn = (i) => (part.puff || 0) * bulge(i) + (part.body || 0) * whole(i); cache.set(key, hfn);
            }
            const height = hfn;
            const per = n / ink.length, picks = [];
            for (const i of ink) { let m = Math.floor(per + ((i % W) * 0.7548776662 + Math.floor(i / W) * 0.5698402909) % 1); while (m-- > 0) picks.push(i); }
            for (let i = picks.length - 1; i > 0; i--) { const j = r.int(0, i); [picks[i], picks[j]] = [picks[j], picks[i]]; }
            while (picks.length < n) picks.push(r.pick(ink));
            for (let k = 0; k < n; k++) {
              const i = picks[k], x = (i % W) + r(), y = Math.floor(i / W) + r(), h = height(i);
              const z = top[i] + h - Math.min(h, 0.5) * Math.pow(r(), 3) + (part.float || 0) * r();
              pts.push({ x: x / UNIT - FW / 2, y: FH / 2 - y / UNIT, z, w: part.restless || 0, c: [px[i * 4], px[i * 4 + 1], px[i * 4 + 2]], g: typeof part.glow === 'function' ? part.glow(x, y) : part.glow || 0 });
            }
            for (const i of ink) { top[i] += height(i); const x = i % W, y = Math.floor(i / W); box[0] = Math.min(box[0], x); box[1] = Math.min(box[1], y); box[2] = Math.max(box[2], x); box[3] = Math.max(box[3], y); }
          }
          for (const p of pts) p.key = p.x + 0.45 * r.gauss();
          all.push(...pts.sort((a, b) => a.key - b.key));
        });
        const drawn = box[2] > box[0], cx = drawn ? (box[0] + box[2]) / 2 : W / 2, cy = drawn ? (box[1] + box[3]) / 2 : H / 2;
        const hx = drawn ? (box[2] - box[0]) / 2 / UNIT : FW / 2, hy = drawn ? (box[3] - box[1]) / 2 / UNIT : FH / 2;
        return { pts: all, centre: [(cx - W / 2) / UNIT, (H / 2 - cy) / UNIT, 0], half: [hx, hy, drawn ? Math.max(hx, hy) : 3] };
      }
      const pos = new Float32Array(N * TARGETS.length * 4), col = new Uint8Array(N * TARGETS.length * 4);
      const sets = TARGETS.map(sample);
      // a bead waiting in a cloud wears the colour of the nearest target where it has a place (the next one first)
      const colourOf = (k, i) => { for (let d = 1; d < sets.length; d++) { if (k + d < sets.length && sets[k + d].pts[i].c) return sets[k + d].pts[i].c; if (k - d >= 0 && sets[k - d].pts[i].c) return sets[k - d].pts[i].c; } return [200, 200, 200]; };
      sets.forEach((set, k) => set.pts.forEach((p, i) => {
        const o = (k * N + i) * 4, c = p.c || colourOf(k, i);
        pos[o] = p.x; pos[o + 1] = p.y; pos[o + 2] = p.z; pos[o + 3] = p.w;
        col[o] = c[0]; col[o + 1] = c[1]; col[o + 2] = c[2]; col[o + 3] = Math.round(255 * Math.min(1, Math.max(0, p.g)));
      }));
      const posTex = new THREE.DataTexture(pos, TW, TH * TARGETS.length, THREE.RGBAFormat, THREE.FloatType); posTex.needsUpdate = true;
      const colTex = new THREE.DataTexture(col, TW, TH * TARGETS.length, THREE.RGBAFormat, THREE.UnsignedByteType); colTex.colorSpace = THREE.SRGBColorSpace; colTex.needsUpdate = true;
      const index = (id) => TARGETS.findIndex((tg) => tg.id === id);

      // ---------------------------------------------------------------- 2. the motion: where bead i is at time t
      const U = {
        uTargets: { value: posTex }, uColors: { value: colTex }, uFrom: { value: 0 }, uTo: { value: 1 }, uTime: { value: 0 },
        uT0: { value: 0 }, uDur: { value: 1 }, uSpread: { value: 0.3 }, uWave: { value: new THREE.Vector3() }, uFlow: { value: 1 }, uLift: { value: 1 }, uSwirl: { value: 0 }, uLate: { value: 0.5 }, uScatter: { value: 0 }, uPush: { value: 1 }, uWaves: { value: 3 }, uSeed: { value: 0 },
        uCa: { value: new THREE.Vector3() }, uCb: { value: new THREE.Vector3() }, uHalfA: { value: new THREE.Vector3() }, uSwellA: { value: 0 }, uSwellB: { value: 0 }, uShake: { value: 0 },
      };
      const motion = new THREE.ShaderMaterial({ uniforms: U, depthTest: false, depthWrite: false, vertexShader: 'void main(){ gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: `
        precision highp float; precision highp int; precision highp sampler2D;
        uniform sampler2D uTargets; uniform int uFrom, uTo;
        uniform float uTime, uT0, uDur, uSpread, uFlow, uLift, uSwirl, uLate, uScatter, uPush, uWaves, uSeed, uSwellA, uSwellB, uShake; uniform vec3 uWave, uCa, uCb, uHalfA;
        float hash(float n){ return fract(sin(n * 12.9898) * 43758.5453); }
        vec4 permute(vec4 x){ x = ((x * 34.0) + 1.0) * x; return x - floor(x / 289.0) * 289.0; }
        float snoise(vec3 v, out vec3 grad){
          const vec2 C = vec2(1.0 / 6.0, 1.0 / 3.0); const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);
          vec3 i = floor(v + dot(v, C.yyy)), x0 = v - i + dot(i, C.xxx);
          vec3 g = step(x0.yzx, x0.xyz), l = 1.0 - g, i1 = min(g.xyz, l.zxy), i2 = max(g.xyz, l.zxy);
          vec3 x1 = x0 - i1 + C.xxx, x2 = x0 - i2 + C.yyy, x3 = x0 - D.yyy;
          i = i - floor(i / 289.0) * 289.0;
          vec4 p = permute(permute(permute(i.z + vec4(0.0, i1.z, i2.z, 1.0)) + i.y + vec4(0.0, i1.y, i2.y, 1.0)) + i.x + vec4(0.0, i1.x, i2.x, 1.0));
          vec3 ns = 0.142857142857 * D.wyz - D.xzx;
          vec4 j = p - 49.0 * floor(p * ns.z * ns.z), x_ = floor(j * ns.z), y_ = floor(j - 7.0 * x_);
          vec4 x = x_ * ns.x + ns.yyyy, y = y_ * ns.x + ns.yyyy, h = 1.0 - abs(x) - abs(y);
          vec4 b0 = vec4(x.xy, y.xy), b1 = vec4(x.zw, y.zw), s0 = floor(b0) * 2.0 + 1.0, s1 = floor(b1) * 2.0 + 1.0, sh = -step(h, vec4(0.0));
          vec4 a0 = b0.xzyw + s0.xzyw * sh.xxyy, a1 = b1.xzyw + s1.xzyw * sh.zzww;
          vec3 p0 = vec3(a0.xy, h.x), p1 = vec3(a0.zw, h.y), p2 = vec3(a1.xy, h.z), p3 = vec3(a1.zw, h.w);
          vec4 norm = 1.79284291400159 - 0.85373472095314 * vec4(dot(p0, p0), dot(p1, p1), dot(p2, p2), dot(p3, p3));
          p0 *= norm.x; p1 *= norm.y; p2 *= norm.z; p3 *= norm.w;
          vec4 m = max(0.6 - vec4(dot(x0, x0), dot(x1, x1), dot(x2, x2), dot(x3, x3)), 0.0), m2 = m * m, m4 = m2 * m2;
          vec4 pdx = vec4(dot(p0, x0), dot(p1, x1), dot(p2, x2), dot(p3, x3)), tmp = m2 * m * pdx;
          grad = 42.0 * (-8.0 * (tmp.x * x0 + tmp.y * x1 + tmp.z * x2 + tmp.w * x3) + m4.x * p0 + m4.y * p1 + m4.z * p2 + m4.w * p3);
          return 42.0 * dot(m4, pdx);
        }
        vec3 curl(vec3 p){
          vec3 a, b, c; snoise(p, a); snoise(p + vec3(31.4, 17.2, 47.9), b); snoise(p + vec3(-23.7, 61.1, 9.3), c);
          return vec3(c.y - b.z, a.z - c.x, b.x - a.y);
        }
        vec3 rest(vec4 T, vec3 c, float swell, float t, vec4 rnd){
          vec3 p = T.xyz;
          if (T.w < 0.0) return p - T.w * sin(t * vec3(0.37, 0.29, 0.23) + rnd.xyz * 6.283);
          p += (p - c) * swell;
          p.z += 0.035 * sin(dot(p.xy, vec2(0.9, 0.6)) - t * 1.3);
          p.xy += 0.012 * sin(p.yx * 1.7 + t * vec2(0.9, 1.1));
          p += T.w * uShake * (sin(t * (4.0 + 6.0 * rnd.xyz) + rnd.yzw * 40.0) + 0.6 * sin(t * (10.0 + 7.0 * rnd.zxy) + rnd.wxy * 23.0));
          return p + 0.003 * sin(t * (2.0 + 3.0 * rnd.xyz) + rnd.yzw * 40.0);
        }
        void main(){
          ivec2 px = ivec2(gl_FragCoord.xy);
          float id = float(px.x + px.y * ${TW});
          vec4 rnd = vec4(hash(id * 1.31 + uSeed), hash(id * 2.17 + 13.0 + uSeed), hash(id * 3.71 + 29.0), hash(id * 5.03 + 41.0));
          vec4 TA = texelFetch(uTargets, ivec2(px.x, px.y + uFrom * ${TH}), 0), TB = texelFetch(uTargets, ivec2(px.x, px.y + uTo * ${TH}), 0);
          vec3 a = rest(TA, uCa, uSwellA, uTime, rnd), b = rest(TB, uCb, uSwellB, uTime, rnd);
          float moves = smoothstep(0.0, 0.04, distance(TA.xyz, TB.xyz));
          vec2 dir = normalize(uWave.xy + 1e-5), out2 = TA.xy - uCa.xy;
          float front = mix(clamp(dot(out2, dir) / (2.0 * dot(abs(dir), uHalfA.xy)) + 0.5, 0.0, 1.0), clamp(length(out2) / uHalfA.z, 0.0, 1.0), uWave.z);
          vec3 wind = normalize(mix(vec3(dir, 0.35), vec3(out2, 1.3), uWave.z));
          front += 0.06 * sin(dot(TA.xy, vec2(2.3, 1.7)) + uSeed) + 0.08 * rnd.x;
          if (uWaves > 1.5) front = (floor(front * uWaves) + smoothstep(0.0, 0.45, fract(front * uWaves))) / uWaves;
          float wait = uSpread * front + moves * uScatter * rnd.x + (rnd.y > 0.975 ? uLate * (0.4 + 0.6 * rnd.z) : 0.0);
          float u = clamp((uTime - uT0 - wait) / (uDur * mix(0.75, 1.0, rnd.w)), 0.0, 1.0);
          float w = pow(u, 2.2), s = 1.0 - exp(-6.5 * w) * (cos(8.67 * w) + 0.75 * sin(8.67 * w));
          s = mix(s, 1.0, smoothstep(0.85, 1.0, u));
          vec3 p = mix(a, b, s);
          float E = moves * (u < 0.3 ? 1.0 - pow(1.0 - u / 0.3, 3.0) : 1.0 - smoothstep(0.3, 0.68, u));
          float far = 0.5 + 0.5 * rnd.z, hero = pow(rnd.w, 6.0);
          float sw = uSwirl * E * far, cs = cos(sw), sn = sin(sw);
          p.xy = mat2(cs, sn, -sn, cs) * p.xy;
          p += E * wind * (uPush * far + uLift * hero);
          vec3 q = p;
          for (int i = 0; i < 3; i++) q += E * uFlow * far * 0.33 * curl(q * 0.22 + vec3(uSeed * 7.0, 0.0, uTime * 0.15));
          p = q;
          gl_FragColor = vec4(p, smoothstep(0.03, 0.45, u));
        }` });
      const posRT = new THREE.WebGLRenderTarget(TW, TH, { type: THREE.FloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false });
      const pass = new THREE.Scene(), passCam = new THREE.Camera(); pass.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), motion));

      // ---------------------------------------------------------------- 3. the beads
      const geo = new THREE.InstancedBufferGeometry().copy(new THREE.SphereGeometry(1, window.SEGW || 8, window.SEGH || 6)); geo.instanceCount = N;
      const KEY = [-8.5, 8.5, 8.5];
      const BU = { uPos: { value: posRT.texture }, uColors: U.uColors, uFrom: U.uFrom, uTo: U.uTo, uRadius: { value: RADIUS }, uKey: { value: new THREE.Vector3(...KEY).normalize() }, uGlow: { value: 0.4 }, uHot: { value: 0.45 } };
      const head = `uniform sampler2D uPos, uColors; uniform int uFrom, uTo; uniform float uRadius; varying vec3 vBead; varying float vHot;
        float beadHash(float n){ return fract(sin(n * 78.233) * 43758.5453); }`;
      const body = `ivec2 bt = ivec2(gl_InstanceID % ${TW}, gl_InstanceID / ${TW}); vec4 bp = texelFetch(uPos, bt, 0);
        vec3 transformed = position * uRadius * mix(0.65, 1.0, beadHash(float(gl_InstanceID))) * (1.0 + 0.6 * pow(beadHash(float(gl_InstanceID) + 0.25), 8.0)) + bp.xyz;
        vec4 ca = texelFetch(uColors, ivec2(bt.x, bt.y + uFrom * ${TH}), 0), cb = texelFetch(uColors, ivec2(bt.x, bt.y + uTo * ${TH}), 0);
        vBead = mix(ca.rgb, cb.rgb, bp.w) * mix(0.7, 1.12, beadHash(float(gl_InstanceID) + 0.5)); vHot = mix(ca.a, cb.a, bp.w);
        vBead.g += 0.012 * pow(beadHash(float(gl_InstanceID) + 0.75), 3.0);`;
      const beadify = (mat, lit) => {
        mat.onBeforeCompile = (sh) => {
          Object.assign(sh.uniforms, BU);
          sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + head).replace('#include <begin_vertex>', body);
          if (!lit) return;
          sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vBead; varying float vHot; uniform vec3 uKey; uniform float uGlow, uHot;')
            .replace('#include <color_fragment>', 'diffuseColor.rgb *= vBead;')
            .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += vBead * (uGlow * pow(saturate(-dot(normal, normalize((viewMatrix * vec4(uKey, 0.0)).xyz))), 1.5) + uHot * vHot);')
            .replace('#include <lights_physical_fragment>', THREE.ShaderChunk.lights_physical_fragment.replaceAll('+= geometryRoughness', '+= 0.0'));
        };
        return mat;
      };
      const beads = new THREE.Mesh(geo, beadify(new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.07 }), true));
      beads.customDepthMaterial = beadify(new THREE.MeshDepthMaterial(), false);
      beads.castShadow = beads.receiveShadow = true; beads.frustumCulled = false; scene.add(beads);

      // ---------------------------------------------------------------- 4. the room: paper wall and light
      const paper = K.canvasTex(1024, 1024, (ctx, w, h) => {
        ctx.fillStyle = '#808080'; ctx.fillRect(0, 0, w, h); const r = K.rng(3);
        for (let i = 0; i < 26000; i++) { const v = r.int(96, 160); ctx.strokeStyle = `rgba(${v},${v},${v},0.5)`; ctx.lineWidth = r.range(0.5, 1.4); const x = r.range(0, w), y = r.range(0, h), a = r.range(0, 6.28), l = r.range(3, 16); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); ctx.stroke(); }
      }, { data: true, repeat: [10, 6] });
      const wall = new THREE.Mesh(new THREE.PlaneGeometry(80, 48), new THREE.MeshStandardMaterial({ color: WALL, roughness: 0.93, bumpMap: paper, bumpScale: 0.6 }));
      wall.position.z = -0.4; wall.receiveShadow = true; scene.add(wall);

      K.env(S, { top: '#c9b499', horizon: '#9c8468', bottom: '#4f3f30', intensity: 0.32, panels: [
        { pos: [-9, 8, 11], size: [11, 8], color: '#fff2df', power: 7 },
        { pos: [12, -2, 6], size: [1.5, 9], color: '#dfe9ff', power: 14 },
      ] });
      K.spot(S, { pos: KEY, target: [-0.3, 0.3, 0], color: '#fff0dc', power: 1150, angle: 0.6, penumbra: 1, soft: 1.3, mapSize: (window.MAPSIZE || 4096), near: 4, far: 40, bias: -0.0002, normalBias: 0.006 });
      K.skyLight(S, { color: '#ffdfbd', power: 0.5, size: 7.5, mapSize: (window.MAPSIZE || 4096), bias: -0.0003, normalBias: 0.006 });
      const stove = K.spot(S, { pos: [0, -4.5, 5.5], target: [0, 1.0, 0], color: '#ff6a1c', power: 0, angle: 0.7, penumbra: 1, shadow: false });   // the burner under the fryer

      // ---------------------------------------------------------------- 5. camera: one slow dolly
      // vertical frame: the fryer sits in the upper middle with room for the captions below; the drain pulls back and
      // down to hold the fryer and the container under it
      const VAT_AIM = [0, 0.5, 0.4], WIDE_AIM = [0, -1.22, 0.3];
      const cam = {
        pos: K.path([[0, [-1.8, -0.4, 19.0]], [T.fry, [-1.4, -0.2, 19.4]], [T.dark, [-1.0, 0.0, 19.7]], [T.drain, [-0.7, 0.1, 20.0]], [T.drain + 1.4, [0.25, -1.8, 23.8]], [DURATION, [0.1, -1.7, 23.5]]]),
        aim: K.path([[0, VAT_AIM], [T.drain, VAT_AIM], [T.drain + 1.4, WIDE_AIM], [DURATION, WIDE_AIM]]),
        ap: K.track([[0, 0.15], [T.drain, 0.13], [T.drain + 1.5, 0.1], [DURATION, 0.1]]),
      };

      return {
        update(t) {
          let k = 0; while (k < FLIGHTS.length - 1 && FLIGHTS[k + 1].t0 <= t) k++;
          const f = FLIGHTS[k], from = k ? index(FLIGHTS[k - 1].to) : 0, to = index(f.to), swell = DIALS.swell(t);
          U.uTime.value = t; U.uFrom.value = from; U.uTo.value = to; U.uSeed.value = k + 1;
          U.uT0.value = f.t0; U.uDur.value = f.dur; U.uSpread.value = f.spread; U.uWave.value.fromArray(f.wave); U.uFlow.value = f.flow; U.uLift.value = f.lift; U.uSwirl.value = f.swirl; U.uLate.value = f.late; U.uScatter.value = f.scatter || 0; U.uPush.value = f.push; U.uWaves.value = f.waves;
          U.uCa.value.fromArray(sets[from].centre); U.uCb.value.fromArray(sets[to].centre); U.uHalfA.value.fromArray(sets[from].half);
          U.uSwellA.value = swell * (TARGETS[from].swell || 0); U.uSwellB.value = swell * (TARGETS[to].swell || 0); U.uShake.value = DIALS.shake(t);
          renderer.setRenderTarget(posRT); renderer.render(pass, passCam); renderer.setRenderTarget(null);
          stove.intensity = 110 * DIALS.heat(t);
          K.look(camera, cam.pos(t), cam.aim(t)); K.focus(camera, cam.aim(t), cam.ap(t));
        },
        overlay(ctx, t, W, H) {
          // vertical: large captions wrapped to two lines, at three quarters of the height (clear of the app buttons)
          ctx.font = '600 62px "Inter"'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          for (const c of CAPTIONS) {
            const up = K.seg(t, c.t0, c.t0 + 0.35, K.ease.out), a = up * (1 - K.seg(t, c.t1 - 0.25, c.t1));
            if (a <= 0) continue;
            const lines = [];
            for (const w of c.text.split(' ')) { const l = lines.length ? lines[lines.length - 1] + ' ' + w : w; if (lines.length && ctx.measureText(l).width <= W * 0.9) lines[lines.length - 1] = l; else lines.push(w); }
            ctx.globalAlpha = a; ctx.shadowColor = 'rgba(6, 22, 26, 0.65)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 3;
            ctx.fillStyle = '#f8eeda';
            lines.forEach((l, i) => ctx.fillText(l, W / 2, H * 0.745 + (i - (lines.length - 1) / 2) * 76 + (1 - up) * 18));
          }
        },
      };
    },

    sound(k) {
      const K = globalThis.K, r = K.rng(8);
      k.bed('room', 0, DURATION, { gain: 0.9 });
      // flights where the swarm really travels: a breath of air, then a rain of tiny glass clicks as the beads land
      FLIGHTS.filter((f) => f.push > 0.5 || f.lift > 0.5).forEach((f) => {
        const start = Math.max(0, f.t0), len = f.t0 + f.spread + f.dur - start, land0 = f.t0 + 0.4 * f.dur, land1 = f.t0 + f.spread + 0.7 * f.dur;
        k.noise(start, { dur: len, color: 'pink', filter: 'bandpass', f: [[0, 1200], [len * 0.45, 4200], [len, 2200]], q: 0.7, gain: 0.26, a: len * 0.35, verb: 0.1 });
        k.withMinor(() => {
          for (let j = 0; j < 200; j++) {
            const t = land0 + (land1 - land0) * Math.pow(r(), 0.8) + (r() < 0.12 ? r.range(0.1, f.late + 0.2) : 0);
            if (t < 0 || t > DURATION - 0.1) continue;
            if (j % 3) k.noise(t, { dur: 0.012, filter: 'bandpass', f: r.range(4500, 9000), q: 3, gain: r.range(0.1, 0.35), pan: r.range(-0.7, 0.7) });
            else k.tone(t, { f: r.range(2600, 5200), dur: 0.035, gain: r.range(0.03, 0.07), a: 0.001, pan: r.range(-0.7, 0.7), verb: 0.15 });
          }
        });
      });
      // the steel tub settles: a soft metal ring
      k.tone(0.95, { f: 'A4', dur: 1.2, gain: 0.05, verb: 0.3 }); k.tone(0.95, { f: 1180, dur: 0.6, gain: 0.025, verb: 0.3 });
      k.play('tock', 0.95, { gain: 0.35, f: 620 });
      // frying: three batches land with a plop and a burst of sizzle, then a steady crackle under the heat
      const fryEnd = T.drain + 0.4;
      [0, 1, 2].forEach((b) => {
        const tb = T.fry + 0.55 + b * 0.43;
        k.play('pop', tb, { gain: 0.9, f: 260 });
        k.noise(tb + 0.02, { dur: 0.9, color: 'white', filter: 'highpass', f: [[0, 3000], [0.9, 5200]], gain: 0.16, a: 0.02, pan: (b - 1) * 0.3 });
      });
      k.noise(T.fry + 0.5, { dur: fryEnd - T.fry - 0.5, color: 'pink', filter: 'highpass', f: 3800, gain: 0.06, a: 0.6, hold: fryEnd - T.fry - 1.6 });
      k.withMinor(() => { for (let t = T.fry + 0.6; t < fryEnd - 0.3; t += r.range(0.025, 0.09)) k.play('tick', t, { gain: r.range(0.15, 0.45) * (t < T.dark ? 1 : 0.7), f: r.range(2500, 6500), pan: r.range(-0.5, 0.5) }); });
      k.tone(T.fry - 0.3, { f: [[0, 55], [fryEnd - T.fry, 62]], type: 'triangle', dur: fryEnd - T.fry + 0.3, gain: 0.04, a: 1.0, hold: fryEnd - T.fry - 1.5, filter: 'lowpass', f2: 300 });
      // the days go by: the oil darkens, a low dull swell under it
      k.tone(T.dark, { f: [[0, 98], [2.6, 82]], type: 'sawtooth', dur: 2.8, gain: 0.03, a: 1.2, filter: 'lowpass', f2: 380, verb: 0.2 });
      k.play('riser', T.dark + 0.2, { gain: 0.18, dur: 1.5 });
      // drain: the valve clicks open and the oil glugs out to the right
      k.play('click', T.drain - 0.05, { gain: 1.2, f: 1400, pan: -0.2 });
      for (let i = 0; i < 6; i++) { const tg = T.drain + 0.25 + i * 0.17; k.tone(tg, { f: [[0, 210 - i * 12], [0.12, 90]], dur: 0.16, gain: 0.22, pan: -0.1 + i * 0.12 }); }
      k.play('whoosh', T.drain + 0.1, { gain: 0.45, dur: 1.0, top: 1800, pan: 0.3 });
      k.play('thud', T.drain + 1.2, { gain: 0.45, f: 110, pan: 0.5 });
      // refill: a long golden pour into the empty tub, then it sets
      k.noise(T.refill + 0.15, { dur: 1.6, color: 'pink', filter: 'bandpass', f: [[0, 700], [1.6, 1700]], q: 1.4, gain: 0.22, a: 0.15, hold: 1.0, pan: -0.2 });
      const last = FLIGHTS[FLIGHTS.length - 1];
      k.play('success', last.t0 + last.spread + 0.9 * last.dur, { gain: 0.3, f: 'D5' });
    },
  });
  window.STYLE = style;
})();
