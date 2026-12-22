// Change names and colours here
const flavours = [
  { name: 'Classic Black', can: '#a8231c', bg: '#5a120e' },
  { name: 'Vanilla Cloud', can: '#1f4e79', bg: '#10283f' },
  { name: 'Mocha Night',   can: '#4a2618', bg: '#24100a' }
];

// Loader
let p = 0;
const timer = setInterval(() => {
  p = Math.min(100, p + 5);
  document.getElementById('percent').textContent = p + '%';
  if (p === 100) { clearInterval(timer); document.getElementById('loader').classList.add('done'); }
}, 40);

// Fade-in on scroll
const watcher = new IntersectionObserver(list => list.forEach(e => e.isIntersecting && e.target.classList.add('show')), { threshold: .2 });
document.querySelectorAll('.reveal').forEach(el => watcher.observe(el));

document.getElementById('form').addEventListener('submit', e => {
  e.preventDefault();
  document.getElementById('note').textContent = 'Thank you!';
  e.target.reset();
});

// ---------- 3D scene ----------
if (window.THREE) start();

function start() {
  const canvas = document.getElementById('scene');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(35, 1, .1, 100);
  camera.position.z = 9;

  scene.add(new THREE.AmbientLight(0xffffff, .9));
  const key = new THREE.DirectionalLight(0xffffff, 1.4); key.position.set(3, 4, 5); scene.add(key);
  const rim = new THREE.DirectionalLight(0xffd9b0, 1.5); rim.position.set(-5, 1, -2); scene.add(rim);

  // Studio reflections made in code, so the metal looks shiny
  const studio = new THREE.Scene();
  studio.background = new THREE.Color(0x55504a);
  for (const [x, y, z, w, h, power] of [[-5, 1, 3, 1.5, 9, 4], [5, 2, 1, 2.5, 8, 2.5], [0, 7, 0, 8, 8, 2], [2, 0, -6, 1, 8, 3]]) {
    const panel = new THREE.Mesh(new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(power, power, power), side: THREE.DoubleSide }));
    panel.position.set(x, y, z); panel.lookAt(0, 0, 0); studio.add(panel);
  }
  const reflections = new THREE.PMREMGenerator(renderer).fromScene(studio, .02).texture;

  // Sharp label drawn in code, one per flavour
  function label(f) {
    const c = document.createElement('canvas'); c.width = 2048; c.height = 940;
    const g = c.getContext('2d');
    g.fillStyle = f.can; g.fillRect(0, 0, 2048, 940);
    g.textAlign = 'center';
    for (const x of [512, 1536]) {
      g.fillStyle = '#f7eddc';
      g.font = '800 150px "Bricolage Grotesque", sans-serif';
      g.fillText('MORNING', x, 230); g.fillText('EMBER', x, 375);
      g.fillRect(x - 220, 425, 440, 8);
      g.beginPath(); g.ellipse(x, 565, 62, 92, .5, 0, Math.PI * 2); g.fill();
      g.strokeStyle = f.can; g.lineWidth = 14; g.beginPath();
      g.moveTo(x + 40, 490); g.bezierCurveTo(x - 50, 550, x + 50, 580, x - 40, 640); g.stroke();
      g.font = '800 64px "Bricolage Grotesque", sans-serif'; g.fillText(f.name.toUpperCase(), x, 755);
      g.font = '400 46px "Bricolage Grotesque", sans-serif'; g.fillText('COLD BREW COFFEE', x, 830);
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = renderer.capabilities.getMaxAnisotropy();
    return t;
  }
  const labels = flavours.map(label);

  const can = new THREE.Group();
  const metal = new THREE.MeshStandardMaterial({ color: 0xe4e4e6, metalness: 1, roughness: .22, envMap: reflections, side: THREE.DoubleSide });
  const skin = new THREE.MeshPhysicalMaterial({ map: labels[0], metalness: .45, roughness: .32, clearcoat: 1, clearcoatRoughness: .12, envMap: reflections, envMapIntensity: .8 });
  const turned = points => new THREE.Mesh(new THREE.LatheGeometry(points.map(([r, y]) => new THREE.Vector2(r, y)), 96), metal);

  can.add(new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 2.9, 96, 1, true), skin));
  // top: shoulder, rim and sunken lid
  can.add(turned([[1, 1.45], [.985, 1.52], [.86, 1.69], [.85, 1.73], [.875, 1.76], [.85, 1.79], [.815, 1.77], [.8, 1.68], [.74, 1.66], [.001, 1.67]]));
  // bottom: taper, foot ring and dome
  can.add(turned([[.001, -1.54], [.62, -1.64], [.74, -1.73], [.82, -1.72], [.88, -1.66], [.985, -1.52], [1, -1.45]]));
  // pull tab
  const tab = new THREE.Mesh(new THREE.TorusGeometry(.15, .045, 16, 48), metal);
  tab.rotation.x = Math.PI / 2; tab.scale.set(1, 1.5, .5); tab.position.set(0, 1.705, .2); can.add(tab);
  const rivet = new THREE.Mesh(new THREE.CylinderGeometry(.07, .07, .05, 32), metal);
  rivet.position.set(0, 1.695, -.03); can.add(rivet);

  // cold water drops on the can
  const drops = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 12, 8),
    new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: .28, roughness: .03, metalness: .2, envMap: reflections, envMapIntensity: 2, depthWrite: false }), 450);
  const dot = new THREE.Object3D();
  for (let i = 0; i < 450; i++) {
    const angle = Math.random() * Math.PI * 2, size = .007 + Math.random() ** 3 * .028;
    dot.position.set(Math.sin(angle), (Math.random() - .5) * 2.8, Math.cos(angle));
    dot.rotation.y = angle; dot.scale.set(size, size * (1 + Math.random() * .5), size * .55);
    dot.updateMatrix(); drops.setMatrixAt(i, dot.matrix);
  }
  can.add(drops);
  scene.add(can);

  // redraw labels once the web font has loaded
  document.fonts.ready.then(() => flavours.forEach((f, i) => { labels[i].image = label(f).image; labels[i].needsUpdate = true; }));

  setupPour(can, studio, labels);

  // Floating coffee beans: a squashed sphere with a groove
  const beanMat = new THREE.MeshStandardMaterial({ color: 0x4b2a17, roughness: .55 });
  const lineMat = new THREE.MeshStandardMaterial({ color: 0x1c0d06 });
  const beans = Array.from({ length: 34 }, (_, i) => {
    const bean = new THREE.Group();
    const body = new THREE.Mesh(new THREE.SphereGeometry(.2, 24, 16), beanMat);
    body.scale.set(.75, 1, .55); bean.add(body);
    const groove = new THREE.Mesh(new THREE.BoxGeometry(.025, .32, .02), lineMat);
    groove.position.z = .11; groove.rotation.z = .15; bean.add(groove);
    bean.position.set((Math.random() - .5) * 12, (Math.random() - .5) * 9, (Math.random() - .5) * 4 - 1);
    bean.userData.speed = .3 + Math.random();
    scene.add(bean); return bean;
  });

  function resize() {
    renderer.setSize(innerWidth, innerHeight, false);
    camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
  }
  addEventListener('resize', resize); resize();

  let mouseX = 0, current = 0;
  addEventListener('pointermove', e => mouseX = e.clientX / innerWidth - .5);

  const sections = [...document.querySelectorAll('.flavour')];
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  renderer.setAnimationLoop(time => {
    const t = calm ? 0 : time / 1000;
    let active = -1;
    sections.forEach((s, i) => {
      const r = s.getBoundingClientRect();
      if (r.top <= innerHeight * .5) active = i;   // stays on the last flavour after you pass it
    });

    if (active >= 0 && active !== current) { current = active; skin.map = labels[active]; }
    document.body.style.background = active >= 0 ? flavours[active].bg : '#efe7da';
    document.body.style.color = active >= 0 ? '#f4ead9' : '#24150d';

    const wide = innerWidth > 700;
    const x = !wide || active < 0 ? 0 : (active === 1 ? -2.2 : 2.2);
    const y = active < 0 ? -2 : (wide ? 0 : .9);
    const size = wide ? 1 : .65;
    can.position.x += (x - can.position.x) * .07;
    can.position.y += (y + Math.sin(t * 1.5) * .08 - can.position.y) * .07;
    can.scale.setScalar(size);
    can.rotation.y = scrollY / innerHeight * Math.PI * 2 + mouseX + Math.sin(t) * .15 - Math.PI / 2;
    can.rotation.z = x > 0 ? -.18 : x < 0 ? .18 : .05;

    beans.forEach(b => {
      b.rotation.x = t * b.userData.speed; b.rotation.y = t * b.userData.speed * .7;
      b.position.y += calm ? 0 : .003 * b.userData.speed;
      if (b.position.y > 5) b.position.y = -5;
    });

    renderer.render(scene, camera);
  });
}

// ---------- Background video: hidden until videos/background.mp4 exists ----------
const video = document.getElementById('bgvideo');
video.addEventListener('error', () => video.remove());

// ---------- Music: plays music/music.mp3 if present, else a soft tune made in code ----------
const soundButton = document.getElementById('sound');
const track = new Audio('music/music.mp3');
track.loop = true; track.volume = .5;
let playing = false, audio, loop;

function softTune() {
  audio = new AudioContext();
  const chords = [[261.6, 329.6, 392, 493.9], [220, 261.6, 329.6, 392], [174.6, 220, 261.6, 329.6], [196, 246.9, 293.7, 349.2]];
  let step = 0;
  const playChord = () => chords[step++ % chords.length].forEach((freq, i) => {
    const osc = audio.createOscillator(), gain = audio.createGain(), at = audio.currentTime + i * .18;
    osc.type = 'triangle'; osc.frequency.value = freq;
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(.06, at + .1);
    gain.gain.exponentialRampToValueAtTime(.001, at + 3);
    osc.connect(gain).connect(audio.destination);
    osc.start(at); osc.stop(at + 3.1);
  });
  playChord(); loop = setInterval(playChord, 2800);
}

soundButton.addEventListener('click', () => {
  playing = !playing;
  soundButton.textContent = '♪ Music: ' + (playing ? 'on' : 'off');
  soundButton.setAttribute('aria-pressed', playing);
  if (playing) {
    track.play().catch(e => { if (playing && e.name !== 'AbortError' && !audio) softTune(); });
  } else {
    track.pause(); clearInterval(loop); audio?.close(); audio = null;
  }
});

// ---------- Touchable coffee drops in the footer ----------
(function () {
  const svg = document.getElementById('drops');
  const make = (parent, r) => {
    const c = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    c.setAttribute('r', r); document.getElementById(parent).appendChild(c); return c;
  };
  const balls = [58, 46, 30, 22, 16].map((r, i) => ({
    r, x: 620 + i * 30, y: 130, vx: 0, vy: 0,
    el: make('blobs', r), glint: make('shine', r * .14)
  }));
  let target = null;
  const follow = e => {
    const point = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM().inverse());
    target = { x: point.x, y: point.y };
  };
  svg.addEventListener('pointermove', follow);
  svg.addEventListener('pointerdown', e => {
    follow(e);
    balls.forEach(b => { b.vx += (Math.random() - .5) * 40; b.vy += (Math.random() - .5) * 40; });   // tap to splash
  });
  svg.addEventListener('pointerleave', () => target = null);

  function tick(time) {
    let lead = target || { x: 650 + Math.sin(time / 1400) * 170, y: 140 + Math.cos(time / 1000) * 50 };
    balls.forEach((b, i) => {
      const pull = .02 - i * .0025;
      b.vx = (b.vx + (lead.x - b.x) * pull) * .86;
      b.vy = (b.vy + (lead.y - b.y) * pull) * .86;
      b.x += b.vx; b.y += b.vy;
      b.el.setAttribute('cx', b.x); b.el.setAttribute('cy', b.y);
      b.glint.setAttribute('cx', b.x - b.r * .3); b.glint.setAttribute('cy', b.y - b.r * .35);
      lead = { x: b.x + Math.sin(time / 600 + i * 2) * 105, y: b.y + Math.cos(time / 700 + i * 2) * 75 };
    });
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
})();

// ---------- Pour over ice: starts when the section is on screen ----------
(function () {
  const section = document.getElementById('pour');
  document.getElementById('again').addEventListener('click', () => {
    section.classList.remove('pouring');
    void section.offsetWidth;   // restart the animation
    section.classList.add('pouring');
  });
})();

// ---------- Coffee splash that opens the pour screen while you scroll ----------
(function () {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
    document.getElementById('pour').classList.add('pouring'); return;
  }
  const section = document.getElementById('pour');
  const canvas = document.getElementById('splash');
  const g = canvas.getContext('2d');
  const colour = getComputedStyle(section).backgroundColor;
  const drops = Array.from({ length: 70 }, () => ({
    angle: Math.random() * Math.PI * 2, far: 1.05 + Math.random() * .7, size: 4 + Math.random() ** 2 * 28
  }));
  let last = -1;

  function draw() {
    const w = innerWidth, h = innerHeight;
    // 0 = the next screen is just below, 1 = it fills the window
    const p = Math.max(0, Math.min(1, (h - section.getBoundingClientRect().top) / h));
    const key = p + w * 10 + h * 10000;
    if (key !== last) {
      last = key;
      canvas.width = w; canvas.height = h;
      section.style.opacity = p >= .85 ? 1 : 0;
      if (p >= .9) section.classList.add('pouring');
      if (p > 0 && p < 1) {
        const cx = w / 2, cy = h * .7;
        const radius = Math.pow(Math.min(1, p / .85), 1.7) * Math.hypot(w, h) * .8;
        g.fillStyle = colour;
        g.globalAlpha = p > .85 ? (1 - p) / .15 : 1;
        g.beginPath();
        for (let i = 0; i <= 180; i++) {
          const a = i / 180 * Math.PI * 2;
          const r = radius * (1 + .12 * Math.sin(a * 9 + p * 4) + .08 * Math.sin(a * 17) + .3 * Math.max(0, Math.sin(a * 13)) ** 8);
          g.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
        }
        g.strokeStyle = '#b8743a'; g.lineWidth = 14; g.lineJoin = 'round'; g.stroke();   // caramel edge
        g.fill();
        drops.forEach(d => {
          g.beginPath();
          g.arc(cx + Math.cos(d.angle) * radius * d.far * 1.2, cy + Math.sin(d.angle) * radius * d.far * 1.2, d.size * Math.min(1, p * 4), 0, Math.PI * 2);
          g.fill();
        });
      }
    }
    requestAnimationFrame(draw);
  }
  draw();
})();

// ---------- 3D pour: our can, a glass and ice cubes ----------
function setupPour(sourceCan, studio, labels) {
  const section = document.getElementById('pour');
  const canvas = document.getElementById('pourcanvas');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  const scene = new THREE.Scene();
  const env = new THREE.PMREMGenerator(renderer).fromScene(studio, .02).texture;
  const camera = new THREE.PerspectiveCamera(35, 1, .1, 100);
  camera.position.set(0, 3, 11.6); camera.lookAt(0, 1, 0);
  scene.add(new THREE.AmbientLight(0xffffff, .8));
  const sun = new THREE.DirectionalLight(0xffffff, 1.6); sun.position.set(-3, 5, 4); scene.add(sun);

  // the same can, with reflections made for this canvas
  const can = sourceCan.clone(true);
  can.traverse(o => { if (o.isMesh) { o.material = o.material.clone(); o.material.envMap = env; if (o.material.map) o.material.map = labels[0]; } });
  can.scale.setScalar(.6); can.rotation.order = 'ZYX'; scene.add(can);

  const shiny = options => new THREE.MeshPhysicalMaterial({ envMap: env, transparent: true, roughness: .04, clearcoat: 1, depthWrite: false, ...options });
  const add = (geometry, material, y = 0, order = 0) => {
    const mesh = new THREE.Mesh(geometry, material); mesh.position.y = y; mesh.renderOrder = order; scene.add(mesh); return mesh;
  };

  // cloud-shaped glass mug: three soft bulges and a handle
  const BOTTOM = -1.6, TOP = 1.6;
  function mugRadius(y) {
    const lobes = [[0, .37, 1.38], [.37, .7, 1.24], [.7, 1.001, 1.1]];
    const u = Math.min(1, Math.max(0, (y - BOTTOM) / (TOP - BOTTOM)));
    const [from, to, wide] = lobes.find(l => u >= l[0] && u < l[1]) || lobes[2];
    return wide * (.82 + .18 * Math.sqrt(Math.max(0, Math.sin(Math.PI * (u - from) / (to - from)))));
  }
  const profile = (top, inset) => [new THREE.Vector2(.001, BOTTOM + inset),
    ...Array.from({ length: 70 }, (_, i) => { const y = BOTTOM + inset + (top - BOTTOM - inset) * i / 69; return new THREE.Vector2(mugRadius(y) - inset, y); })];
  const glass = shiny({ color: 0xcfe2e8, opacity: .13, envMapIntensity: 2.5, side: THREE.DoubleSide });
  add(new THREE.LatheGeometry(profile(TOP, 0), 80), glass, 0, 4);
  const edge = shiny({ color: 0xc4d6dc, opacity: .6, envMapIntensity: 2 });
  const rim = add(new THREE.TorusGeometry(mugRadius(TOP), .045, 12, 90), edge, TOP, 5);
  rim.rotation.x = Math.PI / 2;
  const handle = add(new THREE.TorusGeometry(.85, .11, 20, 60, Math.PI * 1.15), edge, -.25, 5);
  handle.position.x = 1.15; handle.rotation.z = -Math.PI * .575;

  // wooden table
  const wood = document.createElement('canvas'); wood.width = wood.height = 512;
  const w = wood.getContext('2d');
  w.fillStyle = '#c99a63'; w.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 220; i++) {
    w.strokeStyle = `rgba(110,66,30,${Math.random() * .22})`; w.lineWidth = 1 + Math.random() * 3;
    const y = Math.random() * 512; w.beginPath(); w.moveTo(0, y); w.bezierCurveTo(170, y + 8, 340, y - 8, 512, y); w.stroke();
  }
  const woodMap = new THREE.CanvasTexture(wood); woodMap.colorSpace = THREE.SRGBColorSpace;
  add(new THREE.BoxGeometry(40, .4, 6), new THREE.MeshStandardMaterial({ map: woodMap, roughness: .6 }), BOTTOM - .22);
  const shadow = add(new THREE.CircleGeometry(1.5, 48), new THREE.MeshBasicMaterial({ color: 0x3a2010, transparent: true, opacity: .22, depthWrite: false }), BOTTOM - .01);
  shadow.rotation.x = -Math.PI / 2;

  // ice cubes with rounded, slightly uneven edges
  function iceShape() {
    const g = new THREE.BoxGeometry(.72, .72, .72, 10, 10, 10), v = new THREE.Vector3(), core = new THREE.Vector3();
    for (let i = 0; i < g.attributes.position.count; i++) {
      v.fromBufferAttribute(g.attributes.position, i);
      core.copy(v).clampScalar(-.23, .23);
      const out = v.clone().sub(core).normalize();
      v.copy(core).addScaledVector(out, .13 + Math.sin(v.x * 11 + v.y * 7) * Math.sin(v.z * 9) * .012);
      g.attributes.position.setXYZ(i, v.x, v.y, v.z); g.attributes.normal.setXYZ(i, out.x, out.y, out.z);
    }
    return g;
  }
  const iceMat = shiny({ color: 0xfff8ea, opacity: .55, roughness: .12, envMapIntensity: 1.6 });
  const places = [[-.45, 0, .2], [.45, 0, -.25], [0, 0, .5], [-.2, 0, -.45], [.5, 0, .35]];
  const cubes = places.map(([x, y, z], i) => {
    const cube = add(iceShape(), iceMat, y, 2);
    cube.position.x = x; cube.position.z = z; cube.rotation.set(i * .9, i * 1.7, i * .5); return cube;
  });

  // milk in the mug; the texture shows coffee swirling down into it
  const mix = document.createElement('canvas'); mix.width = mix.height = 256;
  const m = mix.getContext('2d');
  const mixMap = new THREE.CanvasTexture(mix); mixMap.colorSpace = THREE.SRGBColorSpace;
  const body = add(new THREE.BufferGeometry(), new THREE.MeshStandardMaterial({ map: mixMap, roughness: .25, envMap: env, envMapIntensity: .15 }));
  const surfaceMat = new THREE.MeshStandardMaterial({ roughness: .25, envMap: env, envMapIntensity: .2 });
  const foam = add(new THREE.CircleGeometry(1, 72), surfaceMat);
  foam.rotation.x = -Math.PI / 2;
  const milk = new THREE.Color('#f6eee0'), latte = new THREE.Color('#b9854f');

  function swirl(amount, time) {
    m.fillStyle = '#' + milk.clone().lerp(latte, amount * .5).getHexString(); m.fillRect(0, 0, 256, 256);
    if (amount > 0) {
      const fade = m.createLinearGradient(0, 0, 0, 40 + amount * 170);
      fade.addColorStop(0, 'rgba(150,82,30,.95)'); fade.addColorStop(1, 'rgba(150,82,30,0)');
      m.fillStyle = fade; m.fillRect(0, 0, 256, 256);
      m.lineCap = 'round';
      for (let i = 0; i < 16; i++) {   // thin streaks sinking through the milk
        const x = (i * 67) % 256, deep = amount * (80 + (i * 37) % 170);
        m.strokeStyle = 'rgba(130,70,25,.35)'; m.lineWidth = 3 + (i % 4) * 3;
        m.beginPath(); m.moveTo(x, 0);
        m.bezierCurveTo(x + 30 * Math.sin(time + i), deep * .35, x - 30 * Math.cos(time * .7 + i), deep * .7, x + 14 * Math.sin(i), deep);
        m.stroke();
      }
    }
    mixMap.needsUpdate = true;
  }
  const liquid = new THREE.MeshPhysicalMaterial({ color: 0x5a2a10, roughness: .06, clearcoat: 1, envMap: env });
  const stream = add(new THREE.BufferGeometry(), liquid, 0, 2);
  const splashes = Array.from({ length: 16 }, () => add(new THREE.SphereGeometry(.035, 10, 8), liquid));

  const ease = x => x < 0 ? 0 : x > 1 ? 1 : x * x * (3 - 2 * x);
  let start = null;
  document.getElementById('again').addEventListener('click', () => start = null);

  function size() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    renderer.setSize(w, h, false); camera.aspect = w / h;
    camera.fov = w / h < .85 ? 35 * .85 / (w / h) : 35;   // fit narrow screens
    camera.updateProjectionMatrix();
  }
  addEventListener('resize', size); size();

  renderer.setAnimationLoop(now => {
    const box = canvas.getBoundingClientRect();
    if (box.bottom < 0 || box.top > innerHeight) return;
    const on = section.classList.contains('pouring');
    if (on && start === null) start = now;
    const t = on && start !== null ? (now - start) / 1000 : 0;

    // can comes in, tips, pours, then leaves
    const tip = ease((t - .9) / .8) - ease((t - 5.1) / .8);
    can.position.set(2.1 - 1.08 * tip, 3.0 + .13 * tip, 0);
    can.rotation.set(0, -Math.PI / 2, .25 + 1.7 * tip);

    // coffee goes in, the level rises and the milk turns to latte
    const filled = ease((t - 1.7) / 3.3);
    const level = -.15 + 1.2 * filled;
    body.geometry.dispose();
    body.geometry = new THREE.LatheGeometry(profile(level, .07), 80);
    swirl(filled, now / 900);
    foam.position.y = level; foam.scale.setScalar(mugRadius(level) - .07);
    surfaceMat.color.copy(milk).lerp(latte, Math.min(1, filled * 1.5));

    cubes.forEach((cube, i) => {
      const fall = Math.min(1, Math.max(0, (t - i * .14) / .55));
      const rest = level - .12 + (i % 3) * .08;   // ice floats on top
      cube.visible = fall > 0;
      cube.position.y = rest + (1 - fall * fall) * 3.5 + (filled > 0 ? Math.sin(now / 500 + i) * .025 : 0);
    });

    const front = ease((t - 1.5) / .35), back = ease((t - 4.9) / .35);
    stream.visible = front > 0 && back < 1;
    if (stream.visible) {
      // start the stream exactly at the lip of the tipped can
      can.updateMatrixWorld();
      const mouth = can.localToWorld(new THREE.Vector3(0, 1.74, 0));
      mouth.x -= Math.cos(can.rotation.z) * .42; mouth.y -= Math.sin(can.rotation.z) * .42;
      const end = new THREE.Vector3(-.15, level, 0);
      const path = new THREE.QuadraticBezierCurve3(mouth, new THREE.Vector3(end.x, mouth.y - .1, 0), end);
      const part = new THREE.CatmullRomCurve3(Array.from({ length: 20 }, (_, i) => {
        const point = path.getPoint(back + (front - back) * i / 19);
        point.x += Math.sin(now / 90 + i * .8) * .012; return point;
      }));
      stream.geometry.dispose();
      stream.geometry = new THREE.TubeGeometry(part, 40, .09, 12);
    }
    splashes.forEach((drop, i) => {
      const life = (now / 450 + i / 16) % 1, angle = i * 2.4;
      drop.visible = stream.visible && front === 1 && back === 0;
      drop.position.set(-.15 + Math.cos(angle) * life * .55, level + Math.sin(life * Math.PI) * .35, Math.sin(angle) * life * .55);
    });
    renderer.render(scene, camera);
  });
}

// ---------- Real footage: if videos/pour.mp4 exists, it replaces the 3D pour ----------
(function () {
  const section = document.getElementById('pour');
  const clip = document.getElementById('pourvideo');
  const play = () => section.classList.contains('pouring') && clip.play().catch(() => {});
  clip.addEventListener('loadeddata', () => {
    clip.hidden = false;
    document.getElementById('pourcanvas').style.display = 'none';
    play();
  });
  new MutationObserver(play).observe(section, { attributes: true, attributeFilter: ['class'] });
  document.getElementById('again').addEventListener('click', () => { clip.currentTime = 0; play(); });
  clip.src = 'videos/pour.mp4';
})();
