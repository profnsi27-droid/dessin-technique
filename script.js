'use strict';
/* ============================================================
   DESSIN TECHNIQUE — 4ème · script principal
   Tout fonctionne hors connexion : SVG + JavaScript pur.
   ============================================================ */

/* ---------- Utilitaires généraux ---------- */
const $  = s => document.querySelector(s);
const $$ = s => Array.from(document.querySelectorAll(s));
const NS = 'http://www.w3.org/2000/svg';
let _uid = 0;
const uid = () => (++_uid);
const clamp = (v,a,b) => Math.max(a, Math.min(b, v));

function S(tag, attrs, parent){
  const e = document.createElementNS(NS, tag);
  if (attrs) for (const k in attrs) e.setAttribute(k, attrs[k]);
  if (parent) parent.appendChild(e);
  return e;
}
function svgRoot(container, w, h){
  const c = (typeof container === 'string') ? $(container) : container;
  if (!c) return null;
  c.innerHTML = '';
  const s = S('svg', { viewBox: `0 0 ${w} ${h}`, width: '100%',
    preserveAspectRatio: 'xMidYMid meet' }, c);
  return s;
}
function T(parent, x, y, str, attrs){
  const t = S('text', Object.assign({
    x, y, 'font-family': '"Segoe UI", Arial, sans-serif',
    'font-size': 13, fill: '#243247' }, attrs || {}), parent);
  t.textContent = str;
  return t;
}
function setFb(id, html, ok){
  const b = $(id); if (!b) return;
  b.innerHTML = html;
  b.style.borderLeftColor = ok === undefined ? '#23477f' : (ok ? '#1fa25a' : '#e0504a');
}

/* Marqueur de flèche (pour les cotes) dans un svg donné */
function addArrowMarker(svg, id, color){
  const defs = S('defs', {}, svg);
  const m = S('marker', { id, viewBox: '0 0 10 10', refX: 9, refY: 5,
    markerWidth: 7, markerHeight: 7, orient: 'auto-start-reverse' }, defs);
  S('path', { d: 'M0,0 L10,5 L0,10 z', fill: color }, m);
  return id;
}
/* Motif de hachures 45° */
function addHatch(svg, id, color, gap, width){
  const defs = svg.querySelector('defs') || S('defs', {}, svg);
  const p = S('pattern', { id, width: gap || 7, height: gap || 7,
    patternUnits: 'userSpaceOnUse', patternTransform: 'rotate(45)' }, defs);
  S('line', { x1: 0, y1: 0, x2: 0, y2: gap || 7, stroke: color || '#16325c',
    'stroke-width': width || 1.1 }, p);
  return id;
}

/* ---------- Cotation : lignes de cote, d'attache, flèches ---------- */
function coteH(parent, arrId, x1, x2, y, label, refY1, refY2, opt){
  opt = opt || {};
  const g = S('g', {}, parent);
  const col = opt.color || '#5b8bc0';
  if (refY1 !== undefined) S('line', { x1, y1: refY1, x2, y2: y, stroke: col, 'stroke-width': 1 }, g);
  if (refY2 !== undefined) S('line', { x1: x2, y1: refY2, x2, y2: y, stroke: col, 'stroke-width': 1 }, g);
  S('line', { x1, y1: y, x2, y2: y, stroke: col, 'stroke-width': 1.2,
    'marker-start': `url(#${arrId})`, 'marker-end': `url(#${arrId})` }, g);
  T(g, (x1 + x2) / 2, y - 4, label,
    { 'text-anchor': 'middle', 'font-size': 12.5, fill: col, 'font-weight': 700 });
  return g;
}
function coteV(parent, arrId, x, y1, y2, label, refX1, refX2, opt){
  opt = opt || {};
  const g = S('g', {}, parent);
  const col = opt.color || '#5b8bc0';
  if (refX1 !== undefined) S('line', { x1: refX1, y1, x2: x, y2: y1, stroke: col, 'stroke-width': 1 }, g);
  if (refX2 !== undefined) S('line', { x1: refX2, y1: y2, x2: x, y2, stroke: col, 'stroke-width': 1 }, g);
  S('line', { x1: x, y1, x2: x, y2, stroke: col, 'stroke-width': 1.2,
    'marker-start': `url(#${arrId})`, 'marker-end': `url(#${arrId})` }, g);
  const t = T(g, 0, 0, label, { 'text-anchor': 'middle', 'font-size': 12.5,
    fill: col, 'font-weight': 700,
    transform: `translate(${x - 4},${(y1 + y2) / 2}) rotate(-90)` });
  return g;
}
/* Repère d'axe (Ø, R) : flèche vers un point + ligne d'attache + texte */
function leader(parent, arrId, px, py, tx, ty, label, opt){
  opt = opt || {};
  const g = S('g', {}, parent);
  const col = opt.color || '#5b8bc0';
  S('line', { x1: px, y1: py, x2: tx, y2: ty, stroke: col, 'stroke-width': 1.2,
    'marker-start': `url(#${arrId})` }, g);
  S('line', { x1: tx, y1: ty, x2: tx + (opt.shelf || 26), y2: ty, stroke: col, 'stroke-width': 1.2 }, g);
  T(g, tx + (opt.shelf || 26) + 5, ty + 4.5, label,
    { 'font-size': 12.5, fill: col, 'font-weight': 700 });
  return g;
}

/* ---------- Styles des traits du dessin technique ---------- */
const STYLES = {
  fort:   { stroke: '#16325c', w: 2.4 },
  fin:    { stroke: '#5b8bc0', w: 1.1 },
  cache:  { stroke: '#7d92ad', w: 1.3, dash: '7 4' },
  mixte:  { stroke: '#12b3bd', w: 1.2, dash: '14 4 4 4' }
};
function techLine(parent, x1, y1, x2, y2, type){
  const st = STYLES[type] || STYLES.fort;
  const a = { x1, y1, x2, y2, stroke: st.stroke, 'stroke-width': st.w, 'stroke-linecap': 'round' };
  if (st.dash) a['stroke-dasharray'] = st.dash;
  return S('line', a, parent);
}
function techPoly(parent, pts, type, close){
  const st = STYLES[type] || STYLES.fort;
  const d = pts.map((p, i) => (i ? 'L' : 'M') + p[0] + ',' + p[1]).join(' ') + (close ? ' Z' : '');
  const a = { d, fill: 'none', stroke: st.stroke, 'stroke-width': st.w,
    'stroke-linejoin': 'round', 'stroke-linecap': 'round' };
  if (st.dash) a['stroke-dasharray'] = st.dash;
  return S('path', a, parent);
}

/* ---------- Drag générique dans un SVG ---------- */
function svgPointOf(svg, evt){
  const matrix = svg.getScreenCTM && svg.getScreenCTM();
  if (matrix && svg.createSVGPoint) {
    const pt = svg.createSVGPoint(); pt.x = evt.clientX; pt.y = evt.clientY;
    const p = pt.matrixTransform(matrix.inverse()); return { x: p.x, y: p.y };
  }
  const r = svg.getBoundingClientRect();
  const vb = svg.viewBox.baseVal;
  return { x: vb.x + (evt.clientX - r.left) / r.width * vb.width,
           y: vb.y + (evt.clientY - r.top) / r.height * vb.height };
}
function makeDraggable(node, svg, handlers){
  handlers = handlers || {};
  node.classList.add('dd-card');
  node.style.cursor = 'grab';
  node.addEventListener('pointerdown', e => {
    if (node.dataset.locked === '1') return;
    e.preventDefault(); e.stopPropagation();
    const p0 = svgPointOf(svg, e);
    let last = p0;
    if (handlers.onStart) handlers.onStart(p0);
    const mv = ev => {
      if (ev.pointerId !== e.pointerId) return;
      const p = svgPointOf(svg, ev);
      if (handlers.onMove) handlers.onMove(p, last);
      last = p;
    };
    const up = ev => {
      if (ev.pointerId !== e.pointerId) return;
      window.removeEventListener('pointermove', mv);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      if (ev.type !== 'pointercancel') last = svgPointOf(svg, ev);
      if (handlers.onEnd) handlers.onEnd(last);
    };
    window.addEventListener('pointermove', mv);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
  });
}

/* ---------- État / progression / navigation ---------- */
const state = { visited: {}, checks: {}, ex: { 1: null, 2: null, 3: null, 4: null } };
function saveState(){
  try { localStorage.setItem('dessinTech4e', JSON.stringify(state)); } catch (e) {}
}
function loadState(){
  try {
    const s = localStorage.getItem('dessinTech4e');
    if (s) { const o = JSON.parse(s); if (o && o.visited) Object.assign(state, o); }
  } catch (e) {}
}
function resetState(){
  try { localStorage.removeItem('dessinTech4e'); } catch (e) {}
  state.visited = {}; state.checks = {};
  state.ex = { 1: null, 2: null, 3: null, 4: null };
  updateProgress();
}
const CHAPTERS = ['ch1','ch2','ch3','ch4','ch5','ch6'];
const PAGES = ['accueil', ...CHAPTERS, 'ex1','ex2','ex3','ex4','bilan'];
const TITLES = {
  accueil: 'Accueil',
  ch1: 'Chapitre 1 · Les types de dessins',
  ch2: 'Chapitre 2 · Dimensions & échelles',
  ch3: 'Chapitre 3 · Les types de traits',
  ch4: 'Chapitre 4 · Disposition européenne des vues',
  ch5: 'Chapitre 5 · La cotation',
  ch6: 'Chapitre 6 · Coupes & sections',
  ex1: 'Exercice 1 · Reconnaître et représenter',
  ex2: 'Exercice 2 · Lire et compléter un dessin',
  ex3: 'Exercice 3 · Le drone livreur de pizzas',
  ex4: 'Exercice 4 · Bibliothèque de dessins du robot',
  bilan: 'Bilan des compétences'
};
function markVisited(p){
  if (CHAPTERS.includes(p)) state.visited[p] = true;
  saveState(); updateProgress();
}
function chapterValid(ch){ return !!(state.visited[ch] && state.checks[ch]); }
function exDone(n){ return !!(state.ex[n] && state.ex[n].done); }
function updateProgress(){
  let done = 0, total = 0;
  CHAPTERS.forEach(ch => { total += 2; if (state.visited[ch]) done++; if (state.checks[ch]) done++; });
  [1,2,3,4].forEach(n => { total += 2; if (exDone(n)) done += 2; });
  const pct = Math.round(done / total * 100);
  const f = $('#progressFill'); if (f) f.style.width = pct + '%';
  const t = $('#progressText'); if (t) t.textContent = 'Progression : ' + pct + ' %';
  CHAPTERS.forEach(ch => {
    const k = $('#tick-' + ch);
    if (k) k.textContent = chapterValid(ch) ? '✔' : (state.visited[ch] ? '◐' : '');
  });
  [1,2,3,4].forEach(n => {
    const k = $('#tick-ex' + n);
    if (k) k.textContent = exDone(n) ? '✔' : '';
  });
  const kb = $('#tick-bilan');
  if (kb) kb.textContent = (exDone(1) && exDone(2)) ? '✔' : '';
}
let currentPage = 'accueil';
function showPage(id){
  if (!PAGES.includes(id)) id = 'accueil';
  currentPage = id;
  $$('.page').forEach(p => p.classList.toggle('active', p.id === 'page-' + id));
  $$('.menu-item').forEach(m => m.classList.toggle('active', m.dataset.page === id));
  $('#pageTitle').textContent = TITLES[id] || '';
  const c = $('#content'); if (c) c.scrollTop = 0;
  if (id === 'bilan') renderBilan();
  markVisited(id);
  saveState();
}
function gotoRelative(step){
  const i = PAGES.indexOf(currentPage);
  showPage(PAGES[clamp(i + step, 0, PAGES.length - 1)]);
}

/* ============================================================
   MOTEUR 3D — projection, faces ombrées, arêtes
   ============================================================ */
function rotP(p, rx, ry){
  const cy = Math.cos(ry), sy = Math.sin(ry);
  const x1 = p.x * cy + p.z * sy, z1 = -p.x * sy + p.z * cy;
  const cx = Math.cos(rx), sx = Math.sin(rx);
  return { x: x1, y: p.y * cx - z1 * sx, z: p.y * sx + z1 * cx };
}
function newModel(){ return { verts: [], faces: [], extraEdges: [], map: {} }; }
function VM(m, x, y, z){
  const k = x.toFixed(2) + ',' + y.toFixed(2) + ',' + z.toFixed(2);
  if (m.map[k] !== undefined) return m.map[k];
  m.map[k] = m.verts.length; m.verts.push({ x, y, z });
  return m.verts.length - 1;
}
function FM(m, ids, hue, sat, lit, holes){
  m.faces.push({ v: ids, hue, sat: sat === undefined ? 42 : sat, lit: lit === undefined ? 62 : lit,
    holes: holes || null });
}
function circleVerts(m, cx, cy, cz, r, axis, n){
  const ids = [];
  for (let i = 0; i < n; i++){
    const a = i / n * Math.PI * 2;
    if (axis === 'y') ids.push(VM(m, cx + r * Math.cos(a), cy, cz + r * Math.sin(a)));
    else if (axis === 'z') ids.push(VM(m, cx + r * Math.cos(a), cy + r * Math.sin(a), cz));
    else ids.push(VM(m, cx, cy + r * Math.cos(a), cz + r * Math.sin(a)));
  }
  return ids;
}
/* Boîte : renvoie les 6 faces (objets) */
function boxM(m, x0, y0, z0, dx, dy, dz, hue, sat, lit){
  const a = VM(m, x0, y0, z0), b = VM(m, x0+dx, y0, z0), c = VM(m, x0+dx, y0+dy, z0), d = VM(m, x0, y0+dy, z0);
  const e = VM(m, x0, y0, z0+dz), f = VM(m, x0+dx, y0, z0+dz), g = VM(m, x0+dx, y0+dy, z0+dz), h = VM(m, x0, y0+dy, z0+dz);
  const F1 = { v: [a,b,f,e] }, F2 = { v: [c,d,h,g] }, F3 = { v: [d,a,e,h] },
        F4 = { v: [b,c,g,f] }, F5 = { v: [e,f,g,h] }, F6 = { v: [a,d,c,b] };
  [F1,F2,F3,F4,F5,F6].forEach(o => FM(m, o.v, hue, sat, lit));
  return { front: F1, back: F2, left: F3, right: F4, top: F5, bottom: F6 };
}
function addFaceHole(face, ids){ (face.holes = face.holes || []).push(ids); }
/* Trou traversant (axe Y) : cercles sur 2 faces + arêtes de liaison */
function holeY(m, f1, f2, cx, y0, y1, cz, r, n){
  n = n || 20;
  const A = circleVerts(m, cx, y0, cz, r, 'y', n), B = circleVerts(m, cx, y1, cz, r, 'y', n);
  addFaceHole(f1, A); addFaceHole(f2, B);
  [0, n/4, n/2, 3*n/4].forEach(i => m.extraEdges.push([A[i|0], B[i|0]]));
}
function holeZ(m, f1, f2, cx, cy, z0, z1, r, n){
  n = n || 20;
  const A = circleVerts(m, cx, cy, z0, r, 'z', n), B = circleVerts(m, cx, cy, z1, r, 'z', n);
  addFaceHole(f1, A); addFaceHole(f2, B);
  [0, n/4, n/2, 3*n/4].forEach(i => m.extraEdges.push([A[i|0], B[i|0]]));
}
/* Cylindre plein (axe Y) */
function cylY(m, cx, y0, cz, r, len, hue, n){
  n = n || 20;
  const A = circleVerts(m, cx, y0, cz, r, 'y', n), B = circleVerts(m, cx, y0+len, cz, r, 'y', n);
  for (let i = 0; i < n; i++) FM(m, [A[i], A[(i+1)%n], B[(i+1)%n], B[i]], hue, 20, 64);
  FM(m, A, hue, 20, 58); FM(m, B, hue, 20, 70);
}
/* Prisme hexagonal (écrou) */
function prismY(m, cx, y0, cz, r, len, hue, n){
  n = n || 6;
  const A = circleVerts(m, cx, y0, cz, r, 'y', n), B = circleVerts(m, cx, y0+len, cz, r, 'y', n);
  for (let i = 0; i < n; i++) FM(m, [A[i], A[(i+1)%n], B[(i+1)%n], B[i]], hue, 30, 60);
  FM(m, A, hue, 30, 56); FM(m, B, hue, 30, 68);
}
function modelSupport(){
  const m = newModel();
  const base = boxM(m, 0, 0, 0, 80, 50, 10, 207, 45, 62);   // base 80×50×10
  const wall = boxM(m, 0, 38, 10, 80, 12, 50, 210, 45, 68); // montant 80×12×50 (z 10→60)
  holeY(m, wall.front, wall.back, 30, 38, 50, 36, 6);       // trou Ø12 (x30, z36)
  holeZ(m, base.top, base.bottom, 15, 25, 0, 10, 3);        // 2 trous Ø6
  holeZ(m, base.top, base.bottom, 65, 25, 0, 10, 3);
  return m;
}
function renderModel(svg, g, m, rx, ry, opt){
  opt = opt || {};
  const s = opt.scale || 2.2, cx = opt.cx, cy = opt.cy;
  const off = opt.offset || { x: 0, y: 0, z: 0 };
  const L = (() => { const v = [-0.45, 0.6, 0.72], n = Math.hypot(...v); return v.map(x => x / n); })();
  const P = m.verts.map(p => { const q = rotP({ x: p.x + off.x, y: p.y + off.y, z: p.z + off.z }, rx, ry);
    return { x: cx + q.x * s, y: cy - q.y * s, z: q.z }; });
  // normales
  m.faces.forEach(f => {
    const A = P[f.v[0]], B = P[f.v[1]], C = P[f.v[2]];
    const u = [B.x - A.x, B.y - A.y, B.z - A.z], w = [C.x - A.x, C.y - A.y, C.z - A.z];
    let n = [u[1]*w[2] - u[2]*w[1], u[2]*w[0] - u[0]*w[2], u[0]*w[1] - u[1]*w[0]];
    const nn = Math.hypot(...n) || 1; n = n.map(x => x / nn);
    if (n[2] < 0) n = n.map(x => -x);
    f._n = n;
    f._z = f.v.reduce((a, i) => a + P[i].z, 0) / f.v.length;
  });
  const order = m.faces.map((f, i) => i).sort((a, b) => m.faces[a]._z - m.faces[b]._z);
  const light = 0.52 + 0.48 * Math.max(0, 0);
  order.forEach(i => {
    const f = m.faces[i];
    const sh = 0.55 + 0.45 * Math.max(0, f._n[0]*L[0] + f._n[1]*L[1] + f._n[2]*L[2]);
    const col = `hsl(${f.hue},${f.sat}%,${Math.round(f.lit * sh + 18)}%)`;
    const d = f.v.map((vi, k) => (k ? 'L' : 'M') + P[vi].x.toFixed(1) + ',' + P[vi].y.toFixed(1)).join(' ') + ' Z';
    let dd = d;
    if (f.holes) f.holes.forEach(hole => {
      dd += ' ' + hole.map((vi, k) => (k ? 'L' : 'M') + P[vi].x.toFixed(1) + ',' + P[vi].y.toFixed(1)).join(' ') + ' Z';
    });
    S('path', { d: dd, fill: col, 'fill-rule': 'evenodd', stroke: 'none',
      opacity: opt.opacity !== undefined ? opt.opacity : 1 }, g);
    if (f.holes) f.holes.forEach(hole => {
      const hd = hole.map((vi, k) => (k ? 'L' : 'M') + P[vi].x.toFixed(1) + ',' + P[vi].y.toFixed(1)).join(' ') + ' Z';
      if (f._n[2] > 0) S('path', { d: hd, fill: '#1c2c44', opacity: 0.5 * (opt.opacity !== undefined ? opt.opacity : 1) }, g);
    });
  });
  // arêtes : dédoublonnées, visibles si une face adjacente regarde l'observateur
  const edgeFace = {};
  m.faces.forEach((f, fi) => {
    const loops = [f.v].concat(f.holes || []);
    loops.forEach(loop => {
      for (let i = 0; i < loop.length; i++){
        const a = loop[i], b = loop[(i+1) % loop.length];
        const k = Math.min(a,b) + '-' + Math.max(a,b);
        (edgeFace[k] = edgeFace[k] || []).push(fi);
      }
    });
  });
  m.extraEdges.forEach(e => { const k = Math.min(e[0],e[1]) + '-' + Math.max(e[0],e[1]); (edgeFace[k] = edgeFace[k] || []).push(-1); });
  const eg = S('g', {}, g);
  Object.keys(edgeFace).forEach(k => {
    const [a, b] = k.split('-').map(Number);
    const fs = edgeFace[k];
    const visible = fs.some(fi => fi === -1 || m.faces[fi]._n[2] > 0.02);
    if (!visible) return;
    const p1 = P[a], p2 = P[b];
    S('line', { x1: p1.x, y1: p1.y, x2: p2.x, y2: p2.y, stroke: '#1d2f4a',
      'stroke-width': 1.3, 'stroke-linecap': 'round',
      opacity: opt.opacity !== undefined ? opt.opacity : 1 }, eg);
  });
}
class V3D {
  constructor(container, opt){
    opt = opt || {};
    this.w = opt.w || 520; this.h = opt.h || 340;
    this.svg = svgRoot(container, this.w, this.h);
    this.g = S('g', {}, this.svg);
    this.model = opt.model;
    this.scale = opt.scale || 2.0;
    this.cx = opt.cx !== undefined ? opt.cx : this.w / 2;
    this.cy = opt.cy !== undefined ? opt.cy : this.h / 2;
    this.rx = opt.rx !== undefined ? opt.rx : 0.42;
    this.ry = opt.ry !== undefined ? opt.ry : -0.55;
    if (opt.interactive !== false){
      this.svg.style.cursor = 'grab';
      let last = null;
      this.svg.addEventListener('pointerdown', e => {
        e.preventDefault();
        last = { x: e.clientX, y: e.clientY };
        const mv = ev => {
          if (!last) return;
          this.ry += (ev.clientX - last.x) * 0.012;
          this.rx = clamp(this.rx + (ev.clientY - last.y) * 0.012, -1.5, 1.5);
          last = { x: ev.clientX, y: ev.clientY };
          this.render();
        };
        const up = () => { window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); last = null; };
        window.addEventListener('pointermove', mv);
        window.addEventListener('pointerup', up);
      });
    }
    this.render();
  }
  render(){
    this.g.innerHTML = '';
    if (this.model) renderModel(this.svg, this.g, this.model, this.rx, this.ry,
      { scale: this.scale, cx: this.cx, cy: this.cy, opacity: this.opacity });
  }
  startAuto(speed){
    this.stopAuto();
    let t0 = null;
    const step = ts => {
      if (t0 === null) t0 = ts;
      this.ry += (speed || 0.012) * (ts - t0) / 16; t0 = ts;
      this.render();
      this._raf = requestAnimationFrame(step);
    };
    this._raf = requestAnimationFrame(step);
  }
  stopAuto(){ if (this._raf) cancelAnimationFrame(this._raf); this._raf = null; }
}

/* ============================================================
   LES VUES 2D DU « SUPPORT D'AXE » (objet du cours)
   base 80×50×10 · montant 80×12×50 · trou Ø12 (x30,z36) · 2 trous Ø6
   ============================================================ */
const SUP = { L:80, W:50, H:60, base:10, wallY:38, holeX:30, holeZ:36, holeR:6, smHoles:[[15,25],[65,25]], smR:3 };
const VIEW_SIZE = { face:[80,60], derriere:[80,60], dessus:[80,50], dessous:[80,50], gauche:[50,60], droite:[50,60] };
const VIEW_NAMES = { face:'Vue de face', derriere:'Vue de derrière', dessus:'Vue de dessus',
  dessous:'Vue de dessous', gauche:'Vue de gauche', droite:'Vue de droite' };

function drawViewInto(g, kind, s){
  const L=SUP.L, W=SUP.W, H=SUP.H, B=SUP.base, WY=SUP.wallY, HX=SUP.holeX, HZ=SUP.holeZ, HR=SUP.holeR, SR=SUP.smR;
  const ln = (a,b,c,d,t) => techLine(g, a*s, b*s, c*s, d*s, t);
  const circ = (cx,cy,r,t) => S('circle', { cx:cx*s, cy:cy*s, r:r*s, fill:'none',
    stroke:STYLES[t].stroke, 'stroke-width':STYLES[t].w, ...(STYLES[t].dash?{'stroke-dasharray':STYLES[t].dash}:{}) }, g);
  const poly = (pts,t) => techPoly(g, pts.map(p=>[p[0]*s, p[1]*s]), t, true);
  if (kind === 'face' || kind === 'derriere'){
    const mx = x => (kind === 'face' ? x : L - x);
    poly([[0,0],[L,0],[L,H],[0,H]], 'fort');                      // contour
    ln(0, H-B, L, H-B, 'fort');                                    // arête z=10
    circ(mx(HX), H-HZ, HR, 'fort');
    [12,18,62,68].forEach(x => ln(mx(x), H-B, mx(x), H, 'cache')); // trous Ø6 cachés
    ln(mx(HX), HZ-HR-3, mx(HX), HZ+HR+3, 'mixte');                 // axe vertical
    ln(mx(HX)-3, HZ, mx(HX)+3, HZ, 'mixte');                       // axe horizontal
    return;
  }
  if (kind === 'dessus' || kind === 'dessous'){
    const my = y => (kind === 'dessus' ? y : W - y);
    poly([[0,0],[L,0],[L,W],[0,W]], 'fort');
    if (kind === 'dessus') ln(0, WY, L, WY, 'fort');               // devant du montant (visible)
    else ln(0, W-WY, L, W-WY, 'cache');                            // empreinte du montant (cachée)
    [HX-HR, HX+HR].forEach(x => ln(x, my(WY), x, my(W), 'cache')); // trou Ø12 caché
    ln(HX, my(WY)-8, HX, my(WY)+8, 'mixte');                       // axe
    SUP.smHoles.forEach(h => {
      circ(h[0], my(h[1]), SR, 'fort');
      ln(h[0]-SR-2, my(h[1]), h[0]+SR+2, my(h[1]), 'mixte');
      ln(h[0], my(h[1]-SR-2), h[0], my(h[1]+SR-2), 'mixte');
    });
    return;
  }
  // gauche / droite : a = bord arrière, b = devant du montant, f = avant de la base
  const mxv = kind === 'gauche' ? (y => W - y) : (y => y);
  const a = mxv(W), b = mxv(WY), f = mxv(0);
  poly([[a,0],[b,0],[b,H-B],[f,H-B],[f,H],[a,H]], 'fort');
  [HZ-HR, HZ+HR].forEach(z => ln(Math.min(a,b), H-z, Math.max(a,b), H-z, 'cache'));
  ln(Math.min(a,b)-3, H-HZ, Math.max(a,b)+3, H-HZ, 'mixte');
  SUP.smHoles.forEach(h => {
    ln(mxv(h[1]-SR), H-B, mxv(h[1]-SR), H, 'cache');
    ln(mxv(h[1]+SR), H-B, mxv(h[1]+SR), H, 'cache');
    ln(mxv(h[1])-SR-2, H-B/2, mxv(h[1])+SR+2, H-B/2, 'mixte');
  });
}
/* Petit svg d'une vue (marges incluses) */
function viewSvg(container, kind, s, opt){
  opt = opt || {};
  const [mw, mh] = VIEW_SIZE[kind];
  const M = opt.margin !== undefined ? opt.margin : 14;
  const svg = svgRoot(container, mw*s + 2*M, mh*s + 2*M);
  const g = S('g', { transform: `translate(${M},${M})` }, svg);
  drawViewInto(g, kind, s);
  if (opt.label){
    T(svg, mw*s/2 + M, mh*s + 2*M - 3, opt.label, { 'text-anchor': 'middle',
      'font-size': 11.5, fill: '#5b6b82', 'font-weight': 700 });
  }
  return svg;
}
/* Dessin de définition complet — disposition européenne :
   vue de dessus SOUS la face, vue de gauche À DROITE de la face */
function defDrawing(container, opt){
  opt = opt || {};
  const s1 = opt.s || 2, s2 = opt.s2 || s1;
  const svg = svgRoot(container, 500, 330);
  const arr = addArrowMarker(svg, 'arrDef' + uid(), '#5b8bc0');
  const groups = {};
  const faceG = S('g', { transform: 'translate(60,36)', opacity: opt.instant ? 1 : 0 }, svg);
  drawViewInto(faceG, 'face', s1);
  groups.face = faceG;
  T(svg, 140, 26, 'Vue de face', { 'text-anchor': 'middle', 'font-size': 12,
    fill: '#16325c', 'font-weight': 700 });
  const cot = S('g', { opacity: opt.instant ? 1 : 0 }, svg);
  groups.cotes = cot;
  const bx = 60, by = 36, w = 80*s1, h = 60*s1;
  const c80 = coteH(cot, arr, bx, bx+w, by+h+22, '80', by+h, by+h);
  const c60 = coteV(cot, arr, bx+w+26, by, by+h, '60', bx+w, bx+w);
  const c10 = coteV(cot, arr, bx-16, by+h-10*s1, by+h, '10', bx, bx);
  const cD  = leader(cot, arr, bx+(30-4.24)*s1, by+(24-4.24)*s1, bx+30*s1+26, by+22,
    opt.diamLabel || 'Ø 12', { shelf: 20 });
  [['80','Longueur totale','La <b>longueur</b> de la pièce : 80 mm (c\'est la plus grande dimension de la face avant).'],
   ['60','Hauteur totale','La <b>hauteur</b> totale : 60 mm (base + montant). Elle se mesure du bas vers le haut.'],
   ['10','Épaisseur de la base','L\'<b>épaisseur</b> de la plaque de base : 10 mm. Une épaisseur est la dimension fine d\'une plaque.'],
   ['Ø 12','Diamètre du trou','Le <b>diamètre</b> du grand trou : 12 mm. Le symbole <b>Ø</b> signale obligatoirement un trou ou un cylindre.']
  ].forEach(d => {
    const map = { 80: c80, 60: c60, 10: c10, 'Ø 12': cD };
    const gg = map[d[0]];
    if (!gg) return;
    gg.classList.add('dim-group', 'clickable');
    gg.dataset.key = d[0];
    gg.addEventListener('click', () => { const el = $(opt.info); if (el) el.innerHTML = `<b>${d[1]} :</b> ${d[2]}`; });
  });
  if (!opt.noDessus){
    const dG = S('g', { transform: 'translate(60,200)', opacity: opt.instant ? 1 : 0 }, svg);
    drawViewInto(dG, 'dessus', s2);
    groups.dessus = dG;
    T(svg, 140, 190, 'Vue de dessus (sous la face)', { 'text-anchor': 'middle', 'font-size': 12,
      fill: '#16325c', 'font-weight': 700 });
  }
  const gG = S('g', { transform: 'translate(300,36)', opacity: opt.instant ? 1 : 0 }, svg);
  drawViewInto(gG, 'gauche', s2);
  groups.gauche = gG;
  T(svg, 326, 42, 'Vue de gauche (à droite de la face)', { 'text-anchor': 'middle', 'font-size': 12,
    fill: '#16325c', 'font-weight': 700 });
  return { svg, groups };
}
/* Perspective cavalière expliquée (statique) */
function cavalierDrawing(container){
  const svg = svgRoot(container, 470, 250);
  const arr = addArrowMarker(svg, 'arrCav' + uid(), '#ef8b2c');
  const g = S('g', { transform: 'translate(60,105)' }, svg);
  const dx = 40 * 0.5 * Math.cos(Math.PI/4), dy = 40 * 0.5 * Math.sin(Math.PI/4);
  // face avant (vraies dimensions)
  techPoly(g, [[0,0],[80,0],[80,50],[0,50]], 'fort', true);
  // face arrière + arêtes fuyantes
  techPoly(g, [[dx,-dy],[80+dx,-dy],[80+dx,50-dy],[dx,50-dy]], 'fort', true);
  [[0,0],[80,0],[80,50],[0,50]].forEach(p => techLine(g, p[0], p[1], p[0]+dx, p[1]-dy, 'fort'));
  // angle 45°
  S('path', { d: `M 0,0 L 30,0 A 30 30 0 0 0 ${30*Math.cos(Math.PI/4)},${-30*Math.sin(Math.PI/4)}`,
    fill: 'none', stroke: '#ef8b2c', 'stroke-width': 1.6 }, g);
  T(g, 40, -6, '45°', { fill: '#d97711', 'font-weight': 700, 'font-size': 13 });
  S('line', { x1: 0, y1: 0, x2: dx*2.4, y2: -dy*2.4, stroke: '#ef8b2c',
    'stroke-width': 1.4, 'marker-end': `url(#${arr})` }, g);
  // cotes explicatives
  coteH(g, arr, 0, 80, 66, 'vraie longueur', 50, 50, { color: '#5b8bc0' });
  coteH(g, arr, dx, 80+dx, -22, 'même longueur ÷ ? → fuyante réduite', -dy, -dy, { color: '#7d92ad' });
  T(svg, 235, 30, 'Face parallèle au plan du dessin → vraies dimensions (continu fort).',
    { 'font-size': 12.5, fill: '#16325c', 'font-weight': 600 });
  T(svg, 235, 48, 'Arêtes fuyantes : inclinées à 45° et réduites de moitié (0,5).',
    { 'font-size': 12.5, fill: '#d97711', 'font-weight': 600 });
  T(svg, 235, 66, 'Les arêtes parallèles restent parallèles : c\'est la perspective cavalière.',
    { 'font-size': 12.5, fill: '#5b6b82' });
  return svg;
}

/* ============================================================
   OBJET ASSEMBLÉ (support + axe + rondelles + écrou)
   ============================================================ */
const PIECES = [
  { key:'support', rep:1, name:"SUPPORT D'AXE", mat:'Aluminium', nb:1,
    fn:"Pièce de liaison : elle maintient l'axe et sert de base à l'assemblage.",
    build(){ const m = newModel(); const b = boxM(m,0,0,0,80,50,10,207,45,62);
      const w = boxM(m,0,38,10,80,12,50,210,45,68);
      holeY(m, w.front, w.back, 30, 38, 50, 36, 6); holeZ(m, b.top, b.bottom, 15,25,0,10,3);
      holeZ(m, b.top, b.bottom, 65,25,0,10,3); return m; },
    center:[40,25,28], ex:[0,0,0] },
  { key:'axe', rep:2, name:'AXE', mat:'Acier', nb:1,
    fn:"Il traverse le montant et porte le filet : il transmet la charge au support.",
    build(){ const m = newModel(); cylY(m, 30, 18, 36, 5, 40, 220, 12, 66); return m; },
    center:[30,38,36], ex:[0,24,0] },
  { key:'rondelleF', rep:3, name:'RONDELLE', mat:'Acier', nb:2,
    fn:"Elle répartit l'effort de serrage et protège les surfaces en contact.",
    build(){ const m = newModel(); cylY(m, 30, 18, 36, 9, 2.5, 205, 30, 58); return m; },
    center:[30,19,36], ex:[0,-16,0] },
  { key:'rondelleB', rep:4, name:'RONDELLE', mat:'Acier', nb:2,
    fn:"Elle répartit l'effort de serrage et protège les surfaces en contact.",
    build(){ const m = newModel(); cylY(m, 30, 50, 36, 9, 2.5, 205, 30, 58); return m; },
    center:[30,51,36], ex:[0,12,0] },
  { key:'ecrou', rep:5, name:'ÉCROU', mat:'Acier', nb:1,
    fn:"Il se visse sur l'axe et serre l'ensemble en position fermée.",
    build(){ const m = newModel(); prismY(m, 30, 52.5, 36, 9, 6, 35, 55, 52); return m; },
    center:[30,55,36], ex:[0,30,0] }
];
PIECES.forEach(p => { p.model = p.build(); p.t = 0; p.dt = 0; });

function pieceScreenPos(pc, rx, ry, scale, cx, cy){
  const q = rotP({ x: pc.center[0], y: pc.center[1], z: pc.center[2] }, rx, ry);
  return { x: cx + q.x * scale, y: cy - q.y * scale };
}
function renderAssembly(host, rx, ry, opt){
  opt = opt || {};
  const scale = opt.scale || 1.75, cx = opt.cx || 190, cy = opt.cy || 150;
  const svg = svgRoot(host, opt.w || 430, opt.h || 300);
  PIECES.forEach(pc => {
    const t = clamp((opt.T !== undefined ? opt.T : 0) + pc.dt, -0.2, 1.6);
    const g = S('g', {}, svg);
    renderModel(svg, g, pc.model, rx, ry, { scale, cx, cy, offset: { x: pc.ex[0]*t, y: pc.ex[1]*t, z: pc.ex[2]*t } });
    const p = pieceScreenPos(pc, rx, ry, scale, cx, cy);
    const off = pc.ex[1] * t * scale;
    const hit = S('circle', { cx: p.x, cy: p.y - (pc.ex[1] ? off : 0), r: opt.hitR || 34,
      fill: 'transparent', stroke: pc._hl ? '#ef8b2c' : 'none', 'stroke-width': 2.5 }, svg);
    hit.classList.add('clickable');
    hit.style.pointerEvents = 'all';
    if (opt.onPick) hit.addEventListener('click', () => opt.onPick(pc));
    if (opt.onDrag && pc.key !== 'support') makeDraggable(hit, svg, {
      onMove:(pt, last) => opt.onDrag(pc, pt, last),
    });
    pc._lastHit = hit;
    if (opt.balloons && pc._showBalloon !== false && opt.balloonCount >= pc.rep){
      const bx = p.x + pc._bx, by = p.y - off + pc._by;
      S('line', { x1: p.x, y1: p.y - off, x2: bx, y2: by, stroke: '#e0504a', 'stroke-width': 1.3 }, svg);
      const bg = S('circle', { cx: bx, cy: by, r: 12, fill: '#fff', stroke: '#e0504a', 'stroke-width': 1.6 }, svg);
      bg.classList.add('pop');
      T(svg, bx, by + 4.5, String(pc.rep), { 'text-anchor': 'middle', 'font-weight': 800,
        fill: '#e0504a', 'font-size': 13 });
    }
  });
  return svg;
}
/* Positions des bulles */
const BALLOON_POS = { support:[-58,-40], axe:[64,-30], rondelleF:[-62,6], rondelleB:[70,-4], ecrou:[52,26] };
PIECES.forEach(p => { const bp = BALLOON_POS[p.key]; p._bx = bp[0]; p._by = bp[1]; });

/* ---------- Chapitre 1 A : la perspective ---------- */
let perspTimer = null;
function initCh1(){
  const v = new V3D($('#anim-persp'), { model: modelSupport(), w: 470, h: 300, scale: 1.9, cy: 158 });
  $('#perspPlay').addEventListener('click', () => { clearInterval(perspTimer);
    perspTimer = setInterval(() => { v.ry += 0.02; v.render(); }, 40); });
  $('#perspStop').addEventListener('click', () => clearInterval(perspTimer));
  cavalierDrawing($('#anim-cavaliere'));

  /* ---------- Chapitre 1 B : dessin d'ensemble ---------- */
  let balloonCount = 0, ensTimer = null;
  const ensHost = $('#anim-ensemble');
  let nomenBuilt = false;
  function drawEns(bcount){
    ensHost.innerHTML = '';
    renderAssembly(ensHost, 0.42, -0.55, {
      T: 0, balloons: true, balloonCount: bcount,
      onPick(pc){ showEnsInfo(pc); PIECES.forEach(q => q._hl = (q === pc));
        drawEns(balloonCount); }
    });
    if (!nomenBuilt){
      nomenBuilt = true;
      const nomen = document.createElement('div');
      nomen.innerHTML = `<table class="ttable small" style="margin-top:10px">
        <tr><th>Rep.</th><th>Désignation</th><th>Nb</th><th>Matière</th><th>Fonction</th></tr>
        ${PIECES.map(p => `<tr class="clickable" data-k="${p.key}"><td><b>${p.rep}</b></td><td>${p.name}</td>
          <td>${p.nb}</td><td>${p.mat}</td><td>${p.fn}</td></tr>`).join('')}
        </table>`;
      ensHost.parentNode.insertBefore(nomen, ensHost.nextSibling);
      nomen.querySelectorAll('tr[data-k]').forEach(tr => tr.addEventListener('click', () => {
        const pc = PIECES.find(p => p.key === tr.dataset.k);
        PIECES.forEach(q => q._hl = (q === pc)); drawEns(balloonCount); showEnsInfo(pc);
      }));
    }
  }
  function showEnsInfo(pc){
    $('#ensInfo').innerHTML = `<span class="fb-ok">Repère ${pc.rep}</span> — <b>${pc.name}</b>
      (${pc.mat}, ×${pc.nb}) : ${pc.fn}`;
  }
  function playEns(){
    clearInterval(ensTimer); balloonCount = 0; PIECES.forEach(p => p._hl = false);
    drawEns(0);
    ensTimer = setInterval(() => {
      balloonCount++;
      if (balloonCount > PIECES.length){ clearInterval(ensTimer); return; }
      drawEns(balloonCount);
    }, 700);
  }
  $('#ensReplay').addEventListener('click', playEns);
  playEns();

  /* ---------- Chapitre 1 C : dessin éclaté ---------- */
  let eclT = 0;
  const eclHost = $('#anim-eclate');
  const slider = document.createElement('input');
  slider.type = 'range'; slider.min = 0; slider.max = 100; slider.value = 0;
  slider.style.cssText = 'width:100%;accent-color:#12b3bd;margin-top:8px';
  eclHost.parentNode.insertBefore(slider, eclHost.nextSibling);
  function drawEcl(){
    eclHost.innerHTML = '';
    renderAssembly(eclHost, 0.42, -0.55, {
      T: eclT, balloons: false,
      onDrag(pc, pt, last){
        const q = rotP({ x:0, y:1, z:0 }, 0.42, -0.55);
        const ax = { x: q.x, y: -q.y };
        const n = Math.hypot(ax.x, ax.y) || 1;
        const d = (pt.x - last.x) * ax.x / n + (pt.y - last.y) * ax.y / n;
        pc.dt = clamp(pc.dt + d / 1.75, -0.4, 1.8);
        drawEcl();
      }
    });
  }
  slider.addEventListener('input', () => { eclT = slider.value / 100 * 1.15; drawEcl(); });
  function animateTo(target){
    const t0 = eclT; const start = performance.now();
    function step(ts){
      const k = clamp((ts - start) / 900, 0, 1);
      eclT = t0 + (target - t0) * (k < .5 ? 2*k*k : 1 - Math.pow(-2*k+2, 2)/2);
      slider.value = eclT / 1.15 * 100;
      drawEcl();
      if (k < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }
  $('#eclBtnAssemble').addEventListener('click', () => { PIECES.forEach(p => p.dt = 0); animateTo(0); });
  $('#eclBtnExplode').addEventListener('click', () => { PIECES.forEach(p => p.dt = 0); animateTo(1.15); });
  $('#eclReset').addEventListener('click', () => { PIECES.forEach(p => p.dt = 0); eclT = 0; slider.value = 0; drawEcl(); });
  drawEcl();

  /* ---------- Chapitre 1 D : dessin de définition ---------- */
  const def = defDrawing($('#anim-def'), { info: '#defInfo' });
  let defTimers = [];
  function playDef(){
    defTimers.forEach(clearTimeout); defTimers = [];
    Object.values(def.groups).forEach(g => { g.setAttribute('opacity', 0); g.style.transition = 'opacity .8s'; });
    const seq = [['face', 100], ['gauche', 1000], ['dessus', 1900], ['cotes', 2900]];
    seq.forEach(([k, t]) => defTimers.push(setTimeout(() => { def.groups[k].style.opacity = 1; }, t)));
  }
  $('#defReplay').addEventListener('click', playDef);
  playDef();
}

/* ---------- Onglets ---------- */
function initTabs(barId){
  const bar = $(barId); if (!bar) return;
  bar.addEventListener('click', e => {
    const b = e.target.closest('.tabbtn'); if (!b) return;
    bar.querySelectorAll('.tabbtn').forEach(t => t.classList.toggle('active', t === b));
    const page = bar.closest('.page');
    page.querySelectorAll('.tabpage').forEach(t => t.classList.toggle('active', t.id === 'tab-' + b.dataset.tab));
  });
}

/* ---------- Vérifications ("Vérifie-toi") ---------- */
const checkUI = {};
function registerCheck(ch, fbEl){ checkUI[ch] = fbEl; }
function markCheck(ch, msg){
  state.checks[ch] = true; saveState(); updateProgress();
  if (checkUI[ch]) checkUI[ch].innerHTML = msg || '<span class="fb-ok">✔ Bien joué ! Compréhension validée.</span>';
}

/* Mini-dessins pour la vérification du chapitre 1 */
function miniPersp(host){
  const svg = svgRoot(host, 170, 120);
  renderModel(svg, S('g', {}, svg), modelSupport(), 0.42, -0.55, { scale: 0.85, cx: 85, cy: 66 });
}
function miniAssembly(host, t){
  const svg = svgRoot(host, 170, 120);
  PIECES.forEach(pc => {
    const g = S('g', {}, svg);
    renderModel(svg, g, pc.model, 0.42, -0.55, { scale: 0.62, cx: 76, cy: 64,
      offset: { x: pc.ex[0]*t, y: pc.ex[1]*t, z: pc.ex[2]*t } });
  });
}
function miniDef(host){
  const svg = svgRoot(host, 170, 120);
  const arr = addArrowMarker(svg, 'arrMd' + uid(), '#5b8bc0');
  const g = S('g', { transform: 'translate(28,14)' }, svg);
  drawViewInto(g, 'face', 1.15);
  coteH(g, arr, 0, 80*1.15, 60*1.15+10, '80', 60*1.15, 60*1.15);
  coteV(g, arr, 80*1.15+10, 0, 60*1.15, '60', 80*1.15, 80*1.15);
}
function buildMiniCards(zone, cards, correctIdx, fb, onOk, prompt){
  zone.innerHTML = `<div style="font-weight:700;color:#16325c;margin-bottom:8px">${prompt}</div>`;
  const row = document.createElement('div');
  row.style.cssText = 'display:flex;flex-wrap:wrap;gap:12px';
  cards.forEach((c, i) => {
    const d = document.createElement('div');
    d.style.cssText = 'flex:1;min-width:150px;background:#fff;border:2px solid #d5dfec;border-radius:10px;padding:6px;cursor:pointer;text-align:center';
    d.innerHTML = c;
    d.addEventListener('click', () => {
      if (i === correctIdx){
        d.style.borderColor = '#1fa25a'; d.style.background = '#f2fbf6';
        fb.innerHTML = '<span class="fb-ok">✔ Exact ! ' + (onOk || '') + '</span>';
        markCheck(fb.dataset.ch);
      } else {
        d.classList.remove('shake'); void d.offsetWidth; d.classList.add('shake');
        d.style.borderColor = '#e0504a';
        fb.innerHTML = '<span class="fb-ko">✖ Pas celui-là — observe bien : où sont les cotes ? les pièces sont-elles éclatées ?</span>';
        setTimeout(() => d.style.borderColor = '#d5dfec', 900);
      }
    });
    row.appendChild(d);
  });
  zone.appendChild(row);
}

/* ---------- Question à puces (réutilisable) ---------- */
function chipQuestion(container, opt){
  const item = document.createElement('div');
  item.className = 'q-item';
  if (opt.prompt) item.innerHTML = `<div class="q-label">${opt.prompt}</div>`;
  const row = document.createElement('div'); row.className = 'q-opts';
  const sel = new Set();
  (opt.options || []).forEach(o => {
    const b = document.createElement('button');
    b.className = 'q-opt'; b.type = 'button'; b.textContent = o.label; b.dataset.id = o.id;
    b.addEventListener('click', () => {
      if (item.dataset.locked === '1') return;
      if (opt.multi){
        if (sel.has(o.id)) { sel.delete(o.id); b.classList.remove('sel'); }
        else { sel.add(o.id); b.classList.add('sel'); }
      } else {
        sel.clear(); row.querySelectorAll('.q-opt').forEach(x => x.classList.remove('sel'));
        sel.add(o.id); b.classList.add('sel');
      }
    });
    row.appendChild(b);
  });
  item.appendChild(row);
  container.appendChild(item);
  return {
    el: item,
    get: () => [...sel],
    reset(){ sel.clear(); item.dataset.locked = ''; row.querySelectorAll('.q-opt').forEach(x => x.classList.remove('sel','ok','ko')); },
    lock(){ item.dataset.locked = '1'; },
    unlock(){ item.dataset.locked = ''; row.querySelectorAll('.q-opt').forEach(x => x.classList.remove('ok','ko')); },
    mark(correctIds, revealNow){
      row.querySelectorAll('.q-opt').forEach(b => {
        const isCorrect = correctIds.includes(b.dataset.id);
        const isSel = sel.has(b.dataset.id);
        b.classList.remove('sel','ok','ko');
        if (isSel && isCorrect) b.classList.add('ok');
        else if (isSel && !isCorrect) b.classList.add('ko');
        else if (isCorrect && (opt.reveal || revealNow)) b.classList.add('ok');
      });
    }
  };
}

/* ============================================================
   CHAPITRE 2 — dimensions & échelles
   ============================================================ */
function initCh2(){
  /* A : pièce 3D avec dimensions cliquables */
  const svg = svgRoot($('#anim-dims'), 520, 320);
  const rx = 0.5, ry = -0.42, sc = 2.0, cx = 165, cy = 160;
  renderModel(svg, S('g', {}, svg), modelSupport(), rx, ry, { scale: sc, cx, cy });
  const P3 = (x,y,z) => { const q = rotP({x,y,z}, rx, ry); return { x: cx + q.x*sc, y: cy - q.y*sc }; };
  const arr = addArrowMarker(svg, 'arrD2' + uid(), '#12b3bd');
  const defsInfo = '#dimsInfo';
  const DIMS = [
    { key:'L', color:'#12b3bd', title:'Longueur',
      txt:"La <b>LONGUEUR</b> : la plus grande dimension de la face principale. Ici la base mesure <b>80 mm</b> de long." },
    { key:'l', color:'#ef8b2c', title:'Largeur',
      txt:"La <b>LARGEUR</b> : la dimension dans le sens de la profondeur (de l'avant vers l'arrière). Ici : <b>50 mm</b>." },
    { key:'H', color:'#16325c', title:'Hauteur',
      txt:"La <b>HAUTEUR</b> : la dimension verticale, du bas vers le haut. Ici : <b>60 mm</b> (base + montant)." },
    { key:'e', color:'#1fa25a', title:'Épaisseur',
      txt:"L'<b>ÉPAISSEUR</b> : la dimension fine d'une plaque. Ici la base a <b>10 mm</b> d'épaisseur." },
    { key:'D', color:'#e0504a', title:'Diamètre Ø',
      txt:"Le <b>DIAMÈTRE Ø</b> : la distance d'un bord à l'autre du trou, en passant par le centre. Ici : <b>Ø 12 mm</b>. Le symbole Ø est obligatoire pour un trou." },
    { key:'R', color:'#8e6bc1', title:'Rayon R',
      txt:"Le <b>RAYON R</b> : la distance du <b>centre</b> au bord d'un cercle ou d'un arrondi. Ici le petit disque de droite : R 10, soit un diamètre de 20 mm." }
  ];
  function mkDim(key, build){
    const g = S('g', { class: 'dim-group clickable' }, svg);
    build(g);
    g.addEventListener('click', () => {
      const d = DIMS.find(x => x.key === key);
      $(defsInfo).innerHTML = `<span style="color:${d.color};font-weight:800">${d.title}</span> — ${d.txt}`;
    });
    return g;
  }
  const p1 = P3(0,0,0), p2 = P3(80,0,0);
  mkDim('L', g => {
    coteH(g, arr, p1.x, p2.x, p1.y + 30, '80 (longueur)', p1.y, p2.y, { color: '#12b3bd' });
  });
  const p3 = P3(80,0,0), p4 = P3(80,50,0);
  mkDim('l', g => {
    const off = { x: 34, y: -12 };
    S('line', { x1: p3.x, y1: p3.y, x2: p3.x+off.x, y2: p3.y+off.y, stroke: '#ef8b2c', 'stroke-width': 1 }, g);
    S('line', { x1: p4.x, y1: p4.y, x2: p4.x+off.x, y2: p4.y+off.y, stroke: '#ef8b2c', 'stroke-width': 1 }, g);
    S('line', { x1: p3.x+off.x, y1: p3.y+off.y, x2: p4.x+off.x, y2: p4.y+off.y,
      stroke: '#ef8b2c', 'stroke-width': 1.4, 'marker-start': `url(#${arr})`, 'marker-end': `url(#${arr})` }, g);
    T(g, (p3.x+p4.x)/2 + off.x + 6, (p3.y+p4.y)/2 + off.y, '50 (largeur)',
      { fill: '#ef8b2c', 'font-weight': 700, 'font-size': 12.5 });
  });
  const p5 = P3(0,50,60), p6 = P3(0,50,0);
  mkDim('H', g => {
    const off = { x: -30, y: -6 };
    S('line', { x1: p5.x, y1: p5.y, x2: p5.x+off.x, y2: p5.y+off.y, stroke: '#16325c', 'stroke-width': 1 }, g);
    S('line', { x1: p6.x, y1: p6.y, x2: p6.x+off.x, y2: p6.y+off.y, stroke: '#16325c', 'stroke-width': 1 }, g);
    S('line', { x1: p5.x+off.x, y1: p5.y+off.y, x2: p6.x+off.x, y2: p6.y+off.y,
      stroke: '#16325c', 'stroke-width': 1.4, 'marker-start': `url(#${arr})`, 'marker-end': `url(#${arr})` }, g);
    T(g, p6.x + off.x - 6, (p5.y+p6.y)/2 + off.y + 16, '60 (hauteur)',
      { fill: '#16325c', 'font-weight': 700, 'font-size': 12.5, 'text-anchor': 'middle' });
  });
  const p7 = P3(80,0,10), p8 = P3(80,0,0);
  mkDim('e', g => {
    const off = { x: 26, y: 14 };
    S('line', { x1: p7.x, y1: p7.y, x2: p7.x+off.x, y2: p7.y+off.y, stroke: '#1fa25a', 'stroke-width': 1 }, g);
    S('line', { x1: p8.x, y1: p8.y, x2: p8.x+off.x, y2: p8.y+off.y, stroke: '#1fa25a', 'stroke-width': 1 }, g);
    S('line', { x1: p7.x+off.x, y1: p7.y+off.y, x2: p8.x+off.x, y2: p8.y+off.y,
      stroke: '#1fa25a', 'stroke-width': 1.4, 'marker-start': `url(#${arr})`, 'marker-end': `url(#${arr})` }, g);
    T(g, p7.x + off.x + 4, (p7.y+p8.y)/2 + off.y + 4, '10 (épaisseur)',
      { fill: '#1fa25a', 'font-weight': 700, 'font-size': 12 });
  });
  mkDim('D', g => {
    const rim = P3(30 - 6*0.707, 38, 36 - 6*0.707);
    leader(g, arr, rim.x, rim.y, rim.x - 46, rim.y - 30, 'Ø 12 (diamètre)', { shelf: 8, color: '#e0504a' });
  });
  /* le petit disque : R et Ø */
  const dg = S('g', { class: 'dim-group clickable' }, svg);
  S('circle', { cx: 420, cy: 120, r: 30, fill: '#eaf2fb', stroke: '#16325c', 'stroke-width': 2.2 }, dg);
  techLine(dg, 420-36, 120, 420+36, 120, 'mixte');
  techLine(dg, 420, 120-36, 420, 120+36, 'mixte');
  S('line', { x1: 420, y1: 120, x2: 420+30, y2: 120, stroke: '#8e6bc1', 'stroke-width': 1.4, 'marker-end': `url(#${arr})` }, dg);
  T(dg, 452, 112, 'R 10', { fill: '#8e6bc1', 'font-weight': 700, 'font-size': 12.5 });
  S('line', { x1: 420-30, y1: 150, x2: 420+30, y2: 150, stroke: '#e0504a', 'stroke-width': 1.4, 'marker-start': `url(#${arr})`, 'marker-end': `url(#${arr})` }, dg);
  T(dg, 420, 166, 'Ø 20', { fill: '#e0504a', 'font-weight': 700, 'font-size': 12.5, 'text-anchor': 'middle' });
  dg.addEventListener('click', () => {
    $(defsInfo).innerHTML = `<span style="color:#8e6bc1;font-weight:800">Rayon &amp; Diamètre</span> —
      Le <b>rayon R</b> va du centre au bord ; le <b>diamètre Ø</b> traverse tout le cercle en passant par le centre.
      Ici : R 10 → Ø 20 (le diamètre est le <b>double</b> du rayon).`;
  });

  /* B : les échelles en animation */
  const ech = $('#anim-echelles');
  ech.innerHTML = `<div style="padding:10px 14px">
    <div style="font-weight:700;color:#16325c;margin-bottom:8px">Objet réel : longueur 100 mm — représenté aux différentes échelles :</div>
    ${[['1:5','réduction',20],['1:2','réduction',50],['1:1','échelle réelle',100],['2:1','agrandissement',200],['5:1','agrandissement',500]]
      .map((r,i) => `<div style="display:flex;align-items:center;gap:8px;margin:9px 0">
        <span class="q-opt sel" style="min-width:52px;text-align:center">${r[0]}</span>
        <span style="width:110px;font-size:12.5px;color:#5b6b82">${r[1]}</span>
        <div style="flex:1;background:#eef3f9;border-radius:6px;height:22px;position:relative">
          <div class="echbar" data-w="${Math.min(r[2],500)/500*100}" style="height:100%;width:0;border-radius:6px;
            background:linear-gradient(90deg,#12b3bd,#0d97a0);transition:width 1.1s ${i*0.18}s"></div>
        </div>
        <b style="width:86px;color:#d97711">${r[2]} mm</b>
      </div>`).join('')}
    <div style="font-size:12px;color:#5b6b82;margin-top:6px">Les barres sont à l'échelle entre elles (les valeurs affichées sont exactes).</div>
  </div>`;
  setTimeout(() => ech.querySelectorAll('.echbar').forEach(b => b.style.width = b.dataset.w + '%'), 150);

  /* C : simulateur */
  const sim = $('#sim-echelle');
  const scales = [['1:10',1,10],['1:5',1,5],['1:2',1,2],['1:1',1,1],['2:1',2,1],['5:1',5,1],['10:1',10,1]];
  sim.innerHTML = `<div style="padding:14px 16px">
    <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-bottom:10px">
      <b style="color:#16325c">Échelle :</b><span id="simChips" style="display:flex;gap:6px;flex-wrap:wrap"></span>
    </div>
    <div style="display:flex;gap:10px;align-items:center;margin-bottom:12px">
      <b style="color:#16325c">Dimension réelle :</b>
      <input id="simSlider" type="range" min="10" max="200" step="2" value="100" style="flex:1;accent-color:#ef8b2c">
      <b id="simReal" style="color:#ef8b2c;min-width:64px">100 mm</b>
    </div>
    <div style="background:#eef3f9;border-radius:10px;padding:12px">
      <div style="font-size:12.5px;color:#5b6b82;margin-bottom:4px">🔺 Dimension RÉELLE (l'objet vrai)</div>
      <div style="background:#eef3f9;height:26px;position:relative"><div id="barReal" style="height:100%;background:#12b3bd;border-radius:6px;transition:width .25s"></div></div>
      <div style="font-size:12.5px;color:#5b6b82;margin:12px 0 4px">📄 Dimension REPRÉSENTÉE sur le dessin (à l'échelle choisie)</div>
      <div style="background:#eef3f9;height:26px;position:relative"><div id="barDraw" style="height:100%;background:#ef8b2c;border-radius:6px;transition:width .25s"></div></div>
      <div id="simCalc" style="margin-top:12px;font-weight:700;color:#16325c"></div>
    </div></div>`;
  const chipsBox = sim.querySelector('#simChips');
  let curScale = scales[3];
  scales.forEach((sc2, i) => {
    const b = document.createElement('button');
    b.className = 'q-opt' + (i === 3 ? ' sel' : ''); b.textContent = sc2[0];
    b.addEventListener('click', () => { curScale = sc2;
      chipsBox.querySelectorAll('.q-opt').forEach(x => x.classList.remove('sel'));
      b.classList.add('sel'); upd(); });
    chipsBox.appendChild(b);
  });
  function upd(){
    const real = +sim.querySelector('#simSlider').value;
    const k = curScale[1] / curScale[2];
    const drawn = real * k;
    const maxV = 200 * 10;
    sim.querySelector('#barReal').style.width = Math.max(real / maxV * 100, 1.2) + '%';
    sim.querySelector('#barDraw').style.width = Math.max(drawn / maxV * 100, 1.2) + '%';
    sim.querySelector('#simReal').textContent = real + ' mm';
    const type = k === 1 ? 'échelle réelle' : (k < 1 ? 'réduction' : 'agrandissement');
    sim.querySelector('#simCalc').innerHTML =
      `dessinée = réelle × ${curScale[1]} ÷ ${curScale[2]} = ${real} × ${k.toFixed(2).replace(/\.?0+$/,'')} = <b style="color:#d97711">${+drawn.toFixed(1)} mm</b>
      &nbsp;·&nbsp; type : <b>${type}</b>`;
  }
  sim.querySelector('#simSlider').addEventListener('input', upd);
  upd();
}

/* ---------- Vérification chapitre 2 ---------- */
function initCheckCh2(){
  const zone = $('#check-ch2');
  const fb = document.createElement('div'); fb.className = 'info-box'; fb.dataset.ch = 'ch2';
  registerCheck('ch2', fb);
  const wrap = document.createElement('div'); wrap.className = 'ex-part';
  wrap.style.borderLeftColor = '#12b3bd';
  wrap.innerHTML = `<h3 style="color:#12b3bd">✅ Vérifie-toi — les dimensions</h3>
    <p class="consigne-mini">Clique sur la cote qui indique un DIAMÈTRE :</p>`;
  const row = document.createElement('div'); row.className = 'q-opts';
  [['80','longueur'],['10','épaisseur'],['Ø 12','diamètre'],['R 5','rayon']].forEach(o => {
    const b = document.createElement('button'); b.className = 'q-opt'; b.textContent = o[0];
    b.addEventListener('click', () => {
      if (o[1] === 'diamètre'){ b.classList.add('ok'); row.querySelectorAll('.q-opt').forEach(x => x.disabled = true);
        fb.innerHTML = '<span class="fb-ok">✔ Exact ! Le symbole Ø signale toujours un DIAMÈTRE (un trou, un cylindre). R = rayon.</span>';
        markCheck('ch2');
      } else { b.classList.add('ko'); fb.innerHTML = `<span class="fb-ko">✖ Non, ${o[0]} indique une ${o[1] === 'rayon' ? 'un rayon' : o[1]}.</span> Réessaie.`;
        setTimeout(() => b.classList.remove('ko'), 800); }
    });
    row.appendChild(b);
  });
  wrap.appendChild(row); wrap.appendChild(fb); zone.appendChild(wrap);
}

/* ============================================================
   CHAPITRE 3 — les traits
   ============================================================ */
function initCh3(){
  [['sample-fort','fort'],['sample-fin','fin'],['sample-cache','cache'],['sample-mixte','mixte']]
    .forEach(([id, type]) => {
      const svg = svgRoot($('#' + id), 240, 40);
      techLine(svg, 12, 20, 228, 20, type);
      T(svg, 12, 12, { fort:'arête VISIBLE', fin:'cote / hachure', cache:'arête CACHÉE', mixte:'axe de symétrie' }[type],
        { 'font-size': 10.5, fill: '#5b6b82' });
    });

  /* Animation 3D → 2D */
  const svg = svgRoot($('#anim-traits3d'), 470, 240);
  renderModel(svg, S('g', {}, svg), modelSupport(), 0.45, -0.5, { scale: 0.95, cx: 95, cy: 118 });
  T(svg, 95, 226, 'La pièce en volume', { 'text-anchor': 'middle', 'font-size': 12, fill: '#16325c', 'font-weight': 700 });
  const arrP = addArrowMarker(svg, 'arrProj' + uid(), '#ef8b2c');
  S('path', { d: 'M 200,120 L 252,120', stroke: '#ef8b2c', 'stroke-width': 3,
    'marker-end': `url(#${arrP})`, fill: 'none' }, svg);
  T(svg, 226, 104, 'on', { 'text-anchor': 'middle', 'font-size': 11, fill: '#d97711', 'font-weight': 700 });
  T(svg, 226, 138, 'projette', { 'text-anchor': 'middle', 'font-size': 11, fill: '#d97711', 'font-weight': 700 });
  const s = 1.45, ox = 300, oy = 60;
  const gFort = S('g', { opacity: 0 }, svg), gCache = S('g', { opacity: 0 }, svg),
        gMixte = S('g', { opacity: 0 }, svg), gCotes = S('g', { opacity: 0 }, svg);
  [gFort, gCache, gMixte, gCotes].forEach(g => g.style.transition = 'opacity .7s');
  const H=60,B=10,HX=30,HZ=36,HR=6;
  techPoly(gFort, [[0,0],[80,0],[80,60],[0,60]].map(p=>[ox+p[0]*s, oy+p[1]*s]), 'fort', true);
  techLine(gFort, ox, oy+50*s, ox+80*s, oy+50*s, 'fort');
  S('circle', { cx: ox+30*s, cy: oy+24*s, r: 6*s, fill:'none', stroke: STYLES.fort.stroke, 'stroke-width': STYLES.fort.w }, gFort);
  [12,18,62,68].forEach(x => techLine(gCache, ox+x*s, oy+50*s, ox+x*s, oy+60*s, 'cache'));
  techLine(gMixte, ox+30*s, oy+10*s, ox+30*s, oy+38*s, 'mixte');
  techLine(gMixte, ox+18*s, oy+24*s, ox+42*s, oy+24*s, 'mixte');
  const arr2 = addArrowMarker(svg, 'arrT3' + uid(), '#5b8bc0');
  coteH(gCotes, arr2, ox, ox+80*s, oy+76, '80', oy+60*s, oy+60*s);
  coteV(gCotes, arr2, ox+80*s+18, oy, oy+60*s, '60', ox+80*s, ox+80*s);
  T(svg, ox+40*s, oy-14, 'Vue de face', { 'text-anchor': 'middle', 'font-size': 12, fill: '#16325c', 'font-weight': 700 });
  T(svg, ox+40*s, oy+96, 'contour (fort) · arêtes cachées (interrompu) · axe (mixte) · cotes (fin)',
    { 'text-anchor': 'middle', 'font-size': 10.5, fill: '#5b6b82' });
  let timers3 = [];
  function playTraits(){
    timers3.forEach(clearTimeout);
    [gFort, gCache, gMixte, gCotes].forEach(g => g.setAttribute('opacity', 0));
    [[gFort,200],[gCache,1100],[gMixte,1900],[gCotes,2600]].forEach(([g,t]) =>
      timers3.push(setTimeout(() => g.style.opacity = 1, t)));
  }
  $('#traitsReplay').addEventListener('click', playTraits);
  playTraits();

  /* Manipulation : cliquer les lignes */
  const svg2 = svgRoot($('#anim-traits-clic'), 460, 300);
  const arr3 = addArrowMarker(svg2, 'arrTc' + uid(), '#5b8bc0');
  const s2 = 1.6, ox2 = 24, oy2 = 24;
  const gV = S('g', { transform: `translate(${ox2},${oy2})` }, svg2);
  drawViewInto(gV, 'face', s2);
  coteH(gV, arr3, 0, 80*s2, 60*s2+16, '80', 60*s2, 60*s2);
  const gV2 = S('g', { transform: `translate(${ox2+40},${oy2+150})` }, svg2);
  drawViewInto(gV2, 'dessus', s2);
  const fb = $('#traitsInfo');
  registerCheck('ch3', fb);
  const targets = [
    { pts: [[ox2, oy2], [ox2+80*s2, oy2]], ans: 'fort',
      why: "C'est le <b>contour</b> de la pièce : trait <b>continu FORT</b> (le plus épais)." },
    { pts: [[ox2+12*s2, oy2+50*s2], [ox2+12*s2, oy2+60*s2]], ans: 'cache',
      why: "Cette ligne montre un trou de la base qu'on ne voit pas de face : trait <b>interrompu fin</b> (tirets)." },
    { pts: [[ox2+30*s2, oy2+24*s2-14], [ox2+30*s2, oy2+24*s2+14]], ans: 'mixte',
      why: "C'est l'<b>axe du trou</b> : trait <b>mixte fin</b> (tiret-point)." },
    { pts: [[ox2, oy2+60*s2+16], [ox2+80*s2, oy2+60*s2+16]], ans: 'fin',
      why: "C'est une <b>ligne de cote</b> : trait <b>continu fin</b>." }
  ];
  const names = { fort:'Continu fort', fin:'Continu fin', cache:'Interrompu fin', mixte:'Mixte fin' };
  let found = 0, firstTry = 0;
  targets.forEach(tg => {
    const hit = S('line', { x1: tg.pts[0][0], y1: tg.pts[0][1], x2: tg.pts[1][0], y2: tg.pts[1][1],
      stroke: 'transparent', 'stroke-width': 14, class: 'clickable' }, svg2);
    hit.style.pointerEvents = 'all';
    hit.addEventListener('click', () => {
      fb.innerHTML = `<b>De quel type de trait s'agit-il ?</b><div class="q-opts" style="margin-top:6px" id="traitChoices"></div>`;
      const ch = fb.querySelector('#traitChoices');
      Object.keys(names).forEach(k => {
        const b = document.createElement('button'); b.className = 'q-opt'; b.textContent = names[k];
        b.addEventListener('click', () => {
          if (k === tg.ans){
            b.classList.add('ok'); hit.setAttribute('stroke', 'rgba(31,162,90,0.35)');
            fb.innerHTML = `<span class="fb-ok">✔ Bravo ! ${tg.why}</span> (${found+1}/4 trouvés)`;
            found++;
            if (found === 4){ fb.innerHTML += '<br><span class="fb-ok">🎉 Tous les traits identifiés !</span>'; markCheck('ch3'); }
          } else {
            b.classList.add('ko'); fb.innerHTML = `<span class="fb-ko">✖ Non, c'est un trait ${names[k].toLowerCase()}.</span> Réessaie !`;
            setTimeout(() => b.classList.remove('ko'), 700);
          }
        });
        ch.appendChild(b);
      });
    });
  });
}

/* ============================================================
   CHAPITRE 4 — disposition européenne : animation + manipulation
   ============================================================ */
function initCh4(){
  const svg = svgRoot('#anim-projection', 660, 540);
  const CX = 330, CY = 280, s = 1.0;
  const GAP = 14;
  const slots = {
    face:     { cx: CX, cy: CY, w: 80*s, h: 60*s },
    dessous:  { cx: CX, cy: CY - (60*s/2 + GAP + 50*s/2), w: 80*s, h: 50*s },
    dessus:   { cx: CX, cy: CY + (60*s/2 + GAP + 50*s/2), w: 80*s, h: 50*s },
    droite:   { cx: CX - (80*s/2 + GAP + 50*s/2), cy: CY, w: 50*s, h: 60*s },
    gauche:   { cx: CX + (80*s/2 + GAP + 50*s/2), cy: CY, w: 50*s, h: 60*s },
    derriere: { cx: CX + (80*s/2 + GAP + 50*s/2) + (50*s/2 + GAP + 50*s/2), cy: CY, w: 50*s, h: 60*s }
  };
  const captions = [
    'Étape 1 — Voici l\'objet technique, vu en volume. On peut le regarder depuis 6 directions différentes.',
    'Étape 2 — Les observateurs regardent la pièce bien perpendiculairement à chaque face (projection orthogonale).',
    'Étape 3 — Les plans de projection se placent derrière la pièce (par rapport à chaque observateur) : chaque vue s\'y dessine.',
    'Étape 4 — On RABAT les plans : ils pivotent autour de leurs charnières jusqu\'à devenir la feuille de dessin.',
    'Étape 5 — Résultat : la disposition européenne ! Dessus SOUS la face, dessous AU-DESSUS, gauche À DROITE, droite À GAUCHE, derrière tout à droite.'
  ];
  const vGroups = {}, planeRects = {}, foldables = {};
  function buildPlanes(){
    Object.keys(slots).forEach(kind => {
      const sl = slots[kind];
      const g = S('g', { opacity: 0 }, svg);
      const inner = S('g', {}, g);
      S('rect', { x: sl.cx - sl.w/2 - 6, y: sl.cy - sl.h/2 - 6, width: sl.w + 12, height: sl.h + 12,
        fill: kind === 'face' ? '#eaf2fb' : '#fff', stroke: '#9db6d8', 'stroke-width': 1.4,
        rx: 4, 'stroke-dasharray': kind === 'face' ? '' : '6 4' }, inner);
      const vg = S('g', { transform: `translate(${sl.cx - sl.w/2},${sl.cy - sl.h/2})` }, inner);
      drawViewInto(vg, kind, s);
      if (kind !== 'face'){
        T(g, sl.cx, sl.cy - sl.h/2 - 10, VIEW_NAMES[kind], { 'text-anchor': 'middle',
          'font-size': 10.5, fill: '#d97711', 'font-weight': 700 });
      }
      vGroups[kind] = g;
      const vert = (kind === 'droite' || kind === 'gauche' || kind === 'derriere');
      if (kind !== 'face') foldables[kind] = { g, vert, cx: sl.cx, cy: sl.cy };
    });
  }
  buildPlanes();
  function drawObject(show){
    svg.querySelectorAll('.ch4obj').forEach(e => e.remove());
    if (!show) return;
    const wrap = S('g', { class: 'ch4obj' }, svg);
    renderModel(svg, wrap, modelSupport(), 0.45, -0.5, { scale: 0.72, cx: CX, cy: CY });
    T(wrap, CX, CY + 66, 'L\'objet technique', { 'text-anchor': 'middle', 'font-size': 12,
      fill: '#16325c', 'font-weight': 700 });
  }
  function drawObservers(show){
    svg.querySelectorAll('.ch4obs').forEach(e => e.remove());
    if (!show) return;
    const g = S('g', { class: 'ch4obs' }, svg);
    const arr = addArrowMarker(svg, 'arrObs' + uid(), '#e0504a');
    const obs = [
      { x: CX, y: CY - 108, dx: 0, dy: 42, t: 'observateur du DESSUS' },
      { x: CX, y: CY + 118, dx: 0, dy: -46, t: 'observateur du DESSOUS' },
      { x: CX - 128, y: CY, dx: 46, dy: 0, t: 'observateur de DROITE' },
      { x: CX + 128, y: CY, dx: -46, dy: 0, t: 'observateur de GAUCHE' },
      { x: CX + 232, y: CY, dx: -46, dy: 0, t: 'par derrière' }
    ];
    obs.forEach(o => {
      S('line', { x1: o.x, y1: o.y, x2: o.x + o.dx, y2: o.y + o.dy, stroke: '#e0504a',
        'stroke-width': 2.4, 'marker-end': `url(#${arr})` }, g);
      T(g, o.x + (o.dx ? o.dx/2 : 34), o.y + (o.dy ? o.dy/2 - 8 : -10), o.t,
        { 'text-anchor': 'middle', 'font-size': 10.5, fill: '#e0504a', 'font-weight': 700 });
    });
  }
  function setFold(f){
    Object.keys(foldables).forEach(k => {
      const fd = foldables[k];
      const fx = fd.vert ? clamp(f, 0.04, 1) : 1;
      const fy = fd.vert ? 1 : clamp(f, 0.04, 1);
      fd.g.setAttribute('transform', `translate(${fd.cx},${fd.cy}) scale(${fx},${fy}) translate(${-fd.cx},${-fd.cy})`);
    });
  }
  let step = -1, animT = null;
  function renderStep(i){
    step = clamp(i, 0, 4);
    Object.values(vGroups).forEach(g => { g.setAttribute('opacity', step >= 2 ? 1 : 0);
      if (step === 4){ g.style.transition = 'opacity .5s'; g.style.opacity = 1; } });
    drawObject(step <= 2);
    drawObservers(step === 1);
    if (step === 2) setFold(0.06);
    if (step === 3){
      const t0 = performance.now();
      const from = 0.06;
      const anim = ts => {
        const k = clamp((ts - t0) / 1400, 0, 1);
        setFold(from + (1 - from) * (k < .5 ? 2*k*k : 1 - Math.pow(-2*k+2, 2)/2));
        if (k < 1) animT = requestAnimationFrame(anim);
      };
      if (animT) cancelAnimationFrame(animT);
      animT = requestAnimationFrame(anim);
    }
    if (step === 4) setFold(1);
    $('#projCaption').innerHTML = captions[step];
    $('#projCaption').style.borderLeftColor = '#12b3bd';
  }
  $('#projNext').addEventListener('click', () => renderStep(step + 1));
  $('#projPrev').addEventListener('click', () => { if (animT) cancelAnimationFrame(animT); renderStep(step - 1); });
  $('#projReplay').addEventListener('click', () => { if (animT) cancelAnimationFrame(animT); renderStep(0); });
  let autoT = null;
  $('#projAuto').addEventListener('click', () => {
    if (autoT){ clearInterval(autoT); autoT = null; $('#projAuto').textContent = '▶ Défiler seul'; return; }
    $('#projAuto').textContent = '⏸ Stop';
    renderStep(0);
    autoT = setInterval(() => {
      if (step >= 4){ clearInterval(autoT); autoT = null; $('#projAuto').textContent = '▶ Défiler seul'; return; }
      renderStep(step + 1);
    }, 2400);
  });
  renderStep(0);

  /* ----- Manipulation : placer les vues ----- */
  const svg2 = svgRoot('#manip-vues', 540, 330);
  const s2 = 0.9, GAP2 = 10;
  const cx2 = 260, cy2 = 140;
  const slots2 = {
    face:    { cx: cx2, cy: cy2, w: 80*s2, h: 60*s2, name: 'face' },
    dessous: { cx: cx2, cy: cy2 - (60*s2/2 + GAP2 + 50*s2/2), w: 80*s2, h: 50*s2 },
    dessus:  { cx: cx2, cy: cy2 + (60*s2/2 + GAP2 + 50*s2/2), w: 80*s2, h: 50*s2 },
    droite:  { cx: cx2 - (80*s2/2 + GAP2 + 50*s2/2), cy: cy2, w: 50*s2, h: 60*s2 },
    gauche:  { cx: cx2 + (80*s2/2 + GAP2 + 50*s2/2), cy: cy2, w: 50*s2, h: 60*s2 }
  };
  Object.entries(slots2).forEach(([k, sl]) => {
    const g = S('g', {}, svg2);
    Object.assign(sl, { el: g, kind: k }); g.dataset.kind = k;
    S('rect', { x: sl.cx - sl.w/2, y: sl.cy - sl.h/2, width: sl.w, height: sl.h,
      fill: k === 'face' ? '#eaf2fb' : '#fff', stroke: '#9db6d8', rx: 3,
      'stroke-width': 1.2, 'stroke-dasharray': k === 'face' ? '' : '6 4' }, g);
    if (k !== 'face'){
      const vg = S('g', { transform: `translate(${sl.cx - sl.w/2},${sl.cy - sl.h/2})`, opacity: 0 }, g);
      drawViewInto(vg, k, s2);
      sl.viewG = vg;
      if (k === 'dessous' || k === 'dessus'){
        T(g, sl.cx - sl.w/2 - 8, sl.cy + 4, VIEW_NAMES[k].replace('Vue de ', '').toUpperCase(),
          { 'text-anchor': 'end', 'font-size': 10, fill: '#d97711', 'font-weight': 800 });
      } else {
        T(g, sl.cx, sl.cy - sl.h/2 - 7, VIEW_NAMES[k].replace('Vue de ', '').toUpperCase(),
          { 'text-anchor': 'middle', 'font-size': 10, fill: '#d97711', 'font-weight': 800 });
      }
    } else {
      const face = S('g', { transform: `translate(${sl.cx - sl.w/2},${sl.cy - sl.h/2})` }, g);
      drawViewInto(face, 'face', s2);
      T(svg2, cx2, 22, 'FACE : vue centrale déjà placée', { 'text-anchor': 'middle',
        'font-size': 10, fill: '#5b6b82', 'font-weight': 700 });
    }
  });
  const trayKinds = ['dessus','dessous','gauche','droite'];
  let placed = 0, tries = 0;
  const vfb = $('#vuesFeedback');
  function buildThumbs(){
    svg2.querySelectorAll('.thumb').forEach(e => e.remove());
    placed = 0; tries = 0;
    vfb.innerHTML = 'Glisse chaque vignette dans la case correspondante. Tu peux réessayer.';
    vfb.style.borderLeftColor = '#23477f';
    Object.values(slots2).forEach(sl => { if (sl.viewG) sl.viewG.setAttribute('opacity', 0);
      if (sl.el) sl.el.querySelector('rect').setAttribute('stroke', '#9db6d8'); });
    const shuffled = trayKinds.slice().sort(() => Math.random() - 0.5);
    shuffled.forEach((kind, i) => {
      const [mw, mh] = VIEW_SIZE[kind];
      const ox = 60 + i * 115, oy = 262;
      const g = S('g', { class: 'thumb', 'data-kind': kind, transform: `translate(${ox - mw*s2/2},${oy - mh*s2/2})` }, svg2);
      S('rect', { x: -4, y: -4, width: mw*s2 + 8, height: mh*s2 + 8, fill: '#fff',
        stroke: '#12b3bd', rx: 6, 'stroke-width': 2 }, g);
      const vg = S('g', {}, g);
      drawViewInto(vg, kind, s2);
      const hit = S('rect', { x: -8, y: -8, width: mw*s2 + 16, height: mh*s2 + 16,
        fill: 'transparent' }, g);
      hit.style.pointerEvents = 'all';
      const home = { x: ox - mw*s2/2, y: oy - mh*s2/2 };
      makeDraggable(hit, svg2, {
        onMove: (pt) => g.setAttribute('transform', `translate(${pt.x - mw*s2/2},${pt.y - mh*s2/2})`),
        onEnd: (pt) => {
          tries++;
          let best = null, bd = 1e9;
          Object.values(slots2).forEach(sl => {
            const d = Math.hypot(pt.x - sl.cx, pt.y - sl.cy);
            if (d < bd){ bd = d; best = sl; }
          });
          if (best && bd < 46 && best.kind !== 'face'){
            if (best.kind === kind){
              g.setAttribute('transform', `translate(${best.cx - mw*s2/2},${best.cy - mh*s2/2})`);
              g.dataset.locked = '1'; hit.style.pointerEvents = 'none';
              best.el.querySelector('rect').setAttribute('stroke', '#1fa25a');
              best.viewG.setAttribute('opacity', 0);
              placed++;
              vfb.innerHTML = `<span class="fb-ok">✔ ${VIEW_NAMES[kind]} bien placée ! (${placed}/4)</span>`;
              vfb.style.borderLeftColor = '#1fa25a';
              if (placed === 4){
                vfb.innerHTML = `<span class="fb-ok">🎉 Parfait ! Les 4 vues respectent la disposition européenne
                  (${tries} essais). Tu maîtrises le chapitre 4 !</span>`;
                markCheck('ch4');
              }
            } else {
              g.setAttribute('transform', `translate(${home.x},${home.y})`);
              g.classList.add('shake');
              best.el.querySelector('rect').setAttribute('stroke', '#e0504a');
              setTimeout(() => { g.classList.remove('shake'); best.el.querySelector('rect').setAttribute('stroke', '#9db6d8'); }, 700);
              vfb.innerHTML = `<span class="fb-ko">✖ Non ! Souviens-toi : la vue de dessus se place SOUS la face,
                la vue de gauche À DROITE…</span>`;
              vfb.style.borderLeftColor = '#e0504a';
            }
          } else {
            g.setAttribute('transform', `translate(${home.x},${home.y})`);
          }
        }
      });
    });
  }
  $('#vuesReplay').addEventListener('click', buildThumbs);
  buildThumbs();
  registerCheck('ch4', $('#vuesFeedback'));
}

/* ============================================================
   CHAPITRE 5 — la cotation
   ============================================================ */
function initCh5(){
  /* Animation étape par étape */
  const svg = svgRoot('#anim-cotation', 500, 300);
  const arr = addArrowMarker(svg, 'arrC5' + uid(), '#5b8bc0');
  const ox = 90, oy = 60, s = 2, W = 90*s, H = 60*s;
  const caps = [
    'Étape 1 — On dessine la pièce : contours et arêtes visibles en trait continu FORT.',
    'Étape 2 — Les lignes d\'ATTACHE (traits fins) partent des bords que l\'on veut coter.',
    'Étape 3 — La LIGNE DE COTE (trait fin) se place parallèle au bord, à distance régulière.',
    'Étape 4 — Les FLÈCHES touchent les lignes d\'attache (ou se placent à l\'extérieur si l\'espace est petit).',
    'Étape 5 — La VALEUR s\'écrit au-dessus de la ligne de cote, au milieu, en mm et sans unité.',
    'Étape 6 — Pour un trou ou un cylindre : le repère porte le symbole Ø. Ici Ø 20.'
  ];
  const gs = [];
  for (let i = 0; i < 6; i++) gs.push(S('g', { opacity: i === 0 ? 1 : 0, style: 'transition:opacity .6s' }, svg));
  techPoly(gs[0], [[0,0],[W,0],[W,H],[0,H]].map(p => [ox+p[0], oy+p[1]]), 'fort', true);
  S('circle', { cx: ox+30*s, cy: oy+32*s, r: 10*s, fill: 'none', stroke: STYLES.fort.stroke, 'stroke-width': STYLES.fort.w }, gs[0]);
  T(gs[0], ox+W/2, oy-10, 'Plaque d\'appui', { 'text-anchor': 'middle', 'font-size': 12, fill: '#16325c', 'font-weight': 700 });
  // attaches
  techLine(gs[1], ox, oy+H, ox, oy+H+26, 'fin');
  techLine(gs[1], ox+W, oy+H, ox+W, oy+H+26, 'fin');
  techLine(gs[1], ox+W, oy, ox+W+26, oy, 'fin');
  techLine(gs[1], ox+W, oy+H, ox+W+26, oy+H, 'fin');
  // lignes de cote
  techLine(gs[2], ox, oy+H+16, ox+W, oy+H+16, 'fin');
  techLine(gs[2], ox+W+16, oy, ox+W+16, oy+H, 'fin');
  // flèches
  S('path', { d: `M ${ox},${oy+H+16} l 9,-3.4 l 0,6.8 z`, fill: '#5b8bc0' }, gs[3]);
  S('path', { d: `M ${ox+W},${oy+H+16} l -9,-3.4 l 0,6.8 z`, fill: '#5b8bc0' }, gs[3]);
  S('path', { d: `M ${ox+W+16},${oy} l -3.4,9 l 6.8,0 z`, fill: '#5b8bc0' }, gs[3]);
  S('path', { d: `M ${ox+W+16},${oy+H} l -3.4,-9 l 6.8,0 z`, fill: '#5b8bc0' }, gs[3]);
  // valeurs
  T(gs[4], ox+W/2, oy+H+12, '90', { 'text-anchor': 'middle', 'font-weight': 800, 'font-size': 14, fill: '#16325c' });
  T(gs[4], ox+W+12, oy+H/2, '60', { 'text-anchor': 'middle', 'font-weight': 800, 'font-size': 14, fill: '#16325c',
    transform: `rotate(-90 ${ox+W+12} ${oy+H/2})` });
  // Ø
  leader(gs[5], arr, ox+30*s - 7*s, oy+32*s - 7*s, ox+30*s - 46, oy+32*s - 34, 'Ø 20', { shelf: 14 });
  let c5step = 0, c5timer = null;
  function playCot(){
    clearInterval(c5timer); c5step = 0;
    gs.forEach((g, i) => g.setAttribute('opacity', i === 0 ? 1 : 0));
    $('#cotCaption').innerHTML = caps[0];
    c5timer = setInterval(() => {
      c5step++;
      if (c5step >= 6){ clearInterval(c5timer); return; }
      gs[c5step].setAttribute('opacity', 1);
      $('#cotCaption').innerHTML = caps[c5step];
    }, 1500);
  }
  $('#cotReplay').addEventListener('click', playCot);
  playCot();

  /* Compare correct / incorrect */
  const svg2 = svgRoot('#anim-cot-compare', 640, 300);
  const arr2 = addArrowMarker(svg2, 'arrC5b' + uid(), '#5b8bc0');
  function plateDrawing(g, ox, oy, s){
    techPoly(g, [[0,0],[70*s,0],[70*s,50*s],[0,50*s]].map(p => [ox+p[0], oy+p[1]]), 'fort', true);
    S('circle', { cx: ox+25*s, cy: oy+25*s, r: 9*s, fill: 'none', stroke: STYLES.fort.stroke, 'stroke-width': STYLES.fort.w }, g);
  }
  // correcte
  const gOK = S('g', {}, svg2);
  plateDrawing(gOK, 60, 70, 1.7);
  coteH(gOK, arr2, 60, 60+70*1.7, 70+50*1.7+22, '70', 70+50*1.7, 70+50*1.7);
  coteV(gOK, arr2, 60+70*1.7+22, 70, 70+50*1.7, '50', 60+70*1.7, 60+70*1.7);
  leader(gOK, arr2, 60+25*1.7-6.4*1.7, 70+25*1.7-6.4*1.7, 60+25*1.7-40, 70+25*1.7-38, 'Ø 18', { shelf: 12 });
  S('rect', { x: 22, y: 22, width: 220, height: 240, rx: 10, fill: '#f2fbf6', stroke: '#1fa25a', 'stroke-width': 2 }, svg2);
  T(svg2, 132, 44, '✔ Cotation CORRECTE', { 'text-anchor': 'middle', 'font-weight': 800, fill: '#1fa25a', 'font-size': 14 });
  svg2.appendChild(gOK); // au-dessus du cadre
  // incorrecte
  S('rect', { x: 330, y: 22, width: 290, height: 240, rx: 10, fill: '#fff8f0', stroke: '#e0504a', 'stroke-width': 2 }, svg2);
  T(svg2, 475, 44, '✖ Cotation INCORRECTE (3 erreurs)', { 'text-anchor': 'middle', 'font-weight': 800, fill: '#e0504a', 'font-size': 14 });
  const gKO = S('g', {}, svg2);
  plateDrawing(gKO, 380, 90, 1.7);
  coteH(gKO, arr2, 380, 380+70*1.7, 90+50*1.7+22, '70', 90+50*1.7, 90+50*1.7);
  coteH(gKO, arr2, 380, 380+70*1.7, 90-14, '70', 90, 90);            // redondante
  coteV(gKO, arr2, 380+70*1.7+22, 90, 90+50*1.7, '50', 380+70*1.7, 380+70*1.7);
  T(gKO, 380+70*1.7+24, 90+18, '50', { fill: '#e0504a', 'font-weight': 800, 'font-size': 13 }); // dans le vide
  leader(gKO, arr2, 380+62*1.7, 90+25*1.7, 380+62*1.7+26, 90+25*1.7-30, 'Ø 18', { shelf: 10 });
  techLine(gKO, 380+70*1.7+22, 90+12, 380+70*1.7+22, 90+38, 'cache'); // cote sur arête cachée
  const errs = [
    { x: 380+70*1.7/2, y: 90-18, t: 'Erreur 1 — Cote REDONDANTE : la longueur 70 est écrite deux fois ! Une dimension ne s\'écrit qu\'UNE seule fois, sinon risque d\'erreur de fabrication.' },
    { x: 380+70*1.7+24, y: 90+44, t: 'Erreur 2 — La valeur « 50 » est écrite dans le vide, décalée : la valeur doit être au milieu de sa ligne de cote, bien lisible.' },
    { x: 380+70*1.7+22, y: 90+25, t: 'Erreur 3 — On a coté sur une ARÊTE CACHÉE (trait interrompu) : interdit ! On cote uniquement les formes réellement visibles.' }
  ];
  errs.forEach(e => {
    const m = S('g', { class: 'clickable' }, svg2);
    S('circle', { cx: e.x, cy: e.y, r: 11, fill: '#e0504a', stroke: '#fff', 'stroke-width': 2 }, m);
    T(m, e.x, e.y + 4, '!', { 'text-anchor': 'middle', fill: '#fff', 'font-weight': 900, 'font-size': 13 });
    m.addEventListener('click', () => { $('#cotCompareInfo').innerHTML = `<span class="fb-ko">${e.t}</span>`; });
  });
  $('#cotCompareInfo').innerHTML = '👆 Clique sur les <b>points rouges</b> du dessin de droite pour découvrir les 3 erreurs.';

  /* Vérification ch5 */
  const zone5 = $('#check-ch5');
  const wrap = document.createElement('div'); wrap.className = 'ex-part'; wrap.style.borderLeftColor = '#12b3bd';
  wrap.innerHTML = `<h3 style="color:#12b3bd">✅ Vérifie-toi — la cotation</h3>
    <p class="consigne-mini">Deux cotations du même trou : clique sur celle qui respecte les règles :</p>`;
  const fb5 = document.createElement('div'); fb5.className = 'info-box'; registerCheck('ch5', fb5);
  const row = document.createElement('div'); row.className = 'q-opts';
  const miniA = document.createElement('div'), miniB = document.createElement('div');
  [miniA, miniB].forEach((h, i) => {
    h.style.cssText = 'flex:1;min-width:180px;background:#fff;border:2px solid #d5dfec;border-radius:10px;padding:6px;cursor:pointer';
    const sv = svgRoot(h, 200, 120);
    const a2 = addArrowMarker(sv, 'arrChk5' + i + uid(), '#5b8bc0');
    S('circle', { cx: 60, cy: 60, r: 24, fill: '#eaf2fb', stroke: '#16325c', 'stroke-width': 2.4 }, sv);
    techLine(sv, 60, 36, 60, 84, 'mixte'); techLine(sv, 36, 60, 84, 60, 'mixte');
    if (i === 0) leader(sv, a2, 60-17, 60-17, 18, 22, 'Ø 24', { shelf: 16 });
    else T(sv, 150, 30, 'trou : 24', { fill: '#e0504a', 'font-weight': 700 });
    h.addEventListener('click', () => {
      if (i === 0){ h.style.borderColor = '#1fa25a';
        fb5.innerHTML = '<span class="fb-ok">✔ Exact ! Le trou est coté avec le symbole Ø et une flèche qui pointe le cercle : « Ø 24 ».</span>';
        markCheck('ch5');
      } else { h.classList.add('shake'); h.style.borderColor = '#e0504a';
        fb5.innerHTML = '<span class="fb-ko">✖ Non ! On n\'écrit jamais « trou : 24 » : on utilise la convention Ø + flèche sur le cercle.</span>';
        setTimeout(() => { h.classList.remove('shake'); h.style.borderColor = '#d5dfec'; }, 900); }
    });
    row.appendChild(h);
  });
  wrap.appendChild(row); wrap.appendChild(fb5); zone5.appendChild(wrap);
}

/* ---------- Outil générique : replacer des cotes ---------- */
function cotesTool(container, cfg){
  const svg = svgRoot(container, cfg.w || 620, cfg.h || 400);
  const arr = addArrowMarker(svg, 'arrCT' + uid(), '#5b8bc0');
  cfg.draw(svg, arr);
  const groups = {}, targets = {};
  cfg.targets.forEach(t => {
    const z = S('rect', { x: t.x - t.rw, y: t.y - t.rh, width: t.rw*2, height: t.rh*2, rx: 8,
      fill: 'rgba(239,139,44,0.07)', stroke: '#ef8b2c', 'stroke-dasharray': '5 4', 'stroke-width': 1.3 }, svg);
    targets[t.id] = { ...t, zone: z, occupant: null };
    T(svg, t.x, t.hy !== undefined ? t.hy : t.y - t.rh - 6, t.hint, { 'text-anchor': 'middle', 'font-size': 11,
      fill: '#d97711', 'font-weight': 700 });
  });
  cfg.groups.forEach((gdef, i) => {
    const g = S('g', {}, svg);
    const build = { h: coteH, v: coteV, ldr: leader }[gdef.type];
    if (gdef.type === 'h') build(g, arr, -70, 70, 0, gdef.label, 0, 0);
    else if (gdef.type === 'v') build(g, arr, 0, -45, 45, gdef.label, 0, 0);
    else build(g, arr, -42, -14, 0, 0, gdef.label, { shelf: gdef.shelf || 14 });
    S('rect', { x: -84, y: -58, width: 168, height: 116, fill: 'transparent' }, g);
    g.setAttribute('transform', `translate(${gdef.x},${gdef.y})`);
    groups[gdef.id] = { g, def: gdef, x: gdef.x, y: gdef.y, target: null };
    makeDraggable(g, svg, {
      onMove: pt => {
        groups[gdef.id].x = pt.x; groups[gdef.id].y = pt.y;
        g.setAttribute('transform', `translate(${pt.x},${pt.y})`);
      },
      onEnd: () => {
        const gg = groups[gdef.id];
        Object.values(targets).forEach(t => { if (t.occupant === gdef.id) t.occupant = null; });
        let best = null, bd = 1e9;
        Object.values(targets).forEach(t => {
          const d = Math.hypot(gg.x - t.x, gg.y - t.y);
          if (d < bd){ bd = d; best = t; }
        });
        if (best && bd < Math.max(best.rw, best.rh) * 1.15){
          if (best.occupant && best.occupant !== gdef.id) {
            const previous = groups[best.occupant];
            previous.x = previous.def.x; previous.y = previous.def.y; previous.target = null;
            previous.g.setAttribute('transform', `translate(${previous.x},${previous.y})`);
          }
          gg.x = best.x; gg.y = best.y;
          gg.target = best; best.occupant = gdef.id;
        } else { gg.target = null; }
        g.setAttribute('transform', `translate(${gg.x},${gg.y})`);
      }
    });
  });
  return {
    reset(){
      cfg.groups.forEach(gd => {
        const g = groups[gd.id];
        g.x = gd.x; g.y = gd.y; g.target = null; g.g.setAttribute('transform', `translate(${gd.x},${gd.y})`);
      });
      Object.values(targets).forEach(t => { t.occupant = null; });
    },
    validate(){
      const res = [];
      let ok = 0;
      cfg.targets.forEach(t => {
        const gid = targets[t.id].occupant;
        const good = gid === t.id;
        if (good) ok++;
        res.push({ ok, good, t, gid });
      });
      return { ok, total: cfg.targets.length, res, placedOk: cfg.groups.every(gd => groups[gd.id].target) };
    }
  };
}

/* ============================================================
   CHAPITRE 6 — coupes et sections (boîtier creux)
   ============================================================ */
const BOITE = { L:60, H:30, W:40, cav:{ x1:10, x2:50, y1:5, y2:35, z1:10, z2:30 } };
function boiteEdges(){
  const L=BOITE.L, W=BOITE.W, H=BOITE.H, c=BOITE.cav;
  const e = [];
  const rect = (y, z) => [[0,y,z],[L,y,z],[L,y+W,z],[0,y+W,z],[0,y,z]];
  for (let i=0;i<4;i++){
    e.push({ p:[rect(0,0)[i], rect(0,0)[i+1]], type:'outer' });
    e.push({ p:[rect(W,0)[i], rect(W,0)[i+1]], type:'outer' });
    e.push({ p:[rect(0,H)[i], rect(0,H)[i+1]], type:'outer' });
    e.push({ p:[rect(W,H)[i], rect(W,H)[i+1]], type:'outer' });
  }
  [[0,0],[L,0],[L,W],[0,W]].forEach(pt => e.push({ p:[[pt[0],pt[1],0],[pt[0],pt[1],H]], type:'outer' }));
  const cr = [[c.x1,c.y1],[c.x2,c.y1],[c.x2,c.y2],[c.x1,c.y2]];
  for (let i=0;i<4;i++){
    e.push({ p:[[cr[i][0],cr[i][1],c.z2],[cr[(i+1)%4][0],cr[(i+1)%4][1],c.z2]], type:'cav' });
    e.push({ p:[[cr[i][0],cr[i][1],c.z2],[cr[i][0],cr[i][1],c.z1]], type:'cav' });
    e.push({ p:[[cr[i][0],cr[i][1],c.z1],[cr[(i+1)%4][0],cr[(i+1)%4][1],c.z1]], type:'cav' });
  }
  return e;
}
const BOITE_EDGES = boiteEdges();
function boiteProj(x, y, z, s, ox, oy){
  return { x: ox + (x + y*0.5) * s, y: oy - (z + y*0.35) * s };
}
function drawCoupe2D(parent, mode, s, ox, oy, hatchId, withLabels){
  const L=BOITE.L, H=BOITE.H, c=BOITE.cav;
  const X = x => ox + x*s, Y = z => oy + (H - z)*s;
  const mats = [ [0,0,c.x1,H], [c.x2,0,L,H], [c.x1,0,c.x2,c.z1] ];
  if (mode !== 'none'){
    mats.forEach(r => S('rect', { x: X(r[0]), y: Y(r[3]), width: (r[2]-r[0])*s, height: (r[3]-r[1])*s,
      fill: `url(#${hatchId})` }, parent));
  }
  if (mode !== 'section'){
    techPoly(parent, [[X(0),Y(0)],[X(L),Y(0)],[X(L),Y(H)],[X(0),Y(H)]], 'fort', true);
    [c.x1, c.x2].forEach(x => techLine(parent, X(x), Y(c.z1), X(x), Y(c.z2), 'fort'));
    techLine(parent, X(c.x1), Y(c.z1), X(c.x2), Y(c.z1), 'fort');
  }
  if (withLabels){
    T(parent, X(L/2), Y(H) - 8, mode === 'section' ? 'SECTION B-B' : 'COUPE A-A',
      { 'text-anchor': 'middle', 'font-size': 13, fill: mode === 'section' ? '#d97711' : '#16325c', 'font-weight': 800 });
  }
}
function initCh6(){
  const svg = svgRoot('#anim-coupe', 640, 400);
  const hatch = addHatch(svg, 'h6' + uid(), '#16325c', 7, 1.1);
  const hatchO = addHatch(svg, 'h6o' + uid(), '#ef8b2c', 6, 1.2);
  let mode = 'coupe';
  const s3 = 2.4, ox3 = 34, oy3 = 200;
  function drawScene(d){
    svg.querySelectorAll('.dyn').forEach(e => e.remove());
    const dyn = S('g', { class: 'dyn' }, svg);
    // fantôme (partie devant le plan) + solide (derrière)
    const ghost = S('g', { opacity: 0.13 }, dyn), solid = S('g', {}, dyn);
    BOITE_EDGES.forEach(e => {
      const seg = (g, op) => {
        const a = boiteProj(e.p[0][0], e.p[0][1], e.p[0][2], s3, ox3, oy3);
        const b = boiteProj(e.p[1][0], e.p[1][1], e.p[1][2], s3, ox3, oy3);
        S('line', { x1: a.x, y1: a.y, x2: b.x, y2: b.y, stroke: e.type === 'cav' ? '#4a5f7d' : '#16325c',
          'stroke-width': 1.3, opacity: op }, g);
      };
      seg(ghost, 1);
      const y1 = e.p[0][1], y2 = e.p[1][1];
      const yy1 = Math.max(y1, y2), yy2 = Math.min(y1, y2);
      if (yy2 >= d) seg(solid, 1);
      else if (yy1 >= d){
        const t = (d - Math.min(y1,y2)) / (Math.max(y1,y2) - Math.min(y1,y2) || 1);
        const far = y1 > y2 ? e.p[0] : e.p[1];
        const near = y1 > y2 ? e.p[1] : e.p[0];
        const pt = [ near[0] + (far[0]-near[0]) * t, d, near[2] + (far[2]-near[2]) * t ];
        const a = boiteProj(far[0], far[1], far[2], s3, ox3, oy3);
        const b = boiteProj(pt[0], pt[1], pt[2], s3, ox3, oy3);
        S('line', { x1: a.x, y1: a.y, x2: b.x, y2: b.y, stroke: '#16325c', 'stroke-width': 1.3 }, solid);
      }
    });
    // plan de coupe
    const q = [ boiteProj(0,d,0,s3,ox3,oy3), boiteProj(60,d,0,s3,ox3,oy3),
                boiteProj(60,d,30,s3,ox3,oy3), boiteProj(0,d,30,s3,ox3,oy3) ];
    const c = BOITE.cav;
    let dd = q.map(p => `M${p.x.toFixed(1)},${p.y.toFixed(1)} L`).join(' ').slice(0, -2) + ' Z';
    if (d > c.y1 && d < c.y2){
      const o = [ boiteProj(c.x1,d,c.z1,s3,ox3,oy3), boiteProj(c.x2,d,c.z1,s3,ox3,oy3),
                  boiteProj(c.x2,d,c.z2,s3,ox3,oy3), boiteProj(c.x1,d,c.z2,s3,ox3,oy3) ];
      dd += ' ' + o.map(p => `M${p.x.toFixed(1)},${p.y.toFixed(1)} L`).join(' ').slice(0, -2) + ' Z';
    }
    S('path', { d: dd, fill: `url(#${hatchO})`, 'fill-rule': 'evenodd',
      stroke: '#ef8b2c', 'stroke-width': 2, opacity: 0.9 }, dyn);
    T(dyn, q[3].x + 6, q[3].y - 8, 'plan de coupe', { fill: '#d97711', 'font-size': 11.5, 'font-weight': 700 });
    // vue en coupe 2D à droite
    const mode2 = coupeMode;
    T(dyn, 480, 58, mode2 === 'section' ? 'SECTION B-B : uniquement la matière coupée' : 'COUPE A-A : hachures + arêtes derrière',
      { 'text-anchor': 'middle', 'font-size': 11.5, fill: mode2 === 'section' ? '#d97711' : '#16325c', 'font-weight': 700 });
    drawCoupe2D(dyn, mode2, 2.0, 440, 90, hatch, false);
    // vue de dessus miniature avec position du plan
    const poy = 310, pox = 40, ps = 1.7;
    techPoly(dyn, [[pox,poy],[pox+60*ps,poy],[pox+60*ps,poy+40*ps],[pox,poy+40*ps]], 'fort', true);
    techLine(dyn, pox, poy + (40 - BOITE.cav.y1)*ps, pox+60*ps, poy + (40 - BOITE.cav.y1)*ps, 'fin');
    techLine(dyn, pox, poy + (40 - BOITE.cav.y2)*ps, pox+60*ps, poy + (40 - BOITE.cav.y2)*ps, 'fin');
    const ly = poy + (40 - d)*ps;
    S('line', { x1: pox-8, y1: ly, x2: pox+60*ps+8, y2: ly, stroke: '#ef8b2c', 'stroke-width': 2 }, dyn);
    T(dyn, pox+60*ps+14, ly+4, 'A', { fill: '#d97711', 'font-weight': 800, 'font-size': 13 });
    T(dyn, pox+8, poy+40*ps+14, 'Vue de dessus : position du plan', { 'font-size': 11, fill: '#5b6b82' });
    $('#coupeCaption').innerHTML = `Plan de coupe à <b>${d.toFixed(0)} mm</b> de la face avant.
      ${d < BOITE.cav.y1 ? 'Le plan traverse la paroi avant (pleine).' :
        d <= BOITE.cav.y2 ? 'Le plan traverse la CAVITÉ : on voit l\'intérieur du boîtier creux !' :
        'Le plan traverse la paroi arrière (pleine).'}`;
  }
  let coupeMode = 'coupe';
  let autoA = null, dCur = 12;
  const slider = document.createElement('input');
  slider.type = 'range'; slider.min = 0; slider.max = 40; slider.value = 12; slider.step = 1;
  slider.style.cssText = 'width:100%;accent-color:#ef8b2c;margin-top:8px';
  $('#anim-coupe').parentNode.insertBefore(slider, $('#anim-coupe').nextSibling);
  slider.addEventListener('input', () => { if (autoA){ cancelAnimationFrame(autoA); autoA = null; $('#coupePlay').textContent = '▶ Relancer l\'animation'; }
    dCur = +slider.value; drawScene(dCur); });
  function auto(){
    if (autoA){ cancelAnimationFrame(autoA); autoA = null; $('#coupePlay').textContent = '▶ Relancer l\'animation'; return; }
    let dir = 1; let t0 = null;
    $('#coupePlay').textContent = '⏸ Pause';
    const step = ts => {
      if (t0 === null) t0 = ts;
      const dt = (ts - t0); t0 = ts;
      dCur += dir * dt * 0.03;
      if (dCur >= 40){ dCur = 40; dir = -1; }
      if (dCur <= 0){ dCur = 0; dir = 1; }
      slider.value = dCur;
      drawScene(dCur);
      autoA = requestAnimationFrame(step);
    };
    autoA = requestAnimationFrame(step);
  }
  $('#coupePlay').addEventListener('click', auto);
  $('#coupeSectionBtn').addEventListener('click', () => {
    coupeMode = coupeMode === 'coupe' ? 'section' : 'coupe';
    $('#coupeSectionBtn').textContent = coupeMode === 'coupe' ? '🔄 Voir : coupe ↔ section' : '↩ Revenir à la coupe';
    drawScene(dCur);
  });
  drawScene(dCur);

  /* Panneau comparatif coupe / section */
  const svg2 = svgRoot('#anim-coupe-section', 640, 250);
  const h2a = addHatch(svg2, 'h6c' + uid(), '#16325c', 7, 1.1);
  const h2b = addHatch(svg2, 'h6d' + uid(), '#d97711', 7, 1.1);
  S('rect', { x: 18, y: 16, width: 292, height: 216, rx: 10, fill: '#f2fbf6', stroke: '#1fa25a', 'stroke-width': 2 }, svg2);
  T(svg2, 164, 40, 'COUPE A-A', { 'text-anchor': 'middle', 'font-weight': 800, fill: '#1fa25a', 'font-size': 14 });
  drawCoupe2D(svg2, 'coupe', 2.4, 82, 80, h2a, false);
  T(svg2, 164, 218, 'Matière coupée HACHURÉE + arêtes visibles derrière le plan.',
    { 'text-anchor': 'middle', 'font-size': 11.5, fill: '#1fa25a' });
  S('rect', { x: 330, y: 16, width: 292, height: 216, rx: 10, fill: '#fff8f0', stroke: '#d97711', 'stroke-width': 2 }, svg2);
  T(svg2, 476, 40, 'SECTION B-B', { 'text-anchor': 'middle', 'font-weight': 800, fill: '#d97711', 'font-size': 14 });
  drawCoupe2D(svg2, 'section', 2.4, 394, 80, h2b, false);
  T(svg2, 476, 218, 'UNIQUEMENT les surfaces coupées (hachures), rien derrière.',
    { 'text-anchor': 'middle', 'font-size': 11.5, fill: '#d97711' });

  /* Vérification ch6 */
  const zone6 = $('#check-ch6');
  const wrap6 = document.createElement('div'); wrap6.className = 'ex-part'; wrap6.style.borderLeftColor = '#12b3bd';
  wrap6.innerHTML = `<h3 style="color:#12b3bd">✅ Vérifie-toi — coupe ou section ?</h3>
    <p class="consigne-mini">Clique sur la <b>VUE EN COUPE</b> (on voit la matière coupée ET ce qui reste derrière le plan) :</p>`;
  const fb6 = document.createElement('div'); fb6.className = 'info-box'; registerCheck('ch6', fb6);
  const row6 = document.createElement('div'); row6.className = 'q-opts';
  ['coupe', 'section'].forEach((m, i) => {
    const h = document.createElement('div');
    h.style.cssText = 'flex:1;min-width:180px;background:#fff;border:2px solid #d5dfec;border-radius:10px;padding:6px;cursor:pointer';
    const sv = svgRoot(h, 200, 130);
    const hh = addHatch(sv, 'h6m' + i + uid(), '#16325c', 6, 1);
    drawCoupe2D(sv, m, 2.2, 46, 24, hh, true);
    h.addEventListener('click', () => {
      if (i === 0){ h.style.borderColor = '#1fa25a';
        fb6.innerHTML = '<span class="fb-ok">✔ Exact ! Une COUPE montre les hachures ET toutes les arêtes visibles derrière le plan. La section ne montre QUE les hachures.</span>';
        markCheck('ch6');
      } else { h.classList.add('shake'); h.style.borderColor = '#e0504a';
        fb6.innerHTML = '<span class="fb-ko">✖ Non, ceci est une SECTION : uniquement les surfaces coupées, sans les arêtes derrière. Réessaie !</span>';
        setTimeout(() => { h.classList.remove('shake'); h.style.borderColor = '#d5dfec'; }, 900); }
    });
    row6.appendChild(h);
  });
  wrap6.appendChild(row6); wrap6.appendChild(fb6); zone6.appendChild(wrap6);
}


/* ---------- Manipulation ch5 : replacer les cotes de la plaque ---------- */
function initCh5Tool(){
  const tool = cotesTool($('#manip-cotes'), {
    w: 620, h: 420,
    draw(svg, arr){
      const g = S('g', { transform: 'translate(180,110)' }, svg);
      techPoly(g, [[0,0],[180,0],[180,120],[0,120]], 'fort', true);
      S('circle', { cx: 60, cy: 56, r: 20, fill: 'none', stroke: STYLES.fort.stroke, 'stroke-width': STYLES.fort.w }, g);
      techLine(g, 60, 26, 60, 86, 'mixte');
      techLine(g, 30, 56, 90, 56, 'mixte');
      T(svg, 270, 70, "Plaque d'appui — les 3 cotes ont été déplacées !", { 'text-anchor': 'middle',
        'font-size': 12.5, fill: '#16325c', 'font-weight': 700 });
    },
    targets: [
      { id:'90', x: 270, y: 266, rw: 82, rh: 22, hint: 'sous la pièce (longueur)' },
      { id:'60', x: 400, y: 170, rw: 22, rh: 62, hint: 'à droite (hauteur)' },
      { id:'Ø 20', x: 268, y: 166, rw: 34, rh: 26, hint: 'flèche sur le cercle (diamètre)', hy: 96 }
    ],
    groups: [
      { id:'90', label:'90', type:'h', x: 110, y: 330 },
      { id:'60', label:'60', type:'v', x: 300, y: 372 },
      { id:'Ø 20', label:'Ø 20', type:'ldr', x: 470, y: 330, shelf: 90 }
    ]
  });
  $('#cotesValidate').addEventListener('click', () => {
    const v = tool.validate();
    const lines = [];
    v.res.forEach(r => {
      if (r.good) lines.push(`<span class="fb-ok">✔ Cote ${r.t.id} : bien placée (${r.t.hint}).</span>`);
      else if (!r.gid) lines.push(`<span class="fb-ko">⬜ Cote ${r.t.id} non posée : ${r.t.hint}.</span>`);
      else lines.push(`<span class="fb-ko">✖ Ce n'est pas la cote ${r.t.id} ici : elle va ${r.t.hint}.</span>`);
    });
    const fb = $('#cotesFeedback');
    fb.innerHTML = `<b>${v.ok}/3 cotes bien placées.</b><br>` + lines.join('<br>');
    fb.style.borderLeftColor = v.ok === 3 ? '#1fa25a' : '#e0504a';
    if (v.ok === 3) fb.innerHTML += '<br><span class="fb-ok">🎉 Cotation remise en ordre : chapitre 5 bien compris !</span>';
  });
  $('#cotesReplay').addEventListener('click', () => { tool.reset(); $('#cotesFeedback').innerHTML = 'Cotes remises dans le parking jaune, à toi de jouer !'; });
}

/* ============================================================
   EXERCICE 1 — reconnaître et représenter
   ============================================================ */
function initEx1(){
  const res = { A: { pts: 0, done: false }, B: { pts: 0, done: false }, C: { pts: 0, done: false } };
  if (state.ex[1] && state.ex[1].detail){
    res.A.pts = state.ex[1].detail.A; res.B.pts = state.ex[1].detail.B; res.C.pts = state.ex[1].detail.C;
    ['A','B','C'].forEach(k => { res[k].done = !!(state.ex[1].parts ? state.ex[1].parts[k] : state.ex[1].done); });
  }
  function record(){
    const score = res.A.pts + res.B.pts + res.C.pts;
    const done = res.A.done && res.B.done && res.C.done;
    state.ex[1] = { done, score, max: 13, detail: { A: res.A.pts, B: res.B.pts, C: res.C.pts }, parts: { A: res.A.done, B: res.B.done, C: res.C.done } };
    saveState(); updateProgress(); showEx1Result();
  }
  function showEx1Result(){
    const box = $('#ex1Result');
    const ex1 = state.ex[1] || { done: false, score: 0, max: 13 };
    if (!ex1.done){
      box.innerHTML = `<h3>📋 Résultat de l'exercice 1</h3>
        <p>Termine les 3 parties (A, B et C) pour afficher ton score et tes conseils personnalisés.</p>
        <p>Partie A : ${res.A.done ? '✔ faite' : '… à faire'} · Partie B : ${res.B.done ? '✔ faite' : '… à faire'} · Partie C : ${res.C.done ? '✔ faite' : '… à faire'}</p>`;
      return;
    }
    const pct = Math.round(ex1.score / ex1.max * 100);
    const dA = ex1.detail ? ex1.detail.A : res.A.pts;
    const dB = ex1.detail ? ex1.detail.B : res.B.pts;
    const dC = ex1.detail ? ex1.detail.C : res.C.pts;
    const advice = [];
    if (dA < 4) advice.push('Revois le <b>tableau comparatif du chapitre 1</b> (onglet « Tableau comparatif »).');
    if (dB < 5) advice.push('Revois la <b>disposition européenne</b> du chapitre 4 : dessus SOUS la face, dessous AU-DESSUS, gauche À DROITE, droite À GAUCHE, derrière tout à droite.');
    if (dC < 4) advice.push('Revois les <b>4 types de traits</b> du chapitre 3.');
    box.innerHTML = `<h3>📋 Résultat de l'exercice 1</h3>
      <div class="bilan-summary">
        <div class="bilan-stat"><div class="n">${ex1.score}/${ex1.max}</div><div class="t">Score total</div></div>
        <div class="bilan-stat"><div class="n">${pct} %</div><div class="t">Réussite</div></div>
        <div class="bilan-stat"><div class="n">${dA}/4</div><div class="t">A — types de dessins</div></div>
        <div class="bilan-stat"><div class="n">${dB}/5</div><div class="t">B — vues placées</div></div>
        <div class="bilan-stat"><div class="n">${dC}/4</div><div class="t">C — traits identifiés</div></div>
      </div>
      ${pct >= 90 ? '<p class="fb-ok">🌟 Excellent ! Tu sais reconnaître les dessins, placer les vues et identifier les traits !</p>' :
        advice.length ? '<p><b>👉 Pour progresser :</b></p><ul>' + advice.map(a => `<li>${a}</li>`).join('') + '</ul>' : ''}
      <p style="font-size:12.5px;color:#5b6b82">Tu peux refaire chaque partie : seul le meilleur résultat est conservé.</p>`;
  }

  /* ---------- Partie A : associer ---------- */
  const host = $('#ex1a');
  const types = [
    { id:'perspective', label:'Dessin en perspective', build: h => miniPersp(h),
      expl:'Un objet vu EN VOLUME, sans cotes exactes : c\'est une perspective.' },
    { id:'ensemble', label:'Dessin d\'ensemble', build: h => miniAssembly(h, 0),
      expl:'Toutes les pièces MONTÉES avec des repères numérotés : dessin d\'ensemble.' },
    { id:'eclate', label:'Dessin éclaté', build: h => miniAssembly(h, 1.15),
      expl:'Les mêmes pièces mais ÉCARTÉES le long de leur axe : dessin éclaté (notice de montage).' },
    { id:'definition', label:'Dessin de définition', build: h => miniDef(h),
      expl:'UNE seule pièce en vues 2D avec des COTES exactes : dessin de définition.' }
  ];
  function buildA(){
    host.innerHTML = '';
    const zone = document.createElement('div');
    zone.style.cssText = 'position:relative;min-height:310px';
    const cards = types.slice().sort(() => Math.random() - 0.5);
    const cardEls = {};
    const row = document.createElement('div');
    row.style.cssText = 'display:flex;flex-wrap:wrap;gap:12px;justify-content:center';
    cards.forEach(t => {
      const d = document.createElement('div');
      d.style.cssText = 'flex:1;min-width:170px;max-width:230px;background:#fff;border:2px solid #d5dfec;border-radius:12px;padding:8px;text-align:center';
      const iv = document.createElement('div'); iv.style.cssText = 'background:#fbfdff;border-radius:8px';
      t.build(iv);
      const drop = document.createElement('div');
      drop.style.cssText = 'margin-top:6px;min-height:32px;border:2px dashed #d5dfec;border-radius:8px;font-size:11.5px;color:#9aa9bf;display:flex;align-items:center;justify-content:center;padding:2px';
      drop.textContent = 'dépose l\'étiquette ici';
      d.appendChild(iv); d.appendChild(drop);
      d.dataset.type = t.id; d._drop = drop;
      row.appendChild(d); cardEls[t.id] = d;
    });
    const tray = document.createElement('div');
    tray.style.cssText = 'display:flex;flex-wrap:wrap;gap:10px;justify-content:center;margin-top:12px;padding:10px;background:#fff8f0;border:2px dashed #ef8b2c;border-radius:12px;position:relative;z-index:5';
    types.forEach(t => {
      const c = document.createElement('div');
      c.textContent = t.label; c.dataset.type = t.id;
      c.style.cssText = 'background:#ef8b2c;color:#fff;font-weight:700;font-size:13px;padding:8px 14px;border-radius:99px;cursor:grab;user-select:none;touch-action:none;box-shadow:0 2px 6px rgba(0,0,0,.18)';
      tray.appendChild(c);
      let dragging = false;
      c.addEventListener('pointerdown', e => {
        if (c.dataset.locked === '1') return;
        e.preventDefault();
        dragging = true; c.style.zIndex = 50; c.style.cursor = 'grabbing';
        c.setPointerCapture && c.setPointerCapture(e.pointerId);
        const startX = e.clientX, startY = e.clientY;
        const mv = ev => {
          if (!dragging) return;
          c.style.transform = `translate(${ev.clientX - startX}px,${ev.clientY - startY}px)`;
        };
        const up = () => {
          dragging = false; c.style.cursor = 'grab';
          window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up);
          const r = c.getBoundingClientRect();
          const cx = r.left + r.width/2, cy = r.top + r.height/2;
          let hit = null;
          Object.values(cardEls).forEach(cd => {
            const dr = cd._drop.getBoundingClientRect();
            if (cx > dr.left - 10 && cx < dr.right + 10 && cy > dr.top - 10 && cy < dr.bottom + 10) hit = cd;
          });
          if (hit && (!hit._chip || hit._chip === c)){
            if (c._card && c._card !== hit) {
              c._card._chip = null; c._card._drop.textContent = 'dépose l’étiquette ici';
            }
            c.style.transform = ''; c.style.position = ''; c.style.left = ''; c.style.top = '';
            hit._drop.textContent = ''; hit._drop.appendChild(c);
            hit._drop.style.borderColor = '#12b3bd'; hit._chip = c; c._card = hit;
          } else c.style.transform = '';
        };
        window.addEventListener('pointermove', mv);
        window.addEventListener('pointerup', up);
      });
    });
    zone.appendChild(row); zone.appendChild(tray); host.appendChild(zone);
    $('#ex1aFeedback').innerHTML = 'Fais glisser les 4 étiquettes oranges sous le bon dessin, puis clique sur « Valider ».';
    $('#ex1aValidate').onclick = () => {
      let ok = 0; const lines = [];
      types.forEach(t => {
        const cd = cardEls[t.id];
        const chip = cd._chip;
        if (!chip){ lines.push(`⬜ <b>${t.label}</b> : étiquette non placée.`); return; }
        const good = chip.dataset.type === t.id;
        if (good){ ok++; chip.dataset.locked = '1'; chip.style.background = '#1fa25a';
          cd._drop.style.borderColor = '#1fa25a';
          lines.push(`<span class="fb-ok">✔ ${t.label} — bien associé ! ${t.expl}</span>`);
        } else {
          chip.style.background = '#e0504a'; chip.classList.add('shake');
          setTimeout(() => { chip.style.background = '#ef8b2c'; chip.classList.remove('shake'); }, 900);
          lines.push(`<span class="fb-ko">✖ Cette étiquette ne convient pas. ${t.expl}</span>`);
        }
      });
      const fb = $('#ex1aFeedback');
      fb.innerHTML = `<b>Résultat : ${ok}/4.</b><br>` + lines.join('<br>');
      fb.style.borderLeftColor = ok === 4 ? '#1fa25a' : '#e0504a';
      if (ok > res.A.pts) res.A.pts = ok;
      if (ok === 4){ res.A.done = true; record(); }
    };
  }
  $('#ex1aReplay').addEventListener('click', buildA);
  buildA();

  /* ---------- Partie B : placer les 5 vues ---------- */
  const svgB = svgRoot('#ex1b', 780, 430);
  const sB = 0.85;
  const slotsB = {
    face:    { cx: 430, cy: 170, w: 80*sB, h: 60*sB },
    dessous: { cx: 430, cy: 170 - (60*sB/2 + 9 + 50*sB/2), w: 80*sB, h: 50*sB },
    dessus:  { cx: 430, cy: 170 + (60*sB/2 + 9 + 50*sB/2), w: 80*sB, h: 50*sB },
    droite:  { cx: 430 - (80*sB/2 + 9 + 50*sB/2), cy: 170, w: 50*sB, h: 60*sB },
    gauche:  { cx: 430 + (80*sB/2 + 9 + 50*sB/2), cy: 170, w: 50*sB, h: 60*sB },
    derriere:{ cx: 430 + (80*sB/2 + 9 + 50*sB/2) + (50*sB/2 + 9 + 80*sB/2), cy: 170, w: 80*sB, h: 60*sB }
  };
  const slotEls = {};
  Object.entries(slotsB).forEach(([k, sl]) => {
    const g = S('g', {}, svgB);
    const r = S('rect', { x: sl.cx - sl.w/2, y: sl.cy - sl.h/2, width: sl.w, height: sl.h,
      fill: k === 'face' ? '#eaf2fb' : '#fff', stroke: k === 'face' ? '#16325c' : '#9db6d8',
      rx: 3, 'stroke-width': k === 'face' ? 2 : 1.2, 'stroke-dasharray': k === 'face' ? '' : '6 4' }, g);
    const vg = S('g', { transform: `translate(${sl.cx - sl.w/2},${sl.cy - sl.h/2})` }, g);
    if (k === 'face') drawViewInto(vg, 'face', sB);
    if (k === 'dessous' || k === 'dessus'){
      T(g, sl.cx - sl.w/2 - 8, sl.cy + 4, VIEW_NAMES[k].replace('Vue de ',''),
        { 'text-anchor': 'end', 'font-size': 10, fill: '#d97711', 'font-weight': 800 });
    } else if (k === 'face'){
      T(g, sl.cx, sl.cy - sl.h/2 - 7, 'FACE (placée)',
        { 'text-anchor': 'middle', 'font-size': 10, fill: '#5b6b82', 'font-weight': 700 });
    } else {
      T(g, sl.cx, sl.cy + sl.h/2 + 12, VIEW_NAMES[k].replace('Vue de ',''),
        { 'text-anchor': 'middle', 'font-size': 10, fill: '#d97711', 'font-weight': 800 });
    }
    g.dataset.kind = k; g.classList.add('slotB');
    slotEls[k] = { g, rect: r, cx: sl.cx, cy: sl.cy, kind: k };
  });
  const fbB = $('#ex1bFeedback');
  function buildB(){
    svgB.querySelectorAll('.thumbB').forEach(e => e.remove());
    let runB = 0;
    const kinds = ['dessus','dessous','droite','gauche','derriere'].sort(() => Math.random() - 0.5);
    kinds.forEach((kind, i) => {
      const [mw, mh] = VIEW_SIZE[kind];
      const ox = 105 + i * 128, oy = 350;
      const g = S('g', { class: 'thumbB', 'data-kind': kind, transform: `translate(${ox - mw*sB/2},${oy - mh*sB/2})` }, svgB);
      S('rect', { x: -5, y: -5, width: mw*sB + 10, height: mh*sB + 10, fill: '#fff',
        stroke: '#12b3bd', rx: 6, 'stroke-width': 2 }, g);
      const vg = S('g', {}, g);
      drawViewInto(vg, kind, sB);
      const hit = S('rect', { x: -10, y: -10, width: mw*sB + 20, height: mh*sB + 20, fill: 'transparent' }, g);
      hit.style.pointerEvents = 'all';
      const home = { x: ox - mw*sB/2, y: oy - mh*sB/2 };
      let firstDrop = true;
      makeDraggable(hit, svgB, {
        onMove: pt => g.setAttribute('transform', `translate(${pt.x - mw*sB/2},${pt.y - mh*sB/2})`),
        onEnd: pt => {
          let best = null, bd = 1e9;
          Object.values(slotEls).forEach(sl => {
            if (sl.kind === 'face') return;
            const d = Math.hypot(pt.x - sl.cx, pt.y - sl.cy);
            if (d < bd){ bd = d; best = sl; }
          });
          if (best && bd < 42){
            if (best.kind === kind){
              runB += firstDrop ? 1 : 0.5;
              g.setAttribute('transform', `translate(${best.cx - mw*sB/2},${best.cy - mh*sB/2})`);
              g.dataset.locked = '1'; hit.style.pointerEvents = 'none';
              best.rect.setAttribute('stroke', '#1fa25a');
              const locked = svgB.querySelectorAll('.thumbB[data-locked="1"]').length;
              fbB.innerHTML = `<span class="fb-ok">✔ ${VIEW_NAMES[kind]} placée ! (${locked}/5 — points obtenus : ${runB})</span>`;
              fbB.style.borderLeftColor = '#1fa25a';
              if (locked === 5){ res.B.pts = Math.max(res.B.pts, runB); res.B.done = true; record(); }
            } else {
              firstDrop = false;
              g.setAttribute('transform', `translate(${home.x},${home.y})`);
              g.classList.add('shake');
              setTimeout(() => g.classList.remove('shake'), 700);
              fbB.innerHTML = `<span class="fb-ko">✖ Ce n'est pas la place de la ${VIEW_NAMES[kind].toLowerCase()}.
                Rappel : dessus → SOUS la face · dessous → AU-DESSUS · gauche → À DROITE · droite → À GAUCHE · derrière → tout à droite.</span>`;
              fbB.style.borderLeftColor = '#e0504a';
            }
          } else g.setAttribute('transform', `translate(${home.x},${home.y})`);
        }
      });
    });
    fbB.innerHTML = 'Fais glisser les 5 vignettes dans les bonnes cases. La vue de face est déjà placée au centre.';
    fbB.style.borderLeftColor = '#23477f';
  }
  $('#ex1bReplay').addEventListener('click', buildB);
  buildB();

  /* ---------- Partie C : identifier les traits ---------- */
  function buildC(){
  const svgC = svgRoot('#ex1c', 500, 360);
  const arrC = addArrowMarker(svgC, 'arrE1' + uid(), '#5b8bc0');
  const sC = 1.7, oxC = 40, oyC = 40;
  const gF = S('g', { transform: `translate(${oxC},${oyC})` }, svgC);
  drawViewInto(gF, 'face', sC);
  coteH(gF, arrC, 0, 80*sC, 60*sC + 16, '80', 60*sC, 60*sC);
  const gD = S('g', { transform: `translate(${oxC + 30},${oyC + 200})` }, svgC);
  drawViewInto(gD, 'dessus', sC);
  const gG = S('g', { transform: `translate(${oxC + 230},${oyC})` }, svgC);
  drawViewInto(gG, 'gauche', sC);
  T(svgC, oxC + 40*sC, oyC - 8, 'Vue de face + cotes', { 'text-anchor': 'middle', 'font-size': 11.5, fill: '#16325c', 'font-weight': 700 });
  T(svgC, oxC + 30 + 40*sC, oyC + 192, 'Vue de dessus', { 'text-anchor': 'middle', 'font-size': 11.5, fill: '#16325c', 'font-weight': 700 });
  T(svgC, oxC + 230 + 25*sC, oyC - 8, 'Vue de gauche', { 'text-anchor': 'middle', 'font-size': 11.5, fill: '#16325c', 'font-weight': 700 });
  const fbC = $('#ex1cFeedback');
  const targetsC = [
    { pts: [[oxC, oyC], [oxC + 80*sC, oyC]], ans: 'fort',
      q: 'Le trait qui fait le tour du contour de la pièce est…',
      why: 'le trait <b>continu FORT</b> : il dessine tous les contours et arêtes visibles.' },
    { pts: [[oxC + 12*sC, oyC + 50*sC], [oxC + 12*sC, oyC + 60*sC]], ans: 'cache',
      q: 'Ce petit trait en tirets (sous la vue de face) représente…',
      why: 'une <b>arête cachée</b> : trait <b>interrompu fin</b> (le trou Ø6 qu\'on ne voit pas de face).' },
    { pts: [[oxC + 30*sC, oyC + (24-9)*sC], [oxC + 30*sC, oyC + (24+9)*sC]], ans: 'mixte',
      q: 'Le trait qui passe par le centre du grand trou est…',
      why: 'l\'<b>axe</b> du trou : trait <b>mixte fin</b> (tiret-point).' },
    { pts: [[oxC, oyC + 60*sC + 16], [oxC + 80*sC, oyC + 60*sC + 16]], ans: 'fin',
      q: 'La ligne qui porte la valeur « 80 » est…',
      why: 'une <b>ligne de cote</b> : trait <b>continu fin</b>.' }
  ];
  const namesC = { fort:'Continu fort', fin:'Continu fin', cache:'Interrompu fin', mixte:'Mixte fin' };
  let foundC = 0, scoreC = 0;
  const firstTries = [true,true,true,true];
  targetsC.forEach((tg, idx) => {
    const mx = (tg.pts[0][0] + tg.pts[1][0]) / 2, my = (tg.pts[0][1] + tg.pts[1][1]) / 2;
    const circ = S('circle', { cx: mx, cy: my, r: 10, fill: 'none', stroke: '#ef8b2c',
      'stroke-width': 1.6, 'stroke-dasharray': '4 3' }, svgC);
    T(svgC, mx, my - 13, String(idx + 1), { 'text-anchor': 'middle', fill: '#d97711',
      'font-weight': 800, 'font-size': 11 });
    const hit = S('line', { x1: tg.pts[0][0], y1: tg.pts[0][1], x2: tg.pts[1][0], y2: tg.pts[1][1],
      stroke: 'transparent', 'stroke-width': 16 }, svgC);
    hit.style.pointerEvents = 'all'; hit.classList.add('clickable');
    hit.addEventListener('click', () => {
      if (hit.dataset.done === '1') return;
      fbC.innerHTML = `<b>Ligne ${idx+1} — ${tg.q}</b><div class="q-opts" style="margin-top:6px" id="chC${idx}"></div>`;
      const ch = fbC.querySelector('#chC' + idx);
      Object.keys(namesC).forEach(k => {
        const b = document.createElement('button'); b.className = 'q-opt'; b.textContent = namesC[k];
        b.addEventListener('click', () => {
          if (k === tg.ans){
            b.classList.add('ok'); hit.dataset.done = '1';
            hit.setAttribute('stroke', 'rgba(31,162,90,0.4)');
            circ.setAttribute('stroke', '#1fa25a');
            circ.setAttribute('fill', 'rgba(31,162,90,0.12)');
            foundC++; scoreC += firstTries[idx] ? 1 : 0.5;
            fbC.innerHTML = `<span class="fb-ok">✔ Ligne ${idx+1} : ${tg.why} (${foundC}/4)</span>`;
            if (foundC === 4){ res.C.pts = Math.max(res.C.pts, scoreC); res.C.done = true; record(); }
          } else {
            firstTries[idx] = false;
            b.classList.add('ko');
            fbC.innerHTML = `<span class="fb-ko">✖ Non ! Regarde bien : épais ? tirets ? tiret-point ? Réessaie.</span>`;
            setTimeout(() => b.classList.remove('ko'), 700);
          }
        });
        ch.appendChild(b);
      });
    });
  });
  fbC.innerHTML = '👆 Clique sur les lignes entourées en orange (1, 2, 3, 4) puis choisis le bon type de trait.';
  }
  $('#ex1cReplay').addEventListener('click', buildC);
  buildC();
  showEx1Result();
}

/* ============================================================
   EXERCICE 2 — lire et compléter un dessin technique (/20)
   ============================================================ */
function initEx2(){
  const res = { A: 0, B: 0, C: 0, D: 0 };
  if (state.ex[2] && state.ex[2].detail){
    res.A = state.ex[2].detail.A; res.B = state.ex[2].detail.B;
    res.C = state.ex[2].detail.C; res.D = state.ex[2].detail.D;
  }
  const completed = state.ex[2] && state.ex[2].parts ? Object.assign({}, state.ex[2].parts) : { A:false, B:false, C:false, D:false };
  function record(){
    const done = ['A','B','C','D'].every(k => completed[k]);
    const score = res.A + res.B + res.C + res.D;
    state.ex[2] = { done, score, max: 20, detail: { A: res.A, B: res.B, C: res.C, D: res.D }, parts: Object.assign({}, completed) };
    saveState(); updateProgress(); showEx2Result();
  }
  function showEx2Result(){
    const box = $('#ex2Result');
    const anyDone = Object.values(completed).some(Boolean);
    if (!anyDone){ box.innerHTML = '<h3>📋 Résultat de l\'exercice 2</h3><p>Valide les 4 parties pour obtenir ta note sur 20.</p>'; return; }
    const score = res.A + res.B + res.C + res.D;
    const pct = Math.round(score / 20 * 100);
    const skills = [
      ['Lire les dimensions', res.A >= 6, 'Partie A'],
      ['Comprendre la cotation', res.B >= 6, 'Partie B'],
      ['Lire une coupe', res.C >= 4, 'Partie C'],
      ['Compléter un dessin', res.D >= 4, 'Partie D']
    ];
    box.innerHTML = `<h3>📋 Résultat ${['A','B','C','D'].every(k => completed[k]) ? 'final' : 'provisoire'} de l'exercice 2 — ${score}/20 (${pct} %)</h3>
      <p>Parties validées : ${['A','B','C','D'].filter(k => completed[k]).join(', ') || 'aucune'}.</p>
      <div class="bilan-summary">
        <div class="bilan-stat"><div class="n">${res.A}/6</div><div class="t">A · Dimensions &amp; échelles</div></div>
        <div class="bilan-stat"><div class="n">${res.B}/6</div><div class="t">B · Cotation</div></div>
        <div class="bilan-stat"><div class="n">${res.C}/4</div><div class="t">C · Coupe</div></div>
        <div class="bilan-stat"><div class="n">${res.D}/4</div><div class="t">D · Dessin final</div></div>
      </div>
      <table class="ttable small"><tr><th>Compétence</th><th>Niveau</th></tr>
      ${skills.map(s => `<tr><td>${s[0]}</td><td class="${s[1] ? 'skill-ok' : 'skill-ko'}">${s[1] ? 'Acquis ✔' : 'À retravailler'}</td></tr>`).join('')}
      </table>
      ${score >= 16 ? '<p class="fb-ok">🌟 Très bien ! Tu es prêt(e) pour le dessin de définition réel.</p>' :
        score >= 10 ? '<p style="color:#d97711;font-weight:700">👍 Bien ! Revois les parties en dessous de 80 % de réussite.</p>' :
        '<p class="fb-ko">💪 Continue ! Relis les chapitres 2, 5 et 6 puis refais l\'exercice.</p>'}
      <p style="font-size:12.5px;color:#5b6b82">Correction illustrée : le dessin complet et correct est affiché dans la partie D ci-dessus après validation.</p>`;
  }

  /* Pièce en 3D */
  new V3D($('#ex2piece'), { model: modelSupport(), w: 380, h: 250, scale: 1.6, cy: 130 });

  /* ---------- Partie A ---------- */
  const hostA = $('#ex2a');
  const q1 = chipQuestion(hostA, { prompt:'1. Quelle est la LONGUEUR de la pièce ? (1 pt)',
    options: [{id:'50',label:'50 mm'},{id:'60',label:'60 mm'},{id:'80',label:'80 mm'},{id:'100',label:'100 mm'}] });
  const q2 = chipQuestion(hostA, { prompt:'2. Quelle est la HAUTEUR totale de la pièce ? (1 pt)',
    options: [{id:'10',label:'10 mm'},{id:'50',label:'50 mm'},{id:'60',label:'60 mm'}] });
  const q3 = chipQuestion(hostA, { prompt:'3. Comment coter le grand trou ? (1 pt)',
    options: [{id:'r6',label:'R 6'},{id:'d6',label:'Ø 6'},{id:'d12',label:'Ø 12'},{id:'z36',label:'36'}] });
  const q4box = document.createElement('div'); q4box.className = 'q-item';
  q4box.innerHTML = `<div class="q-label">4. Le dessin est à l'échelle 1:2. Fais glisser le curseur pour montrer
    la longueur DESSINÉE sur la feuille pour les 80 mm réels. (2 pts)</div>
    <div style="display:flex;gap:12px;align-items:center">
      <input type="range" id="ex2slider" min="10" max="80" step="1" value="20" style="flex:1;accent-color:#ef8b2c">
      <b id="ex2slVal" style="color:#d97711;min-width:56px">20 mm</b>
    </div>
    <div style="margin-top:6px;font-size:12.5px;color:#5b6b82">Rappel : dimension dessinée = dimension réelle × 1 ÷ 2</div>`;
  hostA.appendChild(q4box);
  const sliderA = q4box.querySelector('#ex2slider');
  const valA = q4box.querySelector('#ex2slVal');
  sliderA.addEventListener('input', () => valA.textContent = sliderA.value + ' mm');
  const q5 = chipQuestion(hostA, { prompt:'5. L\'échelle 1:2 est une échelle de… (1 pt)',
    options: [{id:'red',label:'réduction'},{id:'agr',label:'agrandissement'},{id:'reel',label:'échelle réelle'}] });
  $('#ex2aValidate').addEventListener('click', () => {
    let pts = 0; const lines = [];
    if (q1.get()[0] === '80'){ pts++; lines.push('<span class="fb-ok">✔ 1. La longueur est bien 80 mm (la plus grande dimension de la face).</span>'); }
    else lines.push('<span class="fb-ko">✖ 1. La longueur est 80 mm : la plus grande dimension de la face avant.</span>');
    if (q2.get()[0] === '60'){ pts++; lines.push('<span class="fb-ok">✔ 2. La hauteur totale est bien 60 mm (base + montant).</span>'); }
    else lines.push('<span class="fb-ko">✖ 2. La hauteur totale est 60 mm : du bas jusqu\'en haut du montant.</span>');
    if (q3.get()[0] === 'd12'){ pts++; lines.push('<span class="fb-ok">✔ 3. Un trou se cote avec Ø : Ø 12.</span>'); }
    else lines.push('<span class="fb-ko">✖ 3. Un TROU se cote avec le symbole Ø : ici Ø 12 (R 6 serait son rayon, mais on cote le diamètre).</span>');
    const v = +sliderA.value;
    if (v === 40){ pts += 2; lines.push('<span class="fb-ok">✔ 4. 80 × 1 ÷ 2 = 40 mm dessinés. Parfait !</span>'); }
    else lines.push(`<span class="fb-ko">✖ 4. Tu as répondu ${v} mm : calcule 80 × 1 ÷ 2 = 40 mm.</span>`);
    if (q5.get()[0] === 'red'){ pts++; lines.push('<span class="fb-ok">✔ 5. 1:2 = réduction (le dessin est 2 fois plus petit).</span>'); }
    else lines.push('<span class="fb-ko">✖ 5. Dans 1:2, le dessin (1) est plus petit que le réel (2) : c\'est une RÉDUCTION.</span>');
    q1.mark(['80'], true); q2.mark(['60'], true); q3.mark(['d12'], true); q5.mark(['red'], true);
    // Les réponses restent modifiables pour permettre un nouvel essai.
    completed.A = true; res.A = Math.max(res.A, pts);
    const fb = $('#ex2aFeedback');
    fb.innerHTML = `<b>Partie A : ${pts}/6</b><br>` + lines.join('<br>');
    fb.style.borderLeftColor = pts === 6 ? '#1fa25a' : '#e0504a';
    record();
  });

  /* ---------- Partie B : replacer les cotes ---------- */
  const toolB = cotesTool($('#ex2b'), {
    w: 640, h: 430,
    draw(svg, arr){
      const g = S('g', { transform: 'translate(190,80)' }, svg);
      drawViewInto(g, 'face', 2);
      T(svg, 190 + 80, 44, 'Vue de face du SUPPORT D\'AXE', { 'text-anchor': 'middle',
        'font-size': 12.5, fill: '#16325c', 'font-weight': 700 });
    },
    targets: [
      { id:'80', x: 270, y: 238, rw: 82, rh: 22, hint: 'sous la pièce (longueur)' },
      { id:'60', x: 400, y: 140, rw: 22, rh: 62, hint: 'à droite (hauteur)' },
      { id:'Ø 12', x: 292, y: 124, rw: 36, rh: 26, hint: 'flèche sur le cercle (diamètre)', hy: 64 }
    ],
    groups: [
      { id:'80', label:'80', type:'h', x: 120, y: 330 },
      { id:'60', label:'60', type:'v', x: 330, y: 372 },
      { id:'Ø 12', label:'Ø 12', type:'ldr', x: 500, y: 330, shelf: 70 }
    ]
  });
  $('#ex2bValidate').addEventListener('click', () => {
    const v = toolB.validate();
    const lines = [];
    v.res.forEach(r => {
      const t = r.t;
      if (r.good) lines.push(`<span class="fb-ok">✔ La cote ${t.id} est bien placée ${t.hint}.</span>`);
      else if (!r.gid) lines.push(`<span class="fb-ko">⬜ La cote ${t.id} n'est posée nulle part : ${t.hint}.</span>`);
      else lines.push(`<span class="fb-ko">✖ Ce n'est pas la cote ${t.id} ici : elle va ${t.hint}.</span>`);
    });
    const pts = v.ok * 2;
    completed.B = true; res.B = Math.max(res.B, pts);
    const fb = $('#ex2bFeedback');
    fb.innerHTML = `<b>Partie B : ${pts}/6</b><br>` + lines.join('<br>');
    fb.style.borderLeftColor = v.ok === 3 ? '#1fa25a' : '#e0504a';
    record();
  });
  $('#ex2bReplay').addEventListener('click', () => { toolB.reset(); $('#ex2bFeedback').innerHTML = 'Cotes remises dans le parking, à toi de jouer !'; });

  /* ---------- Partie C : la coupe ---------- */
  const hostC = $('#ex2c');
  hostC.innerHTML = `<p>On coupe le support avec le <b>plan vertical A-A passant par l'axe du trou</b>
    (on enlève la partie gauche, on regarde ce qui reste). Quelle est la bonne vue en coupe ? (2 pts)</p>`;
  const rowC = document.createElement('div'); rowC.className = 'q-opts'; rowC.style.flexWrap = 'wrap';
  const optionsC = [
    { id:'ok',  title:'Coupe A',
      draw(svg, arr, hId){ drawCoupeEx2(svg, 'ok', hId); } },
    { id:'full', title:'Coupe B',
      draw(svg, arr, hId){ drawCoupeEx2(svg, 'full', hId); } },
    { id:'inv', title:'Coupe C',
      draw(svg, arr, hId){ drawCoupeEx2(svg, 'inv', hId); } }
  ];
  const selC = { v: null };
  optionsC.forEach((o, i) => {
    const h = document.createElement('div');
    h.style.cssText = 'flex:1;min-width:170px;background:#fff;border:2px solid #d5dfec;border-radius:10px;padding:6px;cursor:pointer;text-align:center';
    const sv = svgRoot(h, 210, 150);
    const hId = addHatch(sv, 'hE2' + i + uid(), '#16325c', 5.5, 1);
    o.draw(sv, null, hId);
    const t = document.createElement('div'); t.innerHTML = `<b>${o.title}</b>`;
    h.appendChild(t);
    h.addEventListener('click', () => {
      if (selC.locked) return;
      selC.v = o.id;
      Object.values(rowC.children).forEach(x => { x.style.borderColor = '#d5dfec'; });
      h.style.borderColor = '#12b3bd';
    });
    rowC.appendChild(h);
    selC[o.id] = h;
  });
  hostC.appendChild(rowC);
  const qC2 = chipQuestion(hostC, { prompt:'Sur cette coupe, que représentent les hachures ? (2 pts)',
    options: [{id:'mat',label:'la matière coupée par le plan de coupe'},{id:'vis',label:'les surfaces visibles derrière le plan'},{id:'vide',label:'les vides et les trous'}] });
  $('#ex2cValidate').addEventListener('click', () => {
    let pts = 0; const lines = [];
    if (selC.v === 'ok'){ pts += 2; lines.push('<span class="fb-ok">✔ Coupe A correcte : la matière coupée est hachurée SAUF le trou (vide), et on voit les arêtes derrière le plan.</span>'); }
    else lines.push('<span class="fb-ko">✖ La bonne coupe est la Coupe A : hachures sur la matière coupée uniquement, trou laissé VIDE (pas de matière coupée là !), arêtes derrière le plan en trait continu.</span>');
    if (qC2.get()[0] === 'mat'){ pts += 2; lines.push('<span class="fb-ok">✔ Les hachures représentent toujours la MATIÈRE COUPÉE par le plan.</span>'); }
    else lines.push('<span class="fb-ko">✖ Les hachures représentent la matière coupée par le plan de coupe — rien d\'autre !</span>');
    qC2.mark(['mat'], true);
    if (selC.ok) selC.ok.style.borderColor = '#1fa25a';
    if (selC.v && selC.v !== 'ok' && selC[selC.v]) selC[selC.v].style.borderColor = '#e0504a';
    completed.C = true; res.C = Math.max(res.C, pts);
    const fb = $('#ex2cFeedback');
    fb.innerHTML = `<b>Partie C : ${pts}/4</b><br>` + lines.join('<br>');
    fb.style.borderLeftColor = pts === 4 ? '#1fa25a' : '#e0504a';
    record();
  });

  /* ---------- Partie D : dessin final ---------- */
  const hostD = $('#ex2d');
  const defD = document.createElement('div'); defD.className = 'anim-zone';
  hostD.appendChild(defD);
  defDrawing(defD, { instant: true, noDessus: true, diamLabel: '12' });
  const d1 = chipQuestion(hostD, { prompt:'1. Il manque une vue au dessin de définition (face + gauche sont là). Laquelle ? (1 pt)',
    options: [{id:'sup',label:'Vue de dessus'},{id:'sd',label:'Vue de dessous'},{id:'dr',label:'Vue de droite'}] });
  const d2 = chipQuestion(hostD, { prompt:'2. Quel symbole manque devant la cote du grand trou ? (1 pt)',
    options: [{id:'o',label:'Ø'},{id:'r',label:'R'},{id:'x',label:'×'}] });
  const d3 = chipQuestion(hostD, { prompt:'3. Les axes des trous du dessin sont tracés avec quel type de trait ? (1 pt)',
    options: [{id:'mix',label:'Trait mixte fin (axe)'},{id:'int',label:'Trait interrompu fin'},{id:'for',label:'Trait continu fort'}] });
  const d4 = chipQuestion(hostD, { prompt:'4. Pièce de 80 mm dessinée 40 mm : quelle échelle écrire dans le cartouche ? (1 pt)',
    options: [{id:'12',label:'1:2'},{id:'21',label:'2:1'},{id:'11',label:'1:1'}] });
  $('#ex2dValidate').addEventListener('click', () => {
    let pts = 0; const lines = [];
    if (d1.get()[0] === 'sup'){ pts++; lines.push('<span class="fb-ok">✔ La vue de DESSUS complète le trio face/gauche (disposition européenne).</span>'); }
    else lines.push('<span class="fb-ko">✖ C\'est la vue de DESSUS qui manque (elle se place SOUS la vue de face).</span>');
    if (d2.get()[0] === 'o'){ pts++; lines.push('<span class="fb-ok">✔ Le symbole Ø est obligatoire pour un trou : Ø 12.</span>'); }
    else lines.push('<span class="fb-ko">✖ C\'est le symbole Ø qui manque : le trou se cote en DIAMÈTRE.</span>');
    if (d3.get()[0] === 'mix'){ pts++; lines.push('<span class="fb-ok">✔ Les axes se dessinent en trait MIXTE fin (tiret-point).</span>'); }
    else lines.push('<span class="fb-ko">✖ Les axes des trous se dessinent en trait MIXTE fin (tiret-point).</span>');
    if (d4.get()[0] === '12'){ pts++; lines.push('<span class="fb-ok">✔ 40 dessinés pour 80 réels → échelle 1:2 (réduction).</span>'); }
    else lines.push('<span class="fb-ko">✖ 40 = 80 ÷ 2 : c\'est une réduction, échelle 1:2.</span>');
    [d1,d2,d3,d4].forEach(q => { q.mark(q === d1 ? ['sup'] : q === d2 ? ['o'] : q === d3 ? ['mix'] : ['12'], true); });
    defD.innerHTML = ''; defDrawing(defD, { instant: true });
    completed.D = true; res.D = Math.max(res.D, pts);
    const fb = $('#ex2dFeedback');
    fb.innerHTML = `<b>Partie D : ${pts}/4</b><br>` + lines.join('<br>') +
      `<br><span class="fb-ok">📄 Correction illustrée : le dessin affiché ci-dessus est maintenant complet et correct (vues + cotes + axes, échelle 1:2).</span>`;
    fb.style.borderLeftColor = pts === 4 ? '#1fa25a' : '#e0504a';
    record();
  });
  showEx2Result();
}
/* Coupe du support : plan A-A vertical par l'axe du trou (on regarde de la gauche vers la droite) */
function drawCoupeEx2(svg, mode, hatchId){
  const s = 1.8, ox = 30, oy = 18;
  const X = x => ox + x*s, Y = z => oy + (60 - z)*s;   // x: 0..50 (profondeur), z: 0..60
  // matière coupée : base (z 0..10 sur toute la largeur) + montant (x 0..12, z 10..60, trou vide z 30..42)
  if (mode === 'ok'){
    [[0,0,50,10],[0,10,12,30],[0,42,12,60]].forEach(r =>
      S('rect', { x: X(r[0]), y: Y(r[3]), width: (r[2]-r[0])*s, height: (r[3]-r[1])*s, fill: `url(#${hatchId})` }, svg));
    // arêtes derrière le plan (trait continu fort)
    techPoly(svg, [[X(0),Y(0)],[X(50),Y(0)],[X(50),Y(10)],[X(12),Y(10)],[X(12),Y(60)],[X(0),Y(60)]], 'fort', true);
    [30,42].forEach(z => techLine(svg, X(0), Y(z), X(12), Y(z), 'fort'));   // silhouette du trou
    techLine(svg, X(12), Y(10), X(50), Y(10), 'fort');                       // dessus de la base
  } else if (mode === 'full'){
    [[0,0,50,10],[0,10,12,60]].forEach(r =>
      S('rect', { x: X(r[0]), y: Y(r[3]), width: (r[2]-r[0])*s, height: (r[3]-r[1])*s, fill: `url(#${hatchId})` }, svg));
    techPoly(svg, [[X(0),Y(0)],[X(50),Y(0)],[X(50),Y(10)],[X(12),Y(10)],[X(12),Y(60)],[X(0),Y(60)]], 'fort', true);
    techLine(svg, X(12), Y(10), X(50), Y(10), 'fort');
  } else {
    S('rect', { x: X(0), y: Y(42), width: 12*s, height: 12*s, fill: `url(#${hatchId})` }, svg);
    techPoly(svg, [[X(0),Y(0)],[X(50),Y(0)],[X(50),Y(10)],[X(12),Y(10)],[X(12),Y(60)],[X(0),Y(60)]], 'fort', true);
    techLine(svg, X(12), Y(10), X(50), Y(10), 'fort');
  }
  T(svg, ox + 25*s, oy + 60*s + 14, 'Coupe : on regarde de la gauche', { 'text-anchor': 'middle', 'font-size': 10.5, fill: '#5b6b82' });
}

/* ============================================================
   EXERCICE 3 — le drone livreur de pizzas
   ============================================================ */
function drawDBB(svg){
  const nodes = [
    { x:230, y:52,  w:180, h:34, t:['Dispositif d\'acrochage'], center:true },
    { x:80,  y:104, w:120, h:34, t:['Détecteur', 'de distance'] },
    { x:388, y:104, w:90,  h:30, t:['Batterie'] },
    { x:82,  y:168, w:120, h:34, t:['Micro-', 'contrôleur'] },
    { x:170, y:172, w:110, h:30, t:['Haut-parleur'] },
    { x:255, y:172, w:120, h:30, t:['Servomoteur'] },
    { x:342, y:168, w:100, h:34, t:['Crochet', 'cliquet'] },
    { x:258, y:232, w:170, h:34, t:['Dispositif de maintien', 'en position fermée'] },
    { x:395, y:242, w:110, h:30, t:['Dispositif', 'd\'ouverture'] },
    { x:82,  y:238, w:120, h:30, t:['Carte', 'connecteur'] }
  ];
  const links = [[0,1],[0,2],[0,3],[0,4],[0,5],[0,6],[6,7],[6,8],[3,9]];
  links.forEach(l => {
    const a = nodes[l[0]], b = nodes[l[1]];
    S('line', { x1: a.x, y1: a.y + a.h/2, x2: b.x, y2: b.y - b.h/2, stroke: '#b98cb5', 'stroke-width': 1.6 }, svg);
  });
  nodes.forEach(n => {
    S('rect', { x: n.x - n.w/2, y: n.y - n.h/2, width: n.w, height: n.h, rx: 14,
      fill: n.center ? '#f7e469' : '#e8b3d0', stroke: n.center ? '#b98a1c' : '#b06fa9', 'stroke-width': 1.6 }, svg);
    n.t.forEach((line, i) => T(svg, n.x, n.y + 4 + (i - (n.t.length-1)/2)*12, line,
      { 'text-anchor': 'middle', 'font-size': 11, fill: '#5a2c56', 'font-weight': 600 }));
  });
  S('rect', { x: 100, y: 2, width: 260, height: 20, rx: 4, fill: '#8a8f98' }, svg);
  T(svg, 230, 16, 'Dispositif d\'accrochage de pizza pour un drone', { 'text-anchor': 'middle',
    'font-size': 12, fill: '#fff', 'font-weight': 800 });
}
function drawSol1(svg){
  // logement en U + servomoteur + crochet + anse du filet
  const g = S('g', { transform: 'translate(40,18)' }, svg);
  techPoly(g, [[10,30],[10,120],[150,120],[150,30],[130,30],[130,100],[30,100],[30,30]], 'fort', true);
  S('rect', { x: 34, y: 40, width: 92, height: 34, rx: 3, fill: '#dfe8f4', stroke: '#16325c', 'stroke-width': 2 }, g);
  S('circle', { cx: 126, cy: 62, r: 9, fill: '#c7d6ea', stroke: '#16325c', 'stroke-width': 1.6 }, g);
  S('rect', { x: 118, y: 55, width: 14, height: 7, rx: 2, fill: '#16325c' }, g);
  S('path', { d: 'M 126,64 C 126,84 108,88 96,86 C 84,84 80,92 88,98', fill: 'none',
    stroke: '#16325c', 'stroke-width': 3, 'stroke-linecap': 'round' }, g);
  S('ellipse', { cx: 74, cy: 104, rx: 22, ry: 9, fill: 'none', stroke: '#ef8b2c', 'stroke-width': 2.4 }, g);
  const lbl = (x1,y1,x2,y2,t,tx,ty) => {
    S('line', { x1, y1, x2, y2, stroke: '#d97711', 'stroke-width': 1 }, g);
    T(g, tx, ty, t, { fill: '#d97711', 'font-size': 10.5, 'font-weight': 700 });
  };
  lbl(80,40, 60,12, 'Servomoteur', 8, 8);
  lbl(122,60, 176,52, 'Crochet', 178, 50);
  lbl(74,104, 118,132, 'Anse du filet', 120, 136);
}
function drawSol2(svg){
  const g = S('g', { transform: 'translate(30,14)' }, svg);
  techPoly(g, [[30,20],[110,20],[110,150],[30,150]], 'fort', true);
  S('circle', { cx: 44, cy: 34, r: 5, fill: '#fff', stroke: '#16325c', 'stroke-width': 1.8 }, g);
  S('circle', { cx: 96, cy: 34, r: 5, fill: '#fff', stroke: '#16325c', 'stroke-width': 1.8 }, g);
  S('rect', { x: 44, y: 52, width: 26, height: 44, rx: 12, fill: '#e8dff5', stroke: '#16325c', 'stroke-width': 2 }, g);
  S('circle', { cx: 96, cy: 74, r: 4, fill: '#16325c' }, g);
  S('path', { d: 'M 96,74 C 116,74 118,92 104,104 C 92,114 96,126 108,128', fill: 'none',
    stroke: '#16325c', 'stroke-width': 3, 'stroke-linecap': 'round' }, g);
  S('path', { d: 'M 100,140 C 90,148 70,148 62,142', fill: 'none', stroke: '#ef8b2c', 'stroke-width': 2.6 }, g);
  const lbl = (x1,y1,x2,y2,t,tx,ty) => {
    S('line', { x1, y1, x2, y2, stroke: '#d97711', 'stroke-width': 1 }, g);
    T(g, tx, ty, t, { fill: '#d97711', 'font-size': 10.5, 'font-weight': 700 });
  };
  lbl(44,34, 130,14, 'Trous de fixation sur le drone', 132, 12);
  lbl(56,60, 16,60, 'Pièce tournée manuellement (cliquet)', 4, 46);
  lbl(96,74, 132,84, 'Axe du crochet', 134, 82);
  lbl(106,120, 150,112, 'Crochet qui bascule', 128, 104);
  lbl(70,143, 24,158, 'Sangle reliée aux boîtes de pizza', 4, 166);
}
function initEx3(){
  drawDBB(svgRoot('#ex3dbb', 470, 280));
  drawSol1(svgRoot('#ex3sol1', 320, 170));
  drawSol2(svgRoot('#ex3sol2', 320, 185));
  const res = { q1: [0,0,0,0], q2: 0, q3: 0, q4: 0 };
  function record(){
    const score = res.q1[0]+res.q1[1]+res.q1[2]+res.q1[3] + res.q2 + res.q3 + res.q4;
    state.ex[3] = { done: true, score, max: 10 };
    saveState(); updateProgress(); showEx3Result();
  }
  function showEx3Result(){
    const score = res.q1[0]+res.q1[1]+res.q1[2]+res.q1[3] + res.q2 + res.q3 + res.q4;
    $('#ex3Result').innerHTML = `<h3>📋 Résultat de l'exercice 3</h3>
      <div class="bilan-summary">
        <div class="bilan-stat"><div class="n">${score}/10</div><div class="t">Score</div></div>
        <div class="bilan-stat"><div class="n">${Math.round(score/10*100)} %</div><div class="t">Réussite</div></div>
      </div>
      ${score >= 8 ? '<p class="fb-ok">🌟 Tu sais lire un cahier des charges et vérifier des solutions !</p>' :
        '<p>💡 Relis bien le document 1 : chaque fonction (F) et contrainte (C) a un critère mesurable et un niveau chiffré.</p>'}`;
  }
  const h1 = $('#ex3q1');
  const o = (id, label) => ({ id, label });
  const qF1 = chipQuestion(h1, { prompt:'F1 — Transporter les boîtes de pizzas : quel NIVEAU pour le critère « Masse » ?',
    options: [o('m','1 000 grammes'), o('h','entre 0 et 10 cm'), o('d','20 mètres'), o('e','aucune énergie')] });
  const qC1 = chipQuestion(h1, { prompt:'C1 — Le filet doit être libéré à destination : quel NIVEAU pour « Hauteur de largage » ?',
    options: [o('m','1 000 grammes'), o('h','entre 0 et 10 cm'), o('s','un signal sonore'), o('e','aucune énergie')] });
  const qC2 = chipQuestion(h1, { prompt:'C2 — Le client doit être averti : quel NIVEAU pour la « Distance d\'audibilité » ?',
    options: [o('h','entre 0 et 10 cm'), o('d','20 mètres'), o('m','1 000 grammes')] });
  const qC4 = chipQuestion(h1, { prompt:'C4 — Dispositif fermé pendant le vol : quel NIVEAU pour « Consommation électrique » ?',
    options: [o('e','aucune énergie consommée en vol'), o('d','20 mètres'), o('m','1 000 grammes')] });
  const ex3q1line = [];
  $('#ex3q1Validate').addEventListener('click', () => {
    let pts = 0;
    const check = (q, id, okMsg, koMsg) => {
      if (q.get()[0] === id){ pts++; ex3q1line.push(`<span class="fb-ok">✔ ${okMsg}</span>`); }
      else ex3q1line.push(`<span class="fb-ko">✖ ${koMsg}</span>`);
      q.mark([id], true); q.lock();
    };
    check(qF1, 'm', 'F1 → masse 1 000 g (une pizza + sa boîte).', 'F1 → le niveau est 1 000 grammes.');
    check(qC1, 'h', 'C1 → largage entre 0 et 10 cm du sol (pour ne pas abîmer la pizza).', 'C1 → le niveau est « entre 0 et 10 cm ».');
    check(qC2, 'd', 'C2 → le signal doit s\'entendre à 20 mètres.', 'C2 → le niveau est 20 mètres.');
    check(qC4, 'e', 'C4 → aucune énergie consommée en vol.', 'C4 → le niveau est « aucune énergie consommée en vol ».');
    res.q1 = [pts >= 1 ? 1 : 0, pts >= 2 ? 1 : 0, pts >= 3 ? 1 : 0, pts >= 4 ? 1 : 0];
    const fb = $('#ex3q1Feedback');
    fb.innerHTML = `<b>Question 1 : ${pts}/4</b><br>` + ex3q1line.join('<br>');
    fb.style.borderLeftColor = pts === 4 ? '#1fa25a' : '#e0504a';
    record();
  });
  const critOpts = () => [o('F1','F1'), o('C1','C1'), o('C2','C2'), o('C4','C4'), o('auc','Aucune')];
  const q2 = chipQuestion($('#ex3q2'), { prompt:'Quelle(s) contrainte(s) la Solution 1 ne respecte-t-elle pas ?',
    options: critOpts(), multi: true });
  $('#ex3q2Validate').addEventListener('click', () => {
    const sel = q2.get();
    const good = sel.length === 1 && sel[0] === 'C4';
    res.q2 = Math.max(res.q2, good ? 2 : 0);
    q2.mark(['C4'], true); q2.lock();
    const fb = $('#ex3q2Feedback');
    fb.innerHTML = good
      ? '<span class="fb-ok">✔ 2 pts. Exact ! Le servomoteur doit rester alimenté PENDANT TOUT LE VOL pour maintenir le crochet fermé : il consomme donc de l\'énergie en vol → il viole la contrainte <b>C4</b> (aucune énergie consommée en vol).</span>'
      : `<span class="fb-ko">✖ 0 pt. Observe : pour que le crochet reste fermé, le servomoteur doit être alimenté pendant TOUT le vol → il consomme de l'énergie en vol. C'est la contrainte <b>C4</b> qui n'est pas respectée.</span>`;
    fb.style.borderLeftColor = good ? '#1fa25a' : '#e0504a';
    record();
  });
  const q3 = chipQuestion($('#ex3q3'), { prompt:'Quelle(s) contrainte(s) la Solution 2 ne respecte-t-elle pas ?',
    options: critOpts(), multi: true });
  $('#ex3q3Validate').addEventListener('click', () => {
    const sel = q3.get();
    const good = sel.length === 1 && sel[0] === 'C1';
    res.q3 = Math.max(res.q3, good ? 2 : 0);
    q3.mark(['C1'], true); q3.lock();
    const fb = $('#ex3q3Feedback');
    fb.innerHTML = good
      ? '<span class="fb-ok">✔ 2 pts. Exact ! Avec la Solution 2, il faut pivoter le cliquet À LA MAIN pour libérer le filet : la libération n\'est pas commandée à distance → contrainte <b>C1</b> non respectée dans le scénario retenu. On suppose ici qu\'aucune personne ne peut intervenir à destination.</span>'
      : `<span class="fb-ko">✖ 0 pt. Le cliquet doit être débloqué manuellement en le faisant pivoter : dans le scénario retenu, aucune personne ne peut intervenir à destination : la libération prévue par <b>C1</b> n'est donc pas assurée.</span>`;
    fb.style.borderLeftColor = good ? '#1fa25a' : '#e0504a';
    record();
  });
  const q4a = chipQuestion($('#ex3q4'), { prompt:'Quel bloc émet le signal sonore (contrainte C2) ?',
    options: [o('hp','Le haut-parleur'), o('sv','Le servomoteur'), o('dd','Le détecteur de distance')] });
  const q4b = chipQuestion($('#ex3q4'), { prompt:'Et par quel bloc est-il alimenté ?',
    options: [o('ba','La batterie'), o('cc','La carte connecteur'), o('cr','Le crochet cliquet')] });
  $('#ex3q4Validate').addEventListener('click', () => {
    let pts = 0; const lines = [];
    if (q4a.get()[0] === 'hp'){ pts++; lines.push('<span class="fb-ok">✔ C\'est le haut-parleur qui émet le signal sonore.</span>'); }
    else lines.push('<span class="fb-ko">✖ C\'est le haut-parleur qui émet un signal sonore (regarde le document 2).</span>');
    if (q4b.get()[0] === 'ba'){ pts++; lines.push('<span class="fb-ok">✔ Il est alimenté par la batterie.</span>'); }
    else lines.push('<span class="fb-ko">✖ On retient ici la batterie comme source d\'énergie. Le diagramme de blocs ne montre pas le câblage.</span>');
    q4a.mark(['hp'], true); q4b.mark(['ba'], true); q4a.lock(); q4b.lock();
    res.q4 = Math.max(res.q4, pts);
    const fb = $('#ex3q4Feedback');
    fb.innerHTML = `<b>Question 4 : ${pts}/2</b><br>` + lines.join('<br>');
    fb.style.borderLeftColor = pts === 2 ? '#1fa25a' : '#e0504a';
    record();
  });
  showEx3Result();
}

/* ============================================================
   EXERCICE 4 — bibliothèque de dessins du robot
   ============================================================ */
function drawGear(svg, cx, cy, r, teeth, fill){
  const g = S('g', {}, svg);
  S('circle', { cx, cy, r, fill: fill || '#dbe6f3', stroke: '#16325c', 'stroke-width': 2 }, g);
  for (let i = 0; i < teeth; i++){
    const a = i / teeth * Math.PI * 2;
    S('line', { x1: cx + Math.cos(a)*(r-3), y1: cy + Math.sin(a)*(r-3),
      x2: cx + Math.cos(a)*(r+5), y2: cy + Math.sin(a)*(r+5),
      stroke: '#16325c', 'stroke-width': 4.5, 'stroke-linecap': 'round' }, g);
  }
  S('circle', { cx, cy, r: r*0.22, fill: '#fff', stroke: '#16325c', 'stroke-width': 1.8 }, g);
  S('line', { x1: cx - r - 10, y1: cy, x2: cx + r + 10, y2: cy, stroke: STYLES.mixte.stroke,
    'stroke-width': 1, 'stroke-dasharray': STYLES.mixte.dash }, g);
  S('line', { x1: cx, y1: cy - r - 10, x2: cx, y2: cy + r + 10, stroke: STYLES.mixte.stroke,
    'stroke-width': 1, 'stroke-dasharray': STYLES.mixte.dash }, g);
  return g;
}
function drawPart(svg, kind, cx, cy, scale){
  const s = scale || 1;
  const g = S('g', { transform: `translate(${cx},${cy}) scale(${s})` }, svg);
  if (kind === 'recep'){
    S('rect', { x: -22, y: -14, width: 44, height: 28, rx: 3, fill: '#dfe8f4', stroke: '#16325c', 'stroke-width': 2 }, g);
    S('circle', { cx: 8, cy: 0, r: 6, fill: '#c7d6ea', stroke: '#16325c', 'stroke-width': 1.6 }, g);
    [-16,-8,0].forEach(x => S('rect', { x, y: 14, width: 5, height: 8, fill: '#16325c' }, g));
  } else if (kind === 'eg20'){ drawGear(svg, cx, cy, 20, 10); }
  else if (kind === 'eg40'){ drawGear(svg, cx, cy, 40, 16); }
  else if (kind === 'roue'){
    S('circle', { cx, cy, r: 30, fill: '#f5d9a8', stroke: '#16325c', 'stroke-width': 2.4 }, g);
    S('circle', { cx, cy, r: 13, fill: '#e9b96e', stroke: '#16325c', 'stroke-width': 1.8 }, g);
    S('circle', { cx, cy, r: 4, fill: '#16325c' }, g);
  } else if (kind === 'servo'){
    S('rect', { x: -24, y: -13, width: 48, height: 26, rx: 2, fill: '#dfe8f4', stroke: '#16325c', 'stroke-width': 2 }, g);
    S('circle', { cx: 14, cy: 0, r: 8, fill: '#c7d6ea', stroke: '#16325c', 'stroke-width': 1.6 }, g);
    S('rect', { x: 10, y: -3, width: 8, height: 6, fill: '#16325c' }, g);
    [-20,-14].forEach(x => S('line', { x1: x, y1: -13, x2: x, y2: -20, stroke: '#ef8b2c', 'stroke-width': 2 }, g));
  } else if (kind === 'poulie'){
    S('circle', { cx, cy, r: 24, fill: '#cdb8e8', stroke: '#16325c', 'stroke-width': 2.2 }, g);
    S('circle', { cx, cy, r: 15, fill: '#b89bd8', stroke: '#16325c', 'stroke-width': 1.6 }, g);
    S('circle', { cx, cy, r: 5, fill: '#fff', stroke: '#16325c', 'stroke-width': 1.6 }, g);
  }
  return g;
}
function initEx4(){
  const parts = [
    { id:'recep', file:'Récepteur.skp', used:false },
    { id:'eg20', file:'Engrenage diamètre 20 mm.skp', used:true },
    { id:'roue', file:'Roue.skp', used:true },
    { id:'eg40', file:'Engrenage diamètre 40 mm.skp', used:true },
    { id:'servo', file:'Servomoteur.skp', used:true },
    { id:'poulie', file:'Poulie 20 mm.skp', used:false }
  ];
  const host = $('#ex4lib');
  const wrap = document.createElement('div');
  wrap.style.cssText = 'display:grid;grid-template-columns:1fr 1fr;gap:14px;align-items:start';
  /* dessin du robot */
  const robotBox = document.createElement('div');
  robotBox.className = 'anim-panel'; robotBox.style.margin = '0';
  robotBox.innerHTML = '<div class="panel-title">Le robot assemblé (dessin d\'ensemble)</div>';
  const rsvg = svgRoot(document.createElement('div'), 300, 240);
  robotBox.appendChild(rsvg);
  S('rect', { x: 40, y: 150, width: 200, height: 16, fill: '#c9a227', stroke: '#16325c', 'stroke-width': 2 }, rsvg);
  S('rect', { x: 90, y: 70, width: 110, height: 80, rx: 8, fill: '#7fd0d8', stroke: '#16325c', 'stroke-width': 2.4 }, rsvg);
  S('circle', { cx: 145, cy: 58, r: 34, fill: '#f2d16b', stroke: '#16325c', 'stroke-width': 2.2 }, rsvg);
  S('circle', { cx: 145, cy: 40, r: 12, fill: '#3a5fa8' }, rsvg);
  drawGear(rsvg, 88, 132, 28, 12, '#e8d9c0');
  drawGear(rsvg, 132, 138, 14, 8, '#e8d9c0');
  S('circle', { cx: 218, cy: 128, r: 30, fill: '#e2a13c', stroke: '#16325c', 'stroke-width': 2.4 }, rsvg);
  S('circle', { cx: 218, cy: 128, r: 10, fill: '#f7e2b0', stroke: '#16325c', 'stroke-width': 1.6 }, rsvg);
  S('rect', { x: 62, y: 92, width: 34, height: 20, rx: 2, fill: '#dfe8f4', stroke: '#16325c', 'stroke-width': 1.8 }, rsvg);
  T(rsvg, 145, 196, 'Châssis', { 'text-anchor': 'middle', 'font-size': 12, fill: '#16325c', 'font-weight': 700 });
  robotBox.insertBefore(rsvg, robotBox.children[1]);
  wrap.appendChild(robotBox);
  /* bibliothèque */
  const lib = document.createElement('div');
  lib.className = 'anim-panel'; lib.style.margin = '0';
  lib.innerHTML = '<div class="panel-title">Bibliothèque de pièces (clique les 4 utilisées)</div>';
  const grid = document.createElement('div');
  grid.style.cssText = 'display:grid;grid-template-columns:1fr 1fr;gap:8px';
  const sel = new Set();
  parts.forEach(p => {
    const card = document.createElement('div');
    card.style.cssText = 'background:#fbfdff;border:2px solid #d5dfec;border-radius:10px;padding:6px;text-align:center;cursor:pointer;transition:.15s';
    const sv = svgRoot(document.createElement('div'), 150, 90);
    drawPart(sv, p.id, 75, 45, 1);
    card.appendChild(sv);
    const nm = document.createElement('div');
    nm.textContent = p.file;
    nm.style.cssText = 'font-size:10.5px;color:#16325c;font-weight:700';
    card.appendChild(nm);
    card.addEventListener('click', () => {
      if (lib.dataset.locked === '1') return;
      if (sel.has(p.id)){ sel.delete(p.id); card.style.borderColor = '#d5dfec'; card.style.background = '#fbfdff'; }
      else { sel.add(p.id); card.style.borderColor = '#12b3bd'; card.style.background = '#e6f8fa'; }
    });
    grid.appendChild(card);
    p._card = card;
  });
  lib.appendChild(grid);
  wrap.appendChild(lib);
  host.appendChild(wrap);
  $('#ex4q1Validate').addEventListener('click', () => {
    lib.dataset.locked = '1';
    const good4 = ['eg20','roue','eg40','servo'];
    const exact = sel.size === 4 && good4.every(g => sel.has(g));
    const nGood = good4.filter(g => sel.has(g)).length;
    const noWrong = [...sel].every(g => good4.includes(g));
    const pts = exact ? 2 : (nGood >= 3 && noWrong ? 1 : 0);
    good4.forEach(g => { parts.find(p => p.id === g)._card.style.borderColor = '#1fa25a'; });
    ['recep','poulie'].forEach(g => {
      const c = parts.find(p => p.id === g)._card;
      if (sel.has(g)) c.style.borderColor = '#e0504a';
    });
    ex4score.q1 = Math.max(ex4score.q1, pts);
    $('#ex4q1Feedback').innerHTML = exact
      ? '<span class="fb-ok">✔ 2 pts ! Le robot utilise bien : l\'engrenage moteur Ø40, l\'engrenage roue Ø20, la roue et le servomoteur. Le récepteur et la poulie ne sont pas dans ce dessin.</span>'
      : (pts === 1 ? '<span class="fb-ok">✔ 1 pt : 3 pièces justes, mais il manque ou s\'est glissé une erreur. Les 4 bonnes pièces : engrenage Ø40, engrenage Ø20, roue, servomoteur.</span>'
        : '<span class="fb-ko">✖ Les 4 pièces utilisées sont : engrenage Ø40 (moteur), engrenage Ø20 (roue), roue, servomoteur. Le récepteur et la poulie n\'apparaissent pas dans ce dessin.</span>');
    const fb = $('#ex4q1Feedback');
    fb.style.borderLeftColor = exact ? '#1fa25a' : '#e0504a';
    ex4record();
  });
  $('#ex4q1Replay').addEventListener('click', () => {
    lib.dataset.locked = ''; sel.clear();
    parts.forEach(p => { p._card.style.borderColor = '#d5dfec'; p._card.style.background = '#fbfdff'; });
    $('#ex4q1Feedback').innerHTML = 'Sélection réinitialisée.';
  });
  /* engrenages interactifs */
  const gsvg = svgRoot('#ex4gears', 580, 210);
  const gy = 115, gx0 = 150;
  let sx = 300, meshPts = 0;
  function drawGears(){
    gsvg.querySelectorAll('.dyn4').forEach(e => e.remove());
    const dyn = S('g', { class: 'dyn4' }, gsvg);
    S('line', { x1: 60, y1: gy, x2: 550, y2: gy, stroke: '#b9c8dd', 'stroke-width': 1, 'stroke-dasharray': '4 4' }, dyn);
    drawGear(dyn, gx0, gy, 40, 16, '#dbe6f3');
    T(dyn, gx0, gy + 62, 'Engrenage moteur Ø40', { 'text-anchor': 'middle', 'font-size': 11, fill: '#16325c', 'font-weight': 700 });
    drawGear(dyn, sx, gy, 20, 9, '#dbe6f3');
    T(dyn, sx, gy + 44, 'Engrenage roue Ø20', { 'text-anchor': 'middle', 'font-size': 11, fill: '#16325c', 'font-weight': 700 });
    S('line', { x1: gx0, y1: gy - 58, x2: sx, y2: gy - 58, stroke: '#ef8b2c', 'stroke-width': 1.6,
      'marker-start': `url(#${arrG})`, 'marker-end': `url(#${arrG})` }, dyn);
    T(dyn, (gx0 + sx)/2, gy - 64, `distance des axes : ${(Math.abs(sx - gx0)/2).toFixed(1)} mm`,
      { 'text-anchor': 'middle', 'font-size': 12, fill: '#d97711', 'font-weight': 800 });
    const hit = S('circle', { cx: sx, cy: gy, r: 30, fill: 'transparent' }, dyn);
    hit.style.pointerEvents = 'all'; hit.style.cursor = 'grab';
    makeDraggable(hit, gsvg, {
      onMove: pt => { sx = clamp(pt.x, gx0 + 45, 540); drawGears(); },
      onEnd: () => drawGears()
    });
  }
  const arrG = addArrowMarker(gsvg, 'arrG4' + uid(), '#ef8b2c');
  drawGears();
  $('#ex4gValidate').addEventListener('click', () => {
    const d = Math.abs(sx - gx0);
    const ok = Math.abs(d - 60) <= 3;
    if (ok) meshPts = 1;
    const fb = $('#ex4gFeedback');
    fb.innerHTML = ok
      ? `<span class="fb-ok">✔ Parfait ! Distance = ${(d/2).toFixed(1)} mm : les dents s'engrènent exactement (r₁ + r₂ = 20 + 10 = 30 mm).</span>`
      : `<span class="fb-ko">✖ Distance actuelle : ${(d/2).toFixed(1)} mm. ${d < 60 ? 'Trop proche : les dents se bloquent !' : 'Trop loin : les dents ne se touchent pas !'} Vise r₁ + r₂ = 20 + 10 = 30 mm.</span>`;
    fb.style.borderLeftColor = ok ? '#1fa25a' : '#e0504a';
    ex4record();
  });
  const q2box = $('#ex4q2');
  q2box.innerHTML = `<div class="q-item"><div class="q-label">Distance entre l'axe du moteur et l'axe de la roue (2 pts) :</div>
    <div style="display:flex;gap:10px;align-items:center">
      <input type="number" id="ex4num" min="0" max="200" placeholder="? mm" style="width:110px;padding:8px;border:2px solid #d5dfec;border-radius:8px;font-size:15px">
      <span style="color:#5b6b82;font-size:13px">Indice : les rayons des deux engrenages sont 40÷2 et 20÷2…</span>
    </div></div>`;
  $('#ex4q2Validate').addEventListener('click', () => {
    const v = $('#ex4num').value;
    const ok = v.trim() !== '' && Math.abs(+v - 30) < 0.01;
    if (ok) ex4score.q2 = 2;
    const fb = $('#ex4q2Feedback');
    fb.innerHTML = ok
      ? '<span class="fb-ok">✔ 2 pts ! Distance = r₁ + r₂ = 40/2 + 20/2 = 20 + 10 = 30 mm.</span>'
      : `<span class="fb-ko">✖ Calcule : r₁ = 40 ÷ 2 = 20 mm, r₂ = 20 ÷ 2 = 10 mm, donc distance = 20 + 10 = 30 mm (tu as répondu ${v || '…'} mm).</span>`;
    fb.style.borderLeftColor = ok ? '#1fa25a' : '#e0504a';
    ex4record();
  });
  const ex4score = { q1: 0, mesh: 0, q2: 0 };
  function ex4record(){
    const score = ex4score.q1 + meshPts + ex4score.q2;
    state.ex[4] = { done: ex4score.q2 > 0, score, max: 5 };
    saveState(); updateProgress(); showEx4Result();
  }
  function showEx4Result(){
    const score = ex4score.q1 + meshPts + ex4score.q2;
    $('#ex4Result').innerHTML = `<h3>📋 Résultat de l'exercice 4</h3>
      <div class="bilan-summary">
        <div class="bilan-stat"><div class="n">${score}/5</div><div class="t">Score</div></div>
        <div class="bilan-stat"><div class="n">${ex4score.q1}/2</div><div class="t">Pièces utilisées</div></div>
        <div class="bilan-stat"><div class="n">${meshPts}/1</div><div class="t">Engrènement (souris)</div></div>
        <div class="bilan-stat"><div class="n">${ex4score.q2}/2</div><div class="t">Distance des axes</div></div>
      </div>
      ${score >= 4 ? '<p class="fb-ok">🌟 Tu sais lire une bibliothèque de pièces et calculer un engrènement !</p>' :
        '<p>💡 Retiens : deux engrenages qui s\'engrènent ont leurs axes séparés de la SOMME de leurs rayons.</p>'}`;
  }
  showEx4Result();
}

/* ============================================================
   BILAN DES COMPÉTENCES
   ============================================================ */
function renderBilan(){
  const host = $('#bilanContent');
  const ex1 = state.ex[1], ex2 = state.ex[2];
  const ready = exDone(1) && exDone(2);
  const chk = k => state.checks[k] ? 1 : null;
  function skill(parts){
    const avail = parts.filter(p => p[0] !== null);
    if (!avail.length) return null;
    return avail.reduce((a, p) => a + p[0] / p[1], 0) / avail.length;
  }
  const dA = ex1 && ex1.detail ? ex1.detail.A / 4 : null;
  const dB = ex1 && ex1.detail ? ex1.detail.B / 5 : null;
  const d2A = ex2 && ex2.detail ? ex2.detail.A / 6 : null;
  const d2B = ex2 && ex2.detail ? ex2.detail.B / 6 : null;
  const d2C = ex2 && ex2.detail ? ex2.detail.C / 4 : null;
  const skills = [
    ['Reconnaître les dessins techniques', skill([[dA,1],[chk('ch1'),1]])],
    ['Lire une perspective', skill([[chk('ch1'),1]])],
    ['Distinguer dessin d\'ensemble et dessin éclaté', skill([[chk('ch1'),1],[dA,1]])],
    ['Identifier les vues', skill([[dB,1]])],
    ['Appliquer la disposition européenne', skill([[dB,1],[chk('ch4'),1]])],
    ['Lire les dimensions et les échelles', skill([[d2A,1],[chk('ch2'),1]])],
    ['Comprendre la cotation', skill([[d2B,1],[chk('ch5'),1]])],
    ['Lire une coupe', skill([[d2C,1],[chk('ch6'),1]])]
  ];
  const availSkills = skills.map(s => s[1]).filter(v => v !== null);
  const global = availSkills.length ? availSkills.reduce((a,b)=>a+b,0)/availSkills.length : 0;
  const chValid = CHAPTERS.filter(chapterValid).length;
  host.innerHTML = `
    <div class="box consigne">${ready
      ? 'Bravo ! Les deux exercices obligatoires sont terminés. Voici ton bilan de compétences.'
      : '⚠️ <b>Bilan provisoire :</b> termine les exercices 1 et 2 pour obtenir le bilan final. Les résultats affichés peuvent évoluer.'}</div>
    <div class="bilan-summary">
      <div class="bilan-stat"><div class="n">${Math.round(global*100)} %</div><div class="t">Réussite globale des compétences évaluées</div></div>
      <div class="bilan-stat"><div class="n">${ex2 ? ex2.score + '/20' + (ex2.done ? '' : ' (provisoire)') : '—'}</div><div class="t">Exercice 2 (synthèse)</div></div>
      <div class="bilan-stat"><div class="n">${ex1 ? ex1.score + '/13' + (ex1.done ? '' : ' (provisoire)') : '—'}</div><div class="t">Exercice 1</div></div>
      <div class="bilan-stat"><div class="n">${chValid}/6</div><div class="t">Chapitres validés</div></div>
      <div class="bilan-stat"><div class="n">${state.ex[3] ? state.ex[3].score + '/10' : '—'}</div><div class="t">Ex. 3 · Drone (bonus)</div></div>
      <div class="bilan-stat"><div class="n">${state.ex[4] ? state.ex[4].score + '/5' : '—'}</div><div class="t">Ex. 4 · Robot (bonus)</div></div>
    </div>
    <table class="ttable">
      <tr><th>Compétence</th><th style="width:170px">Niveau</th></tr>
      ${skills.map(s => {
        const v = s[1];
        const cls = v === null ? '' : (v >= 0.7 ? 'skill-ok' : 'skill-ko');
        const txt = v === null ? '— (non encore évaluée)' : (v >= 0.7 ? 'Acquis ✔' : 'À acquérir');
        return `<tr><td>${s[0]}</td><td class="${cls}">${txt}</td></tr>`;
      }).join('')}
    </table>
    <div class="box retenir" style="margin-top:14px">
      <h3>💡 Ce que tu dois revoir en priorité</h3>
      <ul>${skills.filter(s => s[1] !== null && s[1] < 0.7)
        .map(s => `<li><b>${s[0]}</b> — relis le chapitre correspondant puis refais l'exercice lié.</li>`).join('') ||
        '<li>Rien pour l\'instant : continue le cours et les exercices ! 🎉</li>'}</ul>
    </div>`;
}

/* ============================================================
   INITIALISATION GÉNÉRALE
   ============================================================ */
function buildCheckCh1(){
  const zone = $('#check-ch1');
  const wrap = document.createElement('div'); wrap.className = 'ex-part'; wrap.style.borderLeftColor = '#12b3bd';
  wrap.innerHTML = `<h3 style="color:#12b3bd">✅ Vérifie-toi — les types de dessins</h3>
    <p class="consigne-mini">Clique sur le <b>DESSIN DE DÉFINITION</b> parmi ces 4 dessins :</p>`;
  const fb = document.createElement('div'); fb.className = 'info-box'; registerCheck('ch1', fb);
  const row = document.createElement('div'); row.style.cssText = 'display:flex;flex-wrap:wrap;gap:12px';
  const minis = [
    { build: h => miniPersp(h), ok:false,
      why:'C\'est une <b>perspective</b> : la pièce en volume, sans cotes.' },
    { build: h => miniAssembly(h, 0), ok:false,
      why:'C\'est un <b>dessin d\'ensemble</b> : toutes les pièces montées ensemble.' },
    { build: h => miniAssembly(h, 1.15), ok:false,
      why:'C\'est un <b>dessin éclaté</b> : les pièces sont écartées le long de l\'axe.' },
    { build: h => miniDef(h), ok:true,
      why:'Bravo ! Un <b>dessin de définition</b> montre UNE seule pièce en vues 2D AVEC ses cotes exactes.' }
  ].sort(() => Math.random() - 0.5);
  minis.forEach(m => {
    const d = document.createElement('div');
    d.style.cssText = 'flex:1;min-width:150px;background:#fff;border:2px solid #d5dfec;border-radius:10px;padding:6px;cursor:pointer;text-align:center';
    m.build(d);
    d.addEventListener('click', () => {
      if (m.ok){ d.style.borderColor = '#1fa25a'; d.style.background = '#f2fbf6';
        fb.innerHTML = '<span class="fb-ok">✔ Exact ! ' + m.why + '</span>'; markCheck('ch1');
      } else { d.classList.add('shake'); d.style.borderColor = '#e0504a';
        fb.innerHTML = '<span class="fb-ko">✖ Non. ' + m.why + ' Cherche celui qui a des COTES !</span>';
        setTimeout(() => { d.classList.remove('shake'); d.style.borderColor = '#d5dfec'; }, 900); }
    });
    row.appendChild(d);
  });
  wrap.appendChild(row); wrap.appendChild(fb); zone.appendChild(wrap);
}
function addFullscreen(pageId){
  const sec = $('#page-' + pageId); if (!sec) return;
  const btn = document.createElement('button');
  btn.className = 'btn'; btn.textContent = '⛶ Plein écran';
  btn.style.cssText = 'float:right;margin-bottom:8px';
  btn.addEventListener('click', () => {
    try {
      if (document.fullscreenElement) document.exitFullscreen();
      else sec.requestFullscreen().catch(() => alert('Plein écran indisponible dans cet aperçu.'));
    } catch (e){ alert('Plein écran indisponible dans cet aperçu.'); }
  });
  sec.insertBefore(btn, sec.firstChild);
}
function init(){
  loadState();
  $$('.menu-item').forEach(m => m.addEventListener('click', () => showPage(m.dataset.page)));
  $('#printBilan').addEventListener('click', () => { renderBilan(); $('#printName').textContent = $('#bilanNom').value.trim() ? 'Élève : ' + $('#bilanNom').value.trim() : ''; window.print(); });
  $('#prevBtn').addEventListener('click', () => gotoRelative(-1));
  $('#nextBtn').addEventListener('click', () => gotoRelative(1));
  $('#resetBtn').addEventListener('click', () => {
    if (confirm('Effacer toute la progression et recommencer le cours ?')){
      resetState(); location.reload();
    }
  });
  initTabs('#ch1tabs');
  initTabs('#ch2tabs');
  initCh1();
  initCh2(); initCheckCh2();
  initCh3();
  initCh4();
  initCh5(); initCh5Tool();
  initCh6();
  buildCheckCh1();
  initEx1(); initEx2(); initEx3(); initEx4();
  ['ex1','ex2','ex3','ex4'].forEach(addFullscreen);
  // bouton d'accès aux exercices sur l'accueil
  const acc = $('#page-accueil');
  const exBtn = document.createElement('button');
  exBtn.className = 'btn btn-primary'; exBtn.style.marginTop = '6px';
  exBtn.textContent = '✏️ Accéder aux exercices';
  exBtn.addEventListener('click', () => showPage('ex1'));
  acc.appendChild(exBtn);
  updateProgress();
  showPage('accueil');
}
init();
