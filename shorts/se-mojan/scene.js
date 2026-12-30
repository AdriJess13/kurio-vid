import * as T from 'three'
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
const {sin, cos, PI, min, max, abs, exp, sqrt} = Math, TAU = 2 * PI
const V = (x, y, z) => new T.Vector3(x, y, z), clamp = (x, a = 0, b = 1) => min(b, max(a, x)), fr = x => x - Math.floor(x)
const ease = x => (x = clamp(x), x * x * (3 - 2 * x)), lerp = (a, b, k) => a + (b - a) * k, rnd = i => fr(sin(i * 127.1 + 3.7) * 43758.5453)
const pop = x => x <= 0 ? 0 : 1 - exp(-9 * x) * cos(14 * x)
const BRAND = ['K', 'Kurio', '@elkurio'] // ['Y', 'Ya Sé Cómo', '@yasecomo']
const CUT = 3.45, TAP = 5.6, TEAL = '#0fb5b0', SUN = '#ffd21f'
// [start, end, [[word, time]...]]
const CAPS = [[0, 1.5, [['¿Sabías', 0], ['que', .6], ['el', .7], ['100 %', .83]]], [1.5, 2.33, [['de', 1.5], ['las', 1.63], ['personas', 1.8]]],
  [2.33, CUT, [['que', 2.33], ['se', 2.48], ['duchan…', 2.6]]], [CUT, 4.36, [['¡SE', CUT], ['MOJAN!', 3.65]]],
  [4.36, 5.33, [['Sígueme', 4.36], ['para', 4.9], ['más', 5.14]]], [5.33, 7, [['datos', 5.33], ['curiosos', 5.65]]]]

window.initFilm = async (W, H) => {
  const R = new T.WebGLRenderer({antialias: true, preserveDrawingBuffer: true}); R.setSize(W, H); document.body.append(R.domElement)
  R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap; R.toneMapping = T.NeutralToneMapping; R.toneMappingExposure = .8; R.autoClear = false
  const S = new T.Scene(), cam = new T.PerspectiveCamera(28, W / H, .1, 60)
  S.environment = new T.PMREMGenerator(R).fromScene(new RoomEnvironment(), .04).texture; S.environmentIntensity = .45
  const sun = new T.DirectionalLight('#fff1dc', 2.6); sun.position.set(-4, 8, 9); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = 6; sun.shadow.bias = -.0006; sun.shadow.normalBias = .03
  Object.assign(sun.shadow.camera, {left: -5, right: 5, top: 7, bottom: -4}); S.add(sun, new T.HemisphereLight('#e8fbff', '#ffd9c0', .7))
  const M = (color, roughness = .5, o = {}) => new T.MeshPhysicalMaterial({color, roughness, clearcoat: .25, clearcoatRoughness: .4, ...o})
  const add = (g, m, p = [0, 0, 0], s = [1, 1, 1], par = S) => { const o = new T.Mesh(g, m); o.position.set(...p); o.scale.set(...s); o.castShadow = o.receiveShadow = true; par.add(o); return o }
  const ball = new T.SphereGeometry(1, 48, 32), box = (w, h, d, r = .1) => new RoundedBoxGeometry(w, h, d, 6, r), caps = (r, l) => new T.CapsuleGeometry(r, l, 12, 32), cyl = (a, b, h) => new T.CylinderGeometry(a, b, h, 40)
  const skin = M('#f6b48f', .55), shirt = M('#ff6a2b', .7), hair = M('#3a2350', .35), white = M('#ffffff', .2), black = M('#15101c', .12), chrome = M('#dfe8ee', .12, {metalness: 1}), red = M('#8e1f2f', .5)

  // bathroom
  const tiles = new T.InstancedMesh(box(.94, .94, .2, .05), M('#ffffff', .22, {clearcoat: .8}), 180), m4 = new T.Matrix4(), col = new T.Color()
  for (let i = 0; i < 180; i++) { tiles.setMatrixAt(i, m4.makeTranslation(i % 12 - 5.5, (i / 12 | 0) - 4, -2)); tiles.setColorAt(i, col.set('#38c9c1').offsetHSL(0, 0, (rnd(i) - .5) * .07)) }
  tiles.receiveShadow = true; S.add(tiles); add(new T.PlaneGeometry(14, 16), M('#d8fffb', .9), [0, 3, -2.02])
  const tub = M('#fbfdff', .15, {clearcoat: 1})
  add(box(5.6, 2.6, .5, .22), tub, [0, -1.35, 1.15]); add(box(5.9, .3, .72, .15), tub, [0, -.05, 1.15]); add(box(5.9, .3, .6, .15), tub, [0, -.05, -1.4])
  for (let i = 0; i < 70; i++) { const s = .13 + rnd(i) * .2; add(ball, white, [(rnd(i + 90) - .5) * 5.2, .08 + rnd(i + 40) * .16, .1 + rnd(i + 200) * .75], [s, s, s]) }
  add(cyl(.62, .5, .16), chrome, [0, 4.12, .15]); add(cyl(.13, .13, .5), chrome, [0, 4.4, .15]); add(caps(.1, 1.9), chrome, [0, 4.62, -.85]).rotation.x = PI / 2
  add(box(1.3, .12, .6, .05), white, [1.62, 2.1, -1.65])
  ;[['#ff5c9a', 1.25, .7], [SUN, 1.62, .52], ['#6a5cff', 1.98, .62]].forEach(([c, x, h]) => { add(cyl(.14, .16, h), M(c, .3), [x, 2.16 + h / 2, -1.55]); add(cyl(.07, .07, .14), white, [x, 2.2 + h, -1.55]) })
  for (let i = 0; i < 9; i++) add(caps(.13, 6.4), M('#ff7fa8', .8), [-2.75 + i * .15, 2.6, -1.2 + .12 * (i % 2)])
  const duck = new T.Group(), dy = M('#ffcf1a', .25), da = (g, m, p, s) => add(g, m, p, s, duck); S.add(duck)
  da(ball, dy, [0, .2, 0], [.36, .26, .28]); da(ball, dy, [.12, .54, .04], [.22, .22, .22]); da(ball, M('#ff7a1a', .4), [.3, .5, .1], [.13, .05, .1]); da(ball, black, [.2, .6, .22], [.035, .045, .03]); da(ball, dy, [-.33, .32, 0], [.13, .1, .12])
  duck.position.set(1.5, .1, 1.2); duck.rotation.y = -.35

  // kid
  const body = new T.Group(), head = new T.Group(); S.add(body); body.add(head)
  add(box(1.35, 1.7, .85, .36), shirt, [0, .6, 0], [1, 1, 1], body); add(new T.TorusGeometry(.3, .09, 16, 40), M('#ffb08a', .7), [0, 1.43, .03], [1, 1, 1], body).rotation.x = PI / 2
  add(cyl(.2, .22, .3), skin, [0, 1.52, 0], [1, 1, 1], body); head.position.y = 2.28
  const h = (g, m, p, s) => add(g, m, p, s, head)
  h(ball, skin, [0, 0, 0], [.76, .78, .7]); h(ball, skin, [.76, -.05, 0], [.13, .19, .12]); h(ball, skin, [-.76, -.05, 0], [.13, .19, .12]); h(ball, M('#ee9470', .5), [0, -.1, .72], [.12, .1, .12])
  for (const x of [-.44, .44]) h(ball, M('#ff8f80', .8), [x, -.2, .5], [.13, .09, .08])
  const eyes = [-1, 1].map(s => { const e = new T.Group(); e.position.set(s * .27, .12, .58); head.add(e); add(ball, white, [0, 0, 0], [.2, .23, .13], e); const p = new T.Group(); e.add(p); add(ball, black, [0, 0, .1], [.1, .12, .05], p); add(ball, new T.MeshBasicMaterial({color: '#fff'}), [-.035, .05, .145], [.03, .03, .015], p); return {e, p} })
  const brows = [-1, 1].map(s => { const b = h(caps(.04, .2), hair, [s * .27, .45, .62]); b.rotation.z = PI / 2 - s * .12; return b })
  const smile = h(new T.TorusGeometry(.2, .032, 12, 32, PI * .8), red, [0, -.22, .63]); smile.rotation.set(-.25, 0, PI * 1.1)
  const mouth = new T.Group(); mouth.position.set(0, -.4, .55); head.add(mouth); add(ball, M('#5a1020', .6), [0, 0, 0], [.17, .23, .1], mouth); add(ball, M('#ff6f7d', .5), [0, -.11, .06], [.11, .09, .05], mouth)
  const dry = new T.Group(), wet = new T.Group(); head.add(dry, wet)
  for (const g of [dry, wet]) add(new T.SphereGeometry(1, 48, 24, 0, TAU, 0, PI * .46), hair, [0, .1, -.06], [.81, .76, .76], g).rotation.x = -.62
  for (let i = 0; i < 9; i++) { const a = (i - 4) / 4; add(ball, hair, [a * .58, .74 - a * a * .24, .2 + .12 * (i % 2)], [.2, .22 + .06 * (i % 2), .2], dry) }
  for (let i = 0; i < 7; i++) { const a = (i - 3) / 3, s = add(caps(.085, .34 + .12 * (i % 2)), hair, [a * .56, .5 - a * a * .12, .5 - abs(a) * .24], [1, 1, .7], wet); s.rotation.set(-.5, 0, a * .45) }
  const arms = [-1, 1].map(s => ({s, u: add(caps(.18, .62), shirt, [0, 0, 0], [1, 1, 1], body), f: add(caps(.15, .55), skin, [0, 0, 0], [1, 1, 1], body), h: add(ball, skin, [0, 0, 0], [.2, .22, .19], body)}))
  const link = (o, a, b) => { o.position.copy(a).add(b).multiplyScalar(.5); o.quaternion.setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize()) }
  const reach = (A, to) => { // two-bone IK, elbow outwards
    const a = V(A.s * .7, 1.12, .05), d = to.clone().sub(a), L = .76, l = min(d.length(), 1.99 * L), dir = d.normalize(), out = V(A.s, -.7, .15); out.addScaledVector(dir, -out.dot(dir)).normalize()
    const e = a.clone().addScaledVector(dir, l / 2).addScaledVector(out, sqrt(L * L - l * l / 4)), w = a.clone().addScaledVector(dir, l); link(A.u, a, e); link(A.f, e, w); A.h.position.copy(w) }
  const sponge = add(box(.5, .34, .26, .1), M('#ffe14a', .95), [0, 0, 0], [1, 1, 1], body)

  // water: falling streaks, splashes off the head, beads running down the face
  const wm = new T.MeshPhysicalMaterial({color: '#bfeaff', roughness: .05, transparent: true, opacity: .62, emissive: '#7fd0ff', emissiveIntensity: .25}), q0 = new T.Quaternion(), P = V(0, 0, 0), Z = V(0, 0, 0)
  const inst = (g, n) => { const o = new T.InstancedMesh(g, wm, n); o.frustumCulled = false; S.add(o); return o }, rain = inst(caps(.017, .3), 150), spl = inst(new T.SphereGeometry(1, 14, 10), 70), bead = inst(new T.SphereGeometry(1, 20, 14), 16)
  const water = t => {
    for (let i = 0; i < 150; i++) {
      const a = rnd(i) * TAU, r = sqrt(rnd(i + 300)), k = fr(t * 1.7 + rnd(i + 600)), y = 4 - k * 4, x = cos(a) * r * (.52 + k * .75), z = .15 + sin(a) * r * (.45 + k * .6)
      const hit = x * x + z * z < .72 && y < 3.05
      rain.setMatrixAt(i, m4.compose(P.set(x, y, z), q0, hit ? Z.set(0, 0, 0) : Z.set(1, 1, 1)))
    }
    for (let i = 0; i < 70; i++) {
      const c = t * 2.1 + rnd(i + 50), k = fr(c), a = rnd(i + 11 * Math.floor(c)) * TAU, v = .7 + rnd(i + 7) * .8, s = (.025 + .03 * rnd(i + 5)) * (1 - k * .6)
      spl.setMatrixAt(i, m4.compose(P.set(cos(a) * (.4 + v * k), 3 + 1.3 * v * k - 3.4 * k * k, sin(a) * (.4 + v * k) + .1), q0, Z.set(s, s, s)))
    }
    for (let i = 0; i < 16; i++) {
      const k = fr(t * .45 + rnd(i + 21)), a = (rnd(i + 31) - .5) * 1.9, y = .42 - k * 1.05, r = sqrt(max(0, 1 - (y / .78) ** 2)), s = t >= CUT ? .03 + .022 * rnd(i) : 0
      bead.setMatrixAt(i, m4.compose(P.set(sin(a) * r * .77, 2.28 + y, cos(a) * r * .71 + .01), q0, Z.set(s, s * 1.5, s)))
    }
    for (const o of [rain, spl, bead]) o.instanceMatrix.needsUpdate = true
  }
  const rays = new T.Mesh(new T.PlaneGeometry(9, 9), new T.ShaderMaterial({transparent: true, depthWrite: false, uniforms: {t: {value: 0}}, vertexShader: 'varying vec2 p;void main(){p=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'varying vec2 p;uniform float t;void main(){float a=atan(p.y,p.x)*14./6.28318+t*.9,r=length(p),s=smoothstep(.42,.5,abs(fract(a)-.5)*2.);gl_FragColor=vec4(mix(vec3(1.,.55,.05),vec3(1.,.86,.12),s),(.9+.1*s)*smoothstep(1.,.45,r));}'}))
  rays.position.set(0, 2.3, -1.2); S.add(rays)

  // 2D overlay in 1080x1920 units
  const C = document.createElement('canvas'); C.width = W; C.height = H; const c = C.getContext('2d'), tex = new T.CanvasTexture(C); tex.colorSpace = T.SRGBColorSpace; tex.generateMipmaps = false; tex.minFilter = T.LinearFilter
  const hud = new T.Scene(), oc = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), pl = new T.Mesh(new T.PlaneGeometry(2, 2), new T.MeshBasicMaterial({map: tex, transparent: true, toneMapped: false, depthTest: false})); pl.frustumCulled = false; hud.add(pl)
  const font = (s, w = 900) => c.font = `${w} ${s}px Inter`, at = (x, y, s, f, r = 0) => { c.save(); c.translate(x, y); c.rotate(r); c.scale(s, s); f(); c.restore() }
  const txt = (s, x, y, fill, lw = 0) => { if (lw) { c.lineWidth = lw; c.strokeStyle = '#17122b'; c.strokeText(s, x, y) } c.fillStyle = fill; c.fillText(s, x, y) }
  const rr = (x, y, w, h, r, f) => { c.fillStyle = f; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill() }
  const caption = (t, y, size) => { const g = CAPS.find(([a, b]) => t >= a && t < b); if (!g) return
    font(size); c.textAlign = 'left'; const sp = size * .27, ws = g[2].map(([w]) => c.measureText(w).width); let x = 540 - (ws.reduce((a, b) => a + b) + sp * (ws.length - 1)) / 2
    g[2].forEach(([w, t0], i) => { const on = t >= t0, next = g[2][i + 1]?.[1] ?? 99; at(x + ws[i] / 2, y, on ? 1 + .14 * exp(-12 * (t - t0)) * (t0 > 0) : 1, () => { c.globalAlpha = on ? 1 : .55; txt(w, -ws[i] / 2, 0, on && t < next ? SUN : '#fff', size * .2) }); x += ws[i] + sp }) }
  const overlay = t => {
    c.setTransform(W / 1080, 0, 0, H / 1920, 0, 0); c.clearRect(0, 0, 1080, 1920); c.lineJoin = c.lineCap = 'round'; c.textBaseline = 'middle'
    if (t < CUT) {
      c.textAlign = 'center'; at(540, 290, 1 + .16 * exp(-5 * abs(t - .95)) + .012 * sin(t * 5), () => { font(250); c.textAlign = 'center'; txt('100 %', 0, 0, SUN, 40) }, -.04)
      const k = ease((t - .8) / .45); if (k > 0) { c.strokeStyle = '#ff3355'; c.lineWidth = 15; c.beginPath(); c.ellipse(540, 285, 445, 158, -.05, -2.2, -2.2 + k * TAU * 1.04); c.stroke() }
      caption(t, 505, 88)
    } else {
      caption(t, 270, t < 4.36 ? 145 : 104)
      const k = pop(t - 3.72); if (k > 0) {
        at(815, 455, k, () => { rr(-190, -58, 380, 116, 30, '#1487ff'); font(74); c.textAlign = 'center'; txt('MOJADO', 0, 4, '#fff') }, .06 + .02 * sin(t * 6))
        c.strokeStyle = '#1487ff'; c.lineWidth = 18; const q = ease((t - 3.82) / .2)
        if (q > 0) { c.beginPath(); c.moveTo(815, 525); c.quadraticCurveTo(820, lerp(525, 610, q), lerp(815, 705, q), lerp(525, 615, q)); c.stroke(); if (q === 1) { c.beginPath(); c.moveTo(745, 655); c.lineTo(705, 615); c.lineTo(748, 580); c.stroke() } }
      }
      const u = pop(t - 4.5), done = t >= TAP; if (u > 0) at(540, lerp(2100, 1420, u), 1, () => {
        c.shadowColor = '#0006'; c.shadowBlur = 40; c.shadowOffsetY = 14; rr(-450, -115, 900, 230, 60, '#fff'); c.shadowColor = '#0000'
        const g = c.createLinearGradient(-420, -80, -260, 80); g.addColorStop(0, TEAL); g.addColorStop(1, '#6a3df0'); c.fillStyle = g; c.beginPath(); c.arc(-335, 0, 80, 0, TAU); c.fill(); font(104); c.textAlign = 'center'; txt(BRAND[0], -335, 5, '#fff')
        c.textAlign = 'left'; font(66); font(min(66, 66 * 250 / c.measureText(BRAND[1]).width)); txt(BRAND[1], -228, -28, '#17122b'); font(38, 600); txt(BRAND[2], -228, 36, '#77738a')
        const w = lerp(300, 372, ease((t - TAP) / .15)), press = 1 - .12 * exp(-(((t - TAP) / .07) ** 2)) + (done ? .1 * exp(-6 * (t - TAP)) * sin(20 * (t - TAP)) : 0)
        at(415 - w / 2, 0, press, () => { rr(-w / 2, -54, w, 108, 54, done ? '#e6e4ee' : '#ff2d55'); font(54, 800); c.textAlign = 'center'; txt(done ? 'Siguiendo' : 'Seguir', done ? -26 : 0, 3, done ? '#17122b' : '#fff')
          if (done) { const q = ease((t - TAP - .05) / .2); c.strokeStyle = '#12b76a'; c.lineWidth = 11; c.setLineDash([80 * q, 200]); c.beginPath(); c.moveTo(128, 4); c.lineTo(141, 18); c.lineTo(164, -14); c.stroke(); c.setLineDash([]) } })
        if (done && t < TAP + .7) for (let i = 0; i < 14; i++) { const a = i / 14 * TAU, k = 1 - exp(-6 * (t - TAP)); c.globalAlpha = 1 - (t - TAP) / .7; c.fillStyle = [SUN, '#ff2d55', TEAL, '#6a3df0'][i % 4]; c.beginPath(); c.arc(250 + cos(a) * (120 + 130 * k), sin(a) * (40 + 130 * k), 11, 0, TAU); c.fill() } c.globalAlpha = 1
      })
      const m = ease((t - 5) / .5), o = ease((t - 6) / .35); if (m > 0 && o < 1) at(lerp(1000, 800, m) + o * 300, lerp(1850, 1435, m) + o * 420, 1.9 * (1 - .15 * exp(-(((t - TAP) / .07) ** 2))), () => {
        c.beginPath(); c.moveTo(0, 0); c.lineTo(0, 74); c.lineTo(18, 58); c.lineTo(31, 88); c.lineTo(46, 81); c.lineTo(33, 52); c.lineTo(56, 50); c.closePath(); c.fillStyle = '#17122b'; c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 6; c.stroke() })
    }
    tex.needsUpdate = true
  }
  const draw = t => {
    const b = t >= CUT, d = t - CUT, bob = sin(t * TAU * 1.0)
    dry.visible = smile.visible = sponge.visible = !b; wet.visible = mouth.visible = rays.visible = b; rays.material.uniforms.t.value = t
    body.rotation.z = b ? .012 * sin(t * 9) : .035 * bob; body.position.y = b ? .05 * exp(-5 * d) * sin(26 * d) : .025 * abs(bob); head.rotation.set(b ? -.03 : .02, b ? .06 * sin(t * 2.4) : .1 * sin(t * 2.2), b ? .03 * sin(t * 5) : -.05 * bob)
    const blink = [.95, 2.5, 4.9, 6.3].some(x => abs(t - x) < .06) ? .1 : 1, k = b ? 1.2 + .25 * exp(-7 * d) : 1
    eyes.forEach(({e, p}, i) => { e.scale.set(k, k * blink, 1); p.scale.set(b ? .62 : 1, b ? .62 : 1, 1); p.position.set(b && t > 4.7 && t < 6 ? .02 : 0, b ? (t > 4.7 && t < 6 ? -.09 : 0) : .02, 0); brows[i].position.y = b ? .5 : .43 })
    mouth.scale.set(1, .85 + .35 * exp(-4 * d) + .06 * sin(t * 11), 1)
    if (b) arms.forEach(A => reach(A, V(A.s * .74, 1.86 + .02 * sin(t * 9), .5)))
    else { const s = V(.12 + .3 * sin(t * 7), 1.0 + .2 * cos(t * 7), .72); reach(arms[0], V(-1.15, 2.35 + .1 * sin(t * 8), .5)); reach(arms[1], s); sponge.position.set(s.x - .05, s.y, .62); sponge.rotation.z = .3 * sin(t * 7) }
    duck.rotation.z = .06 * sin(t * 6); duck.position.y = .1 + (b ? .3 * abs(sin(d * 9)) * exp(-3 * d) : 0); water(t)
    const z = ease(t / 3.4), sh = b ? exp(-7 * d) * .09 : 0
    if (b) { cam.position.set(sin(d * 60) * sh, 2.15 + cos(d * 47) * sh, lerp(9.6, 9, ease(d / 3.5))); cam.lookAt(sin(d * 60) * sh, 2.05, 0) } else { cam.position.set(lerp(-.35, .3, z), 2.3, lerp(14.6, 13.6, z)); cam.lookAt(0, 2.35, 0) }
    cam.updateMatrixWorld(); overlay(t); R.clear(); R.render(S, cam); R.clearDepth(); R.render(hud, oc)
  }
  return {draw, gl: R.getContext()}
}
