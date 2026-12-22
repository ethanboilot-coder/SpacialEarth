'use strict';
{
const $ = i => document.getElementById(i), T = window.THREE;
const R = 100, ALT = 11, DEG = Math.PI / 180;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), alea = (a, b) => a + Math.random() * (b - a);
const calme = matchMedia('(prefers-reduced-motion:reduce)').matches;

/* ---------- sauvegarde ---------- */
const CLE = 'vigie-v1';
let sauv = { credits: 0, etoiles: {}, niv: {}, record: 0, tuto: false, son: true };
try { sauv = Object.assign(sauv, JSON.parse(localStorage.getItem(CLE) || '{}')); } catch (e) {}
const garder = () => { try { localStorage.setItem(CLE, JSON.stringify(sauv)); } catch (e) {} };
const niv = id => sauv.niv[id] || 0;

/* ---------- son ---------- */
let ac = null, ronron = null;
function initSon() {
  if (ac) { if (ac.state === 'suspended') ac.resume().catch(() => {}); return; }
  try {
    ac = new (window.AudioContext || window.webkitAudioContext)();
    const o = ac.createOscillator(); ronron = ac.createGain(); ronron.gain.value = 0;
    o.type = 'sine'; o.frequency.value = 330; o.connect(ronron).connect(ac.destination); o.start();
  } catch (e) { ac = null; }
}
function bip(notes, type = 'triangle', vol = .09, pas = .09) {
  if (!ac || !sauv.son) return;
  notes.forEach((f, i) => {
    const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + i * pas;
    o.type = type; o.frequency.value = f; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + .28);
    o.connect(g).connect(ac.destination); o.start(t); o.stop(t + .3);
  });
}

/* ---------- géométrie sphérique ---------- */
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
function pos(lat, lon) {
  const p = (90 - lat) * DEG, t = (lon + 180) * DEG;
  return V(-Math.sin(p) * Math.cos(t), Math.cos(p), Math.sin(p) * Math.sin(t));
}
const enLL = v => [90 - Math.acos(clamp(v.y, -1, 1)) / DEG, ((Math.atan2(v.z, -v.x) / DEG + 360) % 360) - 180];
const cap = (P, C) => C.clone().addScaledVector(P, -C.dot(P)).normalize(); // direction de P vers C
function avance(o, a) {
  const c = Math.cos(a), s = Math.sin(a), p = o.P.clone();
  o.P.multiplyScalar(c).addScaledVector(o.F, s).normalize();
  o.F.multiplyScalar(c).addScaledVector(p, -s); o.F.addScaledVector(o.P, -o.F.dot(o.P)).normalize();
}

/* ---------- scène ---------- */
let rend, scene, cam, terre, uni, sat, faisceau, anneau, soleil, texJour;
const TX = {};
function toile(n, f) { const c = document.createElement('canvas'); c.width = c.height = n; f(c.getContext('2d'), n); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t; }
function textures() {
  TX.halo = toile(128, (g, n) => { const r = g.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2); r.addColorStop(0, '#fff'); r.addColorStop(.3, '#ffffff90'); r.addColorStop(1, '#fff0'); g.fillStyle = r; g.fillRect(0, 0, n, n); });
  TX.fumee = toile(128, (g, n) => { for (let i = 0; i < 26; i++) { const a = alea(0, 6.3), d = alea(0, 30), x = n / 2 + Math.cos(a) * d, y = n / 2 + Math.sin(a) * d, s = alea(12, 32), r = g.createRadialGradient(x, y, 0, x, y, s); r.addColorStop(0, '#ffffff38'); r.addColorStop(1, '#fff0'); g.fillStyle = r; g.fillRect(0, 0, n, n); } });
  const flou = (g, n) => { g.globalCompositeOperation = 'destination-in'; const r = g.createRadialGradient(n / 2, n / 2, n * .25, n / 2, n / 2, n / 2); r.addColorStop(0, '#000'); r.addColorStop(1, '#0000'); g.fillStyle = r; g.fillRect(0, 0, n, n); };
  TX.feu = toile(256, (g, n) => { g.fillStyle = '#1a0d08'; for (let i = 0; i < 60; i++) { const a = alea(0, 6.3), d = alea(0, 80); g.beginPath(); g.arc(n / 2 + Math.cos(a) * d, n / 2 + Math.sin(a) * d, alea(8, 26), 0, 7); g.fill(); } for (let i = 0; i < 130; i++) { const a = alea(0, 6.3), d = alea(40, 98); g.fillStyle = ['#ff5a1c', '#ffae34', '#ff3010'][i % 3]; g.beginPath(); g.arc(n / 2 + Math.cos(a) * d, n / 2 + Math.sin(a) * d, alea(1.5, 5), 0, 7); g.fill(); } flou(g, n); });
  TX.foret = toile(256, (g, n) => { g.lineCap = 'butt'; g.strokeStyle = '#b98a5a'; g.lineWidth = 7; g.beginPath(); g.moveTo(10, 140); g.lineTo(246, 116); g.stroke(); for (let x = 24; x < 240; x += 21) { const y = 140 - (x - 10) * .1; g.strokeStyle = x % 2 ? '#c9a070' : '#a97a4c'; g.lineWidth = alea(8, 14); const h = alea(45, 98), k = alea(45, 98); g.beginPath(); g.moveTo(x - 6, y - h); g.lineTo(x, y); g.lineTo(x + 6, y + k); g.stroke(); } flou(g, n); });
  TX.glace = toile(256, (g, n) => { g.fillStyle = '#0b3f66c0'; g.fillRect(0, 0, n, n); for (let i = 0; i < 90; i++) { const a = alea(0, 6.3), d = Math.sqrt(Math.random()) * 112, x = n / 2 + Math.cos(a) * d, y = n / 2 + Math.sin(a) * d, s = alea(6, 20); g.fillStyle = i % 4 ? '#f2fbff' : '#bfe4f4'; g.beginPath(); for (let k = 0; k < 6; k++) { const b = k * 1.047 + alea(-.3, .3), q = s * alea(.7, 1); g[k ? 'lineTo' : 'moveTo'](x + Math.cos(b) * q, y + Math.sin(b) * q); } g.fill(); } flou(g, n); });
  TX.corail = toile(256, (g, n) => { g.fillStyle = '#17a3b0b0'; g.fillRect(0, 0, n, n); for (let i = 0; i < 120; i++) { const a = alea(0, 6.3), d = Math.sqrt(Math.random()) * 105; g.fillStyle = ['#fff4ec', '#ffd9cf', '#ff8f7a'][i % 3]; g.beginPath(); g.arc(n / 2 + Math.cos(a) * d, n / 2 + Math.sin(a) * d, alea(3, 10), 0, 7); g.fill(); } flou(g, n); });
  TX.methane = toile(256, (g, n) => { g.fillStyle = '#5b2b80a0'; g.beginPath(); g.arc(n / 2, n / 2, 60, 0, 7); g.fill(); flou(g, n); });
  TX.tempete = toile(256, (g, n) => { g.translate(n / 2, n / 2); for (let b = 0; b < 5; b++) for (let i = 0; i < 90; i++) { const a = b * 1.257 + i * .055, d = 12 + i * 1.15; g.fillStyle = `rgba(255,255,255,${.3 * (1 - i / 95)})`; g.beginPath(); g.arc(Math.cos(a) * d, Math.sin(a) * d, 5 + i * .17, 0, 7); g.fill(); } g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.arc(0, 0, 9, 0, 7); g.fill(); });
  TX.panneau = toile(128, (g, n) => { g.fillStyle = '#142a5c'; g.fillRect(0, 0, n, n); g.fillStyle = '#23458c'; for (let x = 0; x < 4; x++) for (let y = 0; y < 4; y++) g.fillRect(x * 32 + 2, y * 32 + 2, 28, 28); g.strokeStyle = '#8fa9d6'; g.lineWidth = 1; for (let x = 0; x < n; x += 8) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, n); g.stroke(); } });
}

function monde(im) {
  rend = new T.WebGLRenderer({ canvas: $('gl'), antialias: true, powerPreference: 'high-performance' });
  scene = new T.Scene(); cam = new T.PerspectiveCamera(50, 1, 1, 2500);
  soleil = V(1, .25, .3).normalize(); textures();
  const tex = i => { const t = new T.Texture(i); t.wrapS = T.RepeatWrapping; t.anisotropy = Math.min(8, rend.capabilities.getMaxAnisotropy()); t.needsUpdate = true; return t; };
  uni = { jour: { value: tex(im.jour) }, nuit: { value: tex(im.nuit) }, masque: { value: tex(im.masque) }, sol: { value: soleil }, dec: { value: 0 } };
  terre = new T.Mesh(new T.SphereGeometry(R, 160, 100), new T.ShaderMaterial({
    uniforms: uni,
    vertexShader: 'varying vec2 u;varying vec3 n,w;void main(){u=uv;n=normalize(position);w=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform sampler2D jour,nuit,masque;uniform vec3 sol;uniform float dec;varying vec2 u;varying vec3 n,w;
    void main(){vec3 N=normalize(n),vu=normalize(cameraPosition-w);vec3 d=texture2D(jour,u).rgb;vec4 m=texture2D(masque,u);float eau=smoothstep(.4,.7,m.r);
    vec2 e=vec2(1./2048.,1./1024.);float hx=texture2D(masque,u+vec2(e.x,0.)).g-texture2D(masque,u-vec2(e.x,0.)).g,hy=texture2D(masque,u+vec2(0.,e.y)).g-texture2D(masque,u-vec2(0.,e.y)).g;
    vec3 est=normalize(vec3(N.z,0.,-N.x)+1e-5),nord=cross(N,est);vec3 B=normalize(N-(1.-eau)*3.2*(hx*est+hy*nord));
    float s=dot(N,sol),j=smoothstep(-.14,.18,s),l=max(dot(B,sol),0.);
    d=pow(d,vec3(.88))*1.12;float lu=dot(d,vec3(.3,.59,.11));d=mix(d,mix(d,mix(vec3(lu),d,.55)*vec3(.5,.72,.8)+vec3(.0,.02,.035),1.-smoothstep(.55,.85,lu)),eau);
    vec3 c=d*(vec3(.17,.21,.30)+(1.15*l+.12)*j*vec3(1.,.97,.92));
    float sp=pow(max(dot(reflect(-sol,N),vu),0.),50.);c+=eau*sp*j*vec3(.55,.5,.4);
    float nu=smoothstep(.22,.95,texture2D(masque,u+vec2(dec,0.)).b),om=smoothstep(.22,.95,texture2D(masque,u+vec2(dec+.0022,.001)).b);
    c*=1.-.35*om*j;c+=pow(texture2D(nuit,u).rgb,vec3(1.25))*vec3(1.35,1.1,.8)*(1.-j)*(1.-nu*.6);
    c=mix(c,vec3(.12,.15,.21)+vec3(.86,.85,.82)*(max(s,0.)*.95+.1)*j,nu*.72);
    float f=pow(1.-max(dot(vu,N),0.),3.);c=mix(c,vec3(.32,.62,1.)*(.12+j),f*.75);
    gl_FragColor=vec4(c,1.);}`,
  }));
  scene.add(terre);
  scene.add(new T.Mesh(new T.SphereGeometry(R * 1.055, 96, 64), new T.ShaderMaterial({
    uniforms: uni, side: T.BackSide, transparent: true, blending: T.AdditiveBlending, depthWrite: false,
    vertexShader: 'varying vec3 n,w;void main(){n=normalize(position);w=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'uniform vec3 sol;varying vec3 n,w;void main(){vec3 vu=normalize(cameraPosition-w);float a=clamp(-dot(vu,normalize(n))*2.9,0.,1.);float j=smoothstep(-.3,.3,dot(normalize(n),sol));gl_FragColor=vec4(vec3(.28,.58,1.)*a*a*(.1+j),1.);}',
  })));
  // étoiles
  const pt = [], co = []; for (let i = 0; i < 2600; i++) { const v = V(alea(-1, 1), alea(-1, 1), alea(-1, 1)).normalize().multiplyScalar(1500), b = alea(.25, 1); pt.push(v.x, v.y, v.z); co.push(b, b, b * alea(.85, 1.1)); }
  const ge = new T.BufferGeometry(); ge.setAttribute('position', new T.Float32BufferAttribute(pt, 3)); ge.setAttribute('color', new T.Float32BufferAttribute(co, 3));
  scene.add(new T.Points(ge, new T.PointsMaterial({ size: 2, sizeAttenuation: false, vertexColors: true })));
  const lum = new T.DirectionalLight('#fff4e4', 3.2); lum.name = 'lum'; scene.add(lum, new T.AmbientLight('#8fb4dd', 1.5));
  const disque = new T.Sprite(new T.SpriteMaterial({ map: TX.halo, color: '#fff3d8', blending: T.AdditiveBlending, depthWrite: false })); disque.name = 'disque'; disque.scale.setScalar(260); scene.add(disque);
  creerSat();
  for (const s of STATIONS) {
    const P = pos(s[1], s[2]), g = new T.Group(), m = new T.MeshStandardMaterial({ color: '#f4f7f8', roughness: .5 });
    const par = new T.Mesh(new T.SphereGeometry(1.1, 20, 10, 0, 6.3, 0, 1.1), m); par.material.side = T.DoubleSide; par.rotation.x = Math.PI - .5; par.position.y = 1.9;
    const pied = new T.Mesh(new T.CylinderGeometry(.16, .5, 1.6, 8), m); pied.position.y = .6; g.add(par, pied);
    const rond = new T.Mesh(new T.RingGeometry(2.3, 2.7, 40), new T.MeshBasicMaterial({ color: '#4fd0ff', transparent: true, opacity: .9, side: T.DoubleSide })); rond.rotation.x = -Math.PI / 2; rond.position.y = .35; g.add(rond);
    g.position.copy(P).multiplyScalar(R); g.quaternion.setFromUnitVectors(V(0, 1, 0), P); scene.add(g); stations.push({ nom: s[0], P, rond });
  }
  taille();
}
const stations = [];

function creerSat() {
  sat = new T.Group(); const or = new T.MeshStandardMaterial({ color: '#d6a243', metalness: .55, roughness: .42, flatShading: true }), gris = new T.MeshStandardMaterial({ color: '#e9eef1', roughness: .5 }), noir = new T.MeshStandardMaterial({ color: '#11181e', roughness: .25 });
  const add = (g, m, x, y, z, p = sat) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); p.add(o); return o; };
  add(new T.BoxGeometry(1.3, 1.2, 2), or, 0, 0, 0); add(new T.BoxGeometry(1.36, .22, 2.06), gris, 0, .35, 0); add(new T.BoxGeometry(.9, .3, .7), gris, 0, .72, -.4);
  add(new T.CylinderGeometry(.42, .5, .7, 20), noir, 0, -.9, .45); add(new T.CylinderGeometry(.44, .44, .12, 20), gris, 0, -1.25, .45);
  const d = add(new T.SphereGeometry(.75, 24, 10, 0, 6.3, 0, 1), gris, 0, .5, -1.45); d.rotation.x = 1.9; gris.side = T.DoubleSide;
  add(new T.CylinderGeometry(.03, .03, 1.2, 6), gris, .4, 1.2, .7); add(new T.SphereGeometry(.09, 8, 8), new T.MeshBasicMaterial({ color: '#ff5a36' }), .4, 1.8, .7);
  const pm = new T.MeshStandardMaterial({ map: TX.panneau, metalness: .3, roughness: .35, emissive: '#1b3a7a', emissiveIntensity: .35 });
  sat.ailes = [1, -1].map(c => { const g = new T.Group(); add(new T.CylinderGeometry(.06, .06, .7, 6), gris, c * .95, 0, 0, g).rotation.z = Math.PI / 2; for (let i = 0; i < 6; i++) { const p = add(new T.BoxGeometry(1.15, .06, 1.7), pm, c * (1.9 + i * 1.22), 0, 0, g); p.visible = i < 2; } g.rotation.x = -.35; sat.add(g); return g; });
  sat.flamme = new T.Sprite(new T.SpriteMaterial({ map: TX.halo, color: '#7fd0ff', blending: T.AdditiveBlending, depthWrite: false })); sat.flamme.position.set(0, 0, -2); sat.add(sat.flamme);
  scene.add(sat);
  faisceau = new T.Mesh(new T.CylinderGeometry(.06, 1, 1, 40, 1, true), new T.MeshBasicMaterial({ color: '#8fe6ff', transparent: true, opacity: .2, blending: T.AdditiveBlending, side: T.DoubleSide, depthWrite: false }));
  anneau = new T.Mesh(new T.RingGeometry(.965, 1, 72), new T.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: .7, side: T.DoubleSide, depthWrite: false }));
  scene.add(faisceau, anneau);
}

function taille() {
  const w = innerWidth, h = innerHeight; rend.setPixelRatio(Math.min(devicePixelRatio || 1, qual)); rend.setSize(w, h, false);
  cam.aspect = w / h; cam.fov = w < h ? 64 : 50; cam.updateProjectionMatrix();
  const o = $('ov'), k = Math.min(devicePixelRatio || 1, 2); o.width = w * k; o.height = h * k; o.k = k;
}
let qual = 2;

/* ---------- événements à la surface ---------- */
const COUL = { feu: ['#ff7a2a', '#4b4542'], methane: ['#b06cff', '#c795ff'], foret: ['#ffb27a', '#b7a48e'], corail: ['#ff8a70', ''], glace: ['', ''], tempete: ['', ''] };
function creerEv(site, typeDefaut) {
  const type = site[3] || typeDefaut, P = pos(site[1], site[2]), g = new T.Group();
  g.position.copy(P).multiplyScalar(R + .25); g.quaternion.setFromUnitVectors(V(0, 1, 0), P);
  const sol = new T.Mesh(new T.PlaneGeometry(2, 2), new T.MeshBasicMaterial({ map: TX[type], transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 }));
  sol.rotation.x = -Math.PI / 2; g.add(sol);
  const part = [], [c1, c2] = COUL[type];
  const sp = (map, color, add) => { const s = new T.Sprite(new T.SpriteMaterial({ map, color, transparent: true, depthWrite: false, blending: add ? T.AdditiveBlending : T.NormalBlending })); g.add(s); return s; };
  if (c1) { const s = sp(TX.halo, c1, true); s.halo = true; part.push(s); }
  if (c2) for (let i = 0; i < (type === 'foret' ? 4 : 11); i++) { const s = sp(TX.fumee, c2, false); s.ph = i / (type === 'foret' ? 4 : 11); part.push(s); }
  scene.add(g);
  return { nom: site[0], type, P, g, sol, part, sev: 22, scan: 0, etat: 'actif', vent: alea(0, 6.3), t: 0 };
}
function animEv(e, dt) {
  e.t += dt; const s = 4.2 + e.sev * .035, fin = e.etat === 'fini' ? Math.max(0, 1 - e.fin) : 1;
  e.sol.scale.setScalar(s * (e.type === 'tempete' ? 1.7 : 1.15)); e.sol.material.opacity = fin;
  if (e.type === 'tempete') { e.sol.rotation.z += dt * (e.P.y < 0 ? -.7 : .7); e.sol.position.y = .8; }
  for (const p of e.part) {
    if (p.halo) { p.position.y = 1; p.scale.setScalar(s * (2.1 + (e.type === 'feu' ? Math.sin(e.t * 9) * .12 : 0))); p.material.opacity = (e.type === 'feu' ? .75 : e.type === 'foret' ? .14 : .35) * fin; continue; }
    const k = (p.ph + e.t * .13) % 1, d = k * s * 2.6;
    p.position.set(Math.cos(e.vent) * d, 1 + k * 5, Math.sin(e.vent) * d); p.scale.setScalar(s * (.7 + k * 2)); p.material.opacity = Math.sin(k * Math.PI) * (e.type === 'methane' ? .8 : .75) * fin; p.material.rotation = p.ph * 6 + k;
  }
}
function oter(e) { scene.remove(e.g); e.g.traverse(o => { if (o.material) o.material.dispose(); if (o.geometry && o.isMesh) o.geometry.dispose(); }); }

/* ---------- débris ---------- */
function creerDebris() {
  const J = S.J, o = { P: J.P.clone(), F: J.F.clone() }; avance(o, .75); // apparaît loin devant
  const cote = o.P.clone().cross(o.F), a = alea(-.3, .3); o.F = cote; avance(o, a);
  o.F = cap(o.P, J.P).applyAxisAngle(o.P, alea(-.3, .3)); o.v = alea(.03, .07);
  o.m = new T.Mesh(new T.DodecahedronGeometry(alea(.6, 1), 0), new T.MeshStandardMaterial({ color: '#a7b0b6', metalness: .5, roughness: .6, flatShading: true }));
  o.m.scale.set(1.5, .5, 1); scene.add(o.m); o.vie = 16; S.debris.push(o);
}

/* ---------- état de partie ---------- */
const S = { mode: 'menu', J: { P: pos(20, -10), F: V(), v: 0 }, ev: [], debris: [], mem: [], touche: {}, steer: 0, tps: 0 };
S.J.F = cap(S.J.P, pos(60, 20));
const stat = {
  batMax: () => 100 + 18 * niv('panneaux'), recharge: () => 7 + 1.5 * niv('panneaux'), scan: () => 42 * (1 + .2 * niv('capteur')),
  champ: () => .1 + .011 * niv('fauchee'), mem: () => 2 + niv('memoire'), vit: () => .115 * (1 + .055 * niv('moteur')), tour: () => 1.5 * (1 + .06 * niv('moteur')), ant: () => .13 + .016 * niv('antenne'),
};

function commencer(m) {
  S.ev.forEach(oter); S.debris.forEach(d => scene.remove(d.m));
  const sansFin = m === 'sansfin';
  Object.assign(S, { mode: 'jeu', m, sansFin, ev: [], debris: [], mem: [], bat: stat.batMax(), pla: 100, gagne: 0, faits: 0, perdus: 0, tps: 0, prochain: 0, idx: 0, vide: false, scanne: false, bl: niv('blindage'), dDeb: 9, secousse: 0, fini: false, lien: null, plein: 0, dern: -99, serie: 0, tutoT: 0 });
  S.def = sansFin ? { titre: 'Veille sans fin', rythme: .5, max: 3, debris: 2, sites: [] } : MISSIONS[m];
  S.tous = sansFin ? MISSIONS.flatMap(x => x.sites.map(s => [s[0], s[1], s[2], s[3] || x.type])) : S.def.sites;
  if (sansFin) { S.tous.sort(() => Math.random() - .5); }
  const c = pos(S.tous[0][1], S.tous[0][2]), J = S.J; // départ à environ 30° du premier site
  J.P = c.clone(); J.F = cap(c, pos(20, S.tous[0][2] - 50)); avance(J, .55); J.F.negate(); J.Fc = J.F.clone(); J.v = 0;
  soleil.copy(c).applyAxisAngle(V(0, 1, 0), -.5); soleil.y = clamp(soleil.y * .6, -.35, .4); soleil.normalize();
  tMini = -9; S.tuto = m === 0 && !sauv.tuto ? 0 : -1; S.tourne = 0;
  $('accueil').hidden = $('feuille').hidden = true; $('hud').hidden = false; $('info').hidden = true;
  $('mem').innerHTML = '<i></i>'.repeat(stat.mem());
  sat.ailes.forEach(a => a.children.slice(1).forEach((p, i) => p.visible = i < 2 + Math.ceil(niv('panneaux') / 2)));
  toast(S.def.titre, sansFin ? 'Tiens le plus longtemps possible' : S.def.lieu);
}
function toast(a, b = '') { const t = $('toast'); t.textContent = ''; const x = document.createElement('b'); x.textContent = a; t.append(x, b); t.style.opacity = 1; clearTimeout(toast.t); toast.t = setTimeout(() => t.style.opacity = 0, 2600); }

const TUTO = [
  () => (tactile ? 'Glisse le doigt sur l’écran à gauche ou à droite pour tourner.' : 'Tourne avec les flèches ← → (ou Q et D).') + ' Suis la flèche vers le feu.',
  () => (tactile ? 'Maintiens « Observer »' : 'Maintiens Espace') + ' quand le feu est dans ton cercle blanc, jusqu’à 100 %.',
  () => 'Relevé enregistré ! Passe maintenant au-dessus d’une station bleue : la transmission est automatique.',
  () => 'Alerte transmise. Ta batterie se recharge au soleil et se vide dans l’ombre. ' + (tactile ? 'Maintiens « Accélérer »' : 'Maintiens Maj') + ' pour aller plus vite.',
  () => 'Chaque danger grandit avec le temps : va d’abord vers les cercles rouges. À toi de jouer !',
];
let tactile = matchMedia('(pointer:coarse)').matches;
function tuto(dt) {
  if (S.tuto < 0) return; const e = S.ev[0]; S.tutoT = (S.tutoT || 0) + dt;
  const suite = [() => e && (S.J.P.angleTo(e.P) < stat.champ() * 1.5 || S.scanne), () => S.mem.length || S.faits, () => S.faits > 0, () => S.tutoT > 9, () => S.tutoT > 8][S.tuto];
  if (suite && suite()) { S.tuto++; S.tutoT = 0; if (S.tuto >= TUTO.length) { S.tuto = -1; sauv.tuto = true; garder(); $('info').hidden = true; return; } }
  const txt = TUTO[S.tuto](); if ($('info').textContent !== txt) $('info').textContent = txt; $('info').hidden = false;
}

/* ---------- boucle de jeu ---------- */
function pas(dt) {
  const J = S.J, k = S.touche; S.tps += dt; uni.dec.value = (uni.dec.value + dt * .00022) % 1;
  soleil.applyAxisAngle(V(0, 1, 0), dt * .008);
  if (S.mode !== 'jeu') { avance(J, dt * .035); J.Fc = J.F.clone(); return; }
  // pilotage
  const vise = clamp((k.d ? 1 : 0) - (k.g ? 1 : 0) + S.steer, -1, 1); S.tourne += (vise - S.tourne) * Math.min(1, dt * 7);
  J.F.applyAxisAngle(J.P, -S.tourne * stat.tour() * dt); J.F.addScaledVector(J.P, -J.F.dot(J.P)).normalize();
  if (S.vide && S.bat > 15) S.vide = false;
  const boost = k.boost && !S.vide, scan = k.scan && !S.vide, jour = J.P.dot(soleil) > -.1;
  J.v += (stat.vit() * (boost ? 2 : 1) * (scan ? .5 : 1) - J.v) * Math.min(1, dt * 4); avance(J, J.v * dt);
  S.bat = clamp(S.bat + dt * ((jour ? stat.recharge() : -.8) - (boost ? 13 : 0) - (scan ? 11 : 0)), 0, stat.batMax());
  if (S.bat <= 0 && !S.vide) { S.vide = true; toast('Batterie vide', 'Rejoins la face éclairée de la Terre'); bip([180, 120], 'square', .05); }
  S.jour = jour; S.boost = boost; S.scanne = scan;
  // apparitions
  const actifs = S.ev.filter(e => e.etat !== 'fini' && e.etat !== 'perdu').length, fige = S.tuto >= 0 && S.tuto < 3;
  const max = S.sansFin ? 3 + Math.min(3, Math.floor(S.tps / 90)) : S.def.max; S.prochain -= dt;
  if (!fige || !S.ev.length) if (actifs < max && (S.prochain <= 0 || !actifs) && (S.sansFin || S.idx < S.tous.length)) {
    const libre = S.sansFin ? S.tous.filter(s => !S.ev.some(e => e.nom === s[0])) : S.tous, si = S.sansFin ? libre[Math.floor(Math.random() * libre.length)] : S.tous[S.idx];
    S.idx++; S.prochain = S.sansFin ? 14 : 11; const e = creerEv(si, S.def.type); S.ev.push(e); if (S.idx > 1) { toast(TYPES[e.type].nom, e.nom); bip([520, 660]); }
  }
  // événements
  const ry = S.def.rythme * (S.sansFin ? 1 + S.tps / 240 : 1), champ = stat.champ();
  let aScan = false;
  for (const e of S.ev) {
    animEv(e, dt);
    if (e.etat === 'fini') { e.fin += dt * .5; continue; }
    if (!fige) e.sev += ry * dt * (e.etat === 'releve' ? .3 : 1);
    if (e.etat === 'actif' && scan) {
      const d = J.P.angleTo(e.P);
      if (d < champ + .02) {
        if (S.mem.length >= stat.mem()) { if (!S.plein || S.tps - S.plein > 3) { S.plein = S.tps; toast('Mémoire pleine', 'Passe au-dessus d’une station'); } } else {
          aScan = true; e.scan += stat.scan() * dt * (1.25 - .5 * d / champ);
          if (e.scan >= 100) { e.scan = 100; e.etat = 'releve'; S.mem.push(e); toast('Relevé enregistré', e.nom); bip([660, 880, 1175]); }
        }
      }
    }
    if (e.sev >= 100) { e.etat = 'perdu'; S.perdus++; S.pla = Math.max(0, S.pla - 25); S.mem = S.mem.filter(x => x !== e); toast('Trop tard', e.nom); bip([300, 220, 150], 'sawtooth', .05, .14); }
  }
  S.ev = S.ev.filter(e => { const f = e.etat === 'perdu' || (e.etat === 'fini' && e.fin >= 1); if (f) oter(e); return !f; });
  if (ronron && ac) ronron.gain.setTargetAtTime(aScan && sauv.son ? .025 : 0, ac.currentTime, .05);
  // transmission
  S.lien = null;
  if (S.mem.length) for (const s of stations) if (J.P.angleTo(s.P) < stat.ant()) {
    S.lien = s; S.lienT = (S.lienT || 0) + dt;
    if (S.lienT > .55) {
      S.lienT = 0; const e = S.mem.shift(); e.etat = 'fini'; e.fin = 0; S.faits++; S.serie = (S.tps - (S.dern || -99) < 2.5 ? S.serie || 0 : 0) + 1; S.dern = S.tps;
      const g = Math.round(18 + (100 - e.sev) * .32 + (S.serie - 1) * 12); S.gagne += g; S.pla = Math.min(100, S.pla + 3); toast(TYPES[e.type].action, `${e.nom}, +${g} crédits`); bip([784, 988, 1318], 'sine', .1);
    } break;
  }
  if (!S.lien) S.lienT = 0;
  // débris
  if (S.def.debris && !fige && (S.dDeb -= dt) < 0) { S.dDeb = alea(9, 15) / S.def.debris; creerDebris(); }
  S.debris = S.debris.filter(d => {
    avance(d, d.v * dt); d.vie -= dt; d.m.position.copy(d.P).multiplyScalar(R + ALT); d.m.rotation.x += dt * 2; d.m.rotation.y += dt;
    let ok = d.vie > 0;
    if (d.P.angleTo(J.P) < .022) {
      ok = false; S.secousse = .7; bip([110, 80], 'square', .1, .06);
      if (S.bl > 0) { S.bl--; toast('Choc absorbé', `Blindage restant : ${S.bl}`); }
      else { S.bat = Math.max(0, S.bat - 35); const p = S.mem.pop(); if (p) { p.etat = 'actif'; p.scan = 0; } toast('Impact de débris', p ? 'Un relevé est perdu, la batterie est touchée' : 'La batterie est touchée'); }
    }
    if (!ok) scene.remove(d.m); return ok;
  });
  S.secousse = Math.max(0, S.secousse - dt);
  tuto(dt);
  if (!S.fini && (S.pla <= 0 || (!S.sansFin && S.idx >= S.tous.length && !S.ev.some(e => e.etat !== 'fini')))) { S.fini = true; setTimeout(bilan, 900); }
}

/* ---------- rendu ---------- */
const camP = V(), camR = V();
function dessin(dt) {
  const J = S.J; J.Fc = J.Fc || J.F.clone(); J.Fc.lerp(J.F, Math.min(1, dt * 3.2)); J.Fc.addScaledVector(J.P, -J.Fc.dot(J.P)).normalize();
  const h = R + ALT, jeu = S.mode !== 'menu', port = innerWidth < innerHeight;
  sat.position.copy(J.P).multiplyScalar(h);
  const m = new T.Matrix4(), x = J.P.clone().cross(J.F); m.makeBasis(x, J.P, J.F); sat.quaternion.setFromRotationMatrix(m); sat.rotateZ((S.tourne || 0) * .55);
  if (jeu) {
    camP.copy(J.P).multiplyScalar(h + 33).addScaledVector(J.Fc, -35); camR.copy(J.P).multiplyScalar(h - 13).addScaledVector(J.Fc, port ? 11 : 13); cam.up.copy(J.P);
    if (S.secousse && !calme) camP.add(V(alea(-1, 1), alea(-1, 1), alea(-1, 1)).multiplyScalar(S.secousse * 2));
  } else { // accueil : satellite proche, horizon de la Terre
    camP.copy(J.P).multiplyScalar(h + 4).addScaledVector(J.F, -17).addScaledVector(x, port ? -3 : 5); camR.copy(J.P).multiplyScalar(h - (port ? 6 : 3)).addScaledVector(J.F, 8).addScaledVector(x, port ? 0 : 3.5); cam.up.copy(J.P);
  }
  cam.position.copy(camP); cam.lookAt(camR); cam.updateMatrixWorld();
  scene.getObjectByName('lum').position.copy(soleil).multiplyScalar(500); scene.getObjectByName('disque').position.copy(soleil).multiplyScalar(1300);
  const c = stat.champ() * R, on = S.mode === 'jeu' && S.scanne;
  anneau.visible = jeu; faisceau.visible = on;
  anneau.position.copy(J.P).multiplyScalar(R + .9); anneau.quaternion.setFromUnitVectors(V(0, 0, 1), J.P); anneau.scale.setScalar(c); anneau.material.color.set(on ? '#7fe3ff' : '#ffffff');
  faisceau.position.copy(J.P).multiplyScalar(R + ALT / 2 + .3); faisceau.quaternion.setFromUnitVectors(V(0, 1, 0), J.P); faisceau.scale.set(c, ALT - 1, c); faisceau.material.opacity = .16 + .06 * Math.sin(S.tps * 14);
  sat.flamme.scale.setScalar(S.boost && jeu ? 5 + Math.sin(S.tps * 40) : 1.2);
  for (const s of stations) s.rond.parent.visible = jeu, s.rond.scale.setScalar(1 + .12 * Math.sin(S.tps * 3));
  rend.render(scene, cam);
  if (S.mode === 'jeu') { surcouche(); hud(); } else if (S.sale) { const o = $('ov'); o.getContext('2d').clearRect(0, 0, o.width, o.height); S.sale = false; }
}

function surcouche() {
  const o = $('ov'), g = o.getContext('2d'), w = innerWidth, h = innerHeight; g.setTransform(o.k, 0, 0, o.k, 0, 0); g.clearRect(0, 0, w, h); S.sale = true;
  const ecran = (P, r) => { const v = P.clone().multiplyScalar(r), dir = cam.position.clone().sub(v), vis = r > R + 5 || dir.normalize().dot(P) > .04; v.project(cam); return { x: (v.x + 1) * w / 2, y: (1 - v.y) * h / 2, vis: vis && v.z < 1 }; };
  const c = ecran(S.J.P, R + ALT), bord = p => p.vis && p.x > 24 && p.x < w - 24 && p.y > 130 && p.y < h - 120;
  const texte = (s, x, y, a = 'center') => { g.font = '600 14px Saira,sans-serif'; g.textAlign = a; const l = g.measureText(s).width; x = clamp(x, l / 2 + 8, w - l / 2 - 8); g.lineWidth = 4; g.lineJoin = 'round'; g.strokeStyle = '#03070bd0'; g.strokeText(s, x, y); g.fillStyle = '#fff'; g.fillText(s, x, y); };
  const fleche = (P, coul, nom) => {
    const d = cap(S.J.P, P), an = Math.atan2(d.dot(S.J.Fc.clone().cross(S.J.P)), d.dot(S.J.Fc)), r = Math.min(w * .36, h * .27, 215), x = c.x + Math.sin(an) * r, y = c.y - Math.cos(an) * r;
    g.save(); g.translate(x, y); g.rotate(an); g.fillStyle = coul; g.strokeStyle = '#03070b'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, -15); g.lineTo(11, 10); g.lineTo(0, 4); g.lineTo(-11, 10); g.closePath(); g.stroke(); g.fill(); g.restore();
    const km = Math.round(S.J.P.angleTo(P) * 6371 / 100) * 100; texte(`${nom} ${km.toLocaleString('fr-FR')} km`, x, y + (Math.cos(an) < 0 ? 30 : -22));
  };
  for (const e of S.ev) {
    if (e.etat === 'fini') { const p = ecran(e.P, R); if (p.vis) { g.strokeStyle = `rgba(120,255,170,${1 - e.fin})`; g.lineWidth = 5; g.beginPath(); g.arc(p.x, p.y, 24 + e.fin * 70, 0, 7); g.stroke(); } continue; }
    if (e.etat === 'releve') continue;
    const coul = e.sev > 75 ? '#ff4a26' : e.sev > 50 ? '#ffd34d' : '#ffffff', p = ecran(e.P, R + 1);
    if (!bord(p)) { fleche(e.P, coul, e.nom.split(',')[0]); continue; }
    g.lineWidth = 7; g.strokeStyle = '#03070b90'; g.beginPath(); g.arc(p.x, p.y, 34, 0, 7); g.stroke();
    g.strokeStyle = coul; g.lineWidth = 4; g.beginPath(); g.arc(p.x, p.y, 34, -1.57, -1.57 + 6.283 * e.sev / 100); g.stroke();
    if (e.scan > 0) { g.strokeStyle = '#7fe3ff'; g.lineWidth = 6; g.beginPath(); g.arc(p.x, p.y, 25, -1.57, -1.57 + 6.283 * e.scan / 100); g.stroke(); texte(Math.floor(e.scan) + ' %', p.x, p.y + 5); }
    texte(e.nom, p.x, p.y - 44);
  }
  let pr = null, dm = 9; for (const s of stations) { const d = S.J.P.angleTo(s.P); if (d < dm) { dm = d; pr = s; } const p = ecran(s.P, R + 3); if (bord(p)) { texte('Station ' + s.nom, p.x, p.y - 18); s.vu = true; } else s.vu = false; }
  if (S.mem.length && pr && !pr.vu) fleche(pr.P, '#4fd0ff', 'Station ' + pr.nom);
  if (S.lien) { const p = ecran(S.lien.P, R + 2); g.strokeStyle = '#4fd0ff'; g.lineWidth = 4; g.setLineDash([10, 8]); g.lineDashOffset = -S.tps * 70; g.beginPath(); g.moveTo(c.x, c.y); g.lineTo(p.x, p.y); g.stroke(); g.setLineDash([]); }
  for (const d of S.debris) { const a = d.P.angleTo(S.J.P); if (a > .42) continue; const p = ecran(d.P, R + ALT); if (!p.vis) continue; g.strokeStyle = '#ff4a26'; g.lineWidth = 3; const q = 16; g.strokeRect(p.x - q, p.y - q, q * 2, q * 2); if (a < .3) texte('Débris', p.x, p.y - q - 7); }
}

let mini = null, tMini = 0;
function hud() {
  const b = S.bat / stat.batMax(); $('hPla').textContent = Math.round(S.pla) + ' %'; $('jPla').style.width = S.pla + '%'; $('jPla').style.background = S.pla < 40 ? 'var(--hot)' : '';
  $('hObj').textContent = S.sansFin ? `Alertes : ${S.faits}` : `Alertes ${S.faits + S.perdus} / ${S.tous.length}`; $('hCre').textContent = '+' + S.gagne;
  $('hBat').textContent = S.jour ? 'Au soleil' : 'Dans l’ombre'; $('hPct').textContent = Math.round(b * 100) + ' %'; $('jBat').style.width = b * 100 + '%'; $('jBat').style.background = b < .2 ? 'var(--hot)' : '';
  [...$('mem').children].forEach((i, n) => i.className = n < S.mem.length ? 'p' : '');
  $('bScan').classList.toggle('on', !!S.touche.scan); $('bBoost').classList.toggle('on', !!S.touche.boost);
  if (S.tps - tMini < .1 && S.tps >= tMini) return; tMini = S.tps;
  const c = $('carte'), g = c.getContext('2d'), W = c.width, H = c.height, xy = P => { const [a, o] = enLL(P); return [(o + 180) / 360 * W, (90 - a) / 180 * H]; };
  if (!mini) { mini = document.createElement('canvas'); mini.width = 72; mini.height = 36; }
  g.filter = 'none'; g.drawImage(texJour, 0, 0, W, H); g.fillStyle = '#4a86b030'; g.fillRect(0, 0, W, H);
  const mg = mini.getContext('2d'), im = mg.createImageData(72, 36); for (let y = 0; y < 36; y++) for (let x = 0; x < 72; x++) im.data[(y * 72 + x) * 4 + 3] = 150 * clamp(.5 - 3 * pos(90 - (y + .5) * 5, (x + .5) * 5 - 180).dot(soleil), 0, 1); mg.putImageData(im, 0, 0); g.drawImage(mini, 0, 0, W, H);
  const pt = (P, r, f) => { const [x, y] = xy(P); g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = f; g.fill(); g.lineWidth = 2; g.strokeStyle = '#03070b'; g.stroke(); };
  stations.forEach(s => pt(s.P, 6, '#4fd0ff')); S.ev.forEach(e => e.etat === 'actif' && pt(e.P, 11, e.sev > 75 ? '#ff4a26' : e.sev > 50 ? '#ffd34d' : '#fff'));
  const [x, y] = xy(S.J.P), q = { P: S.J.P.clone(), F: S.J.F.clone() }; avance(q, .05); const [x2, y2] = xy(q.P); let dx = x2 - x; if (Math.abs(dx) > W / 2) dx = -dx;
  g.save(); g.translate(x, y); g.rotate(Math.atan2(y2 - y, dx)); g.fillStyle = '#ff5a36'; g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); g.moveTo(17, 0); g.lineTo(-11, 11); g.lineTo(-11, -11); g.closePath(); g.stroke(); g.fill(); g.restore();
}

/* ---------- vues satellite des fenêtres ---------- */
let IMG = null; const PIX = {};
const TEINTE = { feux: '#e2401b', glace: '#1583b5', foret: '#2c8a4a', methane: '#7a4fc0', corail: '#d9486f', direct: '#b97a00' };
const CADRE = { feux: [53, -98, 1.15], glace: [89, -40, .62], foret: [-8, -60, 1.05], methane: [33, 57, 1.15], corail: [-13, 150, .8], direct: [36, -100, .95], nuit: [44, 14, 1.2] };
function pixels(k) { // lecture des images de la Terre, une seule fois
  if (PIX[k]) return PIX[k]; const i = IMG[k], w = Math.min(i.width, tactile ? 2048 : 4096), h = w / 2, c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(i, 0, 0, w, h); return PIX[k] = { d: g.getImageData(0, 0, w, h).data, w, h };
}
// Terre vue de l'espace, centrée sur la région de la mission
function vue(cv, id, sites, coul) {
  const w = cv.clientWidth, h = cv.clientHeight; if (!w || !IMG) return;
  const e = Math.min(1.6, devicePixelRatio || 1), W = cv.width = Math.round(w * e), H = cv.height = Math.round(h * e), g = cv.getContext('2d');
  const [la, lo, k] = CADRE[id], nuit = id === 'nuit', X = pixels(nuit ? 'nuit' : 'jour'), N = pixels('masque'), r = Math.max(W * .55, H * 1.05) * k, cx = W * .54, tt = sites && cv.parentElement.querySelector('h2'), cy = tt ? Math.max(H * .3, (tt.getBoundingClientRect().top - cv.getBoundingClientRect().top) * e * .56) : H * .5;
  const sa = Math.sin(la * DEG), ca = Math.cos(la * DEG), im = g.createImageData(W, H), o = im.data; let al = 7;
  for (let y = 0, p = 0; y < H; y++) for (let x = 0; x < W; x++, p += 4) {
    const a = (x - cx) / r, b = (cy - y) / r, q = a * a + b * b; o[p + 3] = 255;
    if (q >= 1) { const d = Math.exp(-(Math.sqrt(q) - 1) * 26); al = al * 16807 % 2147483647; const s = al % 1400 === 0 ? 170 : 0; o[p] = 5 + 60 * d + s; o[p + 1] = 13 + 130 * d + s; o[p + 2] = 22 + 220 * d + s; continue; }
    const z = Math.sqrt(1 - q), lat = Math.asin(b * ca + z * sa), lon = lo * DEG + Math.atan2(a, z * ca - b * sa);
    const u = ((lon / 6.283185 + .5) % 1 + 1) % 1, v = .5 - lat / Math.PI;
    const fx = u * X.w, fy = Math.min(X.h - 1.01, Math.max(0, v * X.h)), x0 = fx | 0, y0 = fy | 0, tx = fx - x0, ty = fy - y0, x1 = (x0 + 1) % X.w, y1 = Math.min(X.h - 1, y0 + 1);
    const A = (y0 * X.w + x0 % X.w) * 4, B = (y0 * X.w + x1) * 4, C = (y1 * X.w + x0 % X.w) * 4, D = (y1 * X.w + x1) * 4;
    const n = nuit ? 0 : N.d[((v * N.h | 0) * N.w + (u * N.w | 0)) * 4 + 2] / 255 * .5, lum = nuit ? 1.9 : clamp(.42 + .95 * (z * .72 + b * .35 - a * .3), .2, 1.22), bord = Math.pow(1 - z, 3);
    for (let c = 0; c < 3; c++) { const t = X.d[A + c] * (1 - tx) * (1 - ty) + X.d[B + c] * tx * (1 - ty) + X.d[C + c] * (1 - tx) * ty + X.d[D + c] * tx * ty; o[p + c] = (t + (255 - t) * n) * lum * (1 - bord) + [70, 150, 240][c] * bord; }
  }
  g.putImageData(im, 0, 0); if (!sites) return;
  g.setTransform(e, 0, 0, e, 0, 0); g.font = '600 14px Saira,sans-serif'; g.lineJoin = 'round'; const pris = [], t = cv.parentElement.querySelector('h2'), bas = t ? t.getBoundingClientRect().top - cv.getBoundingClientRect().top - 8 : h, tl = t ? t.getBoundingClientRect().width : 0;
  const pts = sites.map(s => { const f = s[1] * DEG, l = (s[2] - lo) * DEG, a = Math.cos(f) * Math.sin(l), b = ca * Math.sin(f) - sa * Math.cos(f) * Math.cos(l), z = sa * Math.sin(f) + ca * Math.cos(f) * Math.cos(l); return { n: s[0].split(',')[0], x: (cx + a * r) / e, y: (cy - b * r) / e, z }; }).filter(p => p.z > .15 && p.x > 12 && p.x < w - 12 && p.y > 12 && p.y < h - 12 && !(p.y > bas - 6 && p.x < tl + 44));
  pts.forEach(p => pris.push([p.x - 11, p.y - 11, p.x + 11, p.y + 11]));
  for (const p of pts) { g.beginPath(); g.arc(p.x, p.y, 9, 0, 7); g.lineWidth = 5; g.strokeStyle = '#050d1690'; g.stroke(); g.lineWidth = 2.5; g.strokeStyle = '#fff'; g.stroke(); g.beginPath(); g.arc(p.x, p.y, 4, 0, 7); g.fillStyle = coul; g.fill(); }
  for (const p of pts) {
    const l = g.measureText(p.n).width, c = [[p.x + 15, p.y + 5], [p.x - 15 - l, p.y + 5], [p.x - l / 2, p.y - 17]].find(([x, y]) => x > 6 && x + l < w - 6 && y > 16 && y < bas && !pris.some(q => x < q[2] && x + l > q[0] && y - 13 < q[3] && y + 4 > q[1]));
    if (!c) continue; pris.push([c[0] - 4, c[1] - 15, c[0] + l + 4, c[1] + 6]); g.lineWidth = 4; g.strokeStyle = '#050d16cc'; g.strokeText(p.n, ...c); g.fillStyle = '#fff'; g.fillText(p.n, ...c);
  }
}
// portrait du satellite du joueur, avec ses panneaux actuels
function portrait(cv) {
  const w = cv.clientWidth, h = cv.clientHeight; if (!w || !rend) return; const sc = new T.Scene(), m = sat.clone(), e = rend.getPixelRatio(), gl = $('gl');
  m.position.set(0, 0, 0); m.quaternion.identity(); m.rotation.set(.95, -.42, .1); m.children.filter(c => c.isSprite).forEach(c => m.remove(c)); sc.add(m); sc.background = new T.Color('#0a2032');
  m.children.filter(c => c.type === 'Group').forEach(a => a.children.slice(1).forEach((p, i) => p.visible = i < 2 + Math.ceil(niv('panneaux') / 2)));
  const l = new T.DirectionalLight('#fff4e2', 4); l.position.set(-4, 6, 7); const f = new T.DirectionalLight('#5fa8ff', 1.6); f.position.set(6, -3, -2); sc.add(l, f, new T.AmbientLight('#9fc0e0', .9));
  const c = new T.PerspectiveCamera(26, w / h, .1, 100); c.position.set(0, .4, Math.max(13.5, (6.5 + Math.ceil(niv('panneaux') / 2) * 1.6) / (Math.tan(13 * DEG) * w / h))); c.lookAt(0, w < 600 ? -1.7 : -.55, 0);
  rend.setViewport(0, 0, w, h); rend.setScissor(0, 0, w, h); rend.setScissorTest(true); rend.render(sc, c);
  cv.width = w * e; cv.height = h * e; cv.getContext('2d').drawImage(gl, 0, gl.height - h * e, w * e, h * e, 0, 0, w * e, h * e);
  rend.setScissorTest(false); rend.setViewport(0, 0, innerWidth, innerHeight);
}
function peindre() { // toutes les images de la fenêtre ouverte
  if ($('feuille').hidden) return;
  $('dans').querySelectorAll('canvas[data-v]').forEach(c => { const id = c.dataset.v, m = MISSIONS.find(x => x.id === id); if (id === 'sat') portrait(c); else vue(c, id, m && !c.closest('.tuile') ? m.sites : null, TEINTE[id]); });
  if (S.briefG) courbe(S.briefG);
}

/* ---------- écrans ---------- */
function feuille(html, id, petit) { const d = $('dans'); d.innerHTML = html; d.className = petit ? 'petit' : ''; d.style.setProperty('--a', TEINTE[id] || 'var(--sea)'); $('feuille').hidden = false; $('feuille').scrollTop = 0; $('accueil').hidden = true; S.touche = {}; S.steer = 0; d.focus({ preventScroll: true }); if (ronron) ronron.gain.value = 0; peindre(); }
const entete = (v, titre, sous = '', droite = '', cl = '') => `<div class="vue ${cl}"><canvas data-v="${v}" aria-hidden="true"></canvas><div><span><h2>${titre}</h2>${sous ? `<p>${sous}</p>` : ''}</span>${droite}</div></div>`;
const clic = (id, f) => { const e = $(id); if (e) e.onclick = () => { initSon(); bip([600]); f(); }; };
const etoiles = (n, gros) => `<span class="et${gros ? ' gros' : ''}" role="img" aria-label="${n} étoile${n > 1 ? 's' : ''} sur 3">${gros ? '<i>★</i>'.repeat(n) : '★'.repeat(n)}<em>${'★'.repeat(3 - n)}</em></span>`;
const ouverte = i => i === 0 || sauv.etoiles[MISSIONS[i - 1].id] > 0;
const fr = n => n.toLocaleString('fr-FR');

function accueil() { S.mode = 'menu'; S.ev.forEach(oter); S.ev = []; S.debris.forEach(d => scene.remove(d.m)); S.debris = []; S.boost = S.scanne = false; S.tourne = 0; $('hud').hidden = $('feuille').hidden = true; $('accueil').hidden = false; $('bJouer').textContent = Object.keys(sauv.etoiles).length ? 'Continuer' : 'Jouer'; }
function missions() {
  const lib = sauv.etoiles.glace > 0; S.briefG = null;
  feuille(`<div class="corps"><h2>Missions</h2><div class="tuiles">${MISSIONS.map((m, i) => { const o = ouverte(i); return `<button class="tuile" id="m${i}" ${o ? '' : 'disabled'}><canvas data-v="${m.id}" aria-hidden="true"></canvas>${o ? etoiles(sauv.etoiles[m.id] || 0) : ''}<span><span><h3>${m.titre}</h3><small>${o ? m.lieu : 'Termine la mission précédente'}</small></span></span></button>`; }).join('')}
  <button class="tuile large" id="mx" ${lib ? '' : 'disabled'}><canvas data-v="nuit" aria-hidden="true"></canvas><span><span><h3>Veille sans fin</h3><small>${lib ? 'Tous les dangers, de plus en plus vite' : 'Termine la mission sur la banquise'}</small></span>${lib ? `<b>Record : ${sauv.record}</b>` : ''}</span></button></div></div>
  <div class="pied"><button class="alt" id="r">Retour</button>${sauv.tuto ? '<button class="alt" id="tu">Refaire le tutoriel</button>' : ''}</div>`);
  MISSIONS.forEach((m, i) => clic('m' + i, () => brief(i))); clic('mx', () => commencer('sansfin')); clic('r', accueil); clic('tu', () => { sauv.tuto = false; brief(0); });
}
function graphe(g, source) {
  const pied = `<p class="pt">Source : ${source}</p>`;
  if (g.genre === 'barres') { const mx = Math.max(...g.v.map(x => x[1])); return `<figure><figcaption>${g.titre}</figcaption><div class="br">${g.v.map(([n, v]) => `<div class="${v === mx ? 'fort' : ''}"><span>${n}</span><b>${fr(v)}</b><u style="--w:${v / mx * 100}%"></u></div>`).join('')}</div>${pied}</figure>`; }
  return `<figure><figcaption>${g.titre}</figcaption><svg id="svg" role="img" aria-label="${g.titre}"></svg>${pied}</figure>`;
}
function courbe(g) {
  const s = $('svg'); if (!s || g.genre === 'barres') return; const w = s.clientWidth, h = 230, mx = Math.max(...g.v) * 1.12, n = g.v.length, X = i => 2 + i / (n - 1) * (w - 62), Y = v => h - 28 - v / mx * (h - 48);
  const l = g.v.map((v, i) => `${X(i).toFixed(1)},${Y(v).toFixed(1)}`).join(' ');
  s.innerHTML = `<defs><linearGradient id="dg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--a)" stop-opacity=".34"/><stop offset="1" stop-color="var(--a)" stop-opacity=".04"/></linearGradient></defs><polygon points="2,${h - 28} ${l} ${X(n - 1)},${h - 28}" fill="url(#dg)"/><line x1="2" x2="${X(n - 1)}" y1="${h - 28}" y2="${h - 28}" stroke="#c9d8e0"/><polyline class="trait" pathLength="1" points="${l}" fill="none" stroke="var(--a)" stroke-width="3" stroke-linejoin="round"/>` +
    g.reperes.map(a => { const i = a - g.debut, v = g.v[i], bas = i < n - 1 && v < g.v[i - 1] && v < g.v[i + 1]; const der = i === n - 1; return `<circle cx="${X(i)}" cy="${Y(v)}" r="6" fill="var(--a)" stroke="#f3f8fa" stroke-width="2.500"/><text x="${X(i) + (der ? 12 : 0)}" y="${Y(v) + (der ? 6 : bas ? 26 : -14)}" text-anchor="${der ? 'start' : 'middle'}" font-size="17" fill="#0c2433">${fr(g.u ? Math.round(v * 10) / 10 : v)}</text>${i < n - 4 ? `<text x="${X(i)}" y="${h - 7}" text-anchor="middle" fill="#4a6474">${a}</text>` : ''}`; }).join('') +
    `${X(g.reperes[0] - g.debut) > 62 ? `<text x="2" y="${h - 7}" fill="#4a6474">${g.debut}</text>` : ''}<text x="${X(n - 1)}" y="${h - 7}" text-anchor="middle" fill="#4a6474">${g.debut + n - 1}</text>`;
}
function brief(i) {
  const m = MISSIONS[i]; S.briefG = m.graphe;
  feuille(`${entete(m.id, m.titre, m.lieu, sauv.etoiles[m.id] ? etoiles(sauv.etoiles[m.id]) : '')}
  <div class="corps duo"><div class="texte"><p>${m.brief}</p>${tactile ? '' : '<dl class="touches"><dt><kbd>←</kbd><kbd>→</kbd></dt><dd>Tourner</dd><dt><kbd>Espace</kbd></dt><dd>Observer</dd><dt><kbd>Maj</kbd></dt><dd>Accélérer</dd><dt><kbd>P</kbd></dt><dd>Pause</dd></dl>'}</div>${graphe(m.graphe, m.source)}</div>
  <div class="pied"><button id="go">Décoller</button><button class="alt" id="at">Atelier</button><button class="alt" id="r">Missions</button></div>`, m.id);
  clic('go', () => commencer(i)); clic('at', () => atelier(() => brief(i))); clic('r', missions);
}
const EFFET = { // valeur réelle de chaque amélioration selon son niveau
  panneaux: n => `Batterie de ${100 + 18 * n}`, capteur: n => `${(100 / (42 * (1 + .2 * n))).toLocaleString('fr-FR', { maximumFractionDigits: 1 })} s par relevé`, fauchee: n => `${fr(Math.round((.1 + .011 * n) * 2 * 637.1) * 10)} km de large`,
  memoire: n => `${2 + n} relevés à bord`, moteur: n => n ? `Vitesse +${(5.5 * n).toLocaleString('fr-FR')} %` : 'Vitesse de base', antenne: n => `Portée de ${fr(Math.round((.13 + .016 * n) * 637.1) * 10)} km`, blindage: n => n ? `${n} choc${n > 1 ? 's' : ''} absorbé${n > 1 ? 's' : ''}` : 'Aucun choc absorbé',
};
function atelier(retour, neuf) {
  S.briefG = null;
  feuille(`${entete('sat', 'Atelier', 'Tes améliorations restent d’une mission à l’autre', `<div class="credits"><b>${fr(sauv.credits)}</b>crédits</div>`)}
  <div class="corps"><div class="pieces">${AMELIOS.map(a => { const n = niv(a.id), max = n >= NIV_MAX; return `<div><div><h3>${a.nom}</h3><small>${a.d}</small></div><div class="effet">${EFFET[a.id](n)}${max ? '' : `<small>Ensuite : ${EFFET[a.id](n + 1).toLowerCase()}</small>`}<span class="niv" role="img" aria-label="Niveau ${n} sur ${NIV_MAX}">${Array.from({ length: NIV_MAX }, (_, i) => `<i class="${i < n ? 'p' : ''}${neuf === a.id && i === n - 1 ? ' neuf' : ''}"></i>`).join('')}</span></div>${max ? '<div class="max">Niveau max</div>' : `<button id="a-${a.id}" ${sauv.credits < prix(n) ? 'disabled' : ''} aria-label="Améliorer ${a.nom} pour ${prix(n)} crédits">${fr(prix(n))}</button>`}</div>`; }).join('')}</div></div>
  <div class="pied"><button class="alt" id="r">Retour</button></div>`);
  AMELIOS.forEach(a => clic('a-' + a.id, () => { const n = niv(a.id), p = prix(n); if (sauv.credits < p || n >= NIV_MAX) return; sauv.credits -= p; sauv.niv[a.id] = n + 1; garder(); const y = $('feuille').scrollTop; atelier(retour, a.id); $('feuille').scrollTop = y; const b = $('a-' + a.id); if (b && !b.disabled) b.focus({ preventScroll: true }); bip([523, 784]); }));
  clic('r', retour);
}
const chiffres = L => `<div class="fin">${L.map(([v, t]) => `<span><b>${v}</b>${t}</span>`).join('')}</div>`;
function bilan() {
  if (S.mode !== 'jeu' || !S.fini) return; const gagne = S.pla > 0, m = S.def; S.mode = 'pause'; S.briefG = null; sauv.credits += S.gagne; $('hud').hidden = true;
  if (S.sansFin) {
    const rec = S.faits > sauv.record; if (rec) sauv.record = S.faits; garder();
    feuille(`${entete('nuit', rec ? 'Nouveau record' : 'Fin de la veille', 'Veille sans fin')}<div class="corps">${chiffres([[S.faits, 'alertes transmises'], [`${Math.floor(S.tps / 60)} min ${Math.floor(S.tps % 60)}`, 'en orbite'], ['+' + S.gagne, 'crédits']])}</div><div class="pied"><button id="re">Rejouer</button><button class="alt" id="at">Atelier</button><button class="alt" id="mi">Missions</button></div>`);
    clic('re', () => commencer('sansfin')); clic('at', () => atelier(missions)); clic('mi', missions); return;
  }
  const i = S.m, n = !gagne ? 0 : S.perdus === 0 ? 3 : S.perdus === 1 ? 2 : 1, der = i === MISSIONS.length - 1; if (n) sauv.etoiles[m.id] = Math.max(sauv.etoiles[m.id] || 0, n); if (i === 0 && gagne) sauv.tuto = true; garder(); bip(gagne ? [523, 659, 784, 1046] : [330, 262, 196], 'triangle', .1, .13);
  feuille(`${entete(m.id, !gagne ? 'La planète a trop souffert' : der ? 'La Terre peut compter sur toi' : 'Mission réussie', m.titre, etoiles(n, 1), gagne ? '' : 'perdu')}
  <div class="corps">${chiffres([[S.faits, S.faits > 1 ? 'alertes transmises' : 'alerte transmise'], [S.perdus, S.perdus > 1 ? 'arrivées trop tard' : 'arrivée trop tard'], ['+' + S.gagne, 'crédits']])}
  ${gagne ? `<div class="reel"><h3>Dans la réalité</h3><p>${m.reel}</p><p class="pt">Source : ${m.source}</p></div>` : '<p class="reel">Tes crédits sont gardés. Améliore ton satellite, puis réessaie en visant d’abord les cercles rouges.</p>'}
  ${der && gagne ? '<p class="pt">Images de la Terre : NASA, Blue Marble et Black Marble, fournies par le projet three-globe (licence MIT). Nuages décoratifs. Données PRODES sous licence CC BY-SA 4.0.</p>' : ''}</div>
  <div class="pied">${gagne ? `<button id="su">${der ? 'Veille sans fin' : 'Mission suivante'}</button><button class="alt" id="at">Atelier</button>` : '<button id="at">Atelier</button>'}<button class="alt" id="re">Rejouer</button><button class="alt" id="mi">Missions</button></div>`, m.id);
  clic('su', () => der ? commencer('sansfin') : brief(i + 1)); clic('at', () => atelier(gagne && !der ? () => brief(i + 1) : missions)); clic('re', () => commencer(i)); clic('mi', missions);
}
function pause() {
  if (S.mode !== 'jeu' || S.fini) return; S.mode = 'pause'; S.briefG = null;
  const rond = (c, p) => `<svg viewBox="0 0 34 34" aria-hidden="true"><circle cx="17" cy="17" r="13" fill="#0c2433" stroke="#0c2433" stroke-width="7"/><circle cx="17" cy="17" r="13" fill="none" stroke="${c}" stroke-width="4" pathLength="100" stroke-dasharray="${p} 100" transform="rotate(-90 17 17)"/></svg>`;
  feuille(`<div class="corps"><h2>Pause</h2>${chiffres([[Math.round(S.pla) + ' %', 'planète'], [S.faits, S.faits > 1 ? 'alertes' : 'alerte'], ['+' + S.gagne, 'crédits']])}
  <dl class="leg reel" style="grid-template-columns:34px 1fr"><dt>${rond('#fff', 35)}</dt><dd>Le danger commence</dd><dt>${rond('#ffd34d', 65)}</dt><dd>Il grandit</dd><dt>${rond('#ff4a26', 88)}</dt><dd>Urgent : vas-y en premier</dd><dt><svg viewBox="0 0 34 34" aria-hidden="true"><circle cx="17" cy="17" r="9" fill="#4fd0ff" stroke="#0c2433" stroke-width="4"/></svg></dt><dd>Station : passe au-dessus pour transmettre</dd></dl></div>
  <div class="pied"><button id="go">Reprendre</button><button class="alt" id="re">Recommencer</button><button class="alt" id="mi">Quitter la mission</button></div>`, null, true);
  clic('go', reprise); clic('re', () => commencer(S.m)); clic('mi', () => { accueil(); missions(); });
}
const reprise = () => { $('feuille').hidden = true; S.mode = 'jeu'; };

/* ---------- commandes ---------- */
const CL = { ArrowLeft: 'g', KeyA: 'g', ArrowRight: 'd', KeyD: 'd', Space: 'scan', ShiftLeft: 'boost', ShiftRight: 'boost', ArrowUp: 'boost' };
addEventListener('keydown', e => {
  if (e.code === 'KeyP' || e.code === 'Escape') { if (S.mode === 'jeu') pause(); else if ($('go') && $('dans').querySelector('h2')?.textContent === 'Pause') reprise(); return; }
  if (S.mode !== 'jeu') return; const c = CL[e.code]; if (c) { e.preventDefault(); S.touche[c] = true; initSon(); tactile = false; }
});
addEventListener('keyup', e => { const c = CL[e.code]; if (c) S.touche[c] = false; });
addEventListener('blur', () => { S.touche = {}; S.steer = 0; }); document.addEventListener('visibilitychange', () => document.hidden && pause());
{
  const z = $('gl'); let id = null, x0 = 0;
  z.addEventListener('pointerdown', e => { if (e.pointerType === 'touch') tactile = true; if (S.mode !== 'jeu' || id !== null) return; id = e.pointerId; x0 = e.clientX; try { z.setPointerCapture(id); } catch (_) {} initSon(); });
  z.addEventListener('pointermove', e => { if (e.pointerId === id) { S.steer = clamp((e.clientX - x0) / 70, -1, 1); if (Math.abs(e.clientX - x0) > 90) x0 = e.clientX - 90 * Math.sign(e.clientX - x0); } });
  for (const n of ['pointerup', 'pointercancel']) z.addEventListener(n, e => { if (e.pointerId === id) { id = null; S.steer = 0; } });
  for (const [b, c] of [['bScan', 'scan'], ['bBoost', 'boost']]) {
    const e = $(b); e.addEventListener('pointerdown', v => { v.preventDefault(); S.touche[c] = true; initSon(); try { e.setPointerCapture(v.pointerId); } catch (_) {} });
    for (const n of ['pointerup', 'pointercancel']) e.addEventListener(n, () => S.touche[c] = false); e.addEventListener('contextmenu', v => v.preventDefault());
  }
}
const majSon = () => { $('onde').style.display = sauv.son ? '' : 'none'; $('bSon').setAttribute('aria-label', sauv.son ? 'Couper le son' : 'Activer le son'); };
$('bSon').onclick = e => { sauv.son = !sauv.son; garder(); majSon(); e.currentTarget.blur(); }; $('bPause').onclick = pause; majSon();
clic('bJouer', () => { const i = MISSIONS.findIndex(m => !sauv.etoiles[m.id]); i < 0 ? missions() : brief(i); }); clic('bMissions', missions); clic('bAtelier', () => atelier(accueil));
let rz; addEventListener('resize', () => { if (!rend) return; taille(); clearTimeout(rz); rz = setTimeout(peindre, 120); });

/* ---------- chargement ---------- */
const FICH = { jour: ['terre-jour.jpg', 1461877], nuit: ['terre-nuit.jpg', 146928], masque: ['terre-masque.jpg', 465248] };
async function image(url, prog) {
  const r = await fetch(url); if (!r.ok) throw Error(url); const l = r.body.getReader(), m = [];
  for (;;) { const { done, value } = await l.read(); if (done) break; m.push(value); prog(value.length); }
  const i = new Image(); i.src = URL.createObjectURL(new Blob(m, { type: 'image/jpeg' })); await i.decode(); return i;
}
async function charge() {
  let lu = 0; const tot = Object.values(FICH).reduce((a, f) => a + f[1], 0), im = {};
  await Promise.all(Object.entries(FICH).map(async ([k, f]) => im[k] = await image(f[0], n => { lu += n; $('charge').firstElementChild.style.width = Math.min(100, lu / tot * 100) + '%'; })));
  const c = document.createElement('canvas'); c.width = 500; c.height = 250; c.getContext('2d').drawImage(im.jour, 0, 0, 500, 250); texJour = c;
  IMG = im; monde(im); $('charge').hidden = $('msg').hidden = true; $('menu').hidden = false; accueil();
  let t0 = performance.now(), lent = 0, nb = 0;
  const boucle = t => {
    const brut = (t - t0) / 1000, dt = Math.min(.05, Math.max(0, brut)); t0 = t;
    if (!window.__arret) { if (S.mode !== 'pause') pas(dt); dessin(dt); if (brut < .5) { lent += brut; if (++nb === 60) { if (lent / nb > .03 && qual > .8) { qual = Math.max(.75, Math.min(qual, devicePixelRatio || 1) * .75); taille(); } lent = nb = 0; } } }
    requestAnimationFrame(boucle);
  };
  requestAnimationFrame(boucle);
}
window.vigie = { S, bilan, pause, pas, dessin, commencer, brief, missions, atelier, sauv, stations, stat };
charge().catch(e => { console.error(e); $('charge').hidden = true; $('msg').textContent = T ? 'La Terre 3D n’a pas pu démarrer. Vérifie ta connexion et que ton navigateur accepte la 3D (WebGL), puis recharge la page.' : 'La bibliothèque 3D n’a pas pu se charger. Vérifie ta connexion, puis recharge la page.'; });
}
