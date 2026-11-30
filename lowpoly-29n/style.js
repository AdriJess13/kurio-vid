{
  // ---------------------------------------------------------------- content (change this block for a new topic)
  // What happens after the Spanish general election of 29 November 2026, told as a route through a small world:
  // the vote fills the hemicycle, the new Cortes open, PP and Vox add up past the majority line, and the road out of
  // Congress forks: to the Moncloa if the investiture passes, to a new ballot box if it does not.
  const STEPS = ['ELECCIONES 29N', 'CORTES 23 DIC', 'PACTO PP + VOX', 'INVESTIDURA'];
  // Seats, left to right across the hemicycle as the camera sees it (350 in all). Results at 99.99 % counted.
  const PARTIES = [
    { id: 'bildu', n: 7, col: '#8fa7a0' }, { id: 'erc', n: 11, col: '#e7b84d' }, { id: 'fa', n: 13, col: '#b45a8c' },
    { id: 'psoe', n: 116, col: '#e0574a', tag: ['PSOE', '116'] },
    { id: 'otros', n: 12, col: '#c8bfae' }, { id: 'junts', n: 5, col: '#5fb3b0' },
    { id: 'upn', n: 2, col: '#2f6fb0', pact: true }, { id: 'pp', n: 132, col: '#3c86c8', pact: true, tag: ['PP', '132'] },
    { id: 'vox', n: 52, col: '#66a84a', pact: true, tag: ['VOX', '52'] },
  ];
  const MAJORITY = 176;
  // One schedule (seconds) for picture and sound.
  const T = {
    seats: 0.35, seatsDur: 1.9,   // the vote: seats pop up across the hemicycle, left to right
    cortes: 3.0, cortesDur: 1.25, // the Congress building unfolds behind it
    flag2: 4.15,
    pact: 5.0,                    // everyone but PP, UPN and Vox steps back
    flag3: 5.35, line: 5.75, tag186: 6.35,
    road: 7.4, roadDur: 1.55,     // the road out of Congress unfolds to the fork and on up the hill
    flag4: 8.05, branch: 8.35, branchDur: 0.9,
    moncloa: 8.75, moncloaDur: 1.0, tagGob: 9.75,
    urn: 9.3, tagNo: 10.05,
    end: 12.6,
  };

  // ---------------------------------------------------------------- the palette
  const PAL = {
    seaDeep: '#1f6a80', sea: '#2e8f9c', seaShallow: '#63bfb4', foam: '#e6f5ea',
    sand: '#ecd3a0', paving: '#e9d9b8', grass: '#a5bf66', meadow: '#86ad5c', forest: '#5d9160', pine: '#3f7d62', leaf: '#74a857', ochre: '#e0a646',
    rock: '#a3929b', rockDark: '#857a8c', snow: '#fffbf4', trunk: '#7d5e4e', stone: '#d8cbb3', stoneDark: '#bfae93',
    cloud: '#fff8ef', cloudSide: '#f4e7de', cloudBase: '#c8c4dc', wall: '#f1e3c8', roof: '#d0714f', road: '#fff2dc',
    paper: '#fff6e4', ink: '#22303c', accent: '#e9684a', dim: '#cfc6b8',
    skyTop: '#66a9cf', skyPale: '#f7ead9', haze: '#f8dcc0', sun: '#ffcf99',
  };
  const _hsl = {};
  function tone(hex, key, amount = 1) {
    const c = new THREE.Color(hex); c.getHSL(_hsl);
    return c.setHSL(_hsl.h + (K.hash(key, 1.3) - 0.5) * 0.03 * amount, K.clamp(_hsl.s * (1 + (K.hash(key, 7.7) - 0.5) * 0.22 * amount)), K.clamp(_hsl.l * (1 + (K.hash(key, 13.1) - 0.5) * 0.15 * amount)));
  }

  // ---------------------------------------------------------------- facet tools (as in the reference)
  const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _n = new THREE.Vector3(), _m = new THREE.Vector3();
  const vkey = (p, i) => Math.round(p.getX(i) * 500) + ',' + Math.round(p.getY(i) * 500) + ',' + Math.round(p.getZ(i) * 500);
  function jitter(geo, amount, seed = 1) {
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const k = Math.round(p.getX(i) * 500) * 0.731 + Math.round(p.getY(i) * 500) * 1.913 + Math.round(p.getZ(i) * 500) * 3.377 + seed * 17.17;
      p.setXYZ(i, p.getX(i) + (K.hash(k, 1) - 0.5) * 2 * amount, p.getY(i) + (K.hash(k, 2) - 0.5) * 2 * amount, p.getZ(i) + (K.hash(k, 3) - 0.5) * 2 * amount);
    }
    return geo;
  }
  function facet(src, paint) {
    const g = src.index ? src.toNonIndexed() : src, p = g.attributes.position, pos = [], col = [], nor = [], cen = [];
    for (let i = 0; i < p.count; i += 3) {
      _a.fromBufferAttribute(p, i); _b.fromBufferAttribute(p, i + 1); _c.fromBufferAttribute(p, i + 2);
      _n.subVectors(_b, _a).cross(_m.subVectors(_c, _a));
      if (_n.length() < 1e-6) continue;
      _n.normalize(); _m.copy(_a).add(_b).add(_c).divideScalar(3);
      const k = paint(_m, _n, i / 3);
      for (const v of [_a, _b, _c]) { pos.push(v.x, v.y, v.z); col.push(k.r, k.g, k.b); nor.push(_n.x, _n.y, _n.z); cen.push(_m.x, _m.y, _m.z); }
    }
    const out = new THREE.BufferGeometry();
    for (const [name, arr] of [['position', pos], ['color', col], ['normal', nor], ['aCen', cen]]) out.setAttribute(name, new THREE.Float32BufferAttribute(arr, 3));
    return out;
  }
  function merge(list) {
    const out = new THREE.BufferGeometry();
    for (const name of Object.keys(list[0].attributes)) {
      const size = list[0].attributes[name].itemSize, arr = new Float32Array(list.reduce((s, g) => s + g.attributes[name].array.length, 0));
      let o = 0; for (const g of list) { arr.set(g.attributes[name].array, o); o += g.attributes[name].array.length; }
      out.setAttribute(name, new THREE.BufferAttribute(arr, size));
    }
    return out;
  }
  function unfold(geo, { from = [0, 0, 0], speed = 3, duration = 0, start = 0 } = {}) {
    const p = geo.attributes.position, cen = geo.attributes.aCen, n = p.count / 3, edges = new Map(), nb = Array.from({ length: n }, () => []);
    for (let f = 0; f < n; f++) for (let e = 0; e < 3; e++) {
      const k0 = vkey(p, f * 3 + e), k1 = vkey(p, f * 3 + (e + 1) % 3), k = k0 < k1 ? k0 + '|' + k1 : k1 + '|' + k0, o = edges.get(k);
      if (o) { nb[f].push([o.f, e, o.e]); nb[o.f].push([f, o.e, e]); } else edges.set(k, { f, e });
    }
    const born = new Float32Array(n).fill(Infinity), hinge = new Int8Array(n), seen = new Uint8Array(n);
    const dist = (f, x, y, z) => Math.hypot(cen.getX(f * 3) - x, cen.getY(f * 3) - y, cen.getZ(f * 3) - z);
    for (let k = 0; k < n; k++) {
      let f = -1, best = Infinity;
      for (let i = 0; i < n; i++) if (!seen[i] && born[i] < best) { best = born[i]; f = i; }
      if (f < 0) {
        for (let i = 0; i < n; i++) if (!seen[i]) { const d = dist(i, from[0], from[1], from[2]); if (d < best) { best = d; f = i; } }
        born[f] = best / speed;
      }
      seen[f] = 1;
      for (const [g, , eg] of nb[f]) { const t = born[f] + dist(g, cen.getX(f * 3), cen.getY(f * 3), cen.getZ(f * 3)) / speed; if (!seen[g] && t < born[g]) { born[g] = t; hinge[g] = eg; } }
    }
    const last = Math.max(...born), pace = duration ? duration / last : 1;
    const A = new Float32Array(n * 9), B = new Float32Array(n * 9), bt = new Float32Array(n * 3);
    for (let f = 0; f < n; f++) {
      _a.fromBufferAttribute(p, f * 3 + (hinge[f] + 1) % 3); _b.fromBufferAttribute(p, f * 3 + hinge[f]);
      for (let v = 0; v < 3; v++) { _a.toArray(A, f * 9 + v * 3); _b.toArray(B, f * 9 + v * 3); bt[f * 3 + v] = start + born[f] * pace + K.hash(f, 3.1) * 0.04; }
    }
    geo.setAttribute('aHingeA', new THREE.BufferAttribute(A, 3)); geo.setAttribute('aHingeB', new THREE.BufferAttribute(B, 3)); geo.setAttribute('aBorn', new THREE.BufferAttribute(bt, 1));
    return geo;
  }
  const clock = { value: 0 };
  const WAVE = 'float seaWave(vec2 p, float t){ return sin(p.x * 1.25 + t * 1.35) * cos(p.y * 1.05 - t * 1.1) * 0.6 + sin(p.x * 2.7 - p.y * 2.2 + t * 2.3) * 0.4; }\n';
  function faceted(o = {}) {
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: o.roughness == null ? 0.9 : o.roughness, metalness: 0, side: o.unfold ? THREE.DoubleSide : THREE.FrontSide });
    const uniforms = Object.assign({ uTime: clock, uFold: { value: o.fold || 0.38 } }, o.uniforms || {});
    const patch = (sh, colour) => {
      Object.assign(sh.uniforms, uniforms);
      let head = 'uniform float uTime, uFold; attribute vec3 aCen;\n' + (o.head || ''), body = '';
      if (o.wave) { head += WAVE; body += `transformed.y += seaWave(transformed.xz, uTime) * ${o.wave.toFixed(4)};\n`; }
      if (o.unfold) {
        head += 'attribute vec3 aHingeA, aHingeB; attribute float aBorn;\n';
        body += `float fu = clamp((uTime - aBorn) / uFold, 0.0, 1.0);
          float fopen = 1.0 - pow(1.0 - fu, 3.0) + 0.3 * sin(fu * 3.14159) * fu * fu;
          float fang = (1.0 - fopen) * 2.4;
          vec3 fax = normalize(aHingeB - aHingeA), frel = transformed - aHingeA;
          frel = frel * cos(fang) + cross(fax, frel) * sin(fang) + fax * dot(fax, frel) * (1.0 - cos(fang));
          transformed = mix(0.5 * (aHingeA + aHingeB), aHingeA + frel, smoothstep(0.0, 0.45, fu));\n`;
      }
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + head).replace('#include <begin_vertex>', '#include <begin_vertex>\n' + body);
      if (colour && o.tint) sh.vertexShader = sh.vertexShader.replace('#include <color_vertex>', '#include <color_vertex>\n' + o.tint);
    };
    const id = JSON.stringify([o.wave, o.unfold, o.tint, o.head, o.glow]);
    m.onBeforeCompile = (sh) => {
      patch(sh, true);
      if (o.glow) sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * ${o.glow.toFixed(3)};`);
    };
    m.customProgramCacheKey = () => 'facet' + id;
    if (o.unfold || o.wave) {
      m.depth = new THREE.MeshDepthMaterial({ side: m.side });
      m.depth.onBeforeCompile = (sh) => patch(sh, false); m.depth.customProgramCacheKey = () => 'facetDepth' + id;
    }
    return m;
  }
  const mesh = (geo, mat, o = {}) => { const m = new THREE.Mesh(geo, mat); m.castShadow = o.cast !== false; m.receiveShadow = true; if (mat.depth) m.customDepthMaterial = mat.depth; return m; };

  function scatter([x0, z0, x1, z1], spacing, seed, root = 11) {
    const r = K.rng(seed), out = [];
    const cell = (x, z, s) => { if (s > spacing(x + s / 2, z + s / 2)) { const h = s / 2; cell(x, z, h); cell(x + h, z, h); cell(x, z + h, h); cell(x + h, z + h, h); } else out.push([x + s * r.range(0.15, 0.85), z + s * r.range(0.15, 0.85)]); };
    for (let x = x0; x < x1; x += root) for (let z = z0; z < z1; z += root) cell(x, z, root);
    return out;
  }
  function triangulate(pts) {
    const n = pts.length, P = pts.concat([[-4e3, -4e3], [4e3, -4e3], [0, 4e3]]);
    const circ = (a, b, c) => {
      const [ax, ay] = P[a], [bx, by] = P[b], [cx, cy] = P[c], d = 2 * (ax * (by - cy) + bx * (cy - ay) + cx * (ay - by));
      const x = ((ax * ax + ay * ay) * (by - cy) + (bx * bx + by * by) * (cy - ay) + (cx * cx + cy * cy) * (ay - by)) / d, y = ((ax * ax + ay * ay) * (cx - bx) + (bx * bx + by * by) * (ax - cx) + (cx * cx + cy * cy) * (bx - ax)) / d;
      return { a, b, c, x, y, r2: (ax - x) * (ax - x) + (ay - y) * (ay - y) };
    };
    let open = [circ(n, n + 1, n + 2)]; const done = [];
    for (const i of pts.map((_, k) => k).sort((u, v) => P[u][0] - P[v][0])) {
      const [px, py] = P[i], edge = new Map(), keep = [];
      for (const t of open) {
        const dx = px - t.x, dy = py - t.y;
        if (dx > 0 && dx * dx > t.r2) { done.push(t); continue; }
        if (dx * dx + dy * dy >= t.r2) { keep.push(t); continue; }
        for (const [u, v] of [[t.a, t.b], [t.b, t.c], [t.c, t.a]]) { const k = u < v ? u * 1e6 + v : v * 1e6 + u; if (edge.has(k)) edge.delete(k); else edge.set(k, [u, v]); }
      }
      open = keep; for (const [u, v] of edge.values()) open.push(circ(u, v, i));
    }
    return done.concat(open).filter((t) => t.a < n && t.b < n && t.c < n).map((t) => [t.a, t.b, t.c]);
  }
  function upward(tris) {
    const pos = [];
    for (const [a, b, c] of tris) { const up = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]); pos.push(...a, ...(up < 0 ? c : b), ...(up < 0 ? b : c)); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    return g;
  }
  const surface = (pts, height) => upward(triangulate(pts).map((tri) => tri.map((i) => [pts[i][0], pts[i][2] == null ? height(pts[i][0], pts[i][1]) : pts[i][2], pts[i][1]])));

  // ---------------------------------------------------------------- props
  function rockGeo(seed) {
    const g = jitter(new THREE.IcosahedronGeometry(0.5, 1), 0.11, seed); g.scale(1.15, 0.72, 0.9);
    const p = g.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) < -0.12) p.setY(i, -0.12);
    return facet(g, (c, n) => tone(n.y > 0.55 ? PAL.rock : PAL.rockDark, c.x * 31 + c.y * 17 + c.z * 7 + seed));
  }
  function pineGeo(seed, slim = 1) {
    const r = K.rng(seed), parts = [];
    const trunk = new THREE.CylinderGeometry(0.04, 0.06, 0.26, 5); trunk.translate(0, 0.13, 0);
    parts.push(facet(trunk, (c) => tone(PAL.trunk, c.x * 9 + c.z * 5 + c.y)));
    [[0.33, 0.46, 0.2], [0.25, 0.42, 0.5], [0.165, 0.4, 0.78]].forEach(([rad, h, y], i) => {
      const g = jitter(new THREE.ConeGeometry(rad * slim, h, 6, 1), 0.022, seed + i);
      g.rotateZ(r.range(-0.07, 0.07)); g.rotateY(r.range(0, 6.28)); g.translate(r.range(-0.015, 0.015), y + h / 2, r.range(-0.015, 0.015));
      parts.push(facet(g, (c, n) => tone(PAL.pine, c.x * 13 + c.y * 7 + c.z * 3 + seed, 1).multiplyScalar(n.y < -0.5 ? 0.6 : 1 + i * 0.1)));
    });
    return merge(parts);
  }
  function treeGeo(seed, colour) {
    const parts = [], trunk = new THREE.CylinderGeometry(0.035, 0.055, 0.42, 5); trunk.translate(0, 0.21, 0);
    parts.push(facet(trunk, (c) => tone(PAL.trunk, c.x * 9 + c.z * 5 + c.y)));
    [[0, 0.68, 0, 0.36], [0.2, 0.52, 0.08, 0.22]].forEach(([x, y, z, rad], i) => {
      const g = jitter(new THREE.IcosahedronGeometry(rad, 1), rad * 0.16, seed + i * 3); g.scale(1, 0.92, 1); g.translate(x, y, z);
      parts.push(facet(g, (c, n) => tone(colour, c.x * 13 + c.y * 7 + c.z * 3 + seed, 1.2).multiplyScalar(0.92 + 0.14 * n.y)));
    });
    return merge(parts);
  }
  function cloudGeo(puffs, seed) {
    return merge(puffs.map(([x, y, z, rad], i) => {
      const g = jitter(new THREE.IcosahedronGeometry(rad, 1), rad * 0.12, seed + i * 5); g.scale(1, 0.86, 0.92); g.translate(x, y, z);
      const p = g.attributes.position, base = -0.012 * i; for (let k = 0; k < p.count; k++) if (p.getY(k) < base) p.setY(k, base);
      return facet(g, (c, n) => tone(n.y < -0.5 ? PAL.cloudBase : n.y > 0.3 ? PAL.cloud : PAL.cloudSide, c.x * 11 + c.y * 5 + c.z * 3 + seed + i, 0.55));
    }));
  }
  // a box as a faceted part: size, centre, colour family, seed
  const boxPart = (w, h, d, x, y, z, col, seed, amt = 0.7) => { const g = new THREE.BoxGeometry(w, h, d); g.translate(x, y, z); return facet(g, (c) => tone(col, c.x * 17 + c.y * 31 + c.z * 7 + seed, amt)); };
  // a seat in the hemicycle: a little paper chair facing +z (white, so the instance colour is the party colour)
  function seatGeo() {
    const s = new THREE.BoxGeometry(0.1, 0.045, 0.085); s.translate(0, 0.0225, 0);
    const b = new THREE.BoxGeometry(0.1, 0.085, 0.022); b.rotateX(-0.18); b.translate(0, 0.07, -0.036);
    return merge([facet(s, (c, n) => new THREE.Color(1, 1, 1).multiplyScalar(n.y > 0.5 ? 1.05 : 0.9)), facet(b, (c, n) => new THREE.Color(1, 1, 1).multiplyScalar(n.z > 0.5 ? 1.0 : 0.85))]);
  }

  // A paper flag on a pin (as in the reference).
  function flag(num, word, { height = 1.25, side = 1 } = {}) {
    const FONT = '700 150px "Oswald"', PXH = 250, BH = 0.64, u = BH / PXH, gap = 34, pad = 50, notch = 70;
    const meas = document.createElement('canvas').getContext('2d'); meas.font = FONT; meas.letterSpacing = '7px';
    const wn = meas.measureText(String(num)).width, ww = meas.measureText(word).width, W = Math.ceil(pad + wn + gap + ww + pad + notch);
    const x0 = side > 0 ? pad : notch + pad;
    const tex = K.canvasTex(W, PXH, (ctx) => {
      ctx.fillStyle = PAL.paper; ctx.fillRect(0, 0, W, PXH);
      ctx.font = FONT; ctx.letterSpacing = '7px'; ctx.textBaseline = 'alphabetic';
      ctx.fillStyle = PAL.accent; ctx.fillText(String(num), x0, PXH / 2 + 60);
      ctx.fillStyle = PAL.ink; ctx.fillText(word, x0 + wn + gap, PXH / 2 + 60);
    });
    const w = W * u, s = new THREE.Shape();
    s.moveTo(0, 0); s.lineTo(w, 0); s.lineTo(w - notch * u, BH / 2); s.lineTo(w, BH); s.lineTo(0, BH); s.closePath();
    const sg = new THREE.ShapeGeometry(s), uv = sg.attributes.uv, sp = sg.attributes.position;
    for (let i = 0; i < sp.count; i++) { const fx = sp.getX(i) / w; uv.setXY(i, side > 0 ? fx : 1 - fx, sp.getY(i) / BH); if (side < 0) sp.setX(i, -sp.getX(i)); }
    if (side < 0) sg.index.array.reverse();
    const board = new THREE.Mesh(sg, new THREE.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: '#ffffff', emissiveIntensity: 0.3, roughness: 0.95, side: THREE.DoubleSide }));
    board.position.set(0, height - BH - 0.05, 0.03); board.castShadow = true; board.receiveShadow = true;
    const pg = new THREE.CylinderGeometry(0.02, 0.02, height, 5); pg.translate(0, height / 2, 0);
    const pole = new THREE.Group(), pin = mesh(facet(pg, () => new THREE.Color(PAL.ink)), faceted({ roughness: 0.6 }));
    const head = mesh(facet(new THREE.IcosahedronGeometry(0.075, 0), (c, n, i) => tone(PAL.accent, i, 0.7)), faceted({ roughness: 0.5 })); head.position.y = height + 0.04;
    pole.add(pin, head, board);
    const group = new THREE.Group(); group.add(pole);
    const pop = (t, t0, t1 = 99) => {
      const a = K.spring(t - t0, 2.6, 0.38) * (1 - K.seg(t, t1, t1 + 0.3, K.ease.in)), b = K.spring(t - t0 - 0.14, 2.1, 0.42);
      group.visible = t > t0 && t < t1 + 0.3; pole.scale.set(1, Math.max(0.001, a), 1);
      board.rotation.y = side * (1 - b) * -1.9; board.scale.set(Math.max(0.001, K.seg(t, t0 + 0.12, t0 + 0.34, K.ease.out)), 1, 1);
    };
    return { group, pop };
  }
  // A paper tag on a stick: the numbers and outcomes. lines = [[text, colour, sizePx], ...]; a coloured strip on the left
  // edge says whose it is. It pops up like the flags and always turns to face the camera.
  function tag(lines, strip, { stick = 0.55, height = 0.36 } = {}) {
    const meas = document.createElement('canvas').getContext('2d'), padX = 46, padY = 30, stripW = strip ? 26 : 0;
    const rows = lines.map(([txt, col, px = 150]) => { meas.font = `700 ${px}px "Oswald"`; meas.letterSpacing = '6px'; return { txt, col, px, w: meas.measureText(txt).width }; });
    const W = Math.ceil(Math.max(...rows.map((r) => r.w)) + padX * 2 + stripW), H = Math.ceil(rows.reduce((s, r) => s + r.px * 1.1, 0) + padY * 2);
    const tex = K.canvasTex(W, H, (ctx) => {
      ctx.fillStyle = PAL.paper; ctx.fillRect(0, 0, W, H);
      if (strip) { ctx.fillStyle = strip; ctx.fillRect(0, 0, stripW, H); }
      let y = padY; ctx.textBaseline = 'middle'; ctx.textAlign = 'center';
      rows.forEach((r) => { ctx.font = `700 ${r.px}px "Oswald"`; ctx.letterSpacing = '6px'; ctx.fillStyle = r.col; ctx.fillText(r.txt, stripW + (W - stripW) / 2, y + r.px * 0.58); y += r.px * 1.1; });
    });
    const u = height / 250, w = W * u, h = H * u;
    const card = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: '#ffffff', emissiveIntensity: 0.32, roughness: 0.95, side: THREE.DoubleSide }));
    card.position.y = stick + h / 2; card.castShadow = true;
    const sg = new THREE.CylinderGeometry(0.015, 0.015, stick, 5); sg.translate(0, stick / 2, 0);
    const pin = mesh(facet(sg, () => new THREE.Color(PAL.ink)), faceted({ roughness: 0.6 }));
    const inner = new THREE.Group(); inner.add(pin, card);
    const group = new THREE.Group(); group.add(inner);
    const pop = (t, t0, t1 = 99) => {
      const a = K.spring(t - t0, 2.4, 0.42), out = K.seg(t, t1, t1 + 0.35, K.ease.in);
      group.visible = t > t0 && out < 1; inner.scale.setScalar(Math.max(0.001, a * (1 - out)));
    };
    return { group, pop, size: [w, h + stick] };
  }

  registerStyle({
    id: 'low-poly-29n',
    name: 'Low-Poly',
    family: 'Filters over 3D',
    topic: 'After the 29N election: the vote, the new Cortes, the PP + Vox sum past 176, the investiture and the fork to the Moncloa or a new election',
    duration: T.end,
    fonts: ['700 150px "Oswald"'],
    render: { samples: 64, shutter: 0.4, tone: 'neutral', exposure: 1.0, bloom: 0.35, bloomThreshold: 1.25, vignette: 0.22, grain: 0.014, fov: 30, background: PAL.haze, far: 400 },

    build(S) {
      const { THREE, K, scene, camera } = S;
      const N = K.noise(7), smooth = K.smooth;
      const V = S.H > S.W;                // vertical (9:16) framing for phones: closer stations, wider lens, flags placed above the action
      if (V) { camera.fov = 46; camera.updateProjectionMatrix(); }

      // ------------------------------------------------------------ the place
      const HC = [-2.2, 0.35];            // hemicycle centre (x, z); the seats sit behind it, the camera looks from +z
      const CONG = [-2.2, -3.05];         // the Congress building
      const MON = [4.75, -2.05];          // the Moncloa, on a low hill
      const URN = [2.35, 2.75];           // the other ending: a ballot box
      const PEAKS = [[5.1, -2.4, 0.7, 3.0], [-1, -9, 2.4, 5], [6, -9.5, 3.6, 6], [-8, -14, 4.2, 8], [14, -14, 6, 10], [2, -18, 5.5, 9], [-16, -22, 7, 12], [11, 3.5, 1.3, 4], [20, -4, 4, 7]];
      const ISLES = [[-10.5, 0.5, 1.1, 2.4], [-14, -7, 2.6, 4], [-22, -16, 5, 8]];
      const peak = (x, z, p, i) => {
        const dx = x - p[0], dz = z - p[1], a = Math.atan2(dz, dx);
        const r = p[3] * (1 + 0.17 * Math.sin(a * 3 + i * 1.9) + 0.09 * Math.sin(a * 5 + i * 3.1) + 0.05 * Math.sin(a * 9 + i));
        return p[2] * Math.pow(Math.max(0, 1 - Math.hypot(dx, dz) / r), 1.35);
      };
      const coast = (x, z) => x - (-6.8 + 0.5 * Math.sin(z * 0.45 + 1.0) + 0.15 * z) + 0.3 * N.fbm(x * 0.35, z * 0.35, 0, 3);
      const plaza = (x, z) => Math.hypot((x - HC[0]) / 1.15, (z + 1.25) / 1.0);   // < 2.95 is paved
      const natural = (x, z) => {
        const d = coast(x, z);
        let m = 0; PEAKS.forEach((p, i) => { m += Math.pow(peak(x, z, p, i), 4); }); m = Math.pow(m, 0.25);
        let h = d > 0 ? 0.05 + 0.1 * (1 - Math.exp(-d * 0.5)) + m * smooth(0.2, 2.6, d) + N.fbm(x * 0.6, z * 0.6, 1, 3) * (0.08 + 0.3 * smooth(0.3, 1.6, m)) * smooth(0, 1, d) : Math.max(-1.6, d * 0.5);
        ISLES.forEach((p, i) => { h = Math.max(h, peak(x, z, p, i + 20) - 0.3); });
        return K.lerp(0.03, h, smooth(2.95, 3.7, plaza(x, z)));                     // the square in front of Congress is flat
      };
      // the roads: from the square to a fork; one branch climbs to the Moncloa, the other runs to the ballot box
      const mkRoad = (pts, w0, w1) => {
        const curve = new THREE.CatmullRomCurve3(pts.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal'), n = 90, P = curve.getSpacedPoints(n);
        let y = P.map((p) => natural(p.x, p.z));
        for (let k = 0; k < 8; k++) y = y.map((v, i) => (y[Math.max(0, i - 1)] + v + y[Math.min(n, i + 1)]) / 3);
        const rows = P.map((p, i) => { const tg = curve.getTangentAt(i / n); return { x: p.x, z: p.z, y: y[i] + 0.035, s: i / n, w: K.lerp(w0, w1, i / n), nx: -tg.z, nz: tg.x }; });
        const near = (x, z) => { let best = rows[0], bd = Infinity; for (const r of rows) { const d = (r.x - x) * (r.x - x) + (r.z - z) * (r.z - z); if (d < bd) { bd = d; best = r; } } return { d: Math.sqrt(bd), row: best }; };
        return { rows, near, n, curve };
      };
      const FORK = [1.75, 1.0];
      const roadA = mkRoad([[-0.15, 0.55], [0.7, 0.95], FORK, [2.75, 0.55], [3.65, -0.45], [4.3, -1.3], [MON[0] - 0.1, MON[1] + 0.62]], 0.13, 0.11);
      const roadB = mkRoad([FORK, [2.05, 1.65], [2.25, 2.3], [URN[0], URN[1] - 0.25]], 0.09, 0.09);
      const height = (x, z) => {
        let h = natural(x, z);
        for (const rd of [roadA, roadB]) { const { d, row } = rd.near(x, z); if (d < row.w + 0.9 && h > 0) h = K.lerp(row.y - 0.05, h, smooth(row.w + 0.1, row.w + 0.9, d)); }
        return h;
      };

      // ------------------------------------------------------------ light, sky and haze
      const SUN = new THREE.Vector3(-0.78, 0.42, 0.42).normalize();
      K.env(S, { top: '#7db7dd', horizon: '#ffe2c4', bottom: '#8fa98a', intensity: 0.55, panels: [{ pos: [SUN.x * 30, SUN.y * 30, SUN.z * 30], size: [10, 10], color: PAL.sun, power: 14, round: true }] });
      K.sun(S, { pos: [SUN.x * 45, SUN.y * 45, SUN.z * 45], target: [0.5, 0, -0.8], color: '#ffe0ba', power: 3.5, size: 11, soft: 2.0, mapSize: 4096, far: 110, normalBias: 0.03 });
      K.skyLight(S, { color: '#a9c9ff', power: 0.9, size: 11, center: [0.5, 0.5, -0.8], mapSize: 2048, spread: 0.9 });
      scene.fog = new THREE.Fog(PAL.haze, 13, 58);
      const sky = new THREE.Mesh(new THREE.SphereGeometry(300, 32, 16), new THREE.ShaderMaterial({
        side: THREE.BackSide, depthWrite: false, fog: false,
        uniforms: { top: { value: new THREE.Color(PAL.skyTop) }, pale: { value: new THREE.Color(PAL.skyPale) }, haze: { value: new THREE.Color(PAL.haze) }, sunC: { value: new THREE.Color(PAL.sun) }, sunDir: { value: SUN } },
        vertexShader: 'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: `varying vec3 vD; uniform vec3 top, haze, pale, sunC, sunDir;
          void main(){ vec3 d = normalize(vD); float s = max(dot(d, sunDir), 0.0);
            float y = max(d.y, 0.0);
            vec3 c = mix(mix(haze, pale, smoothstep(0.0, 0.12, y)), top, smoothstep(0.06, 0.5, y));
            c += sunC * (pow(s, 5.0) * 0.35 + pow(s, 40.0) * 0.8 + smoothstep(0.9988, 0.9992, s) * 5.0);
            gl_FragColor = vec4(c, 1.0); }`,
      }));
      scene.add(sky);

      // ------------------------------------------------------------ land and sea
      const hero = (x, z) => Math.max(Math.abs(x - 1) - 7.5, -6.5 - z, z - 6, 0);
      const onRoad = (x, z) => [roadA, roadB].some((rd) => { const { d, row } = rd.near(x, z); return d < row.w + 0.35; });
      const landPts = scatter([-55, -77, 55, 15], (x, z) => (plaza(x, z) < 3.2 ? 0.55 : 0.69) * (1 + hero(x, z) * 0.2), 3).filter(([x, z]) => !onRoad(x, z));
      PEAKS.concat(ISLES).forEach((p) => landPts.push([p[0], p[1]]));
      for (const rd of [roadA, roadB]) rd.rows.forEach((r, i) => {                    // the road bed: edges and shoulders are real corners
        if (i % 3) return;
        for (const [k, dy] of [[-1, -0.05], [1, -0.05], [-2.6, 0], [2.6, 0]]) { const off = k * r.w; const x = r.x + r.nx * off, z = r.z + r.nz * off; landPts.push([x, z, Math.abs(k) > 2 ? undefined : r.y + dy]); }
      });
      for (let i = 0; i < landPts.length; i++) if (landPts[i][2] === undefined) landPts[i].length = 2;
      const paintLand = (c, n) => {
        const key = c.x * 12.9898 + c.z * 78.233 + c.y * 37.7, j = K.hash(key, 5) - 0.5;
        let name;
        if (plaza(c.x, c.z) < 2.95) name = K.hash(key, 2) < 0.5 ? 'paving' : 'stone';
        else if (onRoad(c.x, c.z) && c.y > 0.02) name = 'paving';
        else if (c.y < 0.12 + j * 0.06) name = 'sand';
        else if (c.y > 3.2 + j * 0.5 && n.y > 0.5) name = 'snow';
        else if (n.y < 0.76 + j * 0.06 || c.y > 2.6) name = K.hash(key, 9) < 0.6 ? 'rock' : 'rockDark';
        else if (c.y > 1.1 + j * 0.5) name = 'forest';
        else name = N.fbm(c.x * 0.3, c.z * 0.3, 3, 2) > 0.02 ? 'meadow' : 'grass';
        return tone(PAL[name], key, name === 'snow' || name === 'paving' || name === 'stone' ? 0.4 : 1);
      };
      scene.add(mesh(facet(surface(landPts, height), paintLand), faceted()));
      const seaPts = scatter([-121, -121, 99, 33], (x, z) => 0.69 * (1 + hero(x, z) * 0.25), 5);
      const paintSea = (c) => { const depth = -height(c.x, c.z), key = c.x * 3.1 + c.z * 7.7; return tone(depth < 0.055 ? PAL.foam : depth < 0.36 ? PAL.seaShallow : depth < 1.0 ? PAL.sea : PAL.seaDeep, key, 1.1); };
      scene.add(mesh(facet(surface(seaPts, () => 0), paintSea), faceted({ roughness: 0.3, wave: 0.075 }), { cast: false }));

      // ------------------------------------------------------------ the hemicycle: stone tiers, then 350 paper seats
      const ROWS = 10, R0 = 0.8, DR = 0.152, TIER = 0.045;
      {
        const prof = [new THREE.Vector2(R0 - 0.14, 0)];
        for (let r = 0; r < ROWS; r++) { const R = R0 + r * DR - 0.08, y = (r + 1) * TIER; prof.push(new THREE.Vector2(R, y - TIER), new THREE.Vector2(R, y), new THREE.Vector2(R + DR, y)); }
        const Rmax = R0 + ROWS * DR - 0.08; prof.push(new THREE.Vector2(Rmax + 0.06, ROWS * TIER), new THREE.Vector2(Rmax + 0.14, 0));
        const g = new THREE.LatheGeometry(prof, 30, Math.PI / 2 - 0.06, Math.PI + 0.12); g.translate(HC[0], 0.02, HC[1]);
        scene.add(mesh(facet(g, (c, n) => tone(n.y > 0.5 ? PAL.stone : PAL.stoneDark, c.x * 23 + c.z * 41 + c.y * 7, 0.6)), faceted()));
        // the president's dais and the ballot box at the centre of the floor
        const dais = boxPart(0.9, 0.08, 0.32, HC[0], 0.06, HC[1] + 0.32, PAL.stoneDark, 4);
        scene.add(mesh(dais, faceted()));
      }
      const urnParts = (x, z, s, seed) => [boxPart(0.36 * s, 0.32 * s, 0.26 * s, x, 0.16 * s + 0.1, z, PAL.paper, seed, 0.4), boxPart(0.4 * s, 0.035 * s, 0.3 * s, x, 0.33 * s + 0.1, z, '#cdd7e0', seed + 1, 0.4), boxPart(0.16 * s, 0.02 * s, 0.025 * s, x, 0.355 * s + 0.1, z, PAL.ink, seed + 2, 0.2)];
      scene.add(mesh(merge(urnParts(HC[0], HC[1] + 0.32, 0.75, 10)), faceted()));
      // seats: rows proportional to their length, then numbered left to right across the floor and dealt out to parties
      const radii = Array.from({ length: ROWS }, (_, r) => R0 + r * DR), sumR = radii.reduce((a, b) => a + b, 0);
      const counts = radii.map((R) => Math.floor(350 * R / sumR)); let rem = 350 - counts.reduce((a, b) => a + b, 0); for (let r = ROWS - 1; rem > 0; r--, rem--) counts[r]++;
      const seats = [];
      counts.forEach((cnt, r) => { for (let j = 0; j < cnt; j++) { const a = Math.PI * (1 - (j + 0.5) / cnt) * 0.97 + Math.PI * 0.015; seats.push({ a, r, x: HC[0] + radii[r] * Math.cos(a), z: HC[1] - radii[r] * Math.sin(a), y: 0.02 + (r + 1) * TIER }); } });
      seats.sort((p, q) => q.a - p.a || p.r - q.r);
      { let k = 0; PARTIES.forEach((p) => { p.first = k; for (let i = 0; i < p.n; i++, k++) { seats[k].party = p; } p.last = k - 1; }); }
      seats.forEach((s, i) => { s.born = T.seats + (1 - s.a / Math.PI) * T.seatsDur + K.hash(i, 9) * 0.1 + s.r * 0.012; s.col = new THREE.Color(s.party.col); s.rot = Math.atan2(HC[0] - s.x, HC[1] - s.z); });
      PARTIES.forEach((p) => { const own = seats.filter((s) => s.party === p); p.done = Math.max(...own.map((s) => s.born)); p.cx = own.reduce((a, s) => a + s.x, 0) / own.length; p.cz = own.reduce((a, s) => a + s.z, 0) / own.length; });
      const seatMesh = new THREE.InstancedMesh(seatGeo(), faceted({ roughness: 0.8 }), 350); seatMesh.castShadow = true; seatMesh.receiveShadow = true; seatMesh.frustumCulled = false; scene.add(seatMesh);
      seats.forEach((s, i) => seatMesh.setColorAt(i, s.col));
      const DIM = new THREE.Color(PAL.dim), _col = new THREE.Color();
      // the majority line: a coral paper fence between the 175th and 176th seat counted from the right
      const pactSeats = seats.filter((s) => s.party.pact).length;   // 186
      const lineIdx = 350 - MAJORITY;                                   // seats[lineIdx..] are the 176 right-most
      const aLine = (seats[lineIdx - 1].a + seats[lineIdx].a) / 2;
      const fence = (() => {
        const L = ROWS * DR + 0.35, g = new THREE.BoxGeometry(L, 0.42, 0.045); g.translate(R0 - 0.16 + L / 2, 0.21, 0);
        const m = mesh(facet(g, (c, n, i) => tone(PAL.accent, i, 0.5)), faceted({ glow: 0.25 }));
        const grp = new THREE.Group(); grp.add(m); grp.position.set(HC[0], 0.02, HC[1]); grp.rotation.y = aLine; scene.add(grp);
        return { grp, m };
      })();

      // ------------------------------------------------------------ the Congress building (unfolds from the steps up)
      const congress = (() => {
        const [cx, cz] = CONG, parts = [];
        parts.push(boxPart(3.1, 0.12, 1.55, cx, 0.06, cz, PAL.stoneDark, 1));
        parts.push(boxPart(2.7, 0.72, 1.05, cx, 0.48, cz - 0.12, PAL.wall, 2));
        parts.push(boxPart(2.8, 0.07, 1.12, cx, 0.875, cz - 0.12, PAL.stoneDark, 3));
        [0, 1, 2].forEach((k) => parts.push(boxPart(1.5 - k * 0.06, 0.06, 0.16, cx, 0.15 + k * 0.06, cz + 0.72 - k * 0.1, PAL.stone, 4 + k)));
        for (let k = 0; k < 6; k++) { const g = new THREE.CylinderGeometry(0.055, 0.065, 0.6, 6); g.translate(cx - 0.55 + k * 0.22, 0.6, cz + 0.5); parts.push(facet(g, (c) => tone(PAL.paper, c.x * 13 + c.y * 5 + k, 0.5))); }
        parts.push(boxPart(1.42, 0.1, 0.42, cx, 0.95, cz + 0.4, PAL.wall, 9));
        const ped = new THREE.CylinderGeometry(0.42, 0.42, 0.4, 3); ped.rotateX(-Math.PI / 2); ped.scale(1.72, 0.5, 1); ped.translate(cx, 1.0 + 0.105, cz + 0.4);
        parts.push(facet(ped, (c, n) => tone(n.y > 0.3 ? PAL.roof : PAL.wall, c.x * 7 + c.y * 3, 0.6)));
        for (let k = 0; k < 5; k++) parts.push(boxPart(0.16, 0.3, 0.02, cx - 1.1 + k * 0.55 + (k > 1 ? 0.0 : 0), 0.5, cz + 0.41, '#b49c86', 20 + k, 0.3));
        const g = merge(parts); g.translate(-cx, 0, -cz); g.scale(1.3, 1.3, 1.3); g.translate(cx, 0, cz - 0.25);
        return mesh(unfold(g, { from: [cx, 0, cz + 0.75], duration: T.cortesDur, start: T.cortes }), faceted({ unfold: true, fold: 0.4 }));
      })();
      scene.add(congress);

      // ------------------------------------------------------------ the roads (paper ribbons that unfold along their length)
      const ribbon = (rd, start, dur, col) => {
        const rows = rd.rows.filter((_, i) => i % 2 === 0), tris = [];
        const at = (r, k, i) => { const inner = k === 1 || k === 2, j = inner ? (K.hash(i, k) - 0.5) * 0.05 : 0, off = [-1, -0.33, 0.33, 1][k] * r.w; return [r.x + r.nx * off + r.nz * j, r.y + (inner ? 0.004 : 0), r.z + r.nz * off - r.nx * j]; };
        for (let i = 0; i + 1 < rows.length; i++) for (let k = 0; k < 3; k++) {
          const a = at(rows[i], k, i), b = at(rows[i], k + 1, i), c = at(rows[i + 1], k, i + 1), d = at(rows[i + 1], k + 1, i + 1);
          if ((i + k) % 2) tris.push([a, b, c], [b, d, c]); else tris.push([a, b, d], [a, d, c]);
        }
        const g = facet(upward(tris), (c) => tone(col, c.x * 5.3 + c.z * 9.1, 0.8));
        return mesh(unfold(g, { from: [rd.rows[0].x, rd.rows[0].y, rd.rows[0].z], duration: dur, start }), faceted({ unfold: true, fold: 0.28, roughness: 0.85 }), { cast: false });
      };
      scene.add(ribbon(roadA, T.road, T.roadDur, PAL.road));
      scene.add(ribbon(roadB, T.branch, T.branchDur, PAL.dim));

      // ------------------------------------------------------------ the two endings
      const hM = height(MON[0], MON[1]);
      const moncloa = (() => {
        const [x, z] = MON, y = hM, parts = [];
        parts.push(boxPart(2.3, 0.1, 1.2, x, y + 0.03, z, PAL.stoneDark, 31));
        parts.push(boxPart(1.5, 0.42, 0.6, x, y + 0.29, z, PAL.wall, 32));
        [-1, 1].forEach((s) => parts.push(boxPart(0.42, 0.42, 0.92, x + s * 0.86, y + 0.29, z + 0.1, PAL.wall, 33 + s)));
        const roof = (w, d, cx, cz, seed) => { const g = new THREE.ConeGeometry(Math.SQRT1_2, 0.3, 4); g.rotateY(Math.PI / 4); g.scale(w * 1.04, 1, d * 1.06); g.translate(cx, y + 0.65, cz); return facet(g, (c) => tone(PAL.roof, c.x * 11 + c.z * 5 + seed, 0.7)); };
        parts.push(roof(1.5, 0.6, x, z, 1)); [-1, 1].forEach((s) => parts.push(roof(0.42, 0.92, x + s * 0.86, z + 0.1, 2 + s)));
        parts.push(boxPart(0.2, 0.26, 0.03, x, y + 0.21, z + 0.31, '#7d5e4e', 40, 0.3));
        for (let k = 0; k < 4; k++) parts.push(boxPart(0.11, 0.13, 0.02, x - 0.55 + k * 0.37 + (k > 1 ? 0.0 : 0), y + 0.33, z + 0.31, '#9fc3d6', 41 + k, 0.3));
        return mesh(unfold(merge(parts), { from: [x, y, z + 0.6], duration: T.moncloaDur, start: T.moncloa }), faceted({ unfold: true, fold: 0.4 }));
      })();
      scene.add(moncloa);
      const hU = height(URN[0], URN[1]);
      const urn2 = mesh(unfold(merge(urnParts(URN[0], URN[1], 1.25, 50).map((g) => { g.translate(0, hU - 0.06, 0); return g; })), { from: [URN[0], hU, URN[1] + 0.2], duration: 0.5, start: T.urn }), faceted({ unfold: true, fold: 0.35 }));
      scene.add(urn2);

      // ------------------------------------------------------------ paper flags and tags
      const FLAGS = V
        ? [{ at: [-3.95, 1.35], yaw: 0.1, height: 0.75 }, { at: [-1.4, -4.35], yaw: 0, height: 2.3, side: -1 }, { at: [0.35, -3.2], yaw: 0, height: 3.0, side: -1 }, { at: [2.3, 1.05], yaw: -0.1, height: 0.9 }]
        : [{ at: [-5.5, -0.55], yaw: 0.3, height: 1.05 }, { at: [-4.1, -2.45], yaw: 0.2, height: 1.55, side: -1 }, { at: [0.6, -1.0], yaw: -0.15, height: 1.2 }, { at: [1.3, 1.7], yaw: 0.05, height: 0.95, side: -1 }];
      const flags = STEPS.map((word, i) => flag(i + 1, word, FLAGS[i]));
      flags.forEach((f, i) => { const [x, z] = FLAGS[i].at; f.group.position.set(x, height(x, z) - 0.02, z); f.group.rotation.y = FLAGS[i].yaw; f.group.scale.setScalar(0.74); scene.add(f.group); });
      const FLAG_T = [-9, T.flag2, T.flag3, T.flag4], FLAG_OUT = V ? [T.flag2 - 0.3, T.flag3 - 0.3, T.flag4 - 0.3, 99] : [99, 99, 99, 99];   // on a phone only the current flag stands
      const tags = [];
      const addTag = (lines, strip, x, z, y, t0, t1, o) => { const tg = tag(lines, strip, o); tg.group.position.set(x, y, z); scene.add(tg.group); tags.push({ tg, t0, t1 }); return tg; };
      PARTIES.filter((p) => p.tag).forEach((p) => {
        const out = p.pact ? 99 : T.pact + 0.1, sx = p.id === 'pp' ? 0.25 : p.id === 'vox' ? 0.35 : 0;
        addTag([[p.tag[0] + ' ' + p.tag[1], PAL.ink, 150]], p.col, p.cx + sx, p.cz + 0.25, 0.55, p.done + 0.12, p.id === 'pp' || p.id === 'vox' ? T.tag186 - 0.25 : out, { stick: 0.32, height: 0.4 });
      });
      const pp = PARTIES.find((p) => p.id === 'pp');
      addTag([['186 ESCAÑOS', PAL.ink, 160], ['MAYORÍA: 176', PAL.accent, 110]], '#3c86c8', pp.cx + 0.45, pp.cz + 0.55, 0.55, T.tag186, 99, { stick: 0.42, height: 0.42 });
      addTag([['GOBIERNO', PAL.ink, 160]], PAL.accent, MON[0] + 0.25, MON[1] + 0.15, hM + 0.5, T.tagGob, 99, { stick: 0.45, height: 0.56 });
      addTag([['SIN ACUERDO:', PAL.ink, 120], ['NUEVAS ELECCIONES', PAL.accent, 120]], PAL.dim, URN[0] + 0.05, URN[1] - 0.05, hU + 0.38, T.tagNo, 99, { stick: 0.35, height: 0.5 });

      // ------------------------------------------------------------ trees, rocks and far clouds
      const plants = { pine: [], pine2: [], tree: [], ochre: [], rock: [] };
      {
        const r = K.rng(21), taken = [];
        const free = (x, z, gap) => taken.every((q) => Math.hypot(q[0] - x, q[1] - z) > gap);
        const keepOut = (x, z) => plaza(x, z) < 3.45 || onRoad(x, z) || Math.hypot(x - MON[0], z - MON[1]) < 1.6 || Math.hypot(x - URN[0], z - URN[1]) < 0.9 || FLAGS.some((f) => Math.hypot(f.at[0] - x, f.at[1] - z) < 0.6) || (z > 1.4 && x > -5.5 && x < 5.5) || (x > 0.2 && x < 3.2 && z > -1.8 && z < 0.4) || Math.hypot((x - CONG[0]) / 1.6, z - CONG[1] + 0.3) < 1.9;
        const put = (kind, x, z, s) => { taken.push([x, z]); plants[kind].push({ x, z, y: height(x, z) - 0.03, s, rot: r.range(0, 6.28), lean: r.range(-0.06, 0.06) }); };
        for (let i = 0; i < 3200; i++) {
          const x = r.range(-6.5, 12), z = r.range(-10, 4.5), y = height(x, z);
          if (y < 0.15 || keepOut(x, z)) continue;
          const grove = N.fbm(x * 0.45, z * 0.45, 9, 2);
          if (y > 0.6 && y < 2.4 && grove > -0.08 && free(x, z, 0.36)) put(r.chance(0.5) ? 'pine' : 'pine2', x, z, r.range(0.62, 1.0) * (1.15 - y * 0.1));
          else if (y < 0.9 && grove > 0.05 && free(x, z, 0.55)) put(r.chance(0.18) ? 'ochre' : r.chance(0.3) ? 'pine' : 'tree', x, z, r.range(0.6, 1.0));
        }
        [[MON[0] - 1.05, MON[1] + 0.75], [MON[0] + 1.1, MON[1] + 0.7], [MON[0] - 1.3, MON[1] - 0.3], [MON[0] + 1.35, MON[1] - 0.4]].forEach(([x, z], i) => put(i % 2 ? 'pine' : 'tree', x, z, 0.7));
        for (let i = 0; i < 400; i++) { const x = r.range(-7.5, 9), z = r.range(-6, 5), y = height(x, z); if (keepOut(x, z) || !free(x, z, 0.5)) continue; if (y > -0.12 && y < 0.1 && r.chance(0.3)) put('rock', x, z, r.range(0.22, 0.55)); }
      }
      const kinds = { pine: pineGeo(1), pine2: pineGeo(2, 0.8), tree: treeGeo(3, PAL.leaf), ochre: treeGeo(4, PAL.ochre), rock: rockGeo(5) };
      const plantMat = faceted();
      for (const k of Object.keys(kinds)) {
        const m = new THREE.InstancedMesh(kinds[k], plantMat, Math.max(1, plants[k].length)); m.count = plants[k].length; m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; scene.add(m);
        plants[k].forEach((q, i) => { m.setColorAt(i, new THREE.Color().setScalar(0.9 + 0.2 * K.hash(q.x, q.z))); K.place(m, i, [q.x, q.y, q.z], [q.lean, q.rot, q.lean * 0.7], q.s); });
        m.instanceMatrix.needsUpdate = true;
      }
      const clouds = [[[-6, 4.6, -6], 1.3, 11], [[7.5, 5.2, -7], 1.5, 12], [[-24, 6.5, -30], 2.6, 13], [[14, 8.4, -26], 2.2, 14]].map(([pos, s, seed]) => {
        const m = mesh(cloudGeo([[0, 0.25, 0, 0.9], [-0.95, 0.1, 0.1, 0.65], [0.9, 0.12, 0, 0.7], [1.6, 0.02, 0.1, 0.42]], seed), faceted({ glow: 0.22 })); m.position.set(...pos); m.scale.setScalar(s); m.userData.pos = pos; scene.add(m); return m;
      });

      // ------------------------------------------------------------ camera: one continuous crane move
      const cam = V ? {
        pos: K.path([[0, [-2.2, 7.8, 7.3]], [2.6, [-2.15, 8.3, 7.4]], [4.4, [-2.1, 8.8, 6.6]], [6.4, [-1.8, 8.6, 5.2]], [8.2, [0.6, 7.6, 6.4]], [10.3, [1.3, 7.2, 6.2]], [11.6, [1.2, 7.8, 6.9]], [12.6, [1.15, 8.0, 7.1]]]),
        aim: K.path([[0, [-2.2, 0.3, -0.9]], [2.6, [-2.2, 0.35, -1.1]], [4.4, [-2.1, 0.5, -1.7]], [6.4, [-1.8, 0.2, -1.0]], [8.2, [2.0, 0.3, 0.6]], [10.3, [3.5, 0.4, 0.2]], [11.6, [3.4, 0.4, 0.1]], [12.6, [3.4, 0.4, 0.1]]]),
        focus: K.track([[0, [-2.2, 0.3, -0.4]], [2.6, [-2.2, 0.3, -0.4]], [3.8, [-2.0, 0.9, -2.2], 'inOut'], [4.8, [-2.0, 0.9, -2.2]], [5.8, [-1.6, 0.3, -0.6], 'inOut'], [7.6, [-1.6, 0.3, -0.6]], [8.6, [1.8, 0.3, 1.0], 'inOut'], [9.8, [3.4, 0.4, 0.2], 'inOut']]),
        ap: K.track([[0, 0.05], [9.6, 0.05], [11.4, 0.045, 'inOut']]),
      } : {
        pos: K.path([[0, [-2.7, 2.5, 7.4]], [2.6, [-2.1, 2.9, 7.8]], [4.4, [-1.3, 3.2, 7.6]], [6.4, [-1.8, 4.6, 7.0]], [8.2, [0.3, 4.6, 9.6]], [10.3, [3.1, 4.0, 7.8]], [11.6, [0.05, 6.0, 12.4]], [12.6, [0.0, 6.2, 12.8]]]),
        aim: K.path([[0, [-2.3, 0.4, -0.5]], [2.6, [-2.2, 0.5, -0.9]], [4.4, [-2.2, 0.95, -2.3]], [6.4, [-1.9, 0.2, -0.5]], [8.2, [1.3, 0.4, -0.2]], [10.3, [3.6, 0.6, -0.7]], [11.6, [0.0, 0.4, -0.8]], [12.6, [0.0, 0.4, -0.8]]]),
        focus: K.track([[0, [-2.2, 0.3, -0.4]], [2.6, [-2.2, 0.3, -0.4]], [3.8, [-2.0, 0.7, -2.0], 'inOut'], [4.8, [-2.0, 0.7, -2.0]], [5.8, [-1.5, 0.3, -0.4], 'inOut'], [7.6, [-1.5, 0.3, -0.4]], [8.6, [1.7, 0.4, 1.0], 'inOut'], [9.6, [3.6, 0.7, -0.6], 'inOut'], [11.4, [1.0, 0.5, -0.4], 'inOut']]),
        ap: K.track([[0, 0.05], [9.6, 0.05], [11.4, 0.04, 'inOut']]),
      };

      return {
        update(t) {
          clock.value = t;
          const p = cam.pos(t), a = cam.aim(t);
          K.look(camera, p, a); K.focus(camera, cam.focus(t), cam.ap(t));
          sky.position.copy(camera.position);
          // seats: each pops up when its vote lands; once the pact forms, the rest step back and fade to stone
          const pk = K.seg(t, T.pact, T.pact + 0.8, K.ease.inOut);
          seats.forEach((s, i) => {
            const sp = K.spring(t - s.born, 2.8, 0.42), pact = s.party.pact;
            const sc = Math.max(0.001, sp) * (pact ? 1 + 0.12 * pk : 1 - 0.18 * pk);
            K.place(seatMesh, i, [s.x, s.y + (pact ? 0.03 * pk : 0) + (1 - Math.min(1, sp)) * 0.12, s.z], [0, s.rot, 0], sc * 1.15);
            _col.copy(s.col); if (!pact) _col.lerp(DIM, 0.72 * pk); else _col.multiplyScalar(1 + 0.12 * pk);
            seatMesh.setColorAt(i, _col);
          });
          seatMesh.instanceMatrix.needsUpdate = true; seatMesh.instanceColor.needsUpdate = true;
          // the majority line rises out of the tiers like a paper fence
          const fl = K.spring(t - T.line, 2.2, 0.45); fence.grp.visible = t > T.line; fence.grp.scale.set(1, Math.max(0.001, fl), 1);
          flags.forEach((f, i) => f.pop(t, FLAG_T[i], FLAG_OUT[i]));
          tags.forEach(({ tg, t0, t1 }) => { tg.pop(t, t0, t1); tg.group.rotation.y = Math.atan2(p[0] - tg.group.position.x, p[2] - tg.group.position.z); });
          clouds.forEach((c, i) => c.position.set(c.userData.pos[0] + 0.06 * t, c.userData.pos[1] + 0.05 * Math.sin(t * 0.8 + i * 2.1), c.userData.pos[2]));
        },
      };
    },

    sound(k) {
      const K = globalThis.K, r = K.rng(4);
      k.music('pad', 0, T.end, { bpm: 60, gain: 0.85, chords: [['D4', 'F#4', 'A4', 'C#5'], ['B3', 'D4', 'F#4', 'A4'], ['G3', 'B3', 'D4', 'F#4'], ['A3', 'C#4', 'E4', 'G4']] });
      k.bed('room', 0, T.end, { gain: 0.6 }); k.bed('hiss', 0, T.end, { gain: 0.4 });
      k.withMinor(() => {
        // the vote: a ripple of small paper-and-plastic clicks sweeping left to right as the seats pop up
        for (let u = 0; u < 1; u += 0.028 + r() * 0.012) k.play('tick', T.seats + u * T.seatsDur, { gain: 0.45 + 0.3 * r(), f: 3000 + 1800 * u + r() * 500, pan: -0.7 + 1.4 * u });
        // the Congress unfolding: paper, then the weight of stone settling
        k.play('paper', T.cortes, { dur: T.cortesDur, gain: 0.9, pan: -0.2 }); k.play('paper', T.cortes + 0.5, { dur: 0.7, gain: 0.6, pan: -0.1 });
        // the roads: paper being laid down, the main road and then the dimmer branch
        k.play('tape', T.road, { dur: T.roadDur, gain: 0.8, pan: 0.2 }); k.play('tape', T.branch, { dur: T.branchDur, gain: 0.5, pan: 0.4 });
        k.play('paper', T.moncloa, { dur: T.moncloaDur, gain: 0.8, pan: 0.5 });
        k.play('paper', T.urn, { dur: 0.5, gain: 0.5, pan: 0.3 });
      });
      k.play('press', T.cortes + T.cortesDur - 0.05, { gain: 0.55, pan: -0.2 });
      // party tags
      PARTIES.filter((p) => p.tag).forEach((p, i) => { const t = p.done + 0.12, pan = [-0.35, 0.35, 0.6][i]; k.play('pop', t, { gain: 0.6, f: 600 + i * 70, pan }); k.play('tock', t + 0.18, { gain: 0.3, f: 760, pan }); });
      // the flags: pin in, paper round
      [T.flag2, T.flag3, T.flag4].forEach((t, i) => { k.play('pop', t, { gain: 0.9, f: 560 + i * 60, pan: [-0.3, 0, 0.3][i] }); k.play('swish', t + 0.12, { gain: 0.5, dur: 0.2 }); k.play('tock', t + 0.3, { gain: 0.45, f: 700 }); });
      // the pact: everyone else steps back, the majority line goes up, the sum lands
      k.play('whoosh', T.pact - 0.05, { gain: 0.35, dur: 0.7, top: 1500, pan: -0.3 });
      k.play('riser', T.line - 0.35, { gain: 0.4, dur: 0.6 }); k.play('slap', T.line + 0.05, { gain: 0.6, pan: 0.2 });
      k.play('stamp', T.tag186, { gain: 0.85, pan: 0.3 });
      // the road out and the two endings
      k.play('whoosh', T.road - 0.1, { gain: 0.3, dur: 0.8, top: 1800, pan: 0.2 });
      k.play('press', T.moncloa + T.moncloaDur - 0.05, { gain: 0.4, pan: 0.5 });
      k.play('success', T.tagGob, { gain: 0.6, f: 'A5', pan: 0.4 }); k.play('sparkle', T.tagGob + 0.1, { gain: 0.5 });
      k.play('thud', T.urn + 0.45, { gain: 0.3, f: 90, pan: 0.3 }); k.play('pop', T.tagNo, { gain: 0.5, f: 420, pan: 0.3 });
    },
  });
}
