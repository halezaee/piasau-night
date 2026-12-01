import * as THREE from 'three';
import { buildWorld, HX, HZ } from './world.js';
import { MAP } from './mapdata.js';
import { STR } from './i18n.js';
import { Sound } from './audio.js';

const $ = id => document.getElementById(id);
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const qs = new URLSearchParams(location.search);
const DEBUG = qs.has('debug');
const isTouch = matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;

// ---------- language ----------
let lang = localStorage.getItem('pn_lang') || 'ms', L = STR[lang];
function applyLang() {
  L = STR[lang]; document.documentElement.lang = lang;
  document.querySelectorAll('[data-t]').forEach(el => { const v = L[el.dataset.t]; if (typeof v === 'string') el.textContent = v; });
  $('howtext').textContent = isTouch ? L.howTouch : L.howKeys;
  $('lms').classList.toggle('sel', lang === 'ms'); $('len').classList.toggle('sel', lang === 'en');
  $('bTorch').textContent = L.torch; $('bRun').textContent = L.run; $('bTake').textContent = L.take; $('takeKey').textContent = L.takeKey;
  document.title = L.title + ' · ' + (lang === 'ms' ? 'Piasau Night' : 'Malam di Piasau');
}
$('lms').onclick = () => { lang = 'ms'; localStorage.setItem('pn_lang', lang); applyLang(); };
$('len').onclick = () => { lang = 'en'; localStorage.setItem('pn_lang', lang); applyLang(); };
applyLang();
let sens = parseFloat(localStorage.getItem('pn_sens') || '1'); $('sens').value = sens;
$('sens').oninput = e => { sens = parseFloat(e.target.value); localStorage.setItem('pn_sens', sens); };

// ---------- renderer / scene ----------
const canvas = $('gl');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
let pr = Math.min(window.devicePixelRatio || 1, 1.5); renderer.setPixelRatio(pr);
renderer.setSize(innerWidth, innerHeight, false);
const scene = new THREE.Scene();
const FOG = new THREE.Color(0x05070b);
scene.background = FOG; scene.fog = new THREE.FogExp2(FOG, 0.052);
const camera = new THREE.PerspectiveCamera(72, innerWidth / innerHeight, 0.08, 95);
camera.rotation.order = 'YXZ'; scene.add(camera);
scene.add(new THREE.HemisphereLight(0x46587e, 0x14110c, 1.7));
const moon = new THREE.DirectionalLight(0x5868a0, 0.25); moon.position.set(-40, 80, 30); scene.add(moon);
const torch = new THREE.SpotLight(0xfff0d6, 26, 46, 0.5, 0.5, 1.35);
torch.position.set(0.22, -0.18, 0.1); camera.add(torch); torch.target.position.set(0.0, -0.17, -6); camera.add(torch.target);

const W = buildWorld(scene);
const snd = new Sound();

// ---------- creature: Hantu Tinggi ----------
function makeCreature() {
  const g = new THREE.Group();
  const skin = new THREE.MeshLambertMaterial({ color: 0xd8d3c6, emissive: 0x3c3a34 });
  const cloth = new THREE.MeshLambertMaterial({ color: 0xbab29c, emissive: 0x2a2822, side: THREE.DoubleSide });
  const black = new THREE.MeshBasicMaterial({ color: 0x000000 });
  const hairM = new THREE.MeshLambertMaterial({ color: 0x060606, side: THREE.DoubleSide });
  const add = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0, parent = g) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); parent.add(m); return m; };
  for (const s of [-1, 1]) { add(new THREE.CylinderGeometry(0.04, 0.06, 1.5, 5), skin, s * 0.13, 0.75, 0, 0, 0, s * 0.03); add(new THREE.BoxGeometry(0.09, 0.04, 0.24), skin, s * 0.14, 0.02, 0.07); }
  const sh = new THREE.CylinderGeometry(0.26, 0.6, 1.95, 9, 3, true); const pa = sh.attributes.position;
  for (let i = 0; i < pa.count; i++) if (pa.getY(i) < -0.9) { pa.setY(i, pa.getY(i) + Math.random() * 0.45); pa.setX(i, pa.getX(i) * (0.85 + Math.random() * 0.3)); }
  sh.computeVertexNormals(); add(sh, cloth, 0, 2.15, 0);
  add(new THREE.IcosahedronGeometry(0.3, 1), cloth, 0, 3.08, 0).scale.set(1.45, 0.45, 0.8);
  add(new THREE.CylinderGeometry(0.045, 0.06, 0.5, 5), skin, 0.03, 3.33, 0.02, 0, 0, -0.22);
  const head = new THREE.Group(); head.position.set(0.1, 3.66, 0.04); head.rotation.z = -0.38; g.add(head);
  add(new THREE.SphereGeometry(0.15, 9, 7), skin, 0, 0, 0, 0, 0, 0, head).scale.set(1, 1.6, 1.05);
  add(new THREE.SphereGeometry(0.032, 6, 4), black, -0.055, 0.04, 0.135, 0, 0, 0, head).scale.set(1, 1.6, 0.6);
  add(new THREE.SphereGeometry(0.032, 6, 4), black, 0.055, 0.04, 0.135, 0, 0, 0, head).scale.set(1, 1.6, 0.6);
  add(new THREE.SphereGeometry(0.045, 6, 4), black, 0, -0.13, 0.13, 0, 0, 0, head).scale.set(0.9, 2.4, 0.5);
  for (let i = 0; i < 9; i++) { const a = -1.9 + i * 0.47; const h = add(new THREE.PlaneGeometry(0.09, 1.0 + (i % 3) * 0.2), hairM, Math.sin(a) * 0.14, -0.35, Math.cos(a) * 0.1 - 0.02, 0, a, 0, head); h.geometry.translate(0, 0.0, 0); }
  const arms = [];
  for (const s of [-1, 1]) {
    const a = new THREE.Group(); a.position.set(s * 0.42, 3.02, 0); g.add(a); arms.push(a);
    add(new THREE.CylinderGeometry(0.035, 0.04, 1.15, 5), skin, 0, -0.57, 0, 0, 0, s * 0.06, a);
    add(new THREE.CylinderGeometry(0.03, 0.035, 1.05, 5), skin, s * 0.07, -1.65, 0.08, -0.12, 0, 0, a);
    for (let f = 0; f < 4; f++) add(new THREE.CylinderGeometry(0.012, 0.006, 0.34, 3), skin, s * 0.07 + (f - 1.5) * 0.025, -2.32, 0.12, -0.15 + f * 0.05, 0, 0, a);
  }
  g.userData = { head, arms };
  return g;
}
const creature = makeCreature(); creature.visible = false; scene.add(creature);
const CHEAD = 3.4; // height of the part you "look at"

// ---------- state ----------
const S = { mode: 'menu', pages: 0, time: 0, batt: 100, stam: 100, torch: true, run: false, exhausted: false, static: 0, near: 0 };
const P = { x: 0, z: 0, yaw: 0, pitch: 0, bob: 0, stepAcc: 0 };
const C = { active: false, x: 0, z: -9999, timer: 8, look: 0, seenCd: 0, wasVis: false, vis: false, scareT: 0 };

function startPos() {
  const [x, z, ry] = MAP.landmarks.busstop;
  P.x = x + Math.sin(ry) * 3.2; P.z = z + Math.cos(ry) * 3.2;
  const [bx, bz] = MAP.landmarks.beetech; P.yaw = Math.atan2(-(bx - P.x), -(bz - P.z)); P.pitch = 0;
}
function reset() {
  Object.assign(S, { pages: 0, time: 0, batt: 100, stam: 100, torch: true, run: false, exhausted: false, static: 0, near: 0 });
  Object.assign(C, { active: false, x: 0, z: -9999, timer: 8, look: 0, seenCd: 0, wasVis: false, vis: false });
  creature.visible = false; creature.scale.setScalar(1);
  for (const p of W.pages) { p.taken = false; p.mesh.visible = true; }
  startPos(); camera.fov = 72; camera.updateProjectionMatrix();
  $('bTorch').classList.add('on'); $('bRun').classList.remove('on');
  updHud(); $('note').style.opacity = 0; $('red').style.opacity = 0;
}

// ---------- UI ----------
function show(id) { for (const s of ['menu', 'pause', 'over', 'win']) $(s).classList.toggle('on', s === id); }
function updHud() {
  $('pages').textContent = L.pages(S.pages);
  $('batt').firstChild.style.width = S.batt + '%'; $('batt').firstChild.style.background = S.batt < 15 ? '#c84' : '#d8c87a';
  $('stam').firstChild.style.width = S.stam + '%';
}
let toastT = 0, noteT = 0;
function toast(t, dur = 3) { $('toast').textContent = t; $('toast').style.opacity = 1; toastT = dur; }
function goFull() {
  const el = document.documentElement, rq = el.requestFullscreen || el.webkitRequestFullscreen;
  if (isTouch && rq && !document.fullscreenElement) {
    try { const r = rq.call(el, { navigationUI: 'hide' }); if (r && r.then) r.then(() => screen.orientation && screen.orientation.lock && screen.orientation.lock('landscape').catch(() => {})).catch(() => {}); } catch (e) {}
  }
}
function play() {
  const fd = $('fade'); fd.style.transition = 'opacity 1.2s'; fd.style.background = '#000';
  snd.init(); goFull(); show(null);
  $('hud').style.display = 'block'; $('touchui').style.display = isTouch ? 'block' : 'none';
  S.mode = 'play'; $('fade').style.opacity = 0;
  if (!isTouch && canvas.requestPointerLock) { try { const r = canvas.requestPointerLock(); if (r && r.catch) r.catch(() => {}); } catch (e) {} }
  clock.getDelta();
}
$('start').onclick = () => { reset(); play(); toast(L.find, 4); };
$('retry').onclick = () => { reset(); play(); toast(L.find, 3); };
$('again').onclick = () => { reset(); play(); toast(L.find, 3); };
$('resume').onclick = () => play();
const toMenu = () => { S.mode = 'menu'; $('hud').style.display = 'none'; $('touchui').style.display = 'none'; show('menu'); };
$('toMenu').onclick = toMenu; $('overMenu').onclick = toMenu;
function pause() { if (S.mode !== 'play') return; S.mode = 'paused'; show('pause'); resetInput(); }
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
document.addEventListener('pointerlockchange', () => { if (!document.pointerLockElement && S.mode === 'play' && !isTouch) pause(); });

// ---------- input ----------
const keys = {};
const joy = { id: null, ox: 0, oy: 0, x: 0, y: 0 }, look = { id: null, lx: 0, ly: 0 };
function resetInput() { for (const k in keys) keys[k] = false; joy.id = null; joy.x = joy.y = 0; look.id = null; $('joy').style.display = 'none'; }
addEventListener('keydown', e => {
  keys[e.code] = true;
  if (S.mode !== 'play') return;
  if (e.code === 'KeyF') toggleTorch();
  if (e.code === 'KeyE') tryTake();
  if (e.code === 'Escape') pause();
});
addEventListener('keyup', e => { keys[e.code] = false; });
addEventListener('mousemove', e => { if (S.mode === 'play' && document.pointerLockElement) { P.yaw -= e.movementX * 0.0022 * sens; P.pitch = clamp(P.pitch - e.movementY * 0.0022 * sens, -1.35, 1.35); } });
canvas.addEventListener('mousedown', () => { if (S.mode === 'play' && !isTouch) { if (!document.pointerLockElement) canvas.requestPointerLock(); else tryTake(); } });
const tui = $('touchui');
tui.addEventListener('pointerdown', e => {
  if (e.target !== tui) return; e.preventDefault();
  if (e.clientX < innerWidth * 0.45 && joy.id === null) { joy.id = e.pointerId; joy.ox = e.clientX; joy.oy = e.clientY; joy.x = joy.y = 0; const j = $('joy'); j.style.left = e.clientX + 'px'; j.style.top = e.clientY + 'px'; j.style.display = 'block'; $('knob').style.transform = ''; }
  else if (look.id === null) { look.id = e.pointerId; look.lx = e.clientX; look.ly = e.clientY; }
}, { passive: false });
tui.addEventListener('pointermove', e => {
  if (e.pointerId === joy.id) { let dx = e.clientX - joy.ox, dy = e.clientY - joy.oy; const d = Math.hypot(dx, dy), R = 55; if (d > R) { dx *= R / d; dy *= R / d; } joy.x = dx / R; joy.y = dy / R; $('knob').style.transform = `translate(${dx}px,${dy}px)`; }
  else if (e.pointerId === look.id) { const dx = e.clientX - look.lx, dy = e.clientY - look.ly; look.lx = e.clientX; look.ly = e.clientY; if (S.mode === 'play') { P.yaw -= dx * 0.0055 * sens; P.pitch = clamp(P.pitch - dy * 0.0055 * sens, -1.3, 1.3); } }
}, { passive: false });
const endPtr = e => { if (e.pointerId === joy.id) { joy.id = null; joy.x = joy.y = 0; $('joy').style.display = 'none'; } if (e.pointerId === look.id) look.id = null; };
tui.addEventListener('pointerup', endPtr); tui.addEventListener('pointercancel', endPtr);
const tap = (id, fn) => $(id).addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); fn(); });
tap('bTorch', () => toggleTorch()); tap('bRun', () => { S.run = !S.run; $('bRun').classList.toggle('on', S.run); }); tap('bTake', () => tryTake()); tap('bPause', () => pause());
function toggleTorch() { S.torch = !S.torch; snd.click(); $('bTorch').classList.toggle('on', S.torch); }

// ---------- pages ----------
const _f = new THREE.Vector3(), _d = new THREE.Vector3(), _p = new THREE.Vector3();
let takeable = null;
function findTakeable() {
  camera.getWorldDirection(_f); takeable = null; let best = 9;
  for (const p of W.pages) {
    if (p.taken) continue; _d.subVectors(p.pos, camera.position); const d = _d.length(); if (d > 2.6) continue;
    _d.normalize(); if (_f.dot(_d) > 0.72 && d < best) { best = d; takeable = p; }
  }
  $('bTake').style.display = takeable && isTouch ? 'flex' : 'none';
  $('takeKey').style.display = takeable && !isTouch ? 'block' : 'none';
}
function tryTake() {
  if (!takeable || S.mode !== 'play') return;
  takeable.taken = true; takeable.mesh.visible = false; S.pages++; S.batt = Math.min(100, S.batt + 12);
  snd.pageSting(); updHud();
  $('note').innerHTML = `“${L.notes[S.pages - 1]}”<small>${L.pages(S.pages)} · ${L.lm[takeable.lm] || ''}</small>`; $('note').style.opacity = 1; noteT = 4;
  takeable = null; $('bTake').style.display = 'none'; $('takeKey').style.display = 'none';
  if (!C.active) activateCreature();
  else C.timer = Math.min(C.timer, 2.5);
  if (S.pages >= 8) win();
}

// ---------- creature AI ----------
function activateCreature() { C.active = true; creature.visible = true; teleport(true); C.timer = 6; }
function teleport(far = false) {
  const n = S.pages, base = far ? 55 : 46 - n * 4.6; // 46 m at 0 pages -> ~14 m at 7
  const front = !far && Math.random() < 0.12 + n * 0.035;
  for (let k = 0; k < 14; k++) {
    const dist = front ? 16 + Math.random() * 10 : base * (0.8 + Math.random() * 0.4);
    const a = front ? P.yaw + Math.PI + (Math.random() - 0.5) * 0.7 : P.yaw + (Math.random() - 0.5) * 2.4; // yaw dir = -z forward; behind = +yaw
    const x = P.x + Math.sin(a) * dist, z = P.z + Math.cos(a) * dist;
    if (W.walkable(x, z) && !W.blocked(x, z, 0.6)) { C.x = x; C.z = z; return true; }
  }
  return false;
}
const _ndc = new THREE.Vector3();
function creatureVisible(dist) {
  if (dist > 62) return false;
  _ndc.set(C.x, CHEAD * 0.6, C.z).project(camera);
  const inView = _ndc.z < 1 && Math.abs(_ndc.x) < 0.95 && Math.abs(_ndc.y) < 1.05;
  if (!inView) return false;
  return !W.losBlocked(P.x, P.z, C.x, C.z);
}
function updateCreature(dt) {
  if (!C.active) { if (S.time > 55) activateCreature(); return; }
  let dx = C.x - P.x, dz = C.z - P.z, dist = Math.hypot(dx, dz);
  const vis = creatureVisible(dist); C.vis = vis;
  C.timer -= dt; C.seenCd -= dt;
  if (!vis) {
    if (C.timer <= 0) { teleport(); C.timer = Math.max(3.5, 14 - S.pages * 1.4) * (0.7 + Math.random() * 0.6); }
    if (S.pages >= 3 && dist > 1.2) {
      const sp = (0.5 + (S.pages - 3) * 0.45) * dt;
      const nx = C.x - dx / dist * sp, nz = C.z - dz / dist * sp;
      if (!W.inWater(nx, nz) || W.onRoad(nx, nz)) { C.x = nx; C.z = nz; }
    }
    C.look = Math.max(0, C.look - dt * 0.3);
  } else {
    C.timer = Math.max(C.timer, 1.2);
    C.look += dt * (0.08 + 2.5 / Math.max(dist, 2)) * (0.5 + S.pages * 0.07);
    if (!C.wasVis && C.seenCd <= 0 && dist < 45) { snd.boom(); C.seenCd = 7; }
  }
  C.wasVis = vis;
  dx = C.x - P.x; dz = C.z - P.z; dist = Math.hypot(dx, dz);
  creature.position.set(C.x, 0, C.z); creature.rotation.y = Math.atan2(P.x - C.x, P.z - C.z);
  const u = creature.userData, t = S.time;
  u.head.rotation.x = Math.sin(t * 0.7) * 0.08; u.arms[0].rotation.z = Math.sin(t * 1.3) * 0.03; u.arms[1].rotation.z = -Math.sin(t * 1.1) * 0.03;
  const prox = clamp(1 - dist / 20, 0, 1);
  S.near = clamp(1 - dist / 30, 0, 1);
  S.static = clamp(Math.max(C.look, prox * 0.55) + (vis ? 0.12 : 0), 0, 1);
  if (C.look >= 1 || dist < 1.4) caught();
}

// ---------- end states ----------
function caught() {
  S.mode = 'scare'; C.scareT = 1.7; snd.scream(); resetInput(); $('bTake').style.display = 'none';
  if (document.pointerLockElement) document.exitPointerLock();
}
function win() {
  S.mode = 'won'; C.active = false; creature.visible = false; resetInput(); S.near = 0;
  const fd = $('fade'); fd.style.transition = 'opacity 3.2s'; fd.style.background = '#e9c89a'; fd.style.opacity = 0.9;
  if (document.pointerLockElement) document.exitPointerLock();
  const t = Math.floor(S.time), ts = `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
  setTimeout(() => { $('winSub').textContent = L.winSub(ts); show('win'); $('hud').style.display = 'none'; $('touchui').style.display = 'none'; }, 3500);
}

// ---------- static overlay ----------
const sc = $('static'), sx = sc.getContext('2d'), sImg = sx.createImageData(160, 100), s32 = new Uint32Array(sImg.data.buffer);
function drawStatic(level) {
  for (let i = 0; i < s32.length; i++) { const v = (Math.random() * 255) | 0; s32[i] = 0xff000000 | (v << 16) | (v << 8) | v; }
  sx.putImageData(sImg, 0, 0); sc.style.opacity = (0.035 + level * level * 0.7).toFixed(3);
}

// ---------- main loop ----------
const clock = new THREE.Clock();
let fpsAcc = 0, fpsN = 0, fpsT = 0, lowT = 0;
if (DEBUG) $('fps').style.display = 'block';
function frame() {
  requestAnimationFrame(frame);
  const dt = Math.min(clock.getDelta(), 0.05);
  if (S.mode === 'play') step(dt);
  else if (S.mode === 'scare') scare(dt);
  else if (S.mode === 'won') { S.static = Math.max(0, S.static - dt); }
  else if (S.mode === 'menu') { P.yaw += dt * 0.03; }
  camera.position.set(P.x, 1.62 + Math.sin(P.bob) * 0.035, P.z);
  if (S.mode !== 'scare') { camera.rotation.y = P.yaw; camera.rotation.x = P.pitch; camera.rotation.z = 0; }
  // torch
  let ti = 0;
  if (S.torch) { ti = 34; if (S.batt <= 0) ti = 34 * (Math.random() < 0.9 ? 0.07 : 0.0); else if (S.batt < 15) ti *= Math.random() < 0.06 ? 0.1 : 0.55 + S.batt / 35; }
  torch.intensity = ti;
  for (const f of W.flicker) { const on = Math.random() > (S.near > 0.5 ? 0.25 : 0.015); if (f.l) f.l.intensity = on ? f.base : f.base * 0.1; if (f.m) f.m.material.color.setScalar(on ? f.base : 0.08); }
  drawStatic(S.static);
  snd.update(dt, { static: S.mode === 'scare' ? 1 : S.static, near: S.mode === 'play' ? S.near : 0 });
  renderer.render(scene, camera);
  // adaptive resolution
  fpsT += dt; fpsN++; if (fpsT > 2) { const fps = fpsN / fpsT; if (DEBUG) $('fps').textContent = fps.toFixed(0) + ' fps · pr ' + pr.toFixed(2) + ' · calls ' + renderer.info.render.calls; if (S.mode === 'play' && fps < 33 && pr > 0.75) { pr = Math.max(0.75, pr - 0.25); renderer.setPixelRatio(pr); renderer.setSize(innerWidth, innerHeight, false); } fpsT = 0; fpsN = 0; }
}
function step(dt) {
  S.time += dt;
  // movement input
  let f = 0, s = 0;
  if (keys.KeyW || keys.ArrowUp) f += 1; if (keys.KeyS || keys.ArrowDown) f -= 1; if (keys.KeyD || keys.ArrowRight) s += 1; if (keys.KeyA || keys.ArrowLeft) s -= 1;
  if (joy.id !== null) { f -= joy.y; s += joy.x; }
  const mag = Math.min(1, Math.hypot(f, s)); if (mag > 0) { const k = mag / Math.hypot(f, s); f *= k; s *= k; }
  const wantRun = (S.run || keys.ShiftLeft || keys.ShiftRight) && mag > 0.2 && f > 0;
  const running = wantRun && !S.exhausted;
  if (running) { S.stam -= dt * 17; if (S.stam <= 0) { S.stam = 0; S.exhausted = true; S.run = false; $('bRun').classList.remove('on'); } }
  else { S.stam = Math.min(100, S.stam + dt * (mag > 0 ? 7 : 12)); if (S.exhausted && S.stam > 35) S.exhausted = false; }
  const speed = (running ? 5.0 : 2.5) * mag;
  const sy = Math.sin(P.yaw), cy = Math.cos(P.yaw);
  const vx = (-sy * f + cy * s) * speed / Math.max(mag, 1e-6) * (mag > 0 ? 1 : 0), vz = (-cy * f - sy * s) * speed / Math.max(mag, 1e-6) * (mag > 0 ? 1 : 0);
  const ox = P.x, oz = P.z;
  let nx = P.x + vx * dt, nz = P.z + vz * dt;
  if (W.walkable(nx, P.z)) P.x = nx; if (W.walkable(P.x, nz)) P.z = nz;
  _p.set(P.x, 0, P.z); W.collide(_p, 0.35); if (W.walkable(_p.x, _p.z)) { P.x = _p.x; P.z = _p.z; }
  const moved = Math.hypot(P.x - ox, P.z - oz);
  if (moved > 0.001) { P.bob += moved * (running ? 3.2 : 3.6); P.stepAcc += moved; const stride = running ? 1.9 : 1.45; if (P.stepAcc > stride) { P.stepAcc = 0; snd.step(W.onRoad(P.x, P.z), running); } }
  // battery
  if (S.torch && S.batt > 0) { S.batt = Math.max(0, S.batt - dt * 0.27); if (S.batt < 15 && S.batt + dt * 0.27 >= 15) toast(L.battLow); }
  updHud();
  updateCreature(dt);
  if (S.mode === 'play') findTakeable();
  if (toastT > 0) { toastT -= dt; if (toastT <= 0) $('toast').style.opacity = 0; }
  if (noteT > 0) { noteT -= dt; if (noteT <= 0) $('note').style.opacity = 0; }
}
function scare(dt) {
  C.scareT -= dt; S.static = 1;
  camera.getWorldDirection(_f); _f.y = 0; _f.normalize();
  creature.visible = true;
  creature.position.set(camera.position.x + _f.x * 0.75, camera.position.y - 3.62 + 0.05, camera.position.z + _f.z * 0.75);
  creature.rotation.y = Math.atan2(-_f.x, -_f.z);
  creature.userData.head.rotation.x = (Math.random() - 0.5) * 0.5; creature.userData.head.rotation.y = (Math.random() - 0.5) * 0.5;
  camera.rotation.x = P.pitch * 0.2 + (Math.random() - 0.5) * 0.06; camera.rotation.y = P.yaw + (Math.random() - 0.5) * 0.06; camera.rotation.z = (Math.random() - 0.5) * 0.08;
  camera.fov = 60; camera.updateProjectionMatrix();
  torch.intensity = 30;
  $('red').style.opacity = 0.6 + Math.random() * 0.4;
  if (C.scareT <= 0) {
    S.mode = 'over'; $('overSub').textContent = L.overSub(S.pages); show('over'); $('hud').style.display = 'none'; $('touchui').style.display = 'none';
    $('red').style.opacity = 0; creature.visible = false; S.static = 0.3;
  }
}
// ---------- resize / orientation ----------
function onResize() {
  renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
  $('rotate').style.display = isTouch && innerHeight > innerWidth ? 'flex' : 'none';
}
addEventListener('resize', onResize); addEventListener('orientationchange', () => setTimeout(onResize, 200)); onResize();

startPos(); updHud();
$('loading').style.display = 'none'; $('fade').style.opacity = 0;
frame();

// test / debug hooks
window.__pn = { S, P, C, W, MAP, scene, renderer, camera, tryTake, teleport, caught, win, reset, play,
  warpToPage(i) { const p = W.pages[i]; P.x = p.pos.x + Math.sin(p.mesh.rotation.y) * 1.4; P.z = p.pos.z + Math.cos(p.mesh.rotation.y) * 1.4; P.yaw = p.mesh.rotation.y; P.pitch = -0.05; } };
