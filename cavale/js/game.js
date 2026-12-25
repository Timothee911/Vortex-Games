// ===== Cavale : boucle de jeu, IA de police, circulation, interface =====
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { buildCar, buildMoto, buildHeli, buildTurret, buildCrown, buildChest, setNight, setFlash, FLASH, Kit, rbox, getMat } from './cars.js';
import { buildCity, N, B, R, SIZE, LANE, CUT } from './city.js';
import * as D from './data.js';
import { Sound } from './audio.js';

const $ = (id) => document.getElementById(id);
const fmt = (n) => Math.round(n).toLocaleString('fr-FR');
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const wrapA = (a) => { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; };
const rnd = Math.random;
const esc = (s) => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

let save = D.loadSave();
// Partie quittée avant la fin : on compte ce qui avait été noté
function crediterPartie() {
  if (!save.encours) return;
  const q = save.encours, n = v => Number.isFinite(v) && v > 0 ? v : 0; delete save.encours;
  save.gold += Math.round(n(q.g)); save.rec.bestSurvive = Math.max(save.rec.bestSurvive, n(q.t)); save.rec.best5 = Math.max(save.rec.best5, n(q.t5)); save.rec.best5Clean = Math.max(save.rec.best5Clean, n(q.b5)); save.runs = (save.runs || 0) + 1;
  save.scores.push({ s: Math.round(n(q.s)), t: Math.round(n(q.t)), d: String(q.d || ''), car: String(q.car || '') }); save.scores.sort((a, b) => b.s - a.s); save.scores = save.scores.slice(0, 8);
  D.writeSave(save);
}
crediterPartie();
const snd = new Sound(); snd.on = save.set.sound; snd.musicOn = save.set.music;
const isTouch = matchMedia('(pointer: coarse)').matches || (navigator.maxTouchPoints > 0 && /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent));
const isPhone = isTouch && Math.min(window.screen.width, window.screen.height) < 820;
if (isPhone) document.body.classList.add('phone');
const gX = (e) => (document.body.classList.contains('rot') ? e.clientY : e.clientX);
const ROT = () => document.body.classList.contains('rot');
const VW = () => (ROT() ? innerHeight : innerWidth), VH = () => (ROT() ? innerWidth : innerHeight);
// téléphone tenu à la verticale : toute la page est tournée, le jeu reste en paysage
function orient() {
  const rot = isPhone && innerHeight > innerWidth, bs = document.body.style;
  document.body.classList.toggle('rot', rot);
  if (rot) { bs.width = innerHeight + 'px'; bs.height = innerWidth + 'px'; } else { bs.width = bs.height = ''; }
  const de = document.documentElement.style; de.setProperty('--vw', (rot ? innerHeight : innerWidth) / 100 + 'px'); de.setProperty('--vh', (rot ? innerWidth : innerHeight) / 100 + 'px');
  const land = rot || innerWidth > innerHeight;
  document.body.classList.toggle('land', land); document.body.classList.toggle('port', !land);
}
orient(); addEventListener('resize', orient);
const buzz = (p) => { try { if (save.set.vibe && navigator.vibrate) navigator.vibrate(p); } catch (e) { /* ignoré */ } };
function applyTouchPrefs() { /* commandes tactiles fixes : flèches + accélération automatique */ }
if (!save.set.quality) save.set.quality = isTouch ? 'low' : 'high';
if (save.set.steer === undefined) save.set.steer = 'swipe';
if (save.set.autoGas === undefined) save.set.autoGas = true;
if (save.set.vibe === undefined) save.set.vibe = true;
applyTouchPrefs();
const QUAL = {
  low: { pr: Math.min(1.5, devicePixelRatio), shadow: 0, traffic: 14, peds: 40, police: 6, far: 200 },
  medium: { pr: Math.min(1.5, devicePixelRatio), shadow: 1024, traffic: 22, peds: 80, police: 8, far: 240 },
  high: { pr: Math.min(2, devicePixelRatio), shadow: 2048, traffic: 30, peds: 120, police: 10, far: 280 },
};
let Q = QUAL[save.set.quality] || QUAL.medium;

// ---------- rendu ----------
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = Q.shadow > 0; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.setPixelRatio(Q.pr);
$('view').appendChild(renderer.domElement);
const pmrem = new THREE.PMREMGenerator(renderer);
const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

const camera = new THREE.PerspectiveCamera(50, 1, 0.5, Q.far + 80);
const scene = new THREE.Scene(); scene.environment = envTex;
const garage = new THREE.Scene(); garage.environment = envTex; garage.background = new THREE.Color('#0d1016');
const gCam = new THREE.PerspectiveCamera(38, 1, 0.1, 200);

function resize() {
  const w = VW(), h = VH();
  renderer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix(); gCam.aspect = w / h; gCam.updateProjectionMatrix();
}
addEventListener('resize', resize); resize();

// ---------- ciel, lumières ----------
const skyU = { top: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, bot: { value: new THREE.Color('#20242c') } };
const sky = new THREE.Mesh(new THREE.SphereGeometry(1300, 32, 16), new THREE.ShaderMaterial({
  uniforms: skyU, side: THREE.BackSide, depthWrite: false, fog: false,
  vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
  fragmentShader: 'uniform vec3 top; uniform vec3 hor; uniform vec3 bot; varying vec3 vP; void main(){ float h = vP.y; vec3 c = h > 0.0 ? mix(hor, top, pow(clamp(h*1.6,0.0,1.0), 0.6)) : mix(hor, bot, clamp(-h*6.0,0.0,1.0)); gl_FragColor = vec4(c, 1.0); }',
}));
scene.add(sky);
const starGeo = new THREE.BufferGeometry(); const sp = [];
for (let i = 0; i < 1500; i++) { const a = rnd() * Math.PI * 2, e = Math.asin(0.05 + rnd() * 0.95); sp.push(Math.cos(a) * Math.cos(e) * 1200, Math.sin(e) * 1200, Math.sin(a) * Math.cos(e) * 1200); }
starGeo.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
const starMat = new THREE.PointsMaterial({ color: '#ffffff', size: 2, sizeAttenuation: false, transparent: true, opacity: 0, fog: false, depthWrite: false });
const stars = new THREE.Points(starGeo, starMat); scene.add(stars);
const hemi = new THREE.HemisphereLight('#bcd4ff', '#3a3226', 0.6); scene.add(hemi);
const sun = new THREE.DirectionalLight('#fff1dc', 2.5);
sun.castShadow = Q.shadow > 0; sun.shadow.mapSize.set(Q.shadow || 512, Q.shadow || 512);
Object.assign(sun.shadow.camera, { left: -70, right: 70, top: 70, bottom: -70, near: 10, far: 400 }); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.6;
scene.add(sun, sun.target);
scene.fog = new THREE.Fog('#a9c8e8', 120, Q.far);
const headSpot = new THREE.SpotLight('#fff2d8', 0, 70, 0.55, 0.5, 1.2); scene.add(headSpot, headSpot.target);
const copLightR = new THREE.PointLight('#ff2030', 0, 30, 1.6), copLightB = new THREE.PointLight('#2060ff', 0, 30, 1.6); scene.add(copLightR, copLightB);

// ---------- particules ----------
class Particles {
  constructor(max, additive) {
    this.max = max; this.i = 0;
    const A = (n) => new Float32Array(max * n);
    Object.assign(this, { pos: A(3), col: A(3), a: A(1), sz: A(1), vel: A(3), life: A(1), ml: A(1), s0: A(1), grow: A(1), a0: A(1), grav: A(1) });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); g.setAttribute('aCol', new THREE.BufferAttribute(this.col, 3));
    g.setAttribute('aA', new THREE.BufferAttribute(this.a, 1)); g.setAttribute('aS', new THREE.BufferAttribute(this.sz, 1));
    this.g = g;
    this.mat = new THREE.ShaderMaterial({
      uniforms: { uScale: { value: 500 } }, transparent: true, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
      vertexShader: 'attribute vec3 aCol; attribute float aA; attribute float aS; varying vec3 vC; varying float vA; uniform float uScale; void main(){ vC=aCol; vA=aA; vec4 mv = modelViewMatrix*vec4(position,1.0); gl_PointSize = aS*uScale/max(0.5,-mv.z); gl_Position = projectionMatrix*mv; }',
      fragmentShader: 'varying vec3 vC; varying float vA; void main(){ float d = length(gl_PointCoord-0.5)*2.0; float a = smoothstep(1.0,0.0,d); gl_FragColor = vec4(vC, a*a*vA); }',
    });
    this.points = new THREE.Points(g, this.mat); this.points.frustumCulled = false; this.points.renderOrder = 5;
  }
  emit(x, y, z, vx, vy, vz, life, size, r, g, b, alpha = 1, grow = 1, grav = 0) {
    const i = this.i = (this.i + 1) % this.max, j = i * 3;
    this.pos[j] = x; this.pos[j + 1] = y; this.pos[j + 2] = z; this.vel[j] = vx; this.vel[j + 1] = vy; this.vel[j + 2] = vz;
    this.col[j] = r; this.col[j + 1] = g; this.col[j + 2] = b; this.life[i] = this.ml[i] = life; this.s0[i] = size; this.grow[i] = grow; this.a0[i] = alpha; this.grav[i] = grav;
  }
  update(dt) {
    for (let i = 0; i < this.max; i++) {
      if (this.life[i] <= 0) { this.a[i] = 0; continue; }
      this.life[i] -= dt; const t = 1 - this.life[i] / this.ml[i], j = i * 3;
      this.vel[j + 1] -= this.grav[i] * dt;
      this.pos[j] += this.vel[j] * dt; this.pos[j + 1] += this.vel[j + 1] * dt; this.pos[j + 2] += this.vel[j + 2] * dt;
      if (this.pos[j + 1] < 0.05) { this.pos[j + 1] = 0.05; this.vel[j + 1] *= -0.4; }
      this.a[i] = this.a0[i] * (1 - t) * Math.min(1, t * 8); this.sz[i] = this.s0[i] * (1 + this.grow[i] * t);
    }
    for (const k of ['position', 'aCol', 'aA', 'aS']) this.g.attributes[k].needsUpdate = true;
  }
}
const smoke = new Particles(700, false), sparks = new Particles(600, true);
scene.add(smoke.points, sparks.points);
// halos lumineux (phares, gyrophares)
const glow = new Particles(600, true); scene.add(glow.points);
let glowN = 0;
function glowAt(v, size, r, g, b, a = 1) { if (glowN >= 600) return; const j = glowN * 3; glow.pos[j] = v.x; glow.pos[j + 1] = v.y; glow.pos[j + 2] = v.z; glow.col[j] = r; glow.col[j + 1] = g; glow.col[j + 2] = b; glow.a[glowN] = a; glow.sz[glowN] = size; glowN++; }
// traces de pneus
const skidMax = 900;
const skidGeo = new THREE.PlaneGeometry(0.28, 0.75); skidGeo.rotateX(-Math.PI / 2);
const skids = new THREE.InstancedMesh(skidGeo, new THREE.MeshBasicMaterial({ color: '#0b0b0b', transparent: true, opacity: 0.55, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), skidMax);
skids.count = 0; skids.frustumCulled = false; scene.add(skids);
let skidI = 0; const _m4 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _v = new THREE.Vector3(), _v2 = new THREE.Vector3(), _one = new THREE.Vector3(1, 1, 1), _up = new THREE.Vector3(0, 1, 0);
function addSkid(x, z, h) { _q.setFromAxisAngle(_up, h); _m4.compose(_v.set(x, 0.03, z), _q, _one); skids.setMatrixAt(skidI, _m4); skidI = (skidI + 1) % skidMax; skids.count = Math.max(skids.count, skidI); skids.instanceMatrix.needsUpdate = true; }

// ---------- pluie ----------
const rainN = 1800, rainPos = new Float32Array(rainN * 6);
const rainGeo = new THREE.BufferGeometry(); rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
const rain = new THREE.LineSegments(rainGeo, new THREE.LineBasicMaterial({ color: '#a8b8cc', transparent: true, opacity: 0.45 }));
rain.frustumCulled = false; rain.visible = false; scene.add(rain);
for (let i = 0; i < rainN; i++) { rainPos[i * 6] = (rnd() - 0.5) * 80; rainPos[i * 6 + 1] = rnd() * 40; rainPos[i * 6 + 2] = (rnd() - 0.5) * 80; }

// ---------- chargement de la ville ----------
let city;
const setLoad = (t, p) => { $('loadTxt').textContent = t; $('loadBar').style.width = p + '%'; };
const tick = () => new Promise(r => requestAnimationFrame(() => setTimeout(r, 0)));

// ---------- modèles ----------
function instance(tpl) {
  const root = tpl.root.clone(true);
  const wheels = []; root.traverse(o => { if (o.userData.wheel) wheels.push({ pivot: o, spin: o.children[0], front: o.userData.wheel.front, r: o.userData.wheel.r }); });
  return { root, body: root.children[0], wheels, lights: tpl.lights };
}
function markWheels(t) { for (const w of t.wheels) w.pivot.userData.wheel = { front: w.front, r: w.r }; return t; }

const COP = {
  patrol: { name: 'Patrouille', spd: 37, acc: 17, turn: 2.5, grip: 8.5, hp: 60, mass: 1.3, r: 1.25, lead: 0.35, gold: 30 },
  moto: { name: 'Moto', spd: 44, acc: 23, turn: 3.2, grip: 9, hp: 25, mass: 0.6, r: 0.85, lead: 0.45, gold: 20 },
  inter: { name: 'Interceptor', spd: 51, acc: 25, turn: 2.8, grip: 9.5, hp: 70, mass: 1.3, r: 1.25, lead: 0.8, gold: 40 },
  swat: { name: 'SWAT', spd: 38, acc: 15, turn: 2.0, grip: 8, hp: 170, mass: 2.8, r: 1.75, lead: 0.25, gold: 60 },
  barrage: { name: 'Barrage', spd: 36, acc: 16, turn: 2.4, grip: 8.5, hp: 60, mass: 1.3, r: 1.25, lead: 0.3, gold: 25 },
  boss: { name: 'Mastodonte', spd: 40, acc: 14, turn: 1.8, grip: 8, hp: 650, mass: 7, r: 2.9, lead: 0.3, gold: 500 },
};
const TPL = {};
function buildTemplates() {
  TPL.patrol = markWheels(buildCar({ kind: 'sedan', rim: 0, rimColor: '#9aa0a8', lights: 'slim' }, { police: 'patrol' }));
  TPL.barrage = TPL.patrol;
  TPL.inter = markWheels(buildCar({ kind: 'coupe', rim: 2, rimColor: '#1a1a1a', lights: 'slim', spoiler: 1, exhaust: 2 }, { police: 'interceptor', paint: '#0c0f16' }));
  TPL.swat = markWheels(buildCar({ kind: 'truck', color: '#1b2433', rim: 3, rimColor: '#2b2f36', lights: 'square', roofRack: 1 }, { police: 'swat', paint: '#1b2433' }));
  TPL.boss = markWheels(buildCar({ kind: 'truck', L: 7.6, W: 3.0, wr: 0.72, ww: 0.55, clr: 0.62, belt: 1.25, nose: 1.15, tail: 1.25, hood: 1.7, deck: 0.1, cab: 0.8, rakeF: 0.2, color: '#232a33', rim: 3, rimColor: '#ffcc33', lights: 'square', bullbar: 1 }, { police: 'boss', paint: '#232a33' }));
  const turret = buildTurret(); turret.position.set(0, 3.3, -1.2); turret.name = 'turret'; TPL.boss.body.add(turret);
  // éperons du boss
  const sk = new Kit(); for (let i = 0; i < 5; i++) sk.add(new THREE.ConeGeometry(0.16, 0.9, 8), 'spike', -1.1 + i * 0.55, 0.9, 4.25, Math.PI / 2, 0, 0); TPL.boss.body.add(sk.build());
  TPL.moto = markWheels(buildMoto());
  const looks = [
    { kind: 'sedan', color: '#c9ccd1', rim: 0, lights: 'slim' }, { kind: 'sedan', color: '#7a1e24', rim: 1, lights: 'square' },
    { kind: 'hatch', color: '#2f6fbf', rim: 1, lights: 'round' }, { kind: 'hatch', color: '#e6e1d4', rim: 0, lights: 'round' },
    { kind: 'van', color: '#f2f2f2', rim: 0, lights: 'square' }, { kind: 'suv', color: '#27303a', rim: 3, lights: 'square' },
    { kind: 'pickup', color: '#9c5a2b', rim: 3, lights: 'square' }, { kind: 'sedan', color: '#ffc21a', rim: 0, lights: 'slim', taxi: 1, sideStripe: '#191919' },
    { kind: 'truck', color: '#e2e5ea', cargo: '#e9edf2', hood: 1.05, deck: 3.7, rim: 3, lights: 'square' }, { kind: 'coupe', color: '#1d7a5a', rim: 2, lights: 'slim' },
    { kind: 'truck', color: '#d0453b', cargo: '#f2c14e', hood: 1.05, deck: 3.7, rim: 3, lights: 'square' }, { kind: 'hatch', color: '#8a4fff', rim: 2, lights: 'slim' },
  ];
  TPL.traffic = looks.map(l => buildCar(l, { low: true }));
  TPL.heli = buildHeli();
}

// ---------- état ----------
let state = 'loading'; // menu, play, pause, ending, over
let screen = 'menu';
const keys = {};
const P = { x: 0, z: 0, y: 0, vy: 0, h: 0, vx: 0, vz: 0, r: 1.15, mass: 1.5, st: null, spdMul: 1, gripMul: 1, hp: 100, maxHp: 100, nitro: 3, nitroMax: 3, model: null, crown: null, shieldMesh: null };
let cops = [], traffic = [], heli = null, spikes = [], shots = [];
let run = null;
let tod = 0.5, rainOn = false, timeScale = 1, slowT = 0, shake = 0, gameTime = 0;
let camH = 0;
const camPos = new THREE.Vector3(), camLook = new THREE.Vector3();

function crownMult() { return save.crown ? D.CROWN[save.crown - 1].mult : 1; }
function selCar() { return D.CARS.find(c => c.id === save.sel) || D.CARS[0]; }

// ---------- ombre ronde sous les véhicules ----------
const blobMat = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, opacity: 0.55, color: '#000',
  alphaMap: (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); const g = x.createRadialGradient(32, 32, 4, 32, 32, 32); g.addColorStop(0, '#fff'); g.addColorStop(0.6, '#999'); g.addColorStop(1, '#000'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })() });
const blobGeo = new THREE.PlaneGeometry(1, 1); blobGeo.rotateX(-Math.PI / 2);
function addBlob(root) {
  const bb = new THREE.Box3().setFromObject(root); const m = new THREE.Mesh(blobGeo, blobMat);
  m.scale.set((bb.max.x - bb.min.x) * 1.25 + 0.4, 1, (bb.max.z - bb.min.z) * 1.15 + 0.4); m.position.y = 0.05; m.renderOrder = -1; m.name = 'blob'; root.add(m); return m;
}

// ---------- voiture du joueur ----------
function buildPlayer() {
  if (P.model) scene.remove(P.model.root);
  const car = selCar();
  P.model = buildCar(car.look, { paint: car.look.color });
  P.model.root.traverse(o => { if (o.isMesh) o.castShadow = true; });
  P.blob = addBlob(P.model.root);
  scene.add(P.model.root);
  if (save.crown) { P.crown = buildCrown(save.crown - 1); P.crown.scale.setScalar(0.85); P.model.root.add(P.crown); P.crownY = new THREE.Box3().setFromObject(P.model.body).max.y + 0.45; P.crown.position.y = P.crownY; }
  else P.crown = null;
  P.shieldMesh = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: { value: 0 } },
    vertexShader: 'varying vec3 vN; varying vec3 vV; void main(){ vN = normalize(normalMatrix*normal); vec4 mv = modelViewMatrix*vec4(position,1.0); vV = normalize(-mv.xyz); gl_Position = projectionMatrix*mv; }',
    fragmentShader: 'uniform float t; varying vec3 vN; varying vec3 vV; void main(){ float f = pow(1.0-abs(dot(vN,vV)), 2.5); gl_FragColor = vec4(0.3,0.9,1.0, f*0.9 + 0.04*sin(t*8.0)); }',
  }));
  P.shieldMesh.scale.set(car.look.W ? car.look.W * 0.85 : 1.6, 1.3, (car.look.L || 4.4) * 0.62); P.shieldMesh.position.y = 0.8; P.shieldMesh.visible = false;
  P.model.root.add(P.shieldMesh);
  P.ramMesh = P.shieldMesh.clone(); P.ramMesh.material = P.shieldMesh.material.clone(); P.ramMesh.material.fragmentShader = P.ramMesh.material.fragmentShader.replace('vec4(0.3,0.9,1.0,', 'vec4(1.0,0.35,0.1,');
  P.ramMesh.scale.multiplyScalar(1.08); P.model.root.add(P.ramMesh);
}

// ---------- utilitaires route ----------
const roadX = (x) => Math.round(x / B) * B;
const onV = (o) => Math.abs(o.x - roadX(o.x)) < R / 2; // sur une route nord-sud
const onH = (o) => Math.abs(o.z - roadX(o.z)) < R / 2;
function spawnPoint(minD, maxD, from = P) {
  for (let k = 0; k < 40; k++) {
    const a = rnd() * Math.PI * 2, d = minD + rnd() * (maxD - minD);
    let x = from.x + Math.cos(a) * d, z = from.z + Math.sin(a) * d;
    if (rnd() < 0.5) x = roadX(x) + (rnd() < 0.5 ? -1 : 1) * LANE[0]; else z = roadX(z) + (rnd() < 0.5 ? -1 : 1) * LANE[0];
    x = clamp(x, 2, SIZE - 2); z = clamp(z, 2, SIZE - 2);
    if (!city.onRoad(x, z)) continue;
    const dd = Math.hypot(x - from.x, z - from.z); if (dd < minD * 0.7) continue;
    return { x, z };
  }
  return { x: roadX(from.x + 100), z: roadX(from.z) };
}

// ---------- physique de conduite (partagée) ----------
function drive(o, thr, steer, hb, nitro, dt) {
  const st = o.st, fx = Math.sin(o.h), fz = Math.cos(o.h), rx = -fz, rz = fx;
  let vF = o.vx * fx + o.vz * fz, vR = o.vx * rx + o.vz * rz;
  const air = !!o.airborne;
  let maxS = st.spd * o.spdMul, acc = st.acc;
  if (nitro) { maxS *= 1.35; acc *= 1.9; }
  if (!air) {
    if (thr > 0) { if (vF < maxS) vF += acc * thr * dt * (1 - Math.max(0, vF) / maxS * 0.55); else vF -= (vF - maxS) * 1.5 * dt; }
    else if (thr < 0) { if (vF > 0.5) vF -= 32 * dt * -thr; else if (vF > -maxS * 0.35) vF -= acc * 0.6 * dt * -thr; }
    else vF -= Math.sign(vF) * Math.min(Math.abs(vF), 4 * dt);
    vF -= vF * 0.06 * dt;
    if (hb) vF -= Math.sign(vF) * Math.min(Math.abs(vF), 5 * dt);
    vR *= Math.exp(-(hb ? 0.9 : st.grip * o.gripMul) * dt);
  }
  o.vx = vF * fx + vR * rx; o.vz = vF * fz + vR * rz;
  if (!air) {
    const sp = Math.abs(vF);
    const turn = st.turn * Math.max(o.minTurn || 0, Math.min(1, sp / 6)) * (1 - 0.38 * Math.min(1, sp / st.spd)) * (hb ? 1.55 : 1);
    const d = -steer * turn * dt * (vF < -0.5 ? -1 : 1);
    o.h += d;
    const k = hb ? 0.15 : 0.82, a = d * k, c = Math.cos(a), s = Math.sin(a);
    const nvx = o.vx * c + o.vz * s, nvz = -o.vx * s + o.vz * c; o.vx = nvx; o.vz = nvz;
  }
  o.x += o.vx * dt; o.z += o.vz * dt;
  return { vF, vR };
}

// tremplins (joueur uniquement)
function rampCheck(o, dt) {
  let ground = 0;
  for (const r of city.ramps) {
    const dx = o.x - r.x, dz = o.z - r.z; if (dx * dx + dz * dz > 50) continue;
    const along = dx * r.fx + dz * r.fz, across = dx * r.fz - dz * r.fx;
    if (Math.abs(across) > r.hw + 0.4 || along < -r.len / 2 || along > r.len / 2) continue;
    const vAlong = o.vx * r.fx + o.vz * r.fz;
    if (vAlong > 1 && o.y < (along + r.len / 2) / r.len * r.top + 0.6) {
      ground = Math.max(ground, (along + r.len / 2) / r.len * r.top);
      if (along > r.len / 2 - 0.8 && !o.launched) { o.vy = Math.max(o.vy, vAlong * 0.34); o.launched = true; o.y = ground + 0.1; return -1; }
    } else if (vAlong <= 1 && o.y < 0.3 && along > r.len / 2 - 1.2) {
      // percute le côté haut du tremplin
      o.x += r.fx * 0.3; o.z += r.fz * 0.3; o.vx *= -0.3; o.vz *= -0.3;
    }
  }
  return ground;
}

// ---------- circulation ----------
function makeTraffic() {
  for (const t of traffic) scene.remove(t.m.root);
  traffic = [];
  for (let i = 0; i < Q.traffic; i++) {
    const tpl = TPL.traffic[i % TPL.traffic.length];
    const m = { root: tpl.root.clone(true) }; m.body = m.root.children[0];
    const look = tpl.P;
    const t = { m, r: Math.max(1.0, look.W * 0.58), len: look.L, mass: look.kind === 'truck' ? 3 : 1.6, x: 0, z: 0, y: 0, vx: 0, vz: 0, h: 0, vh: 0, speed: 10, knocked: 0, nm: 0, isTraffic: true };
    if (!m.root.getObjectByName('blob')) addBlob(m.root);
    scene.add(m.root); placeTraffic(t, true); traffic.push(t);
  }
}
function placeTraffic(t, anywhere) {
  const p = anywhere ? { x: rnd() * SIZE, z: rnd() * SIZE } : spawnPoint(110, 200);
  t.axis = rnd() < 0.5 ? 'x' : 'z'; t.dir = rnd() < 0.5 ? 1 : -1;
  t.line = Math.round((t.axis === 'x' ? p.z : p.x) / B) * B;
  t.along = clamp(t.axis === 'x' ? p.x : p.z, 6, SIZE - 6);
  t.lat = t.latT = laneOff(t); t.cruise = 9 + rnd() * 6; t.speed = t.cruise; t.knocked = 0;
  t.m.root.rotation.set(0, 0, 0); t.m.body.rotation.set(0, 0, 0);
  t.lastNode = null;
  syncTraffic(t, true);
}
function laneOff(t) { return t.axis === 'x' ? t.dir * LANE[0] : -t.dir * LANE[0]; }
function syncTraffic(t, snap) {
  if (t.axis === 'x') { t.x = t.along; t.z = t.line + t.lat; } else { t.z = t.along; t.x = t.line + t.lat; }
  const hT = t.axis === 'x' ? (t.dir > 0 ? Math.PI / 2 : -Math.PI / 2) : (t.dir > 0 ? 0 : Math.PI);
  t.h = snap ? hT : t.h + wrapA(hT - t.h) * Math.min(1, 6 * (t.dt || 0.016));
  t.vx = Math.sin(hT) * t.speed; t.vz = Math.cos(hT) * t.speed;
}
function updateTraffic(dt) {
  for (const t of traffic) {
    t.dt = dt; t.nm = Math.max(0, t.nm - dt);
    if (t.knocked > 0) {
      t.knocked -= dt; t.x += t.vx * dt; t.z += t.vz * dt; t.vx *= Math.exp(-1.6 * dt); t.vz *= Math.exp(-1.6 * dt); t.h += t.vh * dt; t.vh *= Math.exp(-2 * dt);
      city.collide(t, t.r);
      if (t.knocked <= 0) placeTraffic(t, false);
    } else {
      // feux, voiture devant, joueur devant
      const next = t.dir > 0 ? Math.ceil((t.along + 0.01) / B) * B : Math.floor((t.along - 0.01) / B) * B;
      const toNode = Math.abs(next - t.along);
      let target = t.cruise;
      const ni = t.axis === 'x' ? next / B : t.line / B, nj = t.axis === 'x' ? t.line / B : next / B;
      if (city.hasLights(ni, nj) && !city.green(t.axis) && toNode > R / 2 + 0.5 && toNode < R / 2 + 9) target = 0;
      for (const o of traffic) { if (o === t || o.knocked > 0 || o.axis !== t.axis || o.dir !== t.dir || o.line !== t.line) continue; const d = (o.along - t.along) * t.dir; if (d > 0 && d < 9 + t.len) target = Math.min(target, Math.max(0, (d - t.len - 1.5)) * 1.2); }
      if (state === 'play') { const d = ((t.axis === 'x' ? P.x - t.x : P.z - t.z) * t.dir); const lat = t.axis === 'x' ? Math.abs(P.z - t.z) : Math.abs(P.x - t.x); if (d > 0 && d < 10 && lat < 2.5) target = Math.min(target, 2); }
      t.speed += clamp(target - t.speed, -14 * dt, 5 * dt);
      const prev = t.along; t.along += t.dir * t.speed * dt;
      // intersection : tout droit ou tourner
      if ((prev - next) * (t.along - next) <= 0 && t.lastNode !== next + t.line * 1e4) {
        t.lastNode = next + t.line * 1e4;
        const ii = Math.round(next / B), max = N;
        const canStraight = ii + t.dir >= 0 && ii + t.dir <= max;
        const r = rnd();
        if (!canStraight || r < 0.35) {
          const oldLine = t.line, oldLat = t.lat;
          const newAxis = t.axis === 'x' ? 'z' : 'x';
          const lineIdx = Math.round(oldLine / B);
          let ndir = rnd() < 0.5 ? 1 : -1; if (lineIdx + ndir < 0 || lineIdx + ndir > max) ndir = -ndir;
          t.axis = newAxis; t.dir = ndir; t.line = next; t.along = oldLine + oldLat; t.lat = 0; t.latT = laneOff(t);
        }
      }
      t.lat += (t.latT - t.lat) * Math.min(1, 3 * dt);
      syncTraffic(t, false);
      if (Math.hypot(t.x - P.x, t.z - P.z) > 260) placeTraffic(t, false);
    }
    t.m.root.position.set(t.x, 0, t.z); t.m.root.rotation.y = t.h;
  }
}

// ---------- piétons ----------
let peds = null;
function makePeds() {
  const n = Q.peds;
  const bodyM = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.28, 0.9, 4, 8), new THREE.MeshStandardMaterial({ color: '#fff', roughness: 0.8 }), n);
  const headM = new THREE.InstancedMesh(new THREE.SphereGeometry(0.2, 10, 8), getMat('skin'), n);
  bodyM.castShadow = true; scene.add(bodyM, headM);
  const list = [];
  const cols = ['#d94848', '#3f7fd9', '#46a35a', '#e0b84a', '#8a5ad9', '#e07a3a', '#2a2a2a', '#f0f0f0', '#38b0b0'];
  for (let i = 0; i < n; i++) { list.push({ i, t: 0, lot: null, sp: 1 + rnd() * 0.8, dir: rnd() < 0.5 ? 1 : -1 }); bodyM.setColorAt(i, new THREE.Color(cols[i % cols.length])); }
  peds = { bodyM, headM, list };
  for (const p of list) placePed(p, true);
}
function placePed(p, any) {
  const c = any ? { x: P.x + (rnd() - 0.5) * 240, z: P.z + (rnd() - 0.5) * 240 } : spawnPoint(60, 130);
  p.i0 = clamp(Math.floor(c.x / B), 0, N - 1); p.j0 = clamp(Math.floor(c.z / B), 0, N - 1); p.t = rnd();
}
function updatePeds(dt) {
  const LS = B - R, inset = 1.4, side = LS - inset * 2, per = side * 4;
  for (const p of peds.list) {
    p.t = (p.t + p.dir * p.sp * dt / per + 1) % 1;
    const x0 = p.i0 * B + R / 2 + inset, z0 = p.j0 * B + R / 2 + inset; const s = p.t * 4, k = Math.floor(s), f = s - k;
    const pos = [[x0 + f * side, z0], [x0 + side, z0 + f * side], [x0 + side - f * side, z0 + side], [x0, z0 + side - f * side]][k];
    let x = pos[0], z = pos[1];
    const dxp = x + (p.ox || 0) - P.x, dzp = z + (p.oz || 0) - P.z, dp = Math.hypot(dxp, dzp);
    if (dp < 5.5 && state === 'play') { const k = dt * 16 / Math.max(dp, 0.5); p.ox = clamp((p.ox || 0) + dxp * k, -4, 4); p.oz = clamp((p.oz || 0) + dzp * k, -4, 4); p.hop = 0.35; }
    else { p.ox = (p.ox || 0) * Math.exp(-dt * 0.8); p.oz = (p.oz || 0) * Math.exp(-dt * 0.8); }
    p.hop = Math.max(0, (p.hop || 0) - dt); x += p.ox || 0; z += p.oz || 0;
    if (Math.abs(x - P.x) > 150 || Math.abs(z - P.z) > 150) { placePed(p, false); continue; }
    const bob = Math.abs(Math.sin(gameTime * 8 * p.sp + p.i)) * 0.06 + (p.hop > 0 ? Math.sin(p.hop / 0.35 * Math.PI) * 0.6 : 0);
    _m4.makeTranslation(x, 0.22 + 0.75 + bob, z); peds.bodyM.setMatrixAt(p.i, _m4);
    _m4.makeTranslation(x, 0.22 + 1.6 + bob, z); peds.headM.setMatrixAt(p.i, _m4);
  }
  peds.bodyM.instanceMatrix.needsUpdate = peds.headM.instanceMatrix.needsUpdate = true;
}

// ---------- pièces et bonus ----------
const coinK = new Kit(); coinK.add(new THREE.CylinderGeometry(0.55, 0.55, 0.12, 24), 'gold', 0, 0, 0, Math.PI / 2, 0, 0); coinK.add(new THREE.TorusGeometry(0.5, 0.06, 6, 24), 'gold', 0, 0, 0);
coinK.add(rbox(0.32, 0.32, 0.18, 0.05), 'gold', 0, 0, 0, 0, 0, Math.PI / 4);
const COINS = 90;
const coinMesh = new THREE.InstancedMesh(coinK.build(false).children[0].geometry, getMat('gold'), COINS); coinMesh.count = 0; coinMesh.frustumCulled = false; scene.add(coinMesh);
let coins = [];
const BONUS = [
  { k: 'nitro', name: 'Nitro', c: '#2f8bff' }, { k: 'shield', name: 'Bouclier', c: '#21d4e8' }, { k: 'magnet', name: 'Aimant', c: '#b05cff' },
  { k: 'emp', name: 'IEM', c: '#ffcc22' }, { k: 'jammer', name: 'Brouilleur', c: '#3fe07a' }, { k: 'repair', name: 'Réparation', c: '#ff4a5a' },
];
function iconCanvas() {}
function iconTex(k, col) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
  x.fillStyle = col; x.beginPath(); x.roundRect(4, 4, 120, 120, 26); x.fill();
  x.fillStyle = '#fff'; x.strokeStyle = '#fff'; x.lineWidth = 12; x.lineCap = x.lineJoin = 'round';
  x.beginPath();
  if (k === 'nitro') { x.moveTo(72, 18); x.lineTo(36, 70); x.lineTo(62, 70); x.lineTo(54, 110); x.lineTo(92, 56); x.lineTo(66, 56); x.closePath(); x.fill(); }
  if (k === 'shield') { x.moveTo(64, 18); x.lineTo(102, 32); x.quadraticCurveTo(100, 88, 64, 110); x.quadraticCurveTo(28, 88, 26, 32); x.closePath(); x.fill(); }
  if (k === 'magnet') { x.arc(64, 60, 28, Math.PI, 0, false); x.moveTo(36, 60); x.lineTo(36, 100); x.moveTo(92, 60); x.lineTo(92, 100); x.lineWidth = 18; x.stroke(); }
  if (k === 'emp') { for (const r of [14, 30, 46]) { x.beginPath(); x.arc(64, 64, r, 0, Math.PI * 2); x.lineWidth = 8; x.stroke(); } }
  if (k === 'jammer') { x.arc(64, 64, 40, 0, Math.PI * 2); x.moveTo(64, 64); x.lineTo(92, 36); x.moveTo(30, 98); x.lineTo(98, 30); x.lineWidth = 10; x.stroke(); }
  if (k === 'repair') { x.fillRect(52, 24, 24, 80); x.fillRect(24, 52, 80, 24); }
  if (k === 'wave') { x.arc(64, 64, 12, 0, Math.PI * 2); x.fill(); x.lineWidth = 9; for (const r of [28, 44]) { x.beginPath(); x.arc(64, 64, r, -0.8, 0.8); x.stroke(); x.beginPath(); x.arc(64, 64, r, Math.PI - 0.8, Math.PI + 0.8); x.stroke(); } }
  if (k === 'ram') { for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, rr = i % 2 ? 22 : 50; x.lineTo(64 + Math.cos(a) * rr, 64 + Math.sin(a) * rr); } x.closePath(); x.fill(); x.fillStyle = '#ffd23f'; x.beginPath(); x.arc(64, 64, 15, 0, Math.PI * 2); x.fill(); }
  if (k === 'spring') { x.lineWidth = 9; x.moveTo(28, 26); x.lineTo(100, 26); x.moveTo(28, 104); x.lineTo(100, 104); x.stroke(); x.beginPath(); x.moveTo(64, 104); for (let i = 0; i < 6; i++) x.lineTo(i % 2 ? 36 : 92, 92 - i * 12); x.lineTo(64, 26); x.lineWidth = 8; x.stroke(); }
  iconCanvas.last = c;
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
for (const b of BONUS) { const t = iconTex(b.k, b.c); b.mat = new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: '#ffffff', emissiveIntensity: 0.55, roughness: 0.3, metalness: 0.2 }); }
let bonuses = [];
// ---------- boosts à ramasser (4 sortes, 1 de chaque au maximum) ----------
const BOOSTS = { wave: { name: 'Onde de choc', c: '#3fb6ff' }, magnet: { name: 'Aimant', c: '#b05cff' }, ram: { name: 'Bélier', c: '#ff5a3d' }, spring: { name: 'Ressort', c: '#4fd06a' } };
const BK = Object.keys(BOOSTS);
for (const k of BK) {
  const b = BOOSTS[k], t = iconTex(k, b.c);
  b.mat = new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: '#ffffff', emissiveIntensity: 0.6, roughness: 0.3, metalness: 0.2 });
  b.ring = new THREE.MeshBasicMaterial({ color: b.c, transparent: true, opacity: 0.75, blending: THREE.AdditiveBlending, depthWrite: false });
  const img = document.querySelector(`.slot[data-b=${k}] img`); if (img) img.src = iconCanvas.last.toDataURL();
}
const padBox = rbox(1.3, 1.3, 1.3, 0.2), padRing = new THREE.RingGeometry(1.7, 2.3, 32).rotateX(-Math.PI / 2), padDisc = new THREE.CircleGeometry(1.7, 32).rotateX(-Math.PI / 2);
let pads = [];
function makePads() {
  for (const pd of pads) if (pd.m) scene.remove(pd.m);
  pads = [];
  for (let k = 0; k < 110; k++) {
    const alongX = rnd() < 0.5, i = rnd() * N | 0, j = 1 + (rnd() * (N - 1) | 0);
    const x = alongX ? i * B + B / 2 : j * B, z = alongX ? j * B : i * B + B / 2;
    if (pads.some(o => Math.abs(o.x - x) < 1 && Math.abs(o.z - z) < 1)) continue;
    pads.push({ x, z, k: BK[rnd() * 4 | 0], on: true, t: 0, m: null });
  }
}
function padMesh(pd) {
  const b = BOOSTS[pd.k], g = new THREE.Group();
  const ring = new THREE.Mesh(padRing, b.ring); ring.position.y = 0.06; const disc = new THREE.Mesh(padDisc, b.ring); disc.position.y = 0.05; disc.scale.setScalar(0.9);
  const box = new THREE.Mesh(padBox, b.mat); box.position.y = 1.5; box.castShadow = true; box.name = 'icon';
  g.add(ring, disc, box); g.position.set(pd.x, 0, pd.z); scene.add(g); return g;
}
function updatePads(dt) {
  const r = run;
  for (const pd of pads) {
    if (!pd.on) { pd.t -= dt; if (pd.t <= 0) { pd.on = true; pd.k = BK[rnd() * 4 | 0]; } }
    const dx = pd.x - P.x, dz = pd.z - P.z, d2 = dx * dx + dz * dz, near = d2 < 140 * 140;
    if (pd.on && near && !pd.m) pd.m = padMesh(pd);
    if ((!pd.on || !near) && pd.m) { scene.remove(pd.m); pd.m = null; }
    if (pd.m) { const ic = pd.m.children[2]; ic.rotation.y += dt * 2; ic.position.y = 1.5 + Math.sin(gameTime * 3 + pd.x) * 0.25; const s = 1 + Math.sin(gameTime * 4 + pd.z) * 0.08; pd.m.children[0].scale.set(s, 1, s); }
    if (pd.on && d2 < 10 && P.y < 3.5 && !r.slots[pd.k]) {
      r.slots[pd.k] = 1; pd.on = false; pd.t = 30; r.boostsTaken = (r.boostsTaken || 0) + 1;
      const b = BOOSTS[pd.k]; snd.bonus(); buzz(20); pop('+ ' + b.name.toUpperCase(), 'bonus');
      const c = new THREE.Color(b.c); for (let i = 0; i < 24; i++) sparks.emit(pd.x, 1.4, pd.z, (rnd() - 0.5) * 10, rnd() * 6, (rnd() - 0.5) * 10, 0.5, 0.5, c.r, c.g, c.b, 1, 0, 8);
      const el = document.querySelector(`.slot[data-b=${pd.k}]`); if (el) { el.classList.remove('got'); void el.offsetWidth; el.classList.add('got'); setTimeout(() => el.classList.remove('got'), 460); }
    }
  }
}
// onde de choc : anneau qui grandit
const waveMesh = new THREE.Mesh(new THREE.RingGeometry(0.85, 1, 64).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#8fdcff', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
waveMesh.visible = false; scene.add(waveMesh); let waveT = -1;
function shockwave() {
  const RW = 32; snd.emp(); shake = Math.max(shake, 0.7); buzz([40, 30, 60]);
  for (const o of [...cops, ...traffic]) {
    const dx = o.x - P.x, dz = o.z - P.z, d = Math.hypot(dx, dz); if (d > RW || d < 0.01) continue;
    const f = 1 - d / RW, nx = dx / d, nz = dz / d, imp = 20 + 34 * f;
    o.vx += nx * imp; o.vz += nz * imp;
    if (o.isCop && !o.wreck) { o.stun = Math.max(o.stun, 3); o.parked = false; damageCop(o, 25 + 60 * f); }
    if (o.isTraffic) { o.knocked = 0; knock(o, imp); o.vh = (rnd() - 0.5) * 6; }
  }
  for (const sp of spikes) if (Math.hypot(sp.x - P.x, sp.z - P.z) < RW) sp.t = 0;
  if (heli && Math.hypot(heli.x - P.x, heli.z - P.z) < 70) heli.stun = 6;
  city.props.blast(P.x, P.z, 22);
  waveT = 0; waveMesh.visible = true;
  for (let i = 0; i < 90; i++) { const a = rnd() * Math.PI * 2; sparks.emit(P.x, 0.8, P.z, Math.cos(a) * 45, rnd() * 3, Math.sin(a) * 45, 0.6, 1.1, 0.55, 0.85, 1, 1, 0, 0); }
}
function useBoost(k) {
  const r = run; if (state !== 'play' || !r || !r.slots[k]) return;
  r.slots[k] = 0; const b = BOOSTS[k]; snd.bonus(); buzz(30); pop(b.name.toUpperCase() + ' !', 'bonus');
  if (k === 'wave') shockwave();
  if (k === 'magnet') r.magnet = 12;
  if (k === 'ram') { r.ram = 10; snd.nitro(); }
  if (k === 'spring') { P.vy = Math.max(P.vy, 15.5); P.y = Math.max(P.y, 0.15); P.launched = true; snd.tone(220, 0.35, 'square', 0.12, 700); snd.burst(0.25, 0.25, 500); for (let i = 0; i < 20; i++) smoke.emit(P.x + (rnd() - 0.5) * 2, 0.3, P.z + (rnd() - 0.5) * 2, (rnd() - 0.5) * 5, 1, (rnd() - 0.5) * 5, 0.9, 1.6, 0.8, 0.8, 0.8, 0.5, 2); }
  updateSlots();
}
function updateSlots() {
  const r = run; if (!r) return;
  document.querySelectorAll('.slot').forEach(el => {
    const k = el.dataset.b, act = (k === 'magnet' && r.magnet > 0) || (k === 'ram' && r.ram > 0);
    el.classList.toggle('full', !!r.slots[k] && !act); el.classList.toggle('act', act);
    el.querySelector('.tm').style.transform = `scaleX(${k === 'magnet' ? r.magnet / 12 : k === 'ram' ? r.ram / 10 : 0})`;
  });
}
document.querySelectorAll('.slot').forEach(el => {
  el.addEventListener('pointerdown', e => { e.preventDefault(); snd.init(); el.classList.add('press'); useBoost(el.dataset.b); });
  const up = () => el.classList.remove('press'); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); el.addEventListener('pointerleave', up);
  el.addEventListener('contextmenu', e => e.preventDefault());
});
const bonusGeo = rbox(1.5, 1.5, 1.5, 0.22);

function spawnCoins() {
  const p = spawnPoint(40, 130); const alongX = onH(p) && !onV(p) ? true : !onV(p) ? rnd() < 0.5 : false;
  const lane = (rnd() < 0.5 ? -1 : 1) * LANE[rnd() < 0.5 ? 0 : 1];
  const dirS = rnd() < 0.5 ? 1 : -1;
  for (let k = 0; k < 7; k++) {
    if (coins.length >= COINS) return;
    const x = alongX ? p.x + k * 3.5 * dirS : roadX(p.x) + lane, z = alongX ? roadX(p.z) + lane : p.z + k * 3.5 * dirS;
    if (!city.onRoad(x, z) || x < 1 || z < 1 || x > SIZE - 1 || z > SIZE - 1) continue;
    coins.push({ x, z, y: 1.2, ph: k * 0.4 });
  }
}
function spawnBonus() {
  const p = spawnPoint(50, 140), b = BONUS[rnd() * BONUS.length | 0];
  const x = Math.abs(p.x - roadX(p.x)) < R / 2 ? roadX(p.x) : p.x, z = Math.abs(p.z - roadX(p.z)) < R / 2 ? roadX(p.z) : p.z;
  const m = new THREE.Mesh(bonusGeo, b.mat); m.castShadow = true; m.position.set(x, 1.6, z); scene.add(m);
  bonuses.push({ b, m, x, z, t: 40 });
}

// ---------- police ----------
function spawnCop(type, at) {
  const def = COP[type];
  const md = type === 'moto' ? instance(TPL.moto) : instance(TPL[type]);
  scene.add(md.root);
  const p = at || spawnPoint(type === 'boss' ? 120 : 100, 170);
  const lvl = run ? run.level : 1, boost = 1 + (lvl - 1) * 0.05;
  const o = { type, def, m: md, x: p.x, z: p.z, y: 0, vy: 0, h: Math.atan2(P.x - p.x, P.z - p.z), vx: 0, vz: 0, hp: def.hp, r: def.r, mass: def.mass,
    st: { spd: def.spd * boost, acc: def.acc * boost, turn: def.turn, grip: def.grip }, spdMul: 1, gripMul: 1, node: null, stuck: 0, rev: 0, stun: 0, wreck: 0, nm: 0, parked: !!(at && at.parked), isCop: true };
  if (at && at.h !== undefined) o.h = at.h;
  o.turret = md.root.getObjectByName('turret');
  if (!md.root.getObjectByName('blob')) addBlob(md.root);
  cops.push(o);
  return o;
}
function removeCop(o) { scene.remove(o.m.root); cops.splice(cops.indexOf(o), 1); }
function desiredCops(l) {
  const t = [{ patrol: 2 }, { patrol: 3, moto: 1 }, { patrol: 3, moto: 2, inter: 1 }, { patrol: 3, moto: 2, inter: 2, swat: 1 }, { patrol: 3, moto: 2, inter: 3, swat: 2 }][l - 1];
  return t;
}
function managePolice(dt) {
  const want = desiredCops(run.level); let total = 0;
  const live = cops.filter(c => !c.wreck && !c.parked);
  for (const type in want) {
    const have = live.filter(c => c.type === type).length; total += have;
    if (have < want[type] && live.length < Q.police && run.spawnT <= 0) { spawnCop(type); run.spawnT = 2.2; }
  }
  run.spawnT -= dt;
  // boss au niveau 5
  if (run.level >= 5 && !run.bossSpawned && run.t5 > 20) { run.bossSpawned = true; spawnCop('boss'); toast('Le Mastodonte arrive !', 'red'); }
  // hélicoptère dès 4 étoiles
  if (run.level >= 4 && !heli) spawnHeli();
  // barrages dès 3 étoiles
  run.blockT -= dt;
  if (run.level >= 3 && run.blockT <= 0) { run.blockT = 24 - run.level * 2; makeRoadblock(); }
  for (const c of cops.slice()) {
    const d = Math.hypot(c.x - P.x, c.z - P.z);
    if (c.wreck > 0) { c.wreck -= dt; if (c.wreck <= 0 || d > 250) removeCop(c); continue; }
    if (d > 280 && !c.parked) { const p = spawnPoint(110, 160); c.x = p.x; c.z = p.z; c.vx = c.vz = 0; c.node = null; }
    if (c.parked && d > 300) removeCop(c);
  }
}
function makeRoadblock() {
  const sp = Math.hypot(P.vx, P.vz); if (sp < 8) return;
  const alongX = Math.abs(P.vx) > Math.abs(P.vz), s = Math.sign(alongX ? P.vx : P.vz);
  if (alongX && !onH(P)) return; if (!alongX && !onV(P)) return;
  const line = roadX(alongX ? P.z : P.x), cur = alongX ? P.x : P.z;
  const node = (s > 0 ? Math.ceil(cur / B) : Math.floor(cur / B)) + s;
  const pos = (node + (s > 0 ? -0.5 : 0.5)) * B; // milieu du tronçon suivant
  if (pos < B / 2 || pos > SIZE - B / 2) return;
  const x = alongX ? pos : line, z = alongX ? line : pos;
  // herse
  const k = new Kit(); k.box('trim', R - 1, 0.08, 0.8, 0, 0.05, 0); for (let i = 0; i < 26; i++) k.add(new THREE.ConeGeometry(0.06, 0.32, 5), 'spike', -R / 2 + 1 + i * (R - 2) / 25, 0.22, 0, 0, 0, 0);
  const m = k.build(); m.position.set(x, 0, z); m.rotation.y = alongX ? Math.PI / 2 : 0; scene.add(m);
  spikes.push({ m, x, z, alongX, t: 40 });
  const hb = alongX ? 0 : Math.PI / 2;
  for (const side of [-1, 1]) spawnCop('barrage', { x: x + (alongX ? -s * 6 : side * (R / 2 - 2.5)), z: z + (alongX ? side * (R / 2 - 2.5) : -s * 6), h: hb + side * 0.5, parked: true });
  toast('Barrage de police devant !', 'blue');
}
function spawnHeli() {
  const m = instance({ root: TPL.heli.root, lights: TPL.heli.lights });
  const root = m.root; scene.add(root);
  const rotor = root.children.find(c => c !== root.children[0] && c.position.y > 1.5), trotor = root.children[root.children.length - 1];
  const cone = new THREE.Mesh(new THREE.ConeGeometry(7, 1, 24, 1, true), new THREE.MeshBasicMaterial({ color: '#cfe6ff', transparent: true, opacity: 0.1, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  cone.geometry.translate(0, -0.5, 0); scene.add(cone);
  const spotTex = new THREE.CanvasTexture((() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(230,240,255,0.9)'); g.addColorStop(0.7, 'rgba(200,225,255,0.4)'); g.addColorStop(1, 'rgba(200,225,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return c; })());
  const spot = new THREE.Mesh(new THREE.PlaneGeometry(16, 16).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: spotTex, transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending, depthWrite: false }));
  scene.add(spot);
  const p = spawnPoint(150, 200);
  heli = { root, rotor, trotor, cone, spot, x: p.x, z: p.z, y: 40, h: 0, sx: P.x, sz: P.z, stun: 0, sees: false, lights: TPL.heli.lights };
  toast('Hélicoptère en approche ! Cache-toi sous les ponts.', 'blue');
}
function removeHeli() { if (!heli) return; scene.remove(heli.root, heli.cone, heli.spot); heli = null; }

function copAI(o, dt) {
  if (o.parked) {
    const d = Math.hypot(P.x - o.x, P.z - o.z);
    if (d < 14 || run.t - (o.born || (o.born = run.t)) > 25) o.parked = false; else { o.vx *= 0.9; o.vz *= 0.9; return { thr: 0, steer: 0 }; }
  }
  let tx, tz;
  const dist = Math.hypot(P.x - o.x, P.z - o.z);
  if (run.jam > 0) {
    if (!o.wander || Math.hypot(o.wander.x - o.x, o.wander.z - o.z) < 10) o.wander = { x: roadX(o.x + (rnd() - 0.5) * 200), z: roadX(o.z + (rnd() - 0.5) * 200) };
    tx = clamp(o.wander.x, 0, SIZE); tz = clamp(o.wander.z, 0, SIZE);
  } else {
    const los = dist < 32 || (onV(o) && onV(P) && roadX(o.x) === roadX(P.x)) || (onH(o) && onH(P) && roadX(o.z) === roadX(P.z));
    if (los) {
      const lead = o.def.lead * Math.min(1.5, dist / 30);
      tx = P.x + P.vx * lead; tz = P.z + P.vz * lead; o.node = null;
    } else {
      const pi = Math.round(P.x / B), pj = Math.round(P.z / B);
      const h = (i, j) => Math.abs(i - pi) + Math.abs(j - pj);
      if (o.node && Math.hypot(o.node.x - o.x, o.node.z - o.z) < 7) { // choisir le carrefour suivant
        const ci = Math.round(o.node.x / B), cj = Math.round(o.node.z / B);
        let best = null, bs = 1e9;
        for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const ni = ci + di, nj = cj + dj; if (ni < 0 || nj < 0 || ni > N || nj > N) continue; const s = h(ni, nj) + rnd() * 0.6; if (s < bs) { bs = s; best = { x: ni * B, z: nj * B }; } }
        o.node = best;
      } else if (!o.node) {
        let cands;
        if (onV(o) && !onH(o)) { const i = Math.round(o.x / B); cands = [[i, Math.floor(o.z / B)], [i, Math.ceil(o.z / B)]]; }
        else if (onH(o) && !onV(o)) { const j = Math.round(o.z / B); cands = [[Math.floor(o.x / B), j], [Math.ceil(o.x / B), j]]; }
        else cands = [[Math.round(o.x / B), Math.round(o.z / B)]];
        let best = null, bs = 1e9;
        for (const [i, j] of cands) { const s = h(i, j) * B + Math.hypot(i * B - o.x, j * B - o.z) * 0.5; if (s < bs) { bs = s; best = { x: i * B, z: j * B }; } }
        o.node = best;
      }
      tx = o.node.x; tz = o.node.z;
    }
  }
  const want = Math.atan2(tx - o.x, tz - o.z), diff = wrapA(want - o.h);
  let steer = clamp(-diff * 2.6, -1, 1), thr = 1;
  const sp = Math.hypot(o.vx, o.vz);
  if (Math.abs(diff) > 0.7 && sp > 16) thr = -0.4;
  if (o.node && Math.hypot(tx - o.x, tz - o.z) < 22 && sp > 22) thr = -0.3;
  // coincé : marche arrière
  if (sp < 2 && thr > 0) o.stuck += dt; else o.stuck = Math.max(0, o.stuck - dt);
  if (o.stuck > 1.0) { o.rev = 1.0; o.stuck = 0; }
  if (o.rev > 0) { o.rev -= dt; thr = -1; steer = -steer; }
  return { thr, steer };
}

function damageCop(o, amount) {
  if (o.wreck) return;
  o.hp -= amount;
  if (o.hp <= 0) {
    o.wreck = 7; o.hp = 0; o.vx *= 0.4; o.vz *= 0.4;
    o.m.body.rotation.z = (rnd() < 0.5 ? -1 : 1) * (o.type === 'moto' ? 1.4 : 0.25);
    run.takedowns++; if (o.type === 'moto') run.motos++;
    const g = o.def.gold; addGold(g); run.score += o.type === 'boss' ? 5000 : 250;
    pop(`${o.def.name.toUpperCase()} NEUTRALISÉ ! +${Math.round(g * crownMult())}`, 'td');
    snd.takedown(); buzz([30, 40, 30]); shake = Math.max(shake, 0.6); slowT = 0.35;
    if (o.type === 'boss') { run.bossDown = true; unlock('boss'); }
    if (run.takedowns === 1) unlock('td1'); if (run.takedowns >= 10) unlock('td10');
    for (let i = 0; i < 30; i++) sparks.emit(o.x, 1, o.z, (rnd() - 0.5) * 14, rnd() * 10, (rnd() - 0.5) * 14, 0.6 + rnd() * 0.4, 0.5, 1, 0.6 + rnd() * 0.3, 0.2, 1, 0, 18);
    // la chaleur monte
    run.heat += 6;
  }
}

function spawnShot(o) {
  const t = o.turret; if (!t) return;
  const dx = P.x - o.x, dz = P.z - o.z, d = Math.hypot(dx, dz); if (d > 70) return;
  const m = new THREE.Mesh(new THREE.SphereGeometry(0.45, 12, 8), new THREE.MeshBasicMaterial({ color: '#ffb020' }));
  m.position.set(o.x, 3.5, o.z); scene.add(m);
  shots.push({ m, x: o.x, z: o.z, vx: dx / d * 45, vz: dz / d * 45, t: 2.2 });
}

// ---------- corps à corps ----------
function collide(a, b) {
  const dx = b.x - a.x, dz = b.z - a.z, rr = a.r + b.r, d2 = dx * dx + dz * dz;
  if (d2 > rr * rr || d2 < 1e-6) return 0;
  if (Math.abs((a.y || 0) - (b.y || 0)) > 1.6) return 0;
  const d = Math.sqrt(d2), nx = dx / d, nz = dz / d, pen = rr - d;
  const ima = 1 / a.mass, imb = 1 / b.mass, tot = ima + imb;
  a.x -= nx * pen * ima / tot; a.z -= nz * pen * ima / tot; b.x += nx * pen * imb / tot; b.z += nz * pen * imb / tot;
  const vn = (b.vx - a.vx) * nx + (b.vz - a.vz) * nz;
  if (vn >= 0) return 0;
  const j = -1.35 * vn / tot;
  a.vx -= j * nx * ima; a.vz -= j * nz * ima; b.vx += j * nx * imb; b.vz += j * nz * imb;
  return -vn;
}

// ---------- HUD ----------
const popsEl = $('pops');
function pop(text, cls = '') { const e = document.createElement('div'); e.className = 'pop ' + cls; e.textContent = text; popsEl.appendChild(e); setTimeout(() => e.remove(), 1400); while (popsEl.children.length > 4) popsEl.firstChild.remove(); }
function toast(text, cls = '') { const T = $('toasts'); const e = document.createElement('div'); e.className = 'toast ' + cls; e.textContent = text; T.appendChild(e); setTimeout(() => e.remove(), 3200); while (T.children.length > 3) T.firstChild.remove(); }
function addGold(g) { run.gold += g * crownMult(); }
function unlock(id) {
  if (save.ach[id]) return; save.ach[id] = true; save.gold += 200;
  const a = D.ACHIEVEMENTS.find(x => x.id === id); toast(`Succès débloqué : ${a.name} (+200 or)`, 'gold'); D.writeSave(save);
}
const starsEl = $('hStars'), carBarEl = $('carBar');
starsEl.innerHTML = Array.from({ length: 5 }, () => '<svg viewBox="0 0 24 24"><path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3 6.1 20.6l1.3-6.6L2.5 9.4l6.6-.8z"/></svg>').join('');
let lastLevel = 0;
const mm = $('minimap'), mctx = mm.getContext('2d');
function drawMinimap() {
  const W = mm.width, H = mm.height, cx = W / 2, cy = H / 2, s = W / 230;
  mctx.setTransform(1, 0, 0, 1, 0, 0); mctx.clearRect(0, 0, W, H);
  mctx.save(); mctx.beginPath(); mctx.arc(cx, cy, W / 2 - 2, 0, Math.PI * 2); mctx.clip();
  mctx.fillStyle = '#3b404b'; mctx.fillRect(0, 0, W, H);
  const c = Math.cos(P.h), sn = Math.sin(P.h);
  const a = -c * s, cc = sn * s, b = -sn * s, d = -c * s;
  mctx.setTransform(a, b, cc, d, cx - (a * P.x + cc * P.z), cy - (b * P.x + d * P.z));
  const i0 = Math.floor((P.x - 160) / B), i1 = Math.floor((P.x + 160) / B), j0 = Math.floor((P.z - 160) / B), j1 = Math.floor((P.z + 160) / B);
  for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
    if (i < 0 || j < 0 || i >= N || j >= N) { mctx.fillStyle = j < 0 ? '#1d5f86' : '#2c4a2a'; mctx.fillRect(i * B - R / 2, j * B - R / 2, B, B); continue; }
    const t = city.lots[i][j]; mctx.fillStyle = t === 'park' ? '#2f5a35' : t === 'down' ? '#14171d' : '#1d2129';
    mctx.fillRect(i * B + R / 2, j * B + R / 2, B - R, B - R);
  }
  mctx.fillStyle = '#6a7aa0'; for (const b2 of city.bridges) mctx.fillRect(b2.x0, b2.z0, b2.x1 - b2.x0, b2.z1 - b2.z0);
  const dot = (x, z, r, col) => { mctx.fillStyle = col; mctx.beginPath(); mctx.arc(x, z, r, 0, Math.PI * 2); mctx.fill(); };
  for (const co of coins) dot(co.x, co.z, 2.4, '#ffc531');
  for (const pd of pads) if (pd.on) dot(pd.x, pd.z, 3.2, BOOSTS[pd.k].c);
  for (const sp2 of spikes) dot(sp2.x, sp2.z, 4, '#ffffff');
  const fl = (gameTime * 4 | 0) % 2;
  for (const o of cops) dot(o.x, o.z, o.type === 'boss' ? 8 : 4.5, o.wreck ? '#555' : (fl ? '#ff3048' : '#3a78ff'));
  if (heli) dot(heli.x, heli.z, 7, fl ? '#ff3048' : '#3a78ff');
  mctx.restore(); mctx.setTransform(1, 0, 0, 1, 0, 0);
  mctx.fillStyle = '#ffd84a'; mctx.beginPath(); mctx.moveTo(cx, cy - 9); mctx.lineTo(cx + 6.5, cy + 7); mctx.lineTo(cx, cy + 3.5); mctx.lineTo(cx - 6.5, cy + 7); mctx.closePath(); mctx.fill();
  mctx.strokeStyle = 'rgba(255,255,255,.35)'; mctx.lineWidth = 3; mctx.beginPath(); mctx.arc(cx, cy, W / 2 - 2, 0, Math.PI * 2); mctx.stroke();
}
function updateHud() {
  const lv = run.level;
  [...starsEl.children].forEach((s, i) => s.classList.toggle('on', i < lv));
  if (lv !== lastLevel) { starsEl.classList.remove('flash'); void starsEl.offsetWidth; starsEl.classList.add('flash'); lastLevel = lv; }
  $('hHp').style.width = clamp(P.hp / P.maxHp * 100, 0, 100) + '%';
  $('hHp').classList.toggle('low', P.hp / P.maxHp < 0.3);
  $('hNitro').style.width = clamp(P.nitro / P.nitroMax * 100, 0, 100) + '%';
  document.querySelector('.tb-nitro').classList.toggle('low', P.nitro < 0.2);
  $('carBarFill').style.width = clamp(P.hp / P.maxHp * 100, 0, 100) + '%'; $('carBarFill').classList.toggle('low', P.hp / P.maxHp < 0.3);
  updateSlots();
  const t = run.t | 0; $('hTime').textContent = `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
  $('hScore').textContent = fmt(run.score);
  $('hGold').textContent = fmt(run.gold);
  $('hSpeed').textContent = Math.round(Math.hypot(P.vx, P.vz) * 3.6);
  $('hBust').classList.toggle('on', run.bust > 0.05);
  $('hBustFill').style.width = clamp(run.bust * 100, 0, 100) + '%';
  $('hSpot').textContent = heli ? (heli.sees ? 'Repéré par l’hélico' : 'Caché de l’hélico') : '';
  $('hSpot').className = heli ? (heli.sees ? 'seen' : 'hid') : '';
  const pw = [];
  if (run.shield > 0) pw.push(['Bouclier', run.shield, '#21d4e8']);
  if (run.jam > 0) pw.push(['Brouilleur', run.jam, '#3fe07a']);
  if (run.burst > 0) pw.push(['Pneus crevés', run.burst, '#ff4a5a']);
  $('hPow').innerHTML = pw.map(p => `<span style="--c:${p[2]}">${p[0]} <b>${Math.ceil(p[1])}</b></span>`).join('');
}

// ---------- partie ----------
function showHint() {
  const h = $('hint'), t = document.body.classList.contains('touch');
  h.innerHTML = t ? '<b>◀ ▶</b> pour tourner, ça accélère tout seul<br>Ramasse les <b>boosts</b> par terre, puis touche-les pour les utiliser'
    : '<b>← →</b> tourner · <b>↑ ↓</b> accélérer et freiner · <b>Maj</b> nitro · <b>Espace</b> frein à main<br>Ramasse les <b>boosts</b> par terre, utilise-les avec <b>1 2 3 4</b>';
  h.className = 'on'; clearTimeout(showHint.a); clearTimeout(showHint.b);
  showHint.a = setTimeout(() => h.classList.add('out'), 4800); showHint.b = setTimeout(() => { h.className = ''; }, 5500);
}
function startRun() {
  snd.init(); document.querySelectorAll('#touch .zone').forEach(z => z.clearAll && z.clearAll()); for (const k in keys) keys[k] = false;
  for (const c of cops.slice()) removeCop(c); removeHeli();
  for (const s of spikes) scene.remove(s.m); spikes = [];
  for (const s of shots) scene.remove(s.m); shots = [];
  for (const b of bonuses) scene.remove(b.m); bonuses = []; coins = [];
  skids.count = 0; skidI = 0;
  buildPlayer();
  const car = selCar(), stats = D.carStats(car, save.up[car.id]);
  P.st = stats; P.maxHp = P.hp = stats.hp; P.nitroMax = P.nitro = stats.nitro; P.mass = 1 + stats.hp / 200; P.r = Math.max(1.0, (car.look.W || 1.9) * 0.6);
  const si = 3 + (rnd() * (N - 6) | 0), sj = 3 + (rnd() * (N - 6) | 0);
  P.x = si * B + LANE[0]; P.z = sj * B + B / 2; P.h = Math.PI; P.vx = Math.sin(P.h) * 12; P.vz = Math.cos(P.h) * 12; P.y = 0; P.gy = 0; P.vy = 0; P.spdMul = 1; P.gripMul = 1; P.launched = false; P.minTurn = 0.9;
  run = { t: 0, score: 0, gold: 0, level: 1, heat: 0, takedowns: 0, motos: 0, drifts: 0, coins: 0, near: 0, dist: 0, nitroT: 0, jumps: 0, maxStars: 1,
    t5: 0, clean5: 0, best5Clean: 0, contacts: 0, bust: 0, spawnT: 0, blockT: 20, shield: 0, magnet: 0, ram: 0, slots: { wave: 0, magnet: 0, ram: 0, spring: 0 }, stuckT: 0, revT: 0, holdT: 0, jam: 0, burst: 0, driftT: 0, driftOff: 0, air: 0, coinT: 0, bonusT: 6, bossSpawned: false, maxDrift: 0, nitroOn: false, crashT: 0 };
  if (save.boosts.shield > 0) { save.boosts.shield--; run.shield = 12; toast('Boost : bouclier actif', 'blue'); }
  if (save.boosts.nitro > 0) { save.boosts.nitro--; P.nitroMax *= 1.5; P.nitro = P.nitroMax; toast('Boost : réserve de nitro +50 %', 'blue'); }
  D.writeSave(save);
  tod = [0.32, 0.5, 0.74, 0.86, 0.95][rnd() * 5 | 0];
  rainOn = rnd() < 0.25; rain.visible = rainOn;
  city.roadMat.roughness = rainOn ? 0.3 : 0.85; city.roadMat.metalness = rainOn ? 0.25 : 0.05;
  P.gripMul = rainOn ? 0.85 : 1;
  for (const t of traffic) placeTraffic(t, true);
  for (let i = 0; i < 4; i++) spawnCoins();
  makePads(); updateSlots(); waveT = -1; waveMesh.visible = false;
  spawnCop('patrol'); spawnCop('patrol');
  camH = P.h; camPos.set(P.x - Math.sin(P.h) * 10, 26, P.z - Math.cos(P.h) * 10); camLook.set(P.x, 0, P.z);
  $('hMult').textContent = crownMult() > 1 ? '× ' + String(crownMult()).replace('.', ',') : '';
  lastLevel = 0; state = 'play'; showScreen(null);
  document.body.classList.add('playing');
  save.hints = (save.hints || 0) + 1; if (save.hints <= 3 || !save.tuto) { save.tuto = true; showHint(); } D.writeSave(save);
  toast(rainOn ? 'Il pleut : la route glisse !' : 'Échappe à la police !', 'blue');
  touchSteer = 0;
}

// Partie en cours : si la page se ferme, les gains sont notés dans la sauvegarde et comptés à la prochaine ouverture. Si on revient, la note est effacée et la partie continue.
function noterPartie() {
  if (!run || !['play', 'pause', 'ending'].includes(state)) return;
  save.encours = { g: run.gold, t: run.t, t5: run.t5, b5: run.best5Clean, s: run.score, d: D.todayKey(), car: selCar().name }; D.writeSave(save);
}
function effacerNote() { if (save.encours) { delete save.encours; D.writeSave(save); } }
addEventListener('pagehide', noterPartie);
addEventListener('pageshow', e => { if (e.persisted) effacerNote(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) noterPartie(); else effacerNote(); });

function endRun(reason) {
  if (state !== 'play') return;
  state = 'ending'; run.reason = reason; run.endT = 1.6; timeScale = 0.3; buzz([120, 60, 220]); touchSteer = 0;
  snd.bad(); snd.siren(0, 0);
}
function finishRun() {
  state = 'over'; timeScale = 1; delete save.encours;
  const mult = crownMult();
  const goldBase = Math.round(run.gold / mult), goldTotal = Math.round(run.gold);
  save.gold += goldTotal;
  // missions du jour
  refreshDaily();
  const dm = save.daily; const done = [];
  dm.missions.forEach((m, i) => {
    if (dm.done[i]) return;
    const v = runValue(m.t);
    dm.prog[i] = m.mode === 'run' ? Math.max(dm.prog[i], v) : dm.prog[i] + v;
    if (dm.prog[i] >= m.n) { dm.done[i] = true; save.gold += m.rw; done.push(`${m.text} : +${m.rw} or`); }
  });
  if (dm.done.every(Boolean) && !dm.bonus) { dm.bonus = true; save.gold += D.MISSION_BONUS; done.push(`Toutes les missions : +${D.MISSION_BONUS} or`); }
  // records et Couronne
  const rec = save.rec, newRec = [];
  if (run.t > rec.bestSurvive) { rec.bestSurvive = run.t; newRec.push('Survie'); }
  rec.best5 = Math.max(rec.best5, run.t5); rec.best5Clean = Math.max(rec.best5Clean, run.best5Clean);
  let crownUp = null;
  while (save.crown < 3 && D.CROWN[save.crown].check(rec)) { crownUp = D.CROWN[save.crown]; save.crown++; }
  if (crownUp) unlock('crown');
  // succès
  unlock('first'); if (goldTotal >= 1000) unlock('rich'); if (run.near >= 50) unlock('near50');
  save.runs = (save.runs || 0) + 1;
  save.scores.push({ s: Math.round(run.score), t: Math.round(run.t), d: D.todayKey(), car: selCar().name });
  save.scores.sort((a, b) => b.s - a.s); save.scores = save.scores.slice(0, 8);
  const best = save.scores[0].s === Math.round(run.score);
  D.writeSave(save);
  // écran de fin
  $('oTitle').textContent = run.reason === 'wreck' ? 'ÉPAVE !' : 'ARRÊTÉ !';
  $('oReason').textContent = run.reason === 'wreck' ? 'Ta voiture est détruite.' : 'La police t’a coincé.';
  const t = Math.round(run.t);
  const rows = [['Temps', `${Math.floor(t / 60)} min ${String(t % 60).padStart(2, '0')} s`], ['Étoiles max', '★'.repeat(run.maxStars)], ['Score', fmt(run.score) + (best ? ' (record)' : '')], ['Policiers neutralisés', run.takedowns], ['Drifts', run.drifts], ['Frôlements', run.near], ['Pièces', run.coins], ['Distance', (run.dist / 1000).toFixed(2).replace('.', ',') + ' km']];
  $('oStats').innerHTML = rows.map(r => `<div><span>${r[0]}</span><b>${esc(r[1])}</b></div>`).join('');
  $('oGold').innerHTML = `<span>Or gagné</span><b>${fmt(goldBase)}</b>${mult > 1 ? `<i>× ${String(mult).replace('.', ',')} Couronne</i><b class="tot">= ${fmt(goldTotal)}</b>` : ''}`;
  $('oMissions').innerHTML = (done.length ? done.map(d => `<div class="ok">Mission terminée : ${esc(d)}</div>`).join('') : '') +
    (crownUp ? `<div class="crownup">${esc(crownUp.name)} débloquée : l’or est maintenant multiplié par ${String(crownUp.mult).replace('.', ',')} !</div>` : '') +
    dm.missions.map((m, i) => `<div class="mrow"><span>${esc(m.text)}</span><em>${dm.done[i] ? 'Terminée' : `${fmtProg(m, dm.prog[i])} / ${fmtProg(m, m.n)}`}</em></div>`).join('');
  showScreen('over');
  document.body.classList.remove('playing');
  updateTop();
}
function runValue(t) {
  return { survive: run.t, drift: run.drifts, coins: run.coins, moto: run.motos, takedown: run.takedowns, stars: run.maxStars, near: run.near, dist: run.dist / 1000, nitro: run.nitroT, jump: run.jumps }[t] || 0;
}
function fmtProg(m, v) { return m.t === 'dist' ? (Math.min(v, m.n)).toFixed(1).replace('.', ',') : m.t === 'nitro' || m.t === 'survive' ? Math.floor(Math.min(v, m.n)) : Math.min(v, m.n) | 0; }

// ---------- boucle de mise à jour ----------
function update(dt) {
  const r = run;
  r.t += dt; gameTime += dt;
  tod = (tod + dt / 360) % 1;
  // niveau de recherche
  r.heat += dt;
  const th = [25, 60, 105, 160];
  r.level = 1 + th.filter(v => r.heat >= v).length;
  if (r.level > r.maxStars) { r.maxStars = r.level; toast(`${r.level} étoiles de recherche !`, 'red'); }
  if (r.level === 5) { r.t5 += dt; r.clean5 += dt; r.best5Clean = Math.max(r.best5Clean, r.clean5); } else r.clean5 = 0;
  // contrôles
  const tl = keys.left || keys.a, trr = keys.right || keys.d;
  const steer = clamp((trr ? 1 : 0) - (tl ? 1 : 0) + touchSteer, -1, 1);
  let thr = (keys.up || keys.w ? 1 : 0) - (keys.down || keys.s ? 1 : 0);
  const touchUI = document.body.classList.contains('touch');
  if (touchUI) thr = keys.down ? -1 : 1; // accélération automatique au tactile
  // virage long à grande vitesse : la voiture glisse un peu (drift) sans perdre la direction
  r.holdT = touchUI && steer !== 0 && Math.hypot(P.vx, P.vz) > 17 ? r.holdT + dt : 0;
  const hb = !!keys.hb;
  const wantN = !!keys.nitro && P.nitro > 0.05;
  if (wantN && !r.nitroOn) snd.nitro();
  r.nitroOn = wantN;
  if (wantN) { P.nitro -= dt; r.nitroT += dt; } else P.nitro = Math.min(P.nitroMax, P.nitro + dt * 0.08);
  r.burst = Math.max(0, r.burst - dt);
  P.spdMul = r.burst > 0 ? 0.65 : 1; const baseGrip = rainOn ? 0.85 : 1; P.gripMul = baseGrip * (r.burst > 0 ? 0.5 : 1) * (r.holdT > 0.7 ? 0.6 : 1);
  if (heli && heli.sees && r.jam <= 0) for (const c of cops) c.spdMul = 1.1; else for (const c of cops) c.spdMul = 1;
  // joueur
  const ox = P.x, oz = P.z, speed0 = Math.hypot(P.vx, P.vz);
  const { vF, vR } = drive(P, thr, steer, hb, wantN, dt);
  const ground = rampCheck(P, dt);
  if (ground === -1) { r.jumps++; pop('SAUT !', 'air'); }
  else if (ground > 0 && P.vy <= 0) { P.y = ground; P.vy = 0; }
  if (P.y > 0.02 && ground <= 0 || P.vy > 0) {
    P.vy -= 24 * dt; P.y += P.vy * dt; r.air += dt;
    if (P.y <= 0) { P.y = 0; if (P.vy < -8) { shake = Math.max(shake, 0.35); snd.crash(0.25); for (let i = 0; i < 12; i++) smoke.emit(P.x + (rnd() - 0.5) * 2, 0.3, P.z + (rnd() - 0.5) * 2, (rnd() - 0.5) * 4, 1, (rnd() - 0.5) * 4, 0.8, 1.5, 0.6, 0.58, 0.55, 0.5, 2); } if (r.air > 1.5) unlock('air'); if (r.air > 0.6) pop(`EN L’AIR ${r.air.toFixed(1).replace('.', ',')} s`, 'air'); P.vy = 0; r.air = 0; P.launched = false; }
  } else if (ground <= 0) { P.launched = false; }
  P.airborne = P.y > Math.max(0, ground) + 0.05;
  const hit = city.collide(P, P.r, Math.max(0, (P.model.halfL || 2.2) - P.r * 0.95));
  { const g = P.y > 0.3 ? P.gy : city.groundAt(P.x, P.z); if (g > P.gy + 0.1 && speed0 > 10) { shake = Math.max(shake, 0.12); } P.gy += (g - (P.gy || 0)) * Math.min(1, dt * 16); }
  if (hit > 7) {
    const dmg = Math.max(0, hit - 9) * 0.9;
    if (r.shield <= 0) P.hp -= dmg;
    shake = Math.max(shake, Math.min(1, hit / 25)); snd.crash(Math.min(1, hit / 30)); if (hit > 14) buzz(Math.min(60, hit * 2));
    for (let i = 0; i < 10 + hit; i++) sparks.emit(P.x + Math.sin(P.h) * 2, 0.8, P.z + Math.cos(P.h) * 2, (rnd() - 0.5) * 10, rnd() * 6, (rnd() - 0.5) * 10, 0.4, 0.35, 1, 0.7, 0.3, 1, 0, 15);
    if (hit > 24) slowT = 0.25;
  }
  const propsHit = city.props.hit(P, P.r);
  if (propsHit) { addGold(propsHit); r.score += 20 * propsHit; snd.crash(0.15); }
  r.dist += Math.hypot(P.x - ox, P.z - oz);
  const speed = Math.hypot(P.vx, P.vz);
  // drift
  const drifting = P.y < 0.1 && speed > 11 && Math.abs(vR) > 3.2;
  if (drifting) {
    r.driftT += dt; r.driftOff = 0; P.nitro = Math.min(P.nitroMax, P.nitro + dt * 0.3);
    const fx = Math.sin(P.h), fz = Math.cos(P.h), rx = -fz, rz = fx, hw = (P.model.halfW || 0.95) - 0.15, hl = (P.model.halfL || 2.2) * 0.62;
    if (rnd() < 0.7) for (const s of [-1, 1]) addSkid(P.x - fx * hl + rx * hw * s, P.z - fz * hl + rz * hw * s, P.h + Math.atan2(vR, Math.abs(vF) + 1) * 0.5);
    if (rnd() < 0.6) smoke.emit(P.x - fx * hl + (rnd() - 0.5), 0.4, P.z - fz * hl + (rnd() - 0.5), -P.vx * 0.1 + (rnd() - 0.5) * 2, 1 + rnd(), -P.vz * 0.1 + (rnd() - 0.5) * 2, 1.4, 1.6, 0.85, 0.85, 0.88, 0.35, 2.5, -0.5);
  } else if (r.driftT > 0) {
    r.driftOff += dt;
    if (r.driftOff > 0.3) {
      if (r.driftT > 0.9) { const g = Math.round(r.driftT * 6); r.drifts++; addGold(g); r.score += Math.round(r.driftT * 120); pop(`DRIFT ${r.driftT.toFixed(1).replace('.', ',')} s  +${Math.round(g * crownMult())}`, 'drift'); if (r.driftT >= 5) unlock('drift5'); }
      r.driftT = 0;
    }
  }
  snd.skid(drifting ? Math.min(1, Math.abs(vR) / 10) : 0);
  // nitro : flammes
  if (wantN) { const fx = Math.sin(P.h), fz = Math.cos(P.h); for (let i = 0; i < 3; i++) sparks.emit(P.x - fx * (P.model.halfL + 0.3), 0.45, P.z - fz * (P.model.halfL + 0.3), -fx * 8 + (rnd() - 0.5) * 2, rnd(), -fz * 8 + (rnd() - 0.5) * 2, 0.18, 0.9, 0.3, 0.6, 1, 1, -0.5, 0); }
  // effets temporaires
  r.shield = Math.max(0, r.shield - dt); r.magnet = Math.max(0, r.magnet - dt); r.ram = Math.max(0, r.ram - dt); r.jam = Math.max(0, r.jam - dt);
  // pièces
  r.coinT -= dt; if (r.coinT <= 0) { r.coinT = 1.6; if (coins.length < 60) spawnCoins(); }
  for (let i = coins.length - 1; i >= 0; i--) {
    const c = coins[i]; const dx = P.x - c.x, dz = P.z - c.z, d = Math.hypot(dx, dz);
    if (r.magnet > 0 && d < 30) { c.x += dx / d * 42 * dt; c.z += dz / d * 42 * dt; }
    if (d < 2.6 && P.y < 2.5) { coins.splice(i, 1); r.coins++; addGold(2); r.score += 10; snd.coin(); for (let k = 0; k < 6; k++) sparks.emit(c.x, 1.2, c.z, (rnd() - 0.5) * 4, rnd() * 4, (rnd() - 0.5) * 4, 0.4, 0.4, 1, 0.8, 0.2, 1); continue; }
    if (d > 240) coins.splice(i, 1);
  }
  // boosts au sol
  updatePads(dt);
  // police
  managePolice(dt);
  for (const o of cops) {
    o.nm = Math.max(0, o.nm - dt);
    if (o.wreck) { o.vx *= Math.exp(-2 * dt); o.vz *= Math.exp(-2 * dt); o.x += o.vx * dt; o.z += o.vz * dt; if (rnd() < 0.3) smoke.emit(o.x, 1.2, o.z, (rnd() - 0.5), 2 + rnd() * 2, (rnd() - 0.5), 2.2, 2, 0.18, 0.18, 0.2, 0.6, 2.5, -0.5); city.collide(o, o.r); continue; }
    let ctl = { thr: 0, steer: 0 };
    if (o.stun > 0) { o.stun -= dt; if (rnd() < 0.3) sparks.emit(o.x, 1.5, o.z, (rnd() - 0.5) * 6, rnd() * 5, (rnd() - 0.5) * 6, 0.3, 0.3, 0.5, 0.8, 1, 1, 0, 10); }
    else ctl = copAI(o, dt);
    drive(o, ctl.thr, ctl.steer, false, false, dt);
    const h2 = city.collide(o, o.r);
    o.gy = (o.gy || 0) + (city.groundAt(o.x, o.z) - (o.gy || 0)) * Math.min(1, dt * 16);
    if (h2 > 16) { damageCop(o, (h2 - 16) * 1.3); if (rnd() < 0.5) snd.crash(0.2); }
    city.props.hit(o, o.r);
    if (o.turret) { o.turret.rotation.y = wrapA(Math.atan2(P.x - o.x, P.z - o.z) - o.h); o.shotT = (o.shotT || 3) - dt; if (o.shotT <= 0) { o.shotT = 3.5; spawnShot(o); } }
  }
  // tirs du boss
  for (let i = shots.length - 1; i >= 0; i--) {
    const s = shots[i]; s.t -= dt; s.x += s.vx * dt; s.z += s.vz * dt; s.m.position.set(s.x, 1.5 + s.t * 0.9, s.z);
    sparks.emit(s.x, s.m.position.y, s.z, 0, 0, 0, 0.3, 1.4, 1, 0.6, 0.15, 0.8);
    if (Math.hypot(s.x - P.x, s.z - P.z) < 2.4) { if (r.shield <= 0) P.hp -= 14; shake = 0.6; snd.crash(0.6); explode(s.x, s.z); s.t = 0; }
    if (s.t <= 0) { if (s.t > -1 && s.t < 0.01) explode(s.x, s.z); scene.remove(s.m); shots.splice(i, 1); }
  }
  // herses
  for (let i = spikes.length - 1; i >= 0; i--) {
    const s = spikes[i]; s.t -= dt;
    const along = s.alongX ? P.x - s.x : P.z - s.z, lat = s.alongX ? P.z - s.z : P.x - s.x;
    if (Math.abs(along) < 0.9 && Math.abs(lat) < R / 2 && P.y < 0.3 && r.burst <= 0) { r.burst = 4.5; if (r.shield <= 0) P.hp -= 8; snd.crash(0.5); pop('PNEUS CREVÉS !', 'bad'); for (let k = 0; k < 20; k++) sparks.emit(P.x, 0.4, P.z, (rnd() - 0.5) * 8, rnd() * 4, (rnd() - 0.5) * 8, 0.4, 0.3, 1, 0.8, 0.4, 1, 0, 12); }
    if (s.t <= 0 || Math.hypot(P.x - s.x, P.z - s.z) > 300) { scene.remove(s.m); spikes.splice(i, 1); }
  }
  // hélicoptère
  if (heli) {
    const hd = Math.hypot(P.x - heli.x, P.z - heli.z);
    if (heli.stun > 0) { heli.stun -= dt; heli.y += dt * 6; }
    else {
      const gx = P.x + Math.sin(P.h) * 9 + P.vx * 0.3, gz = P.z + Math.cos(P.h) * 9 + P.vz * 0.3;
      const gd = Math.hypot(gx - heli.x, gz - heli.z), ang = Math.atan2(gx - heli.x, gz - heli.z), spd = Math.min(48, gd * 1.6);
      heli.x += Math.sin(ang) * spd * dt; heli.z += Math.cos(ang) * spd * dt;
      const face = gd > 12 ? ang : Math.atan2(P.x - heli.x, P.z - heli.z);
      heli.h += wrapA(face - heli.h) * Math.min(1, dt * 1.5); heli.y += (15 - heli.y) * Math.min(1, dt * 1.2);
    }
    const hidden = city.underBridge(P.x, P.z) || r.jam > 0;
    heli.sees = !hidden && heli.stun <= 0 && hd < 60;
    const tx = heli.sees ? P.x : heli.x + Math.sin(gameTime * 0.7) * 18, tz = heli.sees ? P.z : heli.z + Math.cos(gameTime * 0.5) * 18;
    heli.sx += (tx - heli.sx) * Math.min(1, dt * 4); heli.sz += (tz - heli.sz) * Math.min(1, dt * 4);
    heli.root.position.set(heli.x, heli.y, heli.z); heli.root.rotation.set(0.12, heli.h, 0);
    if (heli.rotor) heli.rotor.rotation.y += dt * 30; if (heli.trotor) heli.trotor.rotation.x += dt * 40;
    const dy = heli.y - 1.2, ddx = heli.sx - heli.x, ddz = heli.sz - heli.z, L = Math.hypot(ddx, dy, ddz);
    heli.cone.position.set(heli.x, heli.y - 1, heli.z); heli.cone.scale.set(1, L, 1);
    heli.cone.quaternion.setFromUnitVectors(_up, _v.set(-ddx, dy, -ddz).normalize());
    heli.cone.visible = heli.spot.visible = heli.stun <= 0;
    heli.spot.position.set(heli.sx, 0.08, heli.sz);
    if (r.level < 4) { heli.y += dt * 10; if (heli.y > 90) removeHeli(); }
  }
  // collisions entre véhicules
  P.pvx = P.vx; P.pvz = P.vz;
  const bodies = [P, ...cops, ...traffic];
  for (let i = 0; i < bodies.length; i++) {
    const a = bodies[i];
    for (let j = i + 1; j < bodies.length; j++) {
      const b = bodies[j];
      if (a.isTraffic && b.isTraffic) continue;
      const dx = b.x - a.x, dz = b.z - a.z; if (Math.abs(dx) > 8 || Math.abs(dz) > 8) continue;
      if (a === P && P.y > 1.3) continue; // saut par-dessus
      const vn = collide(a, b);
      if (a === P) {
        if (vn > 0) contact(b, vn);
        else if (!b.wreck && b.nm <= 0 && speed > 16) { // frôlement
          const gap = Math.hypot(dx, dz) - a.r - b.r, rel = Math.hypot(b.vx - P.vx, b.vz - P.vz);
          if (gap < 1.3 && gap > 0 && rel > 12) { b.nm = 2; r.near++; addGold(4); r.score += 50; pop(`FRÔLÉ ! +${Math.round(4 * crownMult())}`, 'near'); }
        }
      } else if (vn > 2) {
        if (a.isCop && b.isTraffic) knock(b, vn); else if (b.isCop && a.isTraffic) knock(a, vn);
        if (a.isCop && vn > 12) damageCop(a, vn * 0.5); if (b.isCop && vn > 12) damageCop(b, vn * 0.5);
      }
    }
  }
  // arrestation
  let near = 0;
  for (const o of cops) if (!o.wreck && o.stun <= 0 && !o.parked && Math.hypot(o.x - P.x, o.z - P.z) < 6 + o.r) near++;
  if (speed < 4 && near > 0) r.bust += dt * (0.32 + 0.14 * near); else r.bust = Math.max(0, r.bust - dt * 0.7);
  if (r.bust >= 1) endRun('bust');
  if (P.hp <= 0) { P.hp = 0; endRun('wreck'); }
  r.score += dt * 10;
  // sons
  const nearest = cops.reduce((m, o) => o.wreck ? m : Math.min(m, Math.hypot(o.x - P.x, o.z - P.z)), 999);
  snd.engine(Math.min(1.2, speed / P.st.spd), Math.max(0, thr), wantN, true);
  snd.siren(clamp(1 - nearest / 120, 0, 1), gameTime);
  // missions terminées en direct
  if ((r.mCheck = (r.mCheck || 0) - dt) <= 0) {
    r.mCheck = 1; const dm = save.daily;
    dm.missions.forEach((m, i) => { if (dm.done[i] || (r.mDone ||= {})[i]) return; const v = m.mode === 'run' ? Math.max(dm.prog[i], runValue(m.t)) : dm.prog[i] + runValue(m.t); if (v >= m.n) { r.mDone[i] = true; toast(`Mission accomplie : ${m.text}`, 'gold'); snd.bonus(); } });
  }
}
function explode(x, z) { for (let i = 0; i < 26; i++) sparks.emit(x, 1, z, (rnd() - 0.5) * 16, rnd() * 10, (rnd() - 0.5) * 16, 0.5, 0.8, 1, 0.5, 0.1, 1, 0, 15); for (let i = 0; i < 10; i++) smoke.emit(x, 1, z, (rnd() - 0.5) * 4, 2 + rnd() * 2, (rnd() - 0.5) * 4, 1.5, 2.5, 0.2, 0.2, 0.2, 0.6, 2); }
function knock(t, vn) { if (t.knocked > 0) return; t.knocked = 3.5; t.vh = (rnd() - 0.5) * vn * 0.4; }
function contact(o, vn) {
  const r = run;
  const now = r.t; const soft = now - (o.hitT || -9) < 0.3; o.hitT = now;
  if (soft) vn = Math.min(vn, 4);
  const shieldOn = r.shield > 0 || r.ram > 0;
  if (r.ram > 0 && !o.wreck && !(o.isTraffic && o.knocked > 0)) {
    explode(o.x, o.z); explode((o.x + P.x) / 2, (o.z + P.z) / 2); snd.crash(1); shake = Math.max(shake, 0.6); buzz(50);
    const sp = Math.hypot(P.pvx, P.pvz) || 1;
    o.vx += P.pvx * 0.8; o.vz += P.pvz * 0.8;
    if (o.isCop) damageCop(o, 99999);
    else { knock(o, 30); o.vh = (rnd() - 0.5) * 10; addGold(5); r.score += 100; pop(`BOUM ! +${Math.round(5 * crownMult())}`, 'td'); }
    P.vx = P.pvx * 0.92; P.vz = P.pvz * 0.92; slowT = 0.15;
    for (let i = 0; i < 14; i++) smoke.emit(o.x, 1.5, o.z, (rnd() - 0.5) * 6, 3 + rnd() * 3, (rnd() - 0.5) * 6, 2, 2.5, 0.25, 0.2, 0.2, 0.7, 2.5, -0.3);
    return;
  }
  if (o.isTraffic) {
    knock(o, vn);
    if (vn > 6) { if (!shieldOn) P.hp -= (vn - 6) * 0.6; snd.crash(Math.min(1, vn / 25)); shake = Math.max(shake, Math.min(0.8, vn / 30)); }
  } else if (o.isCop) {
    if (!o.wreck) { r.contacts++; r.clean5 = 0; }
    if (!o.wreck) damageCop(o, vn * (shieldOn ? 4 : 2.0) * (P.mass / 1.5));
    if (!shieldOn && vn > 3) P.hp -= vn * 0.42 * Math.sqrt(o.mass);
    snd.crash(Math.min(1, vn / 25)); shake = Math.max(shake, Math.min(1, vn / 25));
  }
  if (vn > 9 && !soft) buzz(Math.min(50, vn * 2));
  if (vn > 5) for (let i = 0; i < Math.min(vn, 14); i++) sparks.emit((P.x + o.x) / 2, 0.9, (P.z + o.z) / 2, (rnd() - 0.5) * 10, rnd() * 6, (rnd() - 0.5) * 10, 0.4, 0.35, 1, 0.75, 0.35, 1, 0, 15);
  if (vn > 22) slowT = 0.25;
}
function applyBonus(b) {
  const r = run; snd.bonus(); buzz(15); pop(b.name.toUpperCase() + ' !', 'bonus');
  if (b.k === 'nitro') P.nitro = P.nitroMax;
  if (b.k === 'shield') r.shield = 8;
  if (b.k === 'magnet') r.magnet = 10;
  if (b.k === 'jammer') { r.jam = 8; toast('Radar brouillé : la police perd ta trace', 'blue'); }
  if (b.k === 'repair') P.hp = Math.min(P.maxHp, P.hp + P.maxHp * 0.4);
  if (b.k === 'emp') {
    snd.emp(); shake = 0.5;
    for (const o of cops) if (Math.hypot(o.x - P.x, o.z - P.z) < 45) { o.stun = 5; o.vx *= 0.3; o.vz *= 0.3; }
    if (heli && Math.hypot(heli.x - P.x, heli.z - P.z) < 70) heli.stun = 8;
    for (let i = 0; i < 80; i++) { const a = rnd() * Math.PI * 2; sparks.emit(P.x, 1, P.z, Math.cos(a) * 40, rnd() * 3, Math.sin(a) * 40, 0.6, 1.2, 1, 0.9, 0.3, 1, 0, 0); }
  }
}

// ---------- rendu des objets ----------
function poseCar(o, model, dt, steer) {
  model.root.position.set(o.x, (o.y || 0) + (o.gy || 0), o.z); model.root.rotation.y = o.h;
  const fx = Math.sin(o.h), fz = Math.cos(o.h); const vF = o.vx * fx + o.vz * fz, vR = o.vx * -fz + o.vz * fx;
  if (!o.wreck) { model.body.rotation.z += (clamp(vR * 0.012 + (o.type === 'moto' ? -steer * 0.35 : 0), -0.5, 0.5) - model.body.rotation.z) * Math.min(1, dt * 6); }
  const acc = (vF - (o._pvF || 0)) / Math.max(dt, 1e-3); o._pvF = vF;
  model.body.rotation.x += (clamp(-acc * 0.004, -0.06, 0.06) - model.body.rotation.x) * Math.min(1, dt * 5);
  for (const w of model.wheels) { w.spin.rotation.x += vF * dt / w.r; if (w.front) w.pivot.rotation.y = -steer * 0.45; }
}
function emitLights(o, model, isCop) {
  if (!model.lights) return;
  model.body.updateWorldMatrix(true, false);
  const nf = night;
  if (nf > 0.25) { for (const v of model.lights.head) glowAt(_v.copy(v).applyMatrix4(model.body.matrixWorld), 2.4, 1, 0.92, 0.8, nf * 0.9); for (const v of model.lights.tail) glowAt(_v.copy(v).applyMatrix4(model.body.matrixWorld), 1.2, 1, 0.1, 0.12, nf * 0.8); }
  if (isCop) for (const f of model.lights.flash) { const on = f.c === 0 ? FLASH.red : FLASH.blue; if (on) glowAt(_v.copy(f.p).applyMatrix4(model.body.matrixWorld), 3.4, f.c === 0 ? 1 : 0.2, f.c === 0 ? 0.1 : 0.4, f.c === 0 ? 0.15 : 1, 0.8 + nf * 0.6); }
}
let night = 0;
function updateSky() {
  const e = Math.sin((tod - 0.25) * Math.PI * 2);
  const day = THREE.MathUtils.smoothstep(e, -0.12, 0.25); night = 1 - day;
  const dusk = Math.max(0, 1 - Math.abs(e - 0.02) / 0.22);
  const c = (a, b, t) => new THREE.Color(a).lerp(new THREE.Color(b), t);
  const top = c('#050a1c', '#2f6fc9', day).lerp(new THREE.Color('#3b3f7a'), dusk * 0.5);
  const hor = c('#142048', '#a9d3f0', day).lerp(new THREE.Color('#f59a5b'), dusk * 0.75);
  if (rainOn) { top.lerp(new THREE.Color('#2a3038'), 0.6); hor.lerp(new THREE.Color('#59616b'), 0.6); }
  skyU.top.value.copy(top); skyU.hor.value.copy(hor);
  scene.fog.color.copy(hor); scene.fog.near = rainOn ? 50 : 110; scene.fog.far = rainOn ? Math.min(Q.far, 300) : Q.far;
  starMat.opacity = rainOn ? 0 : night * 0.9;
  const az = tod * Math.PI * 2;
  const elev = Math.max(0.25, Math.abs(e));
  sun.position.set(P.x + Math.cos(az) * 120 * Math.cos(elev), Math.sin(elev) * 160, P.z + Math.sin(az) * 120 * Math.cos(elev) + 40);
  sun.target.position.set(P.x, 0, P.z);
  sun.intensity = (day * 2.6 + night * 0.35) * (rainOn ? 0.5 : 1);
  sun.color.copy(c('#9db4ff', '#fff1dc', day).lerp(new THREE.Color('#ffb070'), dusk * 0.6));
  hemi.intensity = 0.25 + day * 0.55; hemi.color.copy(c('#4a5a8a', '#bcd4ff', day));
  scene.environmentIntensity = 0.25 + day * 0.75;
  renderer.toneMappingExposure = 1.0 + night * 0.25;
  setNight(night);
  headSpot.intensity = night * 60;
}

// une seule vue : au-dessus et un peu derrière la voiture, on voit son toit et le quartier autour
function updateCamera(dt) {
  const sp = Math.hypot(P.vx, P.vz), port = VH() > VW();
  camH += wrapA(P.h - camH) * (1 - Math.exp(-dt * 2.4));
  const fx = Math.sin(camH), fz = Math.cos(camH), s = Math.min(sp, 45);
  const height = (port ? 26 : 11.5) + s * (port ? 0.18 : 0.1) + P.y * 0.4, back = (port ? 12 : 10.5) + s * 0.05, lead = (port ? 2 : 4) + s * 0.09;
  const want = _v.set(P.x - fx * back, height, P.z - fz * back);
  const look = _v2.set(P.x + fx * lead, 0, P.z + fz * lead);
  camPos.lerp(want, 1 - Math.exp(-dt * 6));
  camLook.lerp(look, 1 - Math.exp(-dt * 8));
  camera.position.copy(camPos);
  if (shake > 0) { camera.position.x += (rnd() - 0.5) * shake; camera.position.y += (rnd() - 0.5) * shake; camera.position.z += (rnd() - 0.5) * shake; shake = Math.max(0, shake - dt * 2.2); }
  camera.lookAt(camLook);
  const fov = (port ? 58 : 56) + (run && run.nitroOn ? 5 : 0);
  camera.fov += (fov - camera.fov) * Math.min(1, dt * 4); camera.updateProjectionMatrix();
  CUT.value.set(P.x, (P.y || 0) + 1, P.z, 1);
}

function renderWorld(dt) {
  updateSky();
  glowN = 0;
  // joueur
  const steer = clamp(((keys.right || keys.d) ? 1 : 0) - ((keys.left || keys.a) ? 1 : 0) + touchSteer, -1, 1);
  poseCar(P, P.model, dt, state === 'play' ? steer : 0);
  if (P.blob) { P.blob.position.y = 0.05 - (P.y || 0); const k = Math.max(0.4, 1 - (P.y || 0) * 0.12); P.blob.material.opacity = 0.55; P.blob.scale.x = P.blob.userData.sx || (P.blob.userData.sx = P.blob.scale.x); P.blob.scale.set(P.blob.userData.sx * k, 1, (P.blob.userData.sz || (P.blob.userData.sz = P.blob.scale.z)) * k); }
  emitLights(P, P.model, false);
  if (P.crown) { P.crown.rotation.y += dt * 1.5; P.crown.position.y = P.crownY + Math.sin(gameTime * 2.5) * 0.12; if (rnd() < 0.3) sparks.emit(P.x + (rnd() - 0.5) * 1.2, (P.y || 0) + P.crownY + 0.4, P.z + (rnd() - 0.5) * 1.2, 0, 0.5, 0, 0.6, 0.25, 1, 0.85, 0.3, 1); }
  P.shieldMesh.visible = run && run.shield > 0; if (P.shieldMesh.visible) P.shieldMesh.material.uniforms.t.value = gameTime;
  P.ramMesh.visible = !!(run && run.ram > 0); if (P.ramMesh.visible) { P.ramMesh.material.uniforms.t.value = gameTime; if (rnd() < 0.5) sparks.emit(P.x + (rnd() - 0.5) * 2, 0.6 + (P.y || 0), P.z + (rnd() - 0.5) * 2, (rnd() - 0.5) * 2, 2 + rnd() * 2, (rnd() - 0.5) * 2, 0.35, 0.6, 1, 0.45, 0.1, 1, 0, 0); }
  if (waveT >= 0) { waveT += dt; const k = waveT / 0.6; waveMesh.position.set(P.x, 0.4, P.z); waveMesh.scale.setScalar(1 + k * 32); waveMesh.material.opacity = Math.max(0, 1 - k); if (k >= 1) { waveT = -1; waveMesh.visible = false; } }
  // barre de vie au-dessus de la voiture
  if (state === 'play' || state === 'ending') {
    _v.set(P.x, (P.y || 0) + (P.gy || 0) + 2.7, P.z).project(camera);
    const bx = (_v.x * 0.5 + 0.5) * VW(), by = (-_v.y * 0.5 + 0.5) * VH();
    carBarEl.style.transform = `translate(${bx.toFixed(1)}px,${by.toFixed(1)}px)`;
  }
  // police
  let nearCop = null, nd = 1e9;
  for (const o of cops) {
    poseCar(o, o.m, dt, 0);
    if (!o.wreck) { emitLights(o, o.m, true); const d = Math.hypot(o.x - P.x, o.z - P.z); if (d < nd) { nd = d; nearCop = o; } }
  }
  if (nearCop && nd < 60) { copLightR.position.set(nearCop.x - 1, 3, nearCop.z); copLightB.position.set(nearCop.x + 1, 3, nearCop.z); copLightR.intensity = FLASH.red ? 60 : 0; copLightB.intensity = FLASH.blue ? 60 : 0; }
  else copLightR.intensity = copLightB.intensity = 0;
  if (heli) for (const f of heli.lights.flash) { heli.root.updateWorldMatrix(true, false); const on = f.c === 0 ? FLASH.red : FLASH.blue; if (on) glowAt(_v.copy(f.p).applyMatrix4(heli.root.matrixWorld), 6, f.c === 0 ? 1 : 0.2, 0.2, f.c === 0 ? 0.2 : 1, 1); }
  // circulation : feux la nuit
  if (night > 0.25) for (const t of traffic) { if (Math.abs(t.x - P.x) > 140 || Math.abs(t.z - P.z) > 140) continue; const tpl = TPL.traffic[traffic.indexOf(t) % TPL.traffic.length]; t.m.body.updateWorldMatrix(true, false); for (const v of tpl.lights.head) glowAt(_v.copy(v).applyMatrix4(t.m.body.matrixWorld), 2.2, 1, 0.92, 0.8, night * 0.8); for (const v of tpl.lights.tail) glowAt(_v.copy(v).applyMatrix4(t.m.body.matrixWorld), 1.1, 1, 0.1, 0.1, night * 0.7); }
  glow.g.setDrawRange(0, glowN); for (const k of ['position', 'aCol', 'aA', 'aS']) glow.g.attributes[k].needsUpdate = true;
  // pièces
  for (let i = 0; i < coins.length; i++) { const c = coins[i]; _q.setFromAxisAngle(_up, gameTime * 3 + c.ph); _m4.compose(_v.set(c.x, c.y + Math.sin(gameTime * 4 + c.ph) * 0.2, c.z), _q, _one); coinMesh.setMatrixAt(i, _m4); }
  coinMesh.count = coins.length; coinMesh.instanceMatrix.needsUpdate = true;
  // phare du joueur
  const fx = Math.sin(P.h), fz = Math.cos(P.h);
  headSpot.position.set(P.x + fx * 2, 1.2, P.z + fz * 2); headSpot.target.position.set(P.x + fx * 20, 0, P.z + fz * 20);
  // pluie
  if (rainOn) { for (let i = 0; i < rainN; i++) { const j = i * 6; rainPos[j + 1] -= 40 * dt; if (rainPos[j + 1] < 0) { rainPos[j] = (rnd() - 0.5) * 80; rainPos[j + 1] = 30 + rnd() * 10; rainPos[j + 2] = (rnd() - 0.5) * 80; } rainPos[j + 3] = rainPos[j] - P.vx * 0.012; rainPos[j + 4] = rainPos[j + 1] + 0.9; rainPos[j + 5] = rainPos[j + 2] - P.vz * 0.012; } rain.position.set(camera.position.x, 0, camera.position.z); rainGeo.attributes.position.needsUpdate = true; }
  sky.position.copy(camera.position); stars.position.copy(camera.position);
  const scale = renderer.domElement.height / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2));
  smoke.mat.uniforms.uScale.value = sparks.mat.uniforms.uScale.value = glow.mat.uniforms.uScale.value = scale;
}

// ---------- vitrine 3D (garage, menu, cadeau, couronne) ----------
const show = { car: null, id: null, extra: null, chest: null, angle: 0.6, drag: null, spin: true };
(function buildShowroom() {
  const floor = new THREE.Mesh(new THREE.CircleGeometry(34, 64), new THREE.MeshStandardMaterial({ color: '#0d1015', roughness: 0.42, metalness: 0.35, envMapIntensity: 0.35 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; garage.add(floor);
  const k = new Kit(); k.add(new THREE.CylinderGeometry(4.2, 4.4, 0.24, 64), 'paint:#22262e', 0, 0.12, 0);
  for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2; k.add(rbox(0.5, 0.02, 0.12, 0.01), 'trim', Math.cos(a) * 3.6, 0.25, Math.sin(a) * 3.6, 0, -a, 0); }
  const table = k.build(); table.traverse(o => { o.receiveShadow = true; }); garage.add(table); show.table = table;
  const ring = new THREE.Mesh(new THREE.TorusGeometry(4.3, 0.05, 8, 96), new THREE.MeshStandardMaterial({ color: '#111', emissive: '#ffc531', emissiveIntensity: 2 }));
  ring.rotation.x = Math.PI / 2; ring.position.y = 0.2; garage.add(ring); show.ring = ring;
  // décor : ville de nuit tout autour
  const cvs = document.createElement('canvas'); cvs.width = 2048; cvs.height = 512; const g = cvs.getContext('2d');
  const sky = g.createLinearGradient(0, 0, 0, 512); sky.addColorStop(0, '#070912'); sky.addColorStop(0.55, '#141a33'); sky.addColorStop(0.86, '#3a2348'); sky.addColorStop(1, '#5a2a3a');
  g.fillStyle = sky; g.fillRect(0, 0, 2048, 512);
  let sd = 7; const rnd = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
  for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(255,255,255,${0.3 + rnd() * 0.5})`; g.fillRect(rnd() * 2048, rnd() * 220, 2, 2); }
  for (const [col, hMin, hMax, win] of [['#161c30', 120, 260, 0.18], ['#0c101c', 70, 200, 0.32]]) {
    let x = -20;
    while (x < 2048) {
      const w = 40 + rnd() * 90, h = hMin + rnd() * (hMax - hMin), y0 = 512 - h;
      g.fillStyle = col; g.fillRect(x, y0, w, h);
      if (rnd() < 0.25) g.fillRect(x + w * 0.4, y0 - 26, 4, 26);
      for (let yy = y0 + 10; yy < 500; yy += 14) for (let xx = x + 7; xx < x + w - 8; xx += 11) if (rnd() < win) { g.fillStyle = rnd() < 0.8 ? '#ffd27a' : '#7fe0ff'; g.globalAlpha = 0.5 + rnd() * 0.5; g.fillRect(xx, yy, 5, 7); g.globalAlpha = 1; g.fillStyle = col; }
      x += w + 2 + rnd() * 10;
    }
  }
  const sTex = new THREE.CanvasTexture(cvs); sTex.colorSpace = THREE.SRGBColorSpace; sTex.wrapS = THREE.RepeatWrapping; sTex.repeat.x = 2;
  const wall = new THREE.Mesh(new THREE.CylinderGeometry(34, 34, 22, 64, 1, true), new THREE.MeshBasicMaterial({ map: sTex, side: THREE.BackSide, fog: false }));
  wall.position.y = 9.5; garage.add(wall);
  // néons au sol + gyrophares
  const neo = new THREE.Mesh(new THREE.TorusGeometry(9, 0.06, 6, 120), new THREE.MeshBasicMaterial({ color: '#3a78ff' })); neo.rotation.x = Math.PI / 2; neo.position.y = 0.02; garage.add(neo);
  const neo2 = new THREE.Mesh(new THREE.TorusGeometry(9.6, 0.04, 6, 120), new THREE.MeshBasicMaterial({ color: '#ff3b5c' })); neo2.rotation.x = Math.PI / 2; neo2.position.y = 0.02; garage.add(neo2);
  show.polR = new THREE.PointLight('#ff2a4a', 0, 30, 1.6); show.polR.position.set(-7, 3, -5); garage.add(show.polR);
  show.polB = new THREE.PointLight('#2a6bff', 0, 30, 1.6); show.polB.position.set(7, 3, -5); garage.add(show.polB);
  const key = new THREE.SpotLight('#fff3e0', 260, 40, 0.6, 0.6, 1.4); key.position.set(6, 12, 8); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); garage.add(key);
  const fill = new THREE.SpotLight('#9fc2ff', 140, 40, 0.7, 0.8, 1.4); fill.position.set(-9, 7, -4); garage.add(fill);
  const rim = new THREE.SpotLight('#ff3b5c', 90, 40, 0.5, 0.8, 1.4); rim.position.set(0, 6, -12); garage.add(rim);
  garage.add(new THREE.HemisphereLight('#8090b0', '#101010', 0.5));
})();
const showCache = new Map();
function showCar(id) {
  const car = D.CARS.find(c => c.id === id); const paint = car.look.color; const key = id;
  if (show.car) show.table.remove(show.car.root);
  if (!showCache.has(key)) { const m = buildCar(car.look, { paint }); m.root.traverse(o => { if (o.isMesh) o.castShadow = true; }); showCache.set(key, m); }
  show.car = showCache.get(key); show.car.root.position.y = 0.24; show.table.add(show.car.root); show.id = id;
}
function showExtra(kind) {
  if (show.extra) { show.table.remove(show.extra); show.extra = null; }
  if (show.car) show.car.root.visible = !kind;
  if (kind === 'chest') { if (!show.chest) show.chest = buildChest(); show.extra = show.chest.group; show.chest.group.position.y = 0.24; show.chest.group.scale.setScalar(1.6); show.chest.lid.rotation.x = 0; }
  if (kind === 'crown') { show.extra = buildCrown(Math.max(0, save.crown - 1)); show.extra.scale.setScalar(2.6); show.extra.position.y = 1.4; }
  if (show.extra) show.table.add(show.extra);
}
const cv = renderer.domElement;
cv.addEventListener('pointerdown', e => { if (state === 'play') return; show.drag = gX(e); show.dx0 = gX(e); show.t0 = performance.now(); show.spin = false; });
addEventListener('pointermove', e => { if (show.drag !== null) { show.angle += (gX(e) - show.drag) * 0.01; show.drag = gX(e); } });
addEventListener('pointerup', (e) => {
  if (show.drag === null) return;
  show.drag = null; setTimeout(() => { show.spin = true; }, 2500);
  const dx = gX(e) - show.dx0, fast = performance.now() - show.t0 < 380;
  if (isPhone && fast && Math.abs(dx) > 50) { show.angle -= dx * 0.01; if (screen === 'garage') stepGarage(dx < 0 ? 1 : -1); else if (screen === 'menu') stepOwned(dx < 0 ? 1 : -1); }
});
function stepGarage(d) { const i = D.CARS.findIndex(c => c.id === gSel); gSel = D.CARS[(i + d + D.CARS.length) % D.CARS.length].id; snd.click(); showCar(gSel); renderGarage(); }
function stepOwned(d) { const own = D.CARS.filter(c => save.owned.includes(c.id)); if (own.length < 2) return; const i = own.findIndex(c => c.id === save.sel); save.sel = own[(i + d + own.length) % own.length].id; D.writeSave(save); snd.click(); showCar(save.sel); renderMenu(); }
// téléphone : place l'objet au centre de la zone d'écran laissée libre par les panneaux
const _rc = (el) => {
  if (!el || el.offsetParent === null) return null;
  const r = el.getBoundingClientRect(); if (!ROT()) return r;
  const Ws = innerWidth; return { left: r.top, right: r.bottom, top: Ws - r.right, bottom: Ws - r.left }; // écran tourné → repère du jeu
};
function phoneFrame(big, land) {
  const W = VW(), H = VH(), sc = $('scr-' + screen);
  let l = 0, t = 0, r = W, bt = H;
  const tb = _rc($('topbar')); if (tb && !land) t = Math.max(t, tb.bottom);
  const tab = _rc($('tabbar')); if (tab) { if (land) l = Math.max(l, tab.right); else bt = Math.min(bt, tab.top); }
  if (land && tb) t = Math.max(t, tb.bottom * 0.5);
  if (sc) {
    const side = _rc(sc.querySelector('.side'));
    if (side) { if (land) r = Math.min(r, side.left); else bt = Math.min(bt, side.top); }
    if (screen === 'garage') { const gc = _rc($('gCars')); if (gc) { if (land) bt = Math.min(bt, gc.top); else bt = Math.min(bt, gc.top); } }
    if (screen === 'menu') {
      const pick = _rc($('menuPick')), logo = _rc(sc.querySelector('.lb-main .logo')), pane = _rc(sc.querySelector('.lb-main'));
      if (land) { if (pane) r = Math.min(r, pane.left - 8); }
      else { if (pick) bt = Math.min(bt, pick.top); if (logo) t = Math.max(t, logo.bottom); }
    }
  }
  frameCam(l, t, r, bt, big, land);
}
function frameCam(l, t, r, bt, big, land, k = 1, el = 0.3) {
  const W = VW(), H = VH();
  const rw = Math.max(80, r - l), rh = Math.max(80, bt - t);
  const tn = Math.tan(THREE.MathUtils.degToRad(gCam.fov / 2)), fit = land ? 0.74 : 0.86;
  const hw = big ? 2.6 : 3.1, hh = big ? 2.4 : 1.7;
  const d = clamp(Math.max(hw * H / (tn * rw * fit), hh * H / (tn * rh * fit)) * k, 8, 60);
  const ty = big ? 1.3 : 0.75;
  gCam.position.set(Math.sin(0.5) * Math.cos(el) * d, ty + Math.sin(el) * d, Math.cos(0.5) * Math.cos(el) * d);
  gCam.lookAt(0, ty, 0);
  gCam.setViewOffset(W, H, W / 2 - (l + r) / 2, H / 2 - (t + bt) / 2, W, H);
}
function renderShowroom(dt) {
  if (show.spin) show.angle += dt * 0.35;
  show.table.rotation.y = show.angle;
  const big = screen === 'gift' || screen === 'crown';
  const land = VW() > VH();
  const lbl = !isPhone && screen === 'menu' && document.querySelector('#scr-menu .lb-dock');
  if (isPhone) { phoneFrame(big, land); } else if (lbl && lbl.offsetParent) {
    // accueil ordinateur : la voiture au centre, entre la fiche, les missions et la barre du bas
    const lc = document.querySelector('#scr-menu .lb-car'), rr = document.querySelector('#scr-menu .lb-right');
    const lft = lc && lc.offsetParent ? lc.offsetLeft + lc.offsetWidth : 16;
    const rgt = rr && rr.offsetParent ? rr.offsetLeft : VW() - 16;
    frameCam(lft + 10, 70, rgt - 10, lbl.offsetTop - 8, false, true, 0.82, 0.2);
  } else {
    gCam.clearViewOffset();
    const narrow = VW() < 760;
    const r = narrow ? (big ? 17 : 14) : 10.5;
    const off = narrow ? 0 : (screen === 'menu' ? -2.6 : 2.6);
    gCam.position.set(Math.sin(0.5) * r + off, narrow ? 5.2 : 3.4, Math.cos(0.5) * r);
    gCam.lookAt(off, narrow ? (screen === 'garage' ? -3.4 : big ? -1.2 : -1.6) : (screen === 'garage' ? 0.1 : 0.9), 0);
  }
  show.ring.material.emissiveIntensity = 1.5 + Math.sin(gameTime * 2) * 0.5;
  { const ph = (gameTime * 1.6) % 2, fl = (x) => (x % 0.5 < 0.18 ? 1 : 0.15); show.polR.intensity = ph < 1 ? 60 * fl(ph) : 6; show.polB.intensity = ph >= 1 ? 60 * fl(ph - 1) : 6; }
  if (show.extra && show.chest && show.extra === show.chest.group) { const op = show.chest.open || 0; show.chest.lid.rotation.x += (-op * 1.9 - show.chest.lid.rotation.x) * Math.min(1, dt * 6); if (show.chest.shake > 0) { show.chest.shake -= dt; show.chest.group.rotation.z = Math.sin(gameTime * 60) * 0.06 * show.chest.shake; } else show.chest.group.rotation.z = 0; }
  if (show.extra && screen === 'crown') show.extra.rotation.y += dt * 0.6;
  gameTime += dt;
  setFlash(gameTime);
  renderer.render(garage, gCam);
}

// ---------- interface des menus ----------
function showScreen(name) {
  screen = name || '';
  document.querySelectorAll('.scr').forEach(s => s.classList.toggle('on', s.id === 'scr-' + name));
  const menus = ['menu', 'garage', 'missions', 'gift', 'crown', 'ach', 'settings'].includes(name);
  $('topbar').classList.toggle('on', menus); document.body.classList.toggle('menus', menus);
  document.querySelectorAll('#tabbar [data-tab]').forEach(b => b.classList.toggle('act', b.dataset.tab === name));
  if (name === 'menu') { showCar(save.sel); showExtra(null); renderMenu(); }
  if (name === 'garage') { gSel = gSel || save.sel; showCar(gSel); showExtra(null); renderGarage(); }
  if (name === 'missions') { showExtra(null); renderMissions(); }
  if (name === 'gift') { showExtra('chest'); renderGift(); }
  if (name === 'crown') { showExtra('crown'); renderCrown(); }
  if (name === 'ach') { showExtra(null); renderAch(); }
  if (name === 'settings') { showExtra(null); renderSettings(); }
  updateTop();
}
function updateTop() {
  $('tbGold').textContent = fmt(save.gold);
  $('tbCrown').textContent = save.crown ? `${D.CROWN[save.crown - 1].name} · or × ${String(crownMult()).replace('.', ',')}` : 'Pas encore de Couronne';
  $('tbCrown').style.setProperty('--c', save.crown ? D.CROWN[save.crown - 1].color : '#7d8594');
  refreshDaily();
  const doneN = save.daily.done.filter(Boolean).length;
  $('bdgMissions').textContent = `${doneN}/3`;
  $('bdgGift').classList.toggle('on', save.gift.last !== D.todayKey());
  $('tbMis').textContent = `${doneN}/3`; $('tbGift').classList.toggle('on', save.gift.last !== D.todayKey());
  if (isPhone) $('tbCrown').textContent = save.crown ? 'or × ' + String(crownMult()).replace('.', ',') : '';
}
function refreshDaily() {
  const k = D.todayKey();
  if (save.daily.key !== k) { save.daily = { key: k, missions: D.dailyMissions(k), prog: [0, 0, 0], done: [false, false, false], bonus: false }; D.writeSave(save); }
}
function statBars(car, up) {
  const s = D.carStats(car, up), base = car.s;
  const rows = [['Vitesse', s.spd, 62, base.spd], ['Accélération', s.acc, 32, base.acc], ['Maniabilité', s.turn, 3.4, base.turn], ['Adhérence', s.grip, 11, base.grip], ['Résistance', s.hp, 320, base.hp], ['Nitro', s.nitro, 10, base.nitro]];
  return rows.map(r => `<div class="stat"><span>${r[0]}</span><div class="bar"><i style="width:${clamp(r[3] / r[2] * 100, 4, 100)}%"></i><u style="width:${clamp((r[1] - r[3]) / r[2] * 100, 0, 100)}%"></u></div><b>${r[0] === 'Vitesse' ? Math.round(r[1] * 3.6) + ' km/h' : r[0] === 'Résistance' ? Math.round(r[1]) : r[0] === 'Nitro' ? r[1].toFixed(1).replace('.', ',') + ' s' : Math.round(r[1] / r[2] * 100)}</b></div>`).join('');
}
function renderMenu() {
  const car = selCar();
  $('menuCarName').textContent = car.name;
  $('menuCarRar').textContent = D.RARITY[car.rar].name; $('menuCarRar').style.setProperty('--c', D.RARITY[car.rar].color);
  $('menuStats').innerHTML = statBars(car, save.up[car.id]);
  const b = []; if (save.boosts.shield) b.push(`${save.boosts.shield} bouclier`); if (save.boosts.nitro) b.push(`${save.boosts.nitro} nitro+`);
  $('menuBoosts').textContent = b.length ? 'Boosts pour la prochaine partie : ' + b.join(', ') : '';
  const st = D.carStats(car, save.up[car.id]);
  $('mpName').textContent = car.name; $('mpRar').textContent = D.RARITY[car.rar].name; $('mpRar').style.setProperty('--c', D.RARITY[car.rar].color);
  $('mpStats').textContent = `${Math.round(st.spd * 3.6)} km/h · ${Math.round(st.hp)} PV · Nitro ${st.nitro.toFixed(1).replace('.', ',')} s`;
  const nOwn = save.owned.length; $('mpPrev').disabled = $('mpNext').disabled = nOwn < 2;
  const best = save.scores[0]; $('menuBest').textContent = best ? `Meilleur score : ${fmt(best.s)}` : 'Aucune partie jouée';
  // accueil ordinateur
  if (!isPhone) {
    refreshDaily(); const dm = save.daily, doneN = dm.done.filter(Boolean).length;
    $('lbGarage').textContent = `${save.owned.length} / ${D.CARS.length} voitures`;
    $('lbMis').textContent = doneN >= 3 ? 'Toutes faites !' : `${doneN} / 3 faites`;
    const giftOk = save.gift.last !== D.todayKey();
    $('lbGift').textContent = giftOk ? 'Disponible !' : `Dans ${untilMidnight()}`;
    $('lbGift').classList.toggle('hot', giftOk);
    $('lbCrown').textContent = save.crown ? `${['Bronze', 'Argent', 'Or'][save.crown - 1] || ''} · or × ${String(crownMult()).replace('.', ',')}` : 'Multiplie ton or';
    $('lbAch').textContent = `${Object.keys(save.ach).filter(k => save.ach[k]).length} / ${D.ACHIEVEMENTS.length} succès`;
    $('lbSet').textContent = 'Son et qualité';
    $('lbMisT').textContent = `${doneN}/3`;
    $('lbMisList').innerHTML = dm.missions.map((m, i) => { const p = Math.min(1, dm.prog[i] / m.n); return `<div class="lm ${dm.done[i] ? 'done' : ''}"><div><span>${esc(m.text)}</span><em>+${fmt(m.rw)}</em></div><div class="bar"><i style="width:${p * 100}%"></i></div></div>`; }).join('');
    $('lbBest').textContent = best ? fmt(best.s) : '—';
    const sv = Math.round(save.rec.bestSurvive || 0); $('lbSurv').textContent = `${Math.floor(sv / 60)}:${String(sv % 60).padStart(2, '0')}`;
    $('lbRuns').textContent = fmt(save.runs || 0);
  }
}
let gSel = null;
function renderGarage() {
  const car = D.CARS.find(c => c.id === gSel), owned = save.owned.includes(car.id), up = save.up[car.id] || {};
  $('gCars').innerHTML = D.CARS.map(c => `<button class="ccard ${c.id === gSel ? 'sel' : ''} ${save.owned.includes(c.id) ? 'own' : ''}" data-id="${c.id}" style="--c:${D.RARITY[c.rar].color}"><i style="background:${c.look.color}"></i><b>${esc(c.name)}</b><small>${save.owned.includes(c.id) ? (c.id === save.sel ? 'Sélectionnée' : 'Possédée') : fmt(c.price) + ' or'}</small></button>`).join('');
  $('gName').textContent = car.name; $('gRar').textContent = D.RARITY[car.rar].name; $('gRar').style.setProperty('--c', D.RARITY[car.rar].color);
  $('gDesc').textContent = car.desc;
  $('gStats').innerHTML = statBars(car, up);
  const act = $('gAction');
  if (!owned) { act.textContent = `Acheter · ${fmt(car.price)} or`; act.disabled = save.gold < car.price; act.dataset.do = 'buy'; }
  else if (save.sel === car.id) { act.textContent = 'Voiture sélectionnée'; act.disabled = true; act.dataset.do = ''; }
  else { act.textContent = 'Choisir cette voiture'; act.disabled = false; act.dataset.do = 'sel'; }
  $('gOwnOnly').hidden = !owned;
  $('gUps').innerHTML = D.UPGRADES.map(u => { const l = up[u.k] || 0, cost = D.upgradeCost(car, l); return `<div class="up"><div><b>${u.name}</b><small>${u.desc}</small></div><div class="pips">${Array.from({ length: 5 }, (_, i) => `<i class="${i < l ? 'on' : ''}"></i>`).join('')}</div><button data-u="${u.k}" ${l >= 5 || save.gold < cost ? 'disabled' : ''}>${l >= 5 ? 'Max' : '+ ' + fmt(cost)}</button></div>`; }).join('');
  const sel = $('gCars').querySelector('.sel'); if (sel) sel.scrollIntoView({ block: 'nearest', inline: 'nearest' });
}
$('mpPrev').addEventListener('click', () => stepOwned(-1)); $('mpNext').addEventListener('click', () => stepOwned(1));
$('gCars').addEventListener('click', e => { const b = e.target.closest('.ccard'); if (!b) return; snd.click(); gSel = b.dataset.id; showCar(gSel); renderGarage(); });
$('gAction').addEventListener('click', () => {
  const car = D.CARS.find(c => c.id === gSel), act = $('gAction').dataset.do;
  if (act === 'buy' && save.gold >= car.price) { save.gold -= car.price; save.owned.push(car.id); save.sel = car.id; snd.buy(); toast(`${car.name} est à toi !`, 'gold'); if (save.owned.length >= 5) unlock('garage5'); }
  if (act === 'sel') { save.sel = car.id; snd.click(); }
  D.writeSave(save); renderGarage(); updateTop();
});
$('gUps').addEventListener('click', e => {
  const b = e.target.closest('button[data-u]'); if (!b) return; const car = D.CARS.find(c => c.id === gSel);
  const up = save.up[car.id] ||= {}; const l = up[b.dataset.u] || 0, cost = D.upgradeCost(car, l);
  if (l < 5 && save.gold >= cost) { save.gold -= cost; up[b.dataset.u] = l + 1; snd.buy(); D.writeSave(save); renderGarage(); updateTop(); }
});
function untilMidnight() { const n = new Date(), m = new Date(n); m.setHours(24, 0, 0, 0); const s = Math.floor((m - n) / 1000); return `${Math.floor(s / 3600)} h ${String(Math.floor(s / 60) % 60).padStart(2, '0')} min`; }
function renderMissions() {
  refreshDaily(); const dm = save.daily;
  $('mList').innerHTML = dm.missions.map((m, i) => { const p = Math.min(1, dm.prog[i] / m.n); return `<div class="mission ${dm.done[i] ? 'done' : ''}"><div class="mt"><b>${esc(m.text)}</b><span>+${m.rw} or</span></div><div class="bar"><i style="width:${p * 100}%"></i></div><small>${dm.done[i] ? 'Terminée, récompense versée' : `${fmtProg(m, dm.prog[i])} / ${fmtProg(m, m.n)}${m.mode === 'run' ? ' (en une partie)' : ''}`}</small></div>`; }).join('');
  $('mBonus').textContent = dm.bonus ? `Bonus des 3 missions versé : +${D.MISSION_BONUS} or` : `Termine les 3 missions pour un bonus de ${D.MISSION_BONUS} or`;
  $('mReset').textContent = `Nouvelles missions dans ${untilMidnight()}`;
}
function renderGift() {
  const today = D.todayKey(), g = save.gift, opened = g.last === today;
  const y = new Date(); y.setDate(y.getDate() - 1);
  const streak = opened ? g.streak : (g.last === D.todayKey(y) ? g.streak : 0);
  const dayIdx = opened ? (g.streak - 1) % 7 : streak % 7;
  $('giftDays').innerHTML = D.GIFTS.map((gf, i) => `<div class="gday ${i < dayIdx || (opened && i === dayIdx) ? 'got' : ''} ${i === dayIdx ? 'today' : ''} ${i === 6 ? 'big' : ''}"><small>Jour ${i + 1}</small><b>${fmt(gf.gold)}</b><em>${gf.boost === 'shield' ? '+ bouclier' : gf.boost === 'nitro' ? '+ nitro' : 'or'}</em></div>`).join('');
  const btn = $('giftBtn');
  btn.disabled = opened; btn.textContent = opened ? `Prochain cadeau dans ${untilMidnight()}` : 'Ouvrir le cadeau';
  $('giftInfo').textContent = opened ? `Série : ${g.streak} jour${g.streak > 1 ? 's' : ''} d’affilée. Reviens demain pour la suite !` : `Série actuelle : ${streak} jour${streak > 1 ? 's' : ''}. Reviens chaque jour : le 7ᵉ cadeau est énorme.`;
  if (show.chest) show.chest.open = opened ? 1 : 0;
}
$('giftBtn').addEventListener('click', () => {
  const today = D.todayKey(), g = save.gift; if (g.last === today) return;
  const y = new Date(); y.setDate(y.getDate() - 1);
  g.streak = g.last === D.todayKey(y) ? g.streak + 1 : 1; g.last = today;
  const gf = D.GIFTS[(g.streak - 1) % 7];
  save.gold += gf.gold; if (gf.boost) save.boosts[gf.boost] = (save.boosts[gf.boost] || 0) + 1;
  D.writeSave(save); snd.init(); snd.buy();
  if (show.chest) { show.chest.shake = 1; setTimeout(() => { show.chest.open = 1; for (let i = 0; i < 1; i++); $('giftReward').innerHTML = `<b>+${fmt(gf.gold)} or</b>${gf.boost ? `<span>+ 1 boost ${gf.boost === 'shield' ? 'bouclier' : 'nitro'}</span>` : ''}`; $('giftReward').classList.add('on'); setTimeout(() => $('giftReward').classList.remove('on'), 2600); updateTop(); }, 900); }
  renderGift();
});
function renderCrown() {
  const rec = save.rec;
  $('crMult').textContent = save.crown ? `Ta maîtrise : ${D.CROWN[save.crown - 1].name}. Tout l’or gagné est multiplié par ${String(crownMult()).replace('.', ',')}.` : 'Aucune Couronne pour l’instant. Chaque Couronne multiplie tout l’or que tu gagnes.';
  $('crTiers').innerHTML = D.CROWN.map((c, i) => { const [v, n] = c.prog(rec); const got = save.crown > i, locked = save.crown < i; return `<div class="tier ${got ? 'got' : ''} ${locked ? 'locked' : ''}" style="--c:${c.color}"><div class="tt"><b>${c.name}</b><span>or × ${String(c.mult).replace('.', ',')}</span></div><p>${c.goal}</p><div class="bar"><i style="width:${Math.min(100, v / n * 100)}%"></i></div><small>${got ? 'Obtenue' : locked ? 'Débloque d’abord la Couronne précédente' : `Record : ${Math.floor(v)} s / ${n} s`}</small></div>`; }).join('');
}
function renderAch() {
  $('achList').innerHTML = D.ACHIEVEMENTS.map(a => `<div class="ach ${save.ach[a.id] ? 'got' : ''}"><b>${a.name}</b><small>${a.txt}</small></div>`).join('');
  $('scoreList').innerHTML = save.scores.length ? save.scores.map((s, i) => `<tr><td>${i + 1}</td><td>${fmt(s.s)}</td><td>${Math.floor(s.t / 60)}:${String(s.t % 60).padStart(2, '0')}</td><td>${esc(s.car)}</td></tr>`).join('') : '<tr><td colspan="4">Joue une partie pour entrer au classement.</td></tr>';
}
function renderSettings() {
  document.querySelectorAll('#setQuality button').forEach(b => b.classList.toggle('sel', b.dataset.q === save.set.quality));
  $('setSound').checked = save.set.sound; $('setMusic').checked = save.set.music;
  $('setVibe').checked = save.set.vibe;
}
$('setQuality').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; save.set.quality = b.dataset.q; D.writeSave(save); renderSettings(); $('setNote').textContent = 'La qualité sera appliquée au prochain chargement de la page.'; });
$('setVibe').addEventListener('change', e => { save.set.vibe = e.target.checked; D.writeSave(save); if (e.target.checked) buzz(30); });
$('setSound').addEventListener('change', e => { save.set.sound = e.target.checked; snd.setOn(e.target.checked); D.writeSave(save); });
$('setMusic').addEventListener('change', e => { save.set.music = e.target.checked; snd.setMusic(e.target.checked); D.writeSave(save); });
let resetArm = false;
$('setReset').addEventListener('click', () => {
  if (!resetArm) { resetArm = true; $('setReset').textContent = 'Confirmer : tout effacer ?'; setTimeout(() => { resetArm = false; $('setReset').textContent = 'Effacer la sauvegarde'; }, 3000); return; }
  const q = save.set.quality; save = D.defaultSave(); save.set.quality = q; D.writeSave(save); resetArm = false; $('setReset').textContent = 'Effacer la sauvegarde'; gSel = null; showScreen('menu');
});
$('setTuto').addEventListener('click', () => { save.tuto = false; save.hints = 0; D.writeSave(save); $('setNote').textContent = 'Le tutoriel s’affichera au début de la prochaine partie.'; });

// navigation
document.addEventListener('click', e => {
  const b = e.target.closest('[data-go]'); if (!b) return;
  snd.init(); snd.click();
  const go = b.dataset.go;
  if (go !== 'resume') { noterPartie(); crediterPartie(); }   // quitter ou recommencer depuis la pause garde les gains
  if (go === 'play') startRun();
  else if (go === 'resume') { state = 'play'; showScreen(null); document.body.classList.add('playing'); }
  else if (go === 'quit') { state = 'menu'; snd.engine(0, 0, false, false); snd.siren(0, 0); snd.skid(0); document.body.classList.remove('playing'); showScreen('menu'); }
  else { state = 'menu'; snd.engine(0, 0, false, false); snd.siren(0, 0); snd.skid(0); document.body.classList.remove('playing'); showScreen(go); }
});
$('btnPause').addEventListener('click', () => pause());
$('tutoGo').addEventListener('click', () => { save.tuto = true; D.writeSave(save); $('tuto').classList.remove('on'); state = 'play'; snd.init(); });
function pause() { if (state !== 'play') return; touchSteer = 0; document.querySelectorAll('#touch .zone').forEach(z => z.clearAll && z.clearAll()); for (const k in keys) keys[k] = false; document.querySelectorAll('#touch .on').forEach(b => b.classList.remove('on')); state = 'pause'; showScreen('pause'); snd.engine(0, 0, false, false); snd.siren(0, 0); snd.skid(0); }

// clavier
const KMAP = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down', KeyA: 'a', KeyD: 'd', KeyW: 'w', KeyS: 's', Space: 'hb', ShiftLeft: 'nitro', ShiftRight: 'nitro' };
addEventListener('keydown', e => {
  const bi = ['Digit1', 'Digit2', 'Digit3', 'Digit4'].indexOf(e.code); if (bi >= 0 && state === 'play') { useBoost(BK[bi]); return; }
  const k = KMAP[e.code]; if (k) { keys[k] = true; if (state === 'play') e.preventDefault(); }
  if ((e.code === 'Escape' || e.code === 'KeyP')) { if (state === 'play') pause(); else if (state === 'pause' && screen === 'pause') { state = 'play'; showScreen(null); } }
  if ((e.code === 'Enter' || e.code === 'NumpadEnter') && state === 'menu' && screen === 'menu' && !e.repeat) { e.preventDefault(); snd.init(); snd.click(); startRun(); return; }
  if (screen === 'menu' && state === 'menu' && (e.code === 'ArrowLeft' || e.code === 'ArrowRight') && !e.repeat) stepOwned(e.code === 'ArrowLeft' ? -1 : 1);
  if (e.code === 'KeyM') { save.set.sound = !save.set.sound; snd.setOn(save.set.sound); D.writeSave(save); }
});
addEventListener('keyup', e => { const k = KMAP[e.code]; if (k) keys[k] = false; });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; if (state === 'play') pause(); });
document.addEventListener('pointerdown', () => snd.init(), { passive: true, capture: true });
// tactile : moitié gauche de l'écran = tourner à gauche, moitié droite = tourner à droite
for (const [cls, k] of [['l', 'left'], ['r', 'right']]) {
  const zone = document.querySelector('#touch .zone.' + cls), arrow = document.querySelector('#touch .tarrow.' + cls), ids = new Set();
  const sync = () => { const on = ids.size > 0; if (on !== !!keys[k]) { keys[k] = on; if (on) buzz(8); } arrow.classList.toggle('on', on); };
  zone.addEventListener('pointerdown', e => { e.preventDefault(); ids.add('p' + e.pointerId); try { zone.setPointerCapture(e.pointerId); } catch (er) { /* ignoré */ } snd.init(); sync(); });
  const endP = e => { ids.delete('p' + e.pointerId); sync(); };
  for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) zone.addEventListener(ev, endP);
  // secours si le navigateur n'envoie que des événements tactiles
  zone.addEventListener('touchstart', e => { e.preventDefault(); for (const t of e.changedTouches) ids.add('t' + t.identifier); snd.init(); sync(); }, { passive: false });
  const endT = e => { for (const t of e.changedTouches) ids.delete('t' + t.identifier); sync(); };
  zone.addEventListener('touchend', endT); zone.addEventListener('touchcancel', endT);
  zone.addEventListener('contextmenu', e => e.preventDefault());
  zone.clearAll = () => { ids.clear(); sync(); };
}
// tactile : boutons
let touchSteer = 0;
const touchMap = { left: 'left', right: 'right', gas: 'up', brake: 'down', nitro: 'nitro', hb: 'hb' };
document.querySelectorAll('#touch [data-k]').forEach(b => {
  const k = touchMap[b.dataset.k];
  const on = (e) => { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch (er) { /* ignoré */ } keys[k] = true; b.classList.add('on'); snd.init(); buzz(8); };
  const off = (e) => { e.preventDefault(); keys[k] = false; b.classList.remove('on'); };
  b.addEventListener('pointerdown', on); b.addEventListener('pointerup', off); b.addEventListener('pointercancel', off); b.addEventListener('lostpointercapture', off);
  b.addEventListener('contextmenu', e => e.preventDefault());
});
if (isTouch) document.body.classList.add('touch');
addEventListener('touchstart', () => document.body.classList.add('touch'), { once: true, passive: true });
// pas de zoom, pas de menu contextuel, pas de rebond
document.addEventListener('gesturestart', e => e.preventDefault());
document.addEventListener('contextmenu', e => { if (isPhone) e.preventDefault(); });
document.addEventListener('touchmove', e => { if (isPhone && !e.target.closest('.side, #gCars')) e.preventDefault(); }, { passive: false });
// plein écran
(function () {
  const b = $('tbFull'); const de = document.documentElement;
  if (!(document.fullscreenEnabled || document.webkitFullscreenEnabled)) { b.style.display = 'none'; return; }
  b.addEventListener('click', () => {
    snd.init();
    if (document.fullscreenElement || document.webkitFullscreenElement) { (document.exitFullscreen || document.webkitExitFullscreen).call(document).catch?.(() => {}); return; }
    const req = de.requestFullscreen || de.webkitRequestFullscreen;
    try { const pr = req.call(de); if (pr && pr.then) pr.then(() => { try { window.screen.orientation && window.screen.orientation.lock && window.screen.orientation.lock('landscape').catch(() => {}); } catch (e2) { /* ignoré */ } }); if (pr && pr.catch) pr.catch(() => toast('Le plein écran n’est pas disponible ici.', 'blue')); } catch (er) { toast('Le plein écran n’est pas disponible ici.', 'blue'); }
  });
})();

// ---------- boucle principale ----------
let last = performance.now(), mmT = 0, hudT = 0;
function frame(now) {
  requestAnimationFrame(frame);
  let dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (state === 'loading') return;
  if (state === 'menu' || ((state === 'pause' || state === 'over') && screen !== 'pause' && screen !== 'over' && screen)) { renderShowroom(dt); return; }
  if (slowT > 0) { slowT -= dt; dt *= 0.35; }
  dt *= timeScale;
  if (state === 'play') {
    const steps = dt > 0.025 ? 2 : 1;
    for (let i = 0; i < steps; i++) update(dt / steps);
    updateTraffic(dt); updatePeds(dt);
    if ((mmT -= dt) <= 0) { mmT = 0.06; drawMinimap(); }
    if ((hudT -= dt) <= 0) { hudT = 0.08; updateHud(); }
  } else if (state === 'ending') {
    run.endT -= dt / timeScale; gameTime += dt; updateTraffic(dt);
    for (const o of cops) if (!o.wreck) { drive(o, 0, 0, false, false, dt); city.collide(o, o.r); }
    P.vx *= 0.95; P.vz *= 0.95; P.x += P.vx * dt; P.z += P.vz * dt;
    if (run.endT <= 0) finishRun();
  }
  setFlash(gameTime);
  smoke.update(dt); sparks.update(dt); city.update(dt, night, P.x, P.z);
  updateCamera(Math.max(dt, 0.001));
  renderWorld(dt);
  renderer.render(scene, camera);
}

// ---------- démarrage ----------
(async function boot() {
  try {
    setLoad('Construction des véhicules…', 15); await tick();
    buildTemplates();
    setLoad('Construction de la ville…', 40); await tick();
    city = buildCity(scene, Q, D.rngFrom(20261208));
    setLoad('Circulation et passants…', 75); await tick();
    makeTraffic(); makePeds(); buildPlayer();
    P.x = 8 * B + LANE[0]; P.z = 8 * B + B / 2;
    setLoad('Préparation du garage…', 90); await tick();
    // pré-compilation des shaders
    updateSky(); renderer.compile(scene, camera); showCar(save.sel); renderer.compile(garage, gCam);
    setLoad('Prêt !', 100); await tick();
    $('loading').classList.add('done');
    state = 'menu'; refreshDaily(); showScreen('menu');
    if (save.gift.last !== D.todayKey()) toast('Ton cadeau du jour t’attend !', 'gold');
    window.__game = { get state() { return state; }, P, get cops() { return cops; }, traffic, get run() { return run; }, keys, startRun, city, TPL, show, showCar, spawnCop, showScreen, camera, get heli() { return heli; },
      setTod(v) { tod = v; }, isPhone, sim(sec, ai) { const dt = 1 / 60; for (let i = 0; i < sec * 60 && state === 'play'; i++) { if (ai) ai(i * dt); update(dt); updateTraffic(dt); } if (state === 'ending') finishRun(); }, info: () => renderer.info.render };
  } catch (err) {
    console.error(err);
    setLoad('Erreur de chargement : ' + err.message, 100);
  }
})();
requestAnimationFrame(frame);
