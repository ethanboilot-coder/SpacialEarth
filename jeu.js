'use strict';
{
const $ = i => document.getElementById(i), T = window.THREE;
const R = 100, ALT = 11, DEG = Math.PI / 180;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), alea = (a, b) => a + Math.random() * (b - a);
const calme = matchMedia('(prefers-reduced-motion:reduce)').matches;

/* ---------- sauvegarde ---------- */
const CLE = 'vigie-v1';
let sauv = { credits: 0, etoiles: {}, niv: {}, record: 0, vus: {}, defis: {}, xp: 0, jour: '', album: {}, oeuvres: [], labo: {}, flotte: [], tuto: false, son: true, pieces: [], equip: {}, offre: [], recus: 0, dons: 0, peint: 0, arrimages: 0 };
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
let mire, rend, scene, cam, terre, uni, sat, faisceau, anneau, soleil, texJour;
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
  TX.mer = toile(256, (g, n) => { const r = g.createRadialGradient(n / 2, n / 2, 10, n / 2, n / 2, 120); r.addColorStop(0, '#0d4f8c'); r.addColorStop(1, '#2f9bd0'); g.fillStyle = r; g.fillRect(0, 0, n, n); g.strokeStyle = '#eafaff'; for (let k = 1; k < 6; k++) { g.lineWidth = 2 + k * .7; g.beginPath(); for (let a = 0; a <= 6.4; a += .1) { const d = k * 19 + Math.sin(a * 7 + k * 2) * 4; g.lineTo(n / 2 + Math.cos(a) * d, n / 2 + Math.sin(a) * d); } g.stroke(); } flou(g, n); });
  TX.volcan = toile(256, (g, n) => { const c = n / 2; g.fillStyle = '#2b2422'; g.beginPath(); g.arc(c, c, 92, 0, 7); g.fill(); g.lineCap = 'round'; for (let i = 0; i < 11; i++) { let a = i * .571 + alea(-.2, .2), x = c, y = c; g.strokeStyle = i % 2 ? '#ff6a1f' : '#ffb03a'; g.lineWidth = alea(4, 9); g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 6; k++) { a += alea(-.35, .35); x += Math.cos(a) * 14; y += Math.sin(a) * 14; g.lineTo(x, y); } g.stroke(); } g.fillStyle = '#ffe08a'; g.beginPath(); g.arc(c, c, 17, 0, 7); g.fill(); flou(g, n); });
  TX.inondation = toile(256, (g, n) => { g.strokeStyle = '#7b8f7c'; g.lineCap = 'round'; for (let i = 0; i < 9; i++) { let x = -10, y = 20 + i * 27; g.lineWidth = alea(16, 34); g.strokeStyle = i % 2 ? '#6f8a8d' : '#8a8468'; g.beginPath(); g.moveTo(x, y); while (x < n) { x += 22; y += alea(-15, 15); g.lineTo(x, y); } g.stroke(); } g.fillStyle = '#4b8fb0aa'; g.fillRect(0, 0, n, n); flou(g, n); });
  TX.eau = toile(256, (g, n) => { g.fillStyle = '#d9c39a'; g.fillRect(0, 0, n, n); g.strokeStyle = '#7d5f3c'; g.lineWidth = 3; const p = []; for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) p.push([x * 36 + alea(-11, 11), y * 36 + alea(-11, 11)]); p.forEach(([x, y], i) => { if (i % 8 < 7) { g.beginPath(); g.moveTo(x, y); g.lineTo(...p[i + 1]); g.stroke(); } if (i < 56) { g.beginPath(); g.moveTo(x, y); g.lineTo(...p[i + 8]); g.stroke(); } }); g.fillStyle = '#f7f1e3'; g.beginPath(); g.ellipse(n / 2, n / 2, 52, 38, .5, 0, 7); g.fill(); g.fillStyle = '#0f6f86'; g.beginPath(); g.ellipse(n / 2, n / 2, 42, 29, .5, 0, 7); g.fill(); flou(g, n); });
  TX.tempete = toile(256, (g, n) => { g.translate(n / 2, n / 2); for (let b = 0; b < 5; b++) for (let i = 0; i < 90; i++) { const a = b * 1.257 + i * .055, d = 12 + i * 1.15; g.fillStyle = `rgba(255,255,255,${.3 * (1 - i / 95)})`; g.beginPath(); g.arc(Math.cos(a) * d, Math.sin(a) * d, 5 + i * .17, 0, 7); g.fill(); } g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.arc(0, 0, 9, 0, 7); g.fill(); });
  TX.ozone = toile(256, (g, n) => { const r = g.createRadialGradient(n / 2, n / 2, 8, n / 2, n / 2, 120); r.addColorStop(0, '#2b6fa8d0'); r.addColorStop(.55, '#5cc4b0b0'); r.addColorStop(1, '#e8ec9a80'); g.fillStyle = r; g.fillRect(0, 0, n, n); flou(g, n); });
  TX.panneau = toile(128, (g, n) => { g.fillStyle = '#142a5c'; g.fillRect(0, 0, n, n); g.fillStyle = '#23458c'; for (let x = 0; x < 4; x++) for (let y = 0; y < 4; y++) g.fillRect(x * 32 + 2, y * 32 + 2, 28, 28); g.strokeStyle = '#8fa9d6'; g.lineWidth = 1; for (let x = 0; x < n; x += 8) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, n); g.stroke(); } });
}

function monde(im) {
  rend = new T.WebGLRenderer({ canvas: $('gl'), antialias: true, powerPreference: 'high-performance' });
  scene = new T.Scene(); cam = new T.PerspectiveCamera(50, 1, 1, 2500);
  soleil = V(1, .25, .3).normalize(); textures();
  const tex = i => { const t = new T.Texture(i); t.wrapS = T.RepeatWrapping; t.anisotropy = Math.min(8, rend.capabilities.getMaxAnisotropy()); t.needsUpdate = true; return t; };
  uni = { jour: { value: tex(im.jour) }, nuit: { value: tex(im.nuit) }, masque: { value: tex(im.masque) }, nuages: { value: new T.DataTexture(new Uint8Array(4), 1, 1) }, sol: { value: soleil } };
  uni.nuages.value.needsUpdate = true;
  terre = new T.Mesh(new T.SphereGeometry(R, 160, 100), new T.ShaderMaterial({
    uniforms: uni,
    vertexShader: 'varying vec2 u;varying vec3 n,w;void main(){u=uv;n=normalize(position);w=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform sampler2D jour,nuit,masque,nuages;uniform vec3 sol;varying vec2 u;varying vec3 n,w;
    void main(){vec3 N=normalize(n),vu=normalize(cameraPosition-w);vec3 d=texture2D(jour,u).rgb;vec4 m=texture2D(masque,u);float eau=smoothstep(.4,.7,m.r);
    vec2 e=vec2(1./2048.,1./1024.);float hx=texture2D(masque,u+vec2(e.x,0.)).g-texture2D(masque,u-vec2(e.x,0.)).g,hy=texture2D(masque,u+vec2(0.,e.y)).g-texture2D(masque,u-vec2(0.,e.y)).g;
    vec3 est=normalize(vec3(N.z,0.,-N.x)+1e-5),nord=cross(N,est);vec3 B=normalize(N-(1.-eau)*3.2*(hx*est+hy*nord));
    float s=dot(N,sol),j=smoothstep(-.14,.18,s),l=max(dot(B,sol),0.);
    d=pow(d,vec3(.88))*1.12;float lu=dot(d,vec3(.3,.59,.11));d=mix(d,mix(d,mix(vec3(lu),d,.55)*vec3(.5,.72,.8)+vec3(.0,.02,.035),1.-smoothstep(.55,.85,lu)),eau);
    vec3 c=d*(vec3(.17,.21,.30)+(1.15*l+.12)*j*vec3(1.,.97,.92));
    float sp=pow(max(dot(reflect(-sol,N),vu),0.),50.);c+=eau*sp*j*vec3(.55,.5,.4);
    float nu=smoothstep(.04,.95,texture2D(nuages,u).r),om=smoothstep(.04,.95,texture2D(nuages,u+vec2(.0018,.001)).r);
    c*=1.-.35*om*j;c+=pow(texture2D(nuit,u).rgb,vec3(1.25))*vec3(1.35,1.1,.8)*(1.-j)*(1.-nu*.6);
    c=mix(c,vec3(.12,.15,.21)+vec3(.86,.85,.82)*(max(s,0.)*.95+.1)*j,nu*.82);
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
    g.position.copy(P).multiplyScalar(R); g.quaternion.setFromUnitVectors(V(0, 1, 0), P); scene.add(g); stations.push({ nom: s[0], P, rond, g });
  }
  taille();
}
const stations = [];

function creerSat() {
  sat = new T.Group(); const or = sat.or = new T.MeshStandardMaterial({ color: '#d6a243', metalness: .55, roughness: .42, flatShading: true }), gris = new T.MeshStandardMaterial({ color: '#e9eef1', roughness: .5 }), noir = new T.MeshStandardMaterial({ color: '#11181e', roughness: .25 });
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
  mire = new T.Mesh(new T.RingGeometry(.94, 1, 56), new T.MeshBasicMaterial({ color: '#ffd34d', transparent: true, opacity: .85, side: T.DoubleSide, depthWrite: false }));
  scene.add(faisceau, anneau, mire); creerGare(); habiller();
}

function taille() {
  const w = innerWidth, h = innerHeight; rend.setPixelRatio(Math.min(devicePixelRatio || 1, qual)); rend.setSize(w, h, false);
  cam.aspect = w / h; cam.fov = w < h ? 64 : 50; cam.updateProjectionMatrix();
  const o = $('ov'), k = Math.min(devicePixelRatio || 1, 2); o.width = w * k; o.height = h * k; o.k = k;
}
let qual = 2;

/* ---------- événements à la surface ---------- */
const COUL = { feu: ['#ff7a2a', '#4b4542'], methane: ['#b06cff', '#c795ff'], foret: ['#ffb27a', '#b7a48e'], corail: ['#ff8a70', ''], glace: ['', ''], eau: ['', ''], mer: ['', ''], inondation: ['', ''], volcan: ['#ff6a2a', '#a39a94'], tempete: ['', ''], ozone: ['#58d6c4', '#9fe6da'] };
function creerEv(site, typeDefaut) {
  const type = site[3] || typeDefaut, P = pos(site[1], site[2]), g = new T.Group(); if (type === 'epave') return creerEpave(site, P, g);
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
function creerEpave(site, P, g) { // vieux satellite ou étage de fusée, sur sa vraie inclinaison
  const M = matieres(), fusee = /Zenit|H-2A/.test(site[0]), k = new T.Group(), a = (geo, mat, x, y, z, rx = 0) => { const o = new T.Mesh(geo, mat); o.position.set(x, y, z); o.rotation.x = rx; k.add(o); };
  if (fusee) { a(G.c(.9, .9, 4.2, 22), M.blanc, 0, 0, 0); a(G.c(.92, .92, .5, 22), M.gris, 0, .8, 0); a(G.c(.3, .7, 1, 18), M.noir, 0, -2.5, 0); } else { a(G.b(1.5, 3, 1.4), M.cuivre, 0, 0, 0); a(G.b(5, .08, 1.5), M.pan, 3.2, .6, 0); a(G.b(.2, 1, 3.6), M.blanc, -1, -.4, 0); }
  g.add(k); scene.add(g); const la = P.y, az = Math.asin(clamp(Math.cos(site[7] * DEG) / Math.max(.01, Math.sqrt(1 - la * la)), -1, 1)), est = V(0, 1, 0).cross(P).normalize(), nord = P.clone().cross(est);
  return { nom: site[0], type: 'epave', P, F: est.multiplyScalar(Math.sin(az)).addScaledVector(nord, Math.cos(az)).normalize(), g, corps: k, part: [], sev: 22, scan: 0, etat: 'actif', vent: 0, t: 0 };
}
function animEv(e, dt) {
  if (e.type === 'epave') { e.t += dt; avance(e, dt * .04); e.g.position.copy(e.P).multiplyScalar(R + ALT); e.corps.rotation.x += dt * .5; e.corps.rotation.z += dt * .3; e.g.scale.setScalar(e.etat === 'fini' ? Math.max(.01, 1 - e.fin) : 1); return; }
  e.t += dt; const s = 4.2 + e.sev * .035, fin = e.etat === 'fini' ? Math.max(0, 1 - e.fin) : 1;
  e.sol.scale.setScalar(s * (e.type === 'tempete' ? 1.7 : e.type === 'mer' ? 1.2 + Math.sin(e.t * 2) * .08 : 1.15)); e.sol.material.opacity = fin;
  if (e.type === 'tempete') { e.sol.rotation.z += dt * (e.P.y < 0 ? -.7 : .7); e.sol.position.y = .8; }
  for (const p of e.part) {
    if (p.halo) { p.position.y = 1; p.scale.setScalar(s * (2.1 + (e.type === 'feu' ? Math.sin(e.t * 9) * .12 : 0))); p.material.opacity = (e.type === 'feu' ? .75 : e.type === 'foret' ? .14 : .35) * fin; continue; }
    const k = (p.ph + e.t * .13) % 1, d = k * s * 2.6;
    p.position.set(Math.cos(e.vent) * d, 1 + k * 5, Math.sin(e.vent) * d); p.scale.setScalar(s * (.7 + k * 2)); p.material.opacity = Math.sin(k * Math.PI) * (e.type === 'methane' ? .8 : .75) * fin; p.material.rotation = p.ph * 6 + k;
  }
}
function oter(e) { scene.remove(e.g); e.g.traverse(o => { if (o.material) o.material.dispose(); if (o.geometry && o.isMesh) o.geometry.dispose(); }); }

/* ---------- débris ---------- */
function creerDebris() { // vrais morceaux de Cosmos 2251 : le cap vient de leur inclinaison réelle
  const J = S.J, o = { P: J.P.clone(), F: J.F.clone() }, d = DEBRIS[Math.floor(Math.random() * DEBRIS.length)]; avance(o, .75); // apparaît loin devant
  const cote = o.P.clone().cross(o.F); o.F = cote; avance(o, alea(-.3, .3));
  const la = Math.asin(clamp(o.P.y, -1, 1)), az = Math.asin(clamp(Math.cos(d[2] * DEG) / Math.max(.01, Math.cos(la)), -1, 1)), est = V(0, 1, 0).cross(o.P).normalize(), nord = o.P.clone().cross(est);
  const caps = [1, -1].map(s => est.clone().multiplyScalar(Math.sin(az)).addScaledVector(nord, s * Math.cos(az)).normalize()), vers = cap(o.P, J.P);
  o.F = caps[0].dot(vers) > caps[1].dot(vers) ? caps[0] : caps[1]; o.v = alea(.04, .08); o.id = d[0]; o.alt = d[1];
  // rapproche le croisement de la route du joueur, sans toucher au cap
  const c = V().crossVectors(o.P, o.F), e = Math.asin(clamp(J.P.dot(c), -1, 1)); o.P.addScaledVector(c, e * .55).normalize(); o.F.addScaledVector(o.P, -o.F.dot(o.P)).normalize();
  o.m = new T.Mesh(new T.DodecahedronGeometry(alea(.6, 1), 0), new T.MeshStandardMaterial({ color: '#a7b0b6', metalness: .5, roughness: .6, flatShading: true }));
  o.m.scale.set(1.5, .5, 1); scene.add(o.m); o.vie = 16; S.debris.push(o);
}

/* ---------- état de partie ---------- */
const S = { mode: 'menu', J: { P: pos(20, -10), F: V(), v: 0 }, ev: [], debris: [], mem: [], touche: {}, steer: 0, tps: 0, mod: null };
S.J.F = cap(S.J.P, pos(60, 20));
const F_ = (id, v) => eq(id) ? v : 1; // facteur d'une pièce, si elle est montée
const stat = {
  batMax: () => 100 + 18 * niv('panneaux') + (eq('batterie') ? 60 : 0) - (eq('refroidi') ? 15 : 0),
  recharge: () => (7 + 1.5 * niv('panneaux')) * (S.mod === 'soleil' && !eq('radio') ? .55 : 1) * F_('panneaux', 1.8) * F_('batterie', .85) * F_('rtg', .7) * F_('suiveur', 1.35),
  ombre: () => eq('rtg') ? 4 : -.8, fuite: () => (eq('gyros') ? 1 : 0) + (eq('lidar') ? .5 : 0) + (eq('essaim') ? 1.5 : 0),
  scan: (c = S.capteur) => 42 * (1 + .2 * niv('capteur')) * F_('ia', .85) * ({ micro: F_('radar', 1.8), optique: F_('camera', 1.8), thermique: F_('refroidi', 1.8), gaz: F_('spectro', 1.8) }[c] || 1) * (c !== 'gaz' ? F_('spectro', .85) : 1),
  champ: () => (.1 + .011 * niv('fauchee')) * F_('angle', 1.35) * F_('filet', .9) * (S.capteur === 'gaz' ? F_('spectro', 1.35) : 1), net: () => eq('angle') ? .32 : eq('radar') && S.capteur === 'micro' ? .6 : .45,
  mem: () => Math.max(1, 2 + niv('memoire') + (eq('cristal') ? 3 : 0) - (S.mod === 'memoire' ? 1 : 0)), vit: () => .115 * (1 + .055 * niv('moteur')) * F_('bouclier', .92) * F_('antenne', .95) * (eq('voile') ? S.jour ? 1.25 : .85 : 1),
  tour: () => 1.5 * (1 + .06 * niv('moteur')) * F_('gyros', 1.6) * F_('suiveur', .9) * F_('roues', .85), ant: () => (.13 + .016 * niv('antenne')) * F_('antenne', 1.7), relais: () => (70 - 6 * niv('relais')) * F_('laser', .5),
  boost: () => eq('ionique') ? 1.8 : eq('hydrazine') ? 2.6 : 2, prixBoost: () => 13 * F_('ionique', .25) * F_('hydrazine', 1.5), choc: () => .022 * F_('panneaux', 1.6) * F_('lidar', .5),
};

/* ---------- date, Soleil et nuages réels ---------- */
const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
const dateFr = d => { const [a, m, j] = d.split('-').map(Number); return `${j === 1 ? '1er' : j} ${MOIS[m - 1]} ${a}`; };
// hauteur réelle du Soleil à cette date ; il est 10 h 30 au premier site, l'heure de passage de Sentinel-2
function placerSoleil(date, lon) {
  const [a, m, j] = date.split('-').map(Number), n = Math.round((Date.UTC(a, m - 1, j) - Date.UTC(a, 0, 1)) / 864e5) + 1;
  soleil.copy(pos(-23.44 * Math.cos(2 * Math.PI * (n + 10) / 365), lon + 22.5));
}
const heureUTC = () => { const h = ((12 - enLL(soleil)[1] / 15) % 24 + 24) % 24; return `${String(Math.floor(h)).padStart(2, '0')} h ${String(Math.floor(h % 1 * 60)).padStart(2, '0')}`; };
const NUAGES = {}; let couverture = null;
async function mettreNuages(id) {
  const n = NUAGES[id] = NUAGES[id] || (async () => {
    const i = await image('nuages/' + id + '.jpg', () => {}), c = document.createElement('canvas'); c.width = 768; c.height = 384;
    const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(i, 0, 0, 768, 384); const t = new T.Texture(i); t.wrapS = T.RepeatWrapping; t.anisotropy = 4; t.needsUpdate = true;
    const d = g.getImageData(0, 0, 768, 384).data; NUAGES[id].d = d; return { t, d };
  })();
  mettreNuages.id = id;
  try { const r = await n; if (mettreNuages.id === id) { uni.nuages.value = r.t; couverture = r.d; } return r; } catch (e) { delete NUAGES[id]; }
}
function nuageSur(P) { // part de ciel couvert au-dessus d'un lieu, de 0 à 1
  if (!couverture) return 0; const [a, o] = enLL(P), x = Math.floor((o + 180) / 360 * 768), y = Math.floor((90 - a) / 180 * 384); let s = 0;
  for (let j = -2; j < 3; j++) for (let i = -2; i < 3; i++) s += couverture[(clamp(y + j, 0, 383) * 768 + (x + i + 768) % 768) * 4]; return s / 25 / 255;
}

/* ---------- modes de jeu ---------- */
const DATES = { feux: '2023-06-22', glace: '2012-08-30', foret: '2024-07-10', eau: '2024-08-20', methane: '2025-08-12', mer: '2023-03-11', corail: '2024-02-20', direct: '2026-12-05', volcans: '2026-12-05', ozone: '2025-10-02', nettoyage: '2026-12-05' };
const MODIFS = {
  soleil: ['Tempête solaire', 'Les panneaux rechargent presque deux fois moins vite'], debris: ['Nuage de débris', 'Deux fois plus de débris à éviter'],
  memoire: ['Mémoire en panne', 'Un emplacement de relevé en moins'], stations: ['Maintenance au sol', 'Une station sur deux est arrêtée'],
};
const auj = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
function defiJour() { // le même pour tout le monde, chaque jour
  const j = auj(); let g = 0; for (const c of j) g = (g * 31 + c.charCodeAt(0)) >>> 0; const al = () => (g = (g * 1103515245 + 12345) >>> 0) / 4294967296;
  const n = s => { const [m, d] = s.split('-').map(Number); return m * 30.4 + d; }, ici = n(j.slice(5)), ec = s => { const e = Math.abs(n(s[6]) - ici); return Math.min(e, 365 - e); };
  const L = ARCHIVE.slice().sort((a, b) => ec(a) - ec(b)).slice(0, 26).map(s => [al(), s]).sort((a, b) => a[0] - b[0]).map(x => x[1]).slice(0, 9);
  const k = Object.keys(MODIFS); return { sites: L, mod: k[Math.floor(al() * k.length)] };
}
const DEFIS = { // deux défis communs, puis un défi propre à chaque mission
  feux: ['Finir en moins de 2 min 30', () => S.tps < 150], glace: ['Transmettre 2 relevés dans le même passage', () => S.serieMax >= 2], foret: ['Ne jamais vider la batterie', () => !S.vides],
  eau: ['Observer un lac sous les nuages ou de nuit', () => S.voile > 0], methane: ['Éviter tous les débris', () => !S.chocs], mer: ['Transmettre 3 relevés dans le même passage', () => S.serieMax >= 3],
  volcans: ['Utiliser le relais laser 2 fois au plus', () => S.relaisUse <= 2], ozone: ['Transmettre 3 relevés dans le même passage', () => S.serieMax >= 3], nettoyage: ['Éviter tous les débris', () => !S.chocs],
  corail: ['Finir sans le relais laser', () => !S.relaisUse], direct: ['Répondre à un appel de la Charte', () => S.urgOk > 0],
};
const defis = i => [[MISSIONS[i].type === 'epave' ? 'Ne laisser aucune épave se briser' : 'Ne perdre aucun lieu', () => !S.perdus], [MISSIONS[i].type === 'epave' ? 'Réussir au moins 4 captures bien centrées' : 'Prendre au moins 4 images nettes', () => S.nets >= 4], DEFIS[MISSIONS[i].id]];

function commencer(m) {
  S.ev.forEach(oter); S.debris.forEach(d => scene.remove(d.m));
  const sansFin = m === 'sansfin', jour = m === 'jour', dj = jour ? defiJour() : null; S.mod = jour ? dj.mod : null;
  Object.assign(S, { mode: 'jeu', m, sansFin, jourJ: jour, ev: [], debris: [], mem: [], bat: stat.batMax(), pla: 100, gagne: 0, faits: 0, perdus: 0, tps: 0, prochain: 0, idx: 0, vide: false, scanne: false, bl: niv('blindage') + (eq('bouclier') ? 2 : 0), filets: eq('filet') ? 3 : 0, escales: 0, saa: false, vuSaa: -99, jour: true, dDeb: 9, secousse: 0, fini: false, lien: null, plein: 0, dern: -99, serie: 0, tutoT: 0,
    nets: 0, suite: 0, serieMax: 0, urgOk: 0, vides: 0, chocs: 0, voile: 0, relaisUse: 0, tRelais: 0, tUrg: alea(32, 48), reprises: 0, tour: 0 });
  S.def = sansFin ? { titre: 'Année 2026', lieu: 'Tous les événements réels, dans l’ordre', rythme: .5, max: 3, debris: 2, type: 'feu' } : jour ? { titre: 'Mission du jour', lieu: MODIFS[S.mod][0] + ' : ' + MODIFS[S.mod][1].toLowerCase(), rythme: .68, max: 4, debris: S.mod === 'debris' ? 4 : 2, type: 'feu' } : MISSIONS[m];
  S.prev = null; S.monte = PIECES.filter(p => eq(p.id)); S.tous = sansFin ? ARCHIVE : jour ? dj.sites : S.def.sites; S.total = S.tous.length;
  S.date = sansFin ? '2026-' + ARCHIVE[0][6] : jour ? '2026-12-05' : DATES[S.def.id];
  stations.forEach((s, i) => { s.off = S.mod === 'stations' && i % 2 === 1; s.g.visible = !s.off; });
  const c = pos(S.tous[0][1], S.tous[0][2]), J = S.J; // départ à environ 30° du premier site
  J.P = c.clone(); J.F = cap(c, pos(20, S.tous[0][2] - 50)); avance(J, .55); J.F.negate(); J.Fc = J.F.clone(); J.v = 0;
  placerSoleil(S.date, S.tous[0][2]); mettreNuages(sansFin || jour ? 'direct' : nuId(S.def.id)).then(() => { S.prev = sansFin ? null : prevoir(S.def, S.tous, S.date, S.mod); });
  S.tuto = m === 0 && !sauv.tuto ? 0 : -1; S.aide = {}; S.aide_ = 0; creerFlotte(); choisir('optique', true); S.tourne = 0; tMini = -9;
  $('accueil').hidden = $('feuille').hidden = true; $('hud').hidden = false; $('info').hidden = true;
  $('mem').innerHTML = '<i></i>'.repeat(stat.mem());
  habiller(); lancerGare(); $('capteurs').style.display = S.def.type === 'epave' ? 'none' : '';
  toast(S.def.titre, S.def.lieu);
}
function toast(a, b = '') { const t = $('toast'); t.textContent = ''; const x = document.createElement('b'); x.textContent = a; t.append(x, b); t.style.opacity = 1; clearTimeout(toast.t); toast.t = setTimeout(() => t.style.opacity = 0, 2800); }

const capt = () => CAPTEURS.find(c => c.id === S.capteur);
function choisir(id, muet) {
  S.capteur = id; document.querySelectorAll('#capteurs button').forEach(b => b.setAttribute('aria-pressed', b.dataset.c === id));
  if (!muet) bip([440 + 110 * CAPTEURS.findIndex(c => c.id === id)], 'sine', .07);
}
const cache = e => e.P.dot(soleil) < -.05 ? 'nuit' : nuageSur(e.P) > .4 ? 'nuages' : '';
// le capteur choisi peut-il voir ce danger maintenant ?
function voit(e, capteur = S.capteur) {
  if (e.type === 'epave') return '';
  if (!BON[e.type][0].includes(capteur)) return BON[e.type][1];
  if (capteur === 'optique') { const c = cache(e); if (c) return c === 'nuit' ? 'Il fait nuit ici : l’optique ne voit rien. Prends les micro-ondes' : 'De vrais nuages couvraient ce lieu ce jour-là. Prends les micro-ondes'; }
  return '';
}
const TUTO = [
  () => (tactile ? 'Glisse le doigt sur l’écran à gauche ou à droite pour tourner.' : 'Tourne avec les flèches ← → (ou Q et D).') + ' Suis la flèche vers le feu.',
  () => 'Un feu se repère à sa chaleur. Choisis le capteur Thermique' + (tactile ? ' en bas de l’écran.' : ' (touche 2).'),
  () => (tactile ? 'Maintiens « Observer »' : 'Maintiens Espace') + ' quand le feu est dans le grand cercle. S’il passe dans le petit cercle, l’image est nette et rapporte plus.',
  () => 'Relevé enregistré ! Passe maintenant au-dessus d’une station bleue : la transmission est automatique.',
  () => 'Alerte transmise. Ta batterie se recharge au soleil et se vide dans l’ombre. ' + (tactile ? 'Maintiens « Accélérer »' : 'Maintiens Maj') + ' pour aller plus vite.',
  () => 'Trop loin d’une station ? ' + (tactile ? 'Le bouton « Relais »' : 'La touche R') + ' envoie un relevé par laser. Il faut ensuite attendre qu’il se recharge.',
  () => 'Chaque danger grandit avec le temps : va d’abord vers les cercles rouges. À toi de jouer !',
];
let tactile = matchMedia('(pointer:coarse)').matches;
function tuto(dt) {
  if (S.tuto < 0) return; const e = S.ev[0]; S.tutoT += dt;
  const suite = [() => e && (S.J.P.angleTo(e.P) < stat.champ() * 1.5 || S.scanne), () => S.capteur === 'thermique', () => S.mem.length || S.faits, () => S.faits > 0, () => S.tutoT > 9, () => S.tutoT > 9 || S.relaisUse, () => S.tutoT > 8][S.tuto];
  if (suite && suite()) { S.tuto++; S.tutoT = 0; if (S.tuto >= TUTO.length) { S.tuto = -1; sauv.tuto = true; garder(); $('info').hidden = true; return; } }
  const txt = TUTO[S.tuto](); if ($('info').textContent !== txt) $('info').textContent = txt; $('info').hidden = false;
}

/* ---------- boucle de jeu ---------- */
function ajouter(site, plus) {
  const e = creerEv(site, S.def.type); e.force = site[5] || 0; Object.assign(e, plus);
  if (site[4]) { e.piste = site[4].map(([o, a]) => pos(a, o)); e.duree = 110; }
  e.allure = e.type === 'tempete' && e.force ? .65 + e.force / 260 : 1; S.ev.push(e); return e;
}
function transmettre(e, taux, par) {
  S.mem = S.mem.filter(x => x !== e); e.etat = 'fini'; e.fin = 0;
  if (e.urg !== undefined) { S.urgOk++; } else S.faits++;
  const g = Math.round((18 + (100 - e.sev) * .32 + (e.net ? 12 : 0) + (e.hd ? 12 : 0) + (typeof par === 'string' ? 0 : (S.serie - 1) * 12)) * (e.urg !== undefined ? 3 : 1) * (1 + .1 * Math.min(5, S.suite)) * taux * F_('ia', .9));
  S.gagne += g; S.pla = Math.min(100, S.pla + 3); toast(e.urg !== undefined ? 'La Charte te remercie' : TYPES[e.type].action, `${e.nom}, +${g} crédits${par === true ? ', par laser' : par ? `, grâce à ${par}` : ''}${S.serie > 1 && !par ? `, ${S.serie} d’affilée` : ''}`); bip([784, 988, 1318], 'sine', .1);
}
function relais() {
  if (S.mode !== 'jeu' || S.fini) return; if (!S.mem.length) { toast('Rien à envoyer', 'Fais d’abord un relevé'); return; } if (S.tRelais > 0) { toast('Relais en recharge', `Encore ${Math.ceil(S.tRelais)} s`); return; }
  S.tRelais = stat.relais(); S.relaisUse++; S.laser = 1; S.serie = 1; const e = S.mem.slice().sort((a, b) => (b.urg !== undefined) - (a.urg !== undefined) || b.sev - a.sev)[0]; transmettre(e, .75, true);
}
function pas(dt) {
  const J = S.J, k = S.touche; S.tps += dt;
  soleil.applyAxisAngle(V(0, 1, 0), -dt * .008); // 1 seconde de jeu vaut environ 1,8 minute, pour le Soleil comme pour l'orbite
  if (S.mode === 'garage') return; if (S.mode !== 'jeu') { avance(J, dt * .035); J.Fc = J.F.clone(); return; }
  // pilotage
  const vise = clamp((k.d ? 1 : 0) - (k.g ? 1 : 0) + S.steer, -1, 1); S.tourne += (vise - S.tourne) * Math.min(1, dt * 7);
  J.F.applyAxisAngle(J.P, -S.tourne * stat.tour() * dt); J.F.addScaledVector(J.P, -J.F.dot(J.P)).normalize();
  if (S.vide && S.bat > 15) S.vide = false;
  const boost = k.boost && !S.vide, scan = k.scan && !S.vide, jour = J.P.dot(soleil) > -.1;
  J.v += (stat.vit() * (boost ? stat.boost() : 1) * (scan ? F_('roues', .6) * .5 : 1) - J.v) * Math.min(1, dt * 4); avance(J, J.v * dt); S.tour += J.v * dt;
  S.bat = clamp(S.bat + dt * ((jour ? stat.recharge() : stat.ombre()) - stat.fuite() - (S.saa ? 5 : 0) - (boost ? stat.prixBoost() : 0) - (scan ? 11 * (S.capteur === 'micro' ? F_('radar', 1.5) : 1) : 0)), 0, stat.batMax());
  if (S.bat <= 0 && !S.vide) { S.vide = true; S.vides++; toast('Batterie vide', 'Rejoins la face éclairée de la Terre'); bip([180, 120], 'square', .05); }
  const saa = reussies() > 0 && !eq('radio') && J.P.angleTo(SAA) < .3 && S.tuto < 0; if (saa && !S.saa && S.tps - (S.vuSaa || -99) > 20) { S.vuSaa = S.tps; toast('Anomalie de l’Atlantique Sud', 'Radiations : batterie et capteurs perturbés'); bip([260, 230], 'square', .04); } S.saa = saa;
  if (eq('ia')) { const pr = S.ev.filter(e => e.etat === 'actif' && J.P.angleTo(e.P) < stat.champ() * 1.8).sort((a, b) => J.P.angleTo(a.P) - J.P.angleTo(b.P))[0]; if (pr && pr.type !== 'epave' && voit(pr)) { const c = BON[pr.type][0].find(c => !voit(pr, c)); if (c) choisir(c); } }
  pasGare(dt); S.jour = jour; S.boost = boost; S.scanne = scan; S.tRelais = Math.max(0, S.tRelais - dt); S.laser = Math.max(0, (S.laser || 0) - dt * 1.4);
  // apparitions
  const actifs = S.ev.filter(e => e.etat !== 'fini' && e.urg === undefined).length, fige = S.tuto >= 0 && S.tuto < 4;
  const max = S.sansFin ? 3 + Math.min(3, Math.floor(S.idx / 14)) : S.def.max; S.prochain -= dt;
  if ((!fige || !S.ev.length) && actifs < max && (S.prochain <= 0 || !actifs) && S.idx < S.tous.length) {
    const si = S.tous[S.idx++]; S.prochain = S.sansFin ? Math.max(6, 12 - S.idx / 15) : 11; const e = ajouter(si);
    if (S.sansFin) { S.date = '2026-' + si[6]; const l = enLL(soleil)[1]; placerSoleil(S.date, l - 22.5); }
    if (S.idx > 1) { toast(TYPES[e.type].nom, e.nom + detail(e)); bip([520, 660]); }
  }
  // appel de la Charte internationale : bonus à durée limitée, tiré des archives
  if (!fige && S.m !== 0 && (S.tUrg -= dt) < 0) {
    S.tUrg = alea(50, 75); const L = ARCHIVE.filter(s => (s[3] === 'inondation' || s[3] === 'volcan' || s[3] === 'tempete') && !S.tous.includes(s) || s[3] === 'inondation').filter(s => !S.ev.some(e => e.nom === s[0]) && J.P.angleTo(pos(s[1], s[2])) < 1.7);
    if (L.length && !S.ev.some(e => e.urg !== undefined)) { const e = ajouter(L[Math.floor(Math.random() * L.length)], { urg: 45 }); toast('Appel de la Charte', `${e.nom} : crédits triplés si tu fais vite`); bip([880, 880, 1175], 'triangle', .1, .13); }
  }
  // événements
  const ry = S.def.rythme * (S.sansFin ? 1 + S.idx / 50 : 1), champ = stat.champ();
  let aScan = false;
  for (const e of S.ev.slice()) {
    animEv(e, dt);
    if (e.etat === 'fini') { e.fin += dt * .5; continue; }
    if (e.piste && !fige) { // le cyclone suit sa vraie trajectoire
      const u = clamp(e.t / e.duree, 0, .9999) * (e.piste.length - 1), i = Math.floor(u); e.P = e.piste[i].clone().lerp(e.piste[i + 1], u - i).normalize();
      e.g.position.copy(e.P).multiplyScalar(R + .25); e.g.quaternion.setFromUnitVectors(V(0, 1, 0), e.P);
    }
    if (e.urg !== undefined) { if (e.etat === 'actif' && (e.urg -= dt) <= 0) { e.etat = 'perdu'; toast('Appel terminé', 'Un autre satellite a pris le relais'); continue; } } else if (!fige) e.sev += ry * e.allure * dt * (e.etat === 'releve' ? .3 : 1);
    if (e.type === 'feu' && e.sev > 62 && !e.reprise && e.etat === 'actif' && e.urg === undefined && !e.enfant && S.reprises < 2 && S.tuto < 0) { // les braises allument un second foyer
      e.reprise = true; S.reprises++; S.total++; const [a, o] = enLL(e.P); ajouter(['Nouveau foyer, ' + e.nom.split(',')[0], clamp(a + alea(-4, 4), -80, 80), o + (Math.random() < .5 ? -1 : 1) * alea(5, 8), 'feu'], { enfant: true }); toast('Le feu se propage', e.nom); bip([330, 300], 'sawtooth', .04);
    }
    const seul = !scan && eq('essaim') && !S.vide; if (e.etat === 'actif' && (scan || seul)) {
      const d = J.P.angleTo(e.P);
      if (d < champ + .02 && !(seul && voit(e))) {
        const non = voit(e);
        if (non) { const c = e.type + S.capteur; if (!S.aide[c] || S.tps - S.aide[c] > 6) { S.aide[c] = S.tps; toast('Mauvais capteur', non); bip([240, 200], 'square', .04); } }
        else if (e.type !== 'epave' && S.mem.length >= stat.mem()) { if (!S.plein || S.tps - S.plein > 3) { S.plein = S.tps; toast('Mémoire pleine', 'Passe au-dessus d’une station'); } } else {
          const av = stat.scan(e.type === 'epave' ? '' : S.capteur) * dt * (1.25 - .5 * d / champ) * (seul ? .35 : 1) * (S.saa ? .5 : 1) * (e.type === 'epave' ? F_('filet', 2) * .45 : 1); aScan = !seul; e.scan += av; e.qualite = (e.qualite || 0) + av * (d < champ * stat.net() ? 1 : 0);
          if (e.scan >= 100) {
            e.scan = 100; e.net = e.qualite >= 50; e.hd = e.net && eq('camera') && S.capteur === 'optique'; if (e.type === 'epave') { if (e.net) { S.nets++; S.suite++; } else S.suite = 0; S.serie = 1; transmettre(e, 1.2, ''); continue; } e.etat = 'releve'; S.mem.push(e); photo(e); if (S.capteur === 'micro' && cache(e)) S.voile++;
            if (e.net) { S.nets++; S.suite++; } else S.suite = 0;
            toast(e.net ? 'Image nette !' : 'Relevé enregistré', e.net && S.suite > 1 ? `${S.suite} images nettes de suite : +${10 * Math.min(5, S.suite)} % de crédits` : e.nom); bip(e.net ? [660, 880, 1175, 1480] : [660, 880]);
          }
        }
      }
    }
    if (e.sev >= 100) { e.etat = 'perdu'; S.perdus++; S.pla = Math.max(0, S.pla - (S.sansFin ? 20 : 25)); S.mem = S.mem.filter(x => x !== e); toast(e.type === 'epave' ? 'Collision en orbite' : 'Trop tard', e.type === 'epave' ? `${e.nom} s’est brisé en débris` : e.nom); bip([300, 220, 150], 'sawtooth', .05, .14); if (e.type === 'epave') for (let i = 0; i < 3; i++) creerDebris(); }
  }
  S.ev = S.ev.filter(e => { const f = e.etat === 'perdu' || (e.etat === 'fini' && e.fin >= 1); if (f) oter(e); return !f; });
  if (ronron && ac) ronron.gain.setTargetAtTime(aScan && sauv.son ? .025 : 0, ac.currentTime, .05);
  if (!fige) pasFlotte(dt);
  // transmission
  S.lien = null;
  if (S.mem.length) for (const s of stations) if (!s.off && J.P.angleTo(s.P) < stat.ant()) {
    S.lien = s; S.lienT = (S.lienT || 0) + dt;
    if (S.lienT > .55 * F_('cristal', 1.6)) { S.lienT = 0; S.serie = (S.tps - S.dern < 2.5 ? S.serie : 0) + 1; S.serieMax = Math.max(S.serieMax, S.serie); S.dern = S.tps; transmettre(S.mem[0], 1); }
    break;
  }
  if (!S.lien) S.lienT = 0;
  // débris
  if (S.def.debris && !fige && (S.dDeb -= dt) < 0) { S.dDeb = alea(9, 15) / S.def.debris; creerDebris(); }
  S.debris = S.debris.filter(d => {
    avance(d, d.v * dt); d.vie -= dt; d.m.position.copy(d.P).multiplyScalar(R + ALT); d.m.rotation.x += dt * 2; d.m.rotation.y += dt;
    let ok = d.vie > 0;
    if (S.filets && d.P.angleTo(J.P) < .09) { S.filets--; S.gagne += 25; toast('Débris attrapé', `Morceau ${d.id}, +25 crédits`); bip([700, 930], 'sine', .08); ok = false; }
    else if (d.P.angleTo(J.P) < stat.choc()) {
      ok = false; S.secousse = .7; bip([110, 80], 'square', .1, .06);
      if (S.bl > 0) { S.bl--; toast('Choc absorbé', `Débris ${d.id}. Blindage restant : ${S.bl}`); }
      else { S.chocs++; S.bat = Math.max(0, S.bat - 35); const p = S.mem.pop(); if (p) { p.etat = 'actif'; p.scan = p.qualite = 0; } toast('Impact de débris', `Morceau ${d.id} de Cosmos 2251${p ? '. Un relevé est perdu' : ''}`); }
    }
    if (!ok) scene.remove(d.m); return ok;
  });
  S.secousse = Math.max(0, S.secousse - dt);
  tuto(dt);
  if (!S.fini && (S.pla <= 0 || (S.idx >= S.tous.length && !S.ev.some(e => e.etat !== 'fini' && e.urg === undefined)))) { S.fini = true; setTimeout(bilan, 900); }
}
const detail = e => !e.force ? '' : e.type === 'tempete' ? `, vents de ${e.force} km/h` : e.type === 'glace' ? `, ${e.force} km²` : `, ${fr(e.force)} hectares`;

/* ---------- rendu ---------- */
const camP = V(), camR = V();
function dessin(dt) {
  if (S.mode === 'garage') return dessinGarage(dt);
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
  animPieces(); if (jeu && S.gareOk) { placerGare(); gare.position.copy(gare.P).multiplyScalar(R + ALT + 7); gare.scale.setScalar(.62); gare.visible = true; } else gare.visible = false;
  cam.position.copy(camP); cam.lookAt(camR); cam.updateMatrixWorld();
  scene.getObjectByName('lum').position.copy(soleil).multiplyScalar(500); scene.getObjectByName('disque').position.copy(soleil).multiplyScalar(1300);
  const c = stat.champ() * R, on = S.mode === 'jeu' && S.scanne;
  anneau.visible = jeu; faisceau.visible = on;
  const orb = jeu && S.def.type === 'epave'; anneau.position.copy(J.P).multiplyScalar(orb ? h - 1.4 : R + .9); anneau.quaternion.setFromUnitVectors(V(0, 0, 1), J.P); anneau.scale.setScalar(orb ? c * 1.1 : c); if (orb) faisceau.visible = false; anneau.material.color.set(capt() ? capt().coul : '#ffffff'); faisceau.material.color.set(capt() ? capt().coul : '#ffffff');
  mire.visible = jeu; mire.position.copy(anneau.position); mire.quaternion.copy(anneau.quaternion); mire.scale.setScalar(c * stat.net() * (orb ? 1.1 : 1));
  faisceau.position.copy(J.P).multiplyScalar(R + ALT / 2 + .3); faisceau.quaternion.setFromUnitVectors(V(0, 1, 0), J.P); faisceau.scale.set(c, ALT - 1, c); faisceau.material.opacity = .16 + .06 * Math.sin(S.tps * 14);
  sat.flamme.scale.setScalar(S.boost && jeu ? 5 + Math.sin(S.tps * 40) : 1.2);
  dessinFlotte(jeu);
  for (const s of stations) s.g.visible = jeu && !s.off, s.rond.scale.setScalar(1 + .12 * Math.sin(S.tps * 3));
  rend.render(scene, cam);
  if (S.mode === 'jeu') { surcouche(); hud(); } else if (S.sale) { const o = $('ov'); o.getContext('2d').clearRect(0, 0, o.width, o.height); S.sale = false; }
}

function surcouche() {
  const o = $('ov'), g = o.getContext('2d'), w = innerWidth, h = innerHeight; g.setTransform(o.k, 0, 0, o.k, 0, 0); g.clearRect(0, 0, w, h); S.sale = true;
  const ecran = (P, r) => { const v = P.clone().multiplyScalar(r), dir = cam.position.clone().sub(v), vis = r > R + 5 || dir.normalize().dot(P) > .04; v.project(cam); return { x: (v.x + 1) * w / 2, y: (1 - v.y) * h / 2, vis: vis && v.z < 1 }; };
  const c = ecran(S.J.P, R + ALT), bord = p => p.vis && p.x > 24 && p.x < w - 24 && p.y > 130 && p.y < h - (w < 1000 ? 180 : 120);
  const texte = (s, x, y, a = 'center') => { g.font = '600 14px Saira,sans-serif'; g.textAlign = a; const l = g.measureText(s).width; x = clamp(x, l / 2 + 8, w - l / 2 - 8); g.lineWidth = 4; g.lineJoin = 'round'; g.strokeStyle = '#03070bd0'; g.strokeText(s, x, y); g.fillStyle = '#fff'; g.fillText(s, x, y); };
  const fleche = (P, coul, nom) => {
    const d = cap(S.J.P, P), an = Math.atan2(d.dot(S.J.Fc.clone().cross(S.J.P)), d.dot(S.J.Fc)), r = Math.min(w * .36, h * .27, 215), x = c.x + Math.sin(an) * r, y = c.y - Math.cos(an) * r;
    g.save(); g.translate(x, y); g.rotate(an); g.fillStyle = coul; g.strokeStyle = '#03070b'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, -15); g.lineTo(11, 10); g.lineTo(0, 4); g.lineTo(-11, 10); g.closePath(); g.stroke(); g.fill(); g.restore();
    const km = Math.round(S.J.P.angleTo(P) * 6371 / 100) * 100; texte(`${nom} ${km.toLocaleString('fr-FR')} km`, x, y + (Math.cos(an) < 0 ? 30 : -22));
  };
  for (const e of S.ev) {
    if (e.etat === 'fini') { const p = ecran(e.P, R); if (p.vis) { g.strokeStyle = `rgba(120,255,170,${1 - e.fin})`; g.lineWidth = 5; g.beginPath(); g.arc(p.x, p.y, 24 + e.fin * 70, 0, 7); g.stroke(); } continue; }
    if (e.etat === 'releve') continue;
    const urg = e.urg !== undefined, coul = urg ? '#ffd34d' : e.sev > 75 ? '#ff4a26' : e.sev > 50 ? '#ffd34d' : '#ffffff', p = ecran(e.P, e.type === 'epave' ? R + ALT : R + 1);
    if (!bord(p)) { fleche(e.P, coul, urg ? `Charte ${Math.ceil(e.urg)} s,` : e.nom.split(',')[0]); continue; }
    if (e.piste) { g.fillStyle = '#ffffffd0'; for (let u = clamp(e.t / e.duree, 0, 1) * (e.piste.length - 1) + .25; u < e.piste.length - 1; u += .25) { const i = Math.floor(u), q = ecran(e.piste[i].clone().lerp(e.piste[i + 1], u - i).normalize(), R + 1); if (q.vis) { g.beginPath(); g.arc(q.x, q.y, 2.5, 0, 7); g.fill(); } } }
    g.lineWidth = 7; g.strokeStyle = '#03070b90'; g.beginPath(); g.arc(p.x, p.y, 34, 0, 7); g.stroke();
    g.strokeStyle = coul; g.lineWidth = 4; g.beginPath(); g.arc(p.x, p.y, 34, -1.57, -1.57 + 6.283 * (urg ? e.urg / 45 : e.sev / 100)); g.stroke();
    if (e.scan > 0) { g.strokeStyle = '#7fe3ff'; g.lineWidth = 6; g.beginPath(); g.arc(p.x, p.y, 25, -1.57, -1.57 + 6.283 * e.scan / 100); g.stroke(); texte(Math.floor(e.scan) + ' %', p.x, p.y + 5); }
    texte(urg ? `Charte : ${e.nom}, ${Math.ceil(e.urg)} s` : e.nom + (e.type === 'tempete' ? detail(e) : ''), p.x, p.y - 44);
  }
  let pr = null, dm = 9; for (const s of stations) { if (s.off) { s.vu = false; continue; } const d = S.J.P.angleTo(s.P); if (d < dm) { dm = d; pr = s; } const p = ecran(s.P, R + 3); if (bord(p)) { texte('Station ' + s.nom, p.x, p.y - 18); s.vu = true; } else s.vu = false; }
  if (S.mem.length && pr && !pr.vu) fleche(pr.P, '#4fd0ff', 'Station ' + pr.nom);
  if (S.gareOk) { const d = gare.P.angleTo(S.J.P), p = ecran(gare.P, R + ALT + 7); if (bord(p) && d < .7) texte(S.tGare > 0 ? 'Ta station' : 'Ta station : ravitaillement', p.x, p.y - 34); else if (S.tGare <= 0 && S.bat < stat.batMax() * .35) fleche(gare.P, '#9dffc0', 'Ta station'); }
  if (S.scanne) for (const e of S.ev) if (e.type === 'epave' && e.etat === 'actif' && e.P.angleTo(S.J.P) < stat.champ() + .02) { const p = ecran(e.P, R + ALT); g.strokeStyle = '#ffffffb0'; g.lineWidth = 2; for (const q of [-12, 0, 12]) { g.beginPath(); g.moveTo(c.x, c.y); g.lineTo(p.x + q, p.y + q * .6); g.stroke(); } }
  if (S.lien) { const p = ecran(S.lien.P, R + 2); g.strokeStyle = '#4fd0ff'; g.lineWidth = 4; g.setLineDash([10, 8]); g.lineDashOffset = -S.tps * 70; g.beginPath(); g.moveTo(c.x, c.y); g.lineTo(p.x, p.y); g.stroke(); g.setLineDash([]); }
  if (S.laser > 0) { g.strokeStyle = `rgba(255,120,120,${S.laser})`; g.lineWidth = 5 * S.laser + 1; g.beginPath(); g.moveTo(c.x, c.y); g.lineTo(w * .62, -10); g.stroke(); }
  for (const f of S.flotte) { const p = ecran(f.P, R + ALT); if (p.vis && bord(p)) texte(f.nom + (f.mem.length ? ', relevé à bord' : ''), p.x, p.y - 20); }
  for (const d of S.debris) { const a = d.P.angleTo(S.J.P); if (a > .42) continue; const p = ecran(d.P, R + ALT); if (!p.vis) continue; g.strokeStyle = '#ff4a26'; g.lineWidth = 3; const q = 16; g.strokeRect(p.x - q, p.y - q, q * 2, q * 2); if (a < .3) texte(a < .16 ? `${d.id}, ${d.alt} km` : 'Débris', p.x, p.y - q - 7); }
}

let mini = null, tMini = 0;
function hud() {
  const b = S.bat / stat.batMax(); $('hPla').textContent = Math.round(S.pla) + ' %'; $('jPla').style.width = S.pla + '%'; $('jPla').style.background = S.pla < 40 ? 'var(--hot)' : '';
  $('hObj').textContent = S.sansFin ? `Alertes : ${S.faits}` : `Alertes ${S.faits + S.perdus} / ${S.total}`; $('hCre').textContent = '+' + S.gagne;
  $('hBat').textContent = innerWidth < 560 ? (S.jour ? 'Soleil' : 'Ombre') : S.jour ? 'Au soleil' : 'Dans l’ombre'; $('hPct').textContent = Math.round(b * 100) + ' %'; $('jBat').style.width = b * 100 + '%'; $('jBat').style.background = b < .2 ? 'var(--hot)' : '';
  [...$('mem').children].forEach((i, n) => i.className = n < S.mem.length ? 'p' : '');
  const pr = S.tRelais / stat.relais(); $('bRelais').style.setProperty('--p', (1 - pr) * 100 + '%'); $('bRelais').classList.toggle('pret', S.tRelais <= 0 && S.mem.length > 0);
  $('bScan').classList.toggle('on', !!S.touche.scan); $('bBoost').classList.toggle('on', !!S.touche.boost);
  if (S.tps - tMini < .1 && S.tps >= tMini) return; tMini = S.tps;
  const [tla, tlo] = enLL(S.J.P); $('tele').innerHTML = `<b>${dateFr(S.date)}, ${heureUTC()} UTC</b><span>${Math.abs(tla).toFixed(1).replace('.', ',')}° ${tla < 0 ? 'S' : 'N'}, ${Math.abs(tlo).toFixed(1).replace('.', ',')}° ${tlo < 0 ? 'O' : 'E'}, altitude 786 km</span>`;
  const c = $('carte'), g = c.getContext('2d'), W = c.width, H = c.height, xy = P => { const [a, o] = enLL(P); return [(o + 180) / 360 * W, (90 - a) / 180 * H]; };
  if (!mini) { mini = document.createElement('canvas'); mini.width = 72; mini.height = 36; }
  g.filter = 'none'; g.drawImage(texJour, 0, 0, W, H); g.fillStyle = '#4a86b030'; g.fillRect(0, 0, W, H);
  const mg = mini.getContext('2d'), im = mg.createImageData(72, 36); for (let y = 0; y < 36; y++) for (let x = 0; x < 72; x++) im.data[(y * 72 + x) * 4 + 3] = 150 * clamp(.5 - 3 * pos(90 - (y + .5) * 5, (x + .5) * 5 - 180).dot(soleil), 0, 1); mg.putImageData(im, 0, 0); g.drawImage(mini, 0, 0, W, H);
  const pt = (P, r, f) => { const [x, y] = xy(P); g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = f; g.fill(); g.lineWidth = 2; g.strokeStyle = '#03070b'; g.stroke(); };
  if (reussies()) { const [x, y] = xy(SAA); g.beginPath(); g.ellipse(x, y, 25, 24, 0, 0, 7); g.fillStyle = '#d06bff38'; g.fill(); g.lineWidth = 2; g.strokeStyle = '#d06bffb0'; g.stroke(); }
  stations.forEach(s => !s.off && pt(s.P, 6, '#4fd0ff')); if (S.gareOk) { const [x, y] = xy(gare.P); g.save(); g.translate(x, y); g.rotate(.785); g.fillStyle = S.tGare > 0 ? '#6f8f80' : '#9dffc0'; g.strokeStyle = '#03070b'; g.lineWidth = 2; g.fillRect(-7, -7, 14, 14); g.strokeRect(-7, -7, 14, 14); g.restore(); } S.ev.forEach(e => e.etat === 'actif' && pt(e.P, 11, e.urg !== undefined ? '#ffd34d' : e.sev > 75 ? '#ff4a26' : e.sev > 50 ? '#ffd34d' : '#fff'));
  S.flotte.forEach(f => { const [x, y] = xy(f.P); g.fillStyle = f.coul; g.strokeStyle = '#03070b'; g.lineWidth = 2; g.fillRect(x - 6, y - 6, 12, 12); g.strokeRect(x - 6, y - 6, 12, 12); });
  const [x, y] = xy(S.J.P), q = { P: S.J.P.clone(), F: S.J.F.clone() }; avance(q, .05); const [x2, y2] = xy(q.P); let dx = x2 - x; if (Math.abs(dx) > W / 2) dx = -dx;
  g.save(); g.translate(x, y); g.rotate(Math.atan2(y2 - y, dx)); g.fillStyle = '#ff5a36'; g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); g.moveTo(17, 0); g.lineTo(-11, 11); g.lineTo(-11, -11); g.closePath(); g.stroke(); g.fill(); g.restore();
}

/* ---------- vues satellite des fenêtres ---------- */
let IMG = null; const PIX = {};
const TEINTE = { feux: '#e2401b', glace: '#1583b5', foret: '#2c8a4a', eau: '#0f7d8c', methane: '#7a4fc0', mer: '#1f66c2', corail: '#d9486f', direct: '#b97a00', volcans: '#b8391d', ozone: '#1b8f86', nettoyage: '#55677a' };
const CADRE = { feux: [53, -98, 1.15], glace: [89, -40, .62], foret: [-8, -60, 1.05], eau: [42, 55, 1.3], methane: [33, 57, 1.15], mer: [18, 88, .85], corail: [-13, 150, .8], direct: [36, -100, .95], volcans: [5, 118, .8], ozone: [-72, 20, .85], nettoyage: [20, 20, .6], jour: [-4, 112, 1], nuit: [44, 14, 1.2] };
function pixels(k) { // lecture des images de la Terre, une seule fois
  if (PIX[k]) return PIX[k]; const i = IMG[k], w = Math.min(i.width, tactile ? 2048 : 4096), h = w / 2, c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(i, 0, 0, w, h); return PIX[k] = { d: g.getImageData(0, 0, w, h).data, w, h };
}
const doux = (N, x, y) => { x = (x + 768) % 768; y = clamp(y, 0, 382.99); const a = x | 0, b = y | 0, i = x - a, j = y - b, c = (a + 1) % 768, L = b * 768, M = L + 768; return ((N[(L + a) * 4] * (1 - i) + N[(L + c) * 4] * i) * (1 - j) + (N[(M + a) * 4] * (1 - i) + N[(M + c) * 4] * i) * j) / 255; };
// Terre vue de l'espace, centrée sur la région de la mission
function vue(cv, id, sites, coul) {
  const w = cv.clientWidth, h = cv.clientHeight; if (!w || !IMG) return;
  const e = Math.min(1.6, devicePixelRatio || 1), W = cv.width = Math.round(w * e), H = cv.height = Math.round(h * e), g = cv.getContext('2d');
  const [la, lo, k] = CADRE[id], nuit = id === 'nuit', X = pixels(nuit ? 'nuit' : 'jour'), nu = NUAGES[nuId(id)], N = !nuit && nu && nu.d, r = Math.max(W * .55, H * 1.05) * k, cx = W * .54, tt = sites && cv.parentElement.querySelector('h2'), cy = tt ? Math.max(H * .3, (tt.getBoundingClientRect().top - cv.getBoundingClientRect().top) * e * .56) : H * .5;
  const sa = Math.sin(la * DEG), ca = Math.cos(la * DEG), im = g.createImageData(W, H), o = im.data; let al = 7;
  for (let y = 0, p = 0; y < H; y++) for (let x = 0; x < W; x++, p += 4) {
    const a = (x - cx) / r, b = (cy - y) / r, q = a * a + b * b; o[p + 3] = 255;
    if (q >= 1) { const d = Math.exp(-(Math.sqrt(q) - 1) * 26); al = al * 16807 % 2147483647; const s = al % 1400 === 0 ? 170 : 0; o[p] = 5 + 60 * d + s; o[p + 1] = 13 + 130 * d + s; o[p + 2] = 22 + 220 * d + s; continue; }
    const z = Math.sqrt(1 - q), lat = Math.asin(b * ca + z * sa), lon = lo * DEG + Math.atan2(a, z * ca - b * sa);
    const u = ((lon / 6.283185 + .5) % 1 + 1) % 1, v = .5 - lat / Math.PI;
    const fx = u * X.w, fy = Math.min(X.h - 1.01, Math.max(0, v * X.h)), x0 = fx | 0, y0 = fy | 0, tx = fx - x0, ty = fy - y0, x1 = (x0 + 1) % X.w, y1 = Math.min(X.h - 1, y0 + 1);
    const A = (y0 * X.w + x0 % X.w) * 4, B = (y0 * X.w + x1) * 4, C = (y1 * X.w + x0 % X.w) * 4, D = (y1 * X.w + x1) * 4;
    const n = N ? doux(N, u * 768 - .5, v * 384 - .5) * .72 : 0, lum = nuit ? 1.9 : clamp(.42 + .95 * (z * .72 + b * .35 - a * .3), .2, 1.22), bord = Math.pow(1 - z, 3);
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
const GRADES = [[0, 'Stagiaire'], [60, 'Opérateur'], [180, 'Analyste'], [400, 'Pilote confirmé'], [800, 'Responsable d’orbite'], [1500, 'Direction de mission'], [2600, 'Légende de l’orbite']];
const grade = () => { const x = sauv.xp || 0; let i = 0; while (i < GRADES.length - 1 && x >= GRADES[i + 1][0]) i++; const s = GRADES[i + 1]; return { nom: GRADES[i][1], i, p: s ? (x - GRADES[i][0]) / (s[0] - GRADES[i][0]) : 1, reste: s ? s[0] - x : 0, suite: s && s[1] }; };
const barreGrade = () => { const g = grade(); return `<div class="grade"><b>${g.nom}</b><span class="jauge"><i style="width:${g.p * 100}%"></i></span><small>${g.suite ? `Encore ${fr(g.reste)} points avant « ${g.suite} »` : 'Grade maximal'}</small></div>`; };
const ouverte = i => i === 0 || sauv.etoiles[MISSIONS[i].id] > 0 || sauv.etoiles[MISSIONS[i - 1].id] > 0;
const fr = n => n.toLocaleString('fr-FR');

function accueil() { S.mode = 'menu'; S.ev.forEach(oter); S.ev = []; S.debris.forEach(d => scene.remove(d.m)); S.debris = []; (S.flotte || []).forEach(f => scene.remove(f.g, f.a)); S.flotte = []; $('photo').classList.remove('vu'); S.boost = S.scanne = false; S.tourne = 0; S.gareOk = false; gare.visible = false; $('garage').hidden = true; $('bAtelier').textContent = nomGarage() + (aChoisir() ? ` (${aChoisir()})` : ''); $('hud').hidden = $('feuille').hidden = true; $('accueil').hidden = false; $('bJouer').textContent = Object.keys(sauv.etoiles).length ? 'Continuer' : 'Jouer'; $('bJour').textContent = sauv.jour === auj() ? 'Mission du jour, réussie' : 'Mission du jour'; $('gr').innerHTML = sauv.xp ? barreGrade() : ''; for (const s of stations) s.off = false; mettreNuages('direct'); }
function missions() {
  const lib = sauv.etoiles.glace > 0; S.briefG = null;
  feuille(`<div class="corps"><h2>Missions</h2><div class="tuiles">${MISSIONS.map((m, i) => { const o = ouverte(i); return `<button class="tuile" id="m${i}" ${o ? '' : 'disabled'}><canvas data-v="${m.id}" aria-hidden="true"></canvas>${o ? etoiles(sauv.etoiles[m.id] || 0) : ''}<span><span><h3>${m.titre}</h3><small>${o ? m.lieu : 'Termine la mission précédente'}</small></span></span></button>`; }).join('')}
  <button class="tuile large" id="mx" ${lib ? '' : 'disabled'}><canvas data-v="nuit" aria-hidden="true"></canvas><span><span><h3>Année 2026</h3><small>${lib ? `${ARCHIVE.length} événements réels, dans l’ordre, de plus en plus vite` : 'Termine la mission sur la banquise'}</small></span>${lib ? `<b>Record : ${sauv.record}</b>` : ''}</span></button></div></div>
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
const bandeCapteurs = () => `<div class="choix"><b>Quel capteur emporter ?</b>${CAPTEURS.map(c => `<p><i style="background:${c.coul}"></i><span><b>${c.nom}.</b> ${c.voit}</span></p>`).join('')}</div>`;
function listeDefis(i, test) { const v = sauv.defis[MISSIONS[i].id] || []; return `<ul class="defis">${defis(i).map(([n], k) => `<li class="${v[k] ? 'ok' : ''}">${n}${test && test[k] ? ' <b>+40 crédits</b>' : ''}</li>`).join('')}</ul>`; }
function briefJour() {
  const d = defiJour(), fait = sauv.jour === auj(); S.briefG = null; if (!NUAGES.direct || !NUAGES.direct.d) mettreNuages('direct').then(() => { if ($('dans').querySelector('canvas[data-v=jour]') && !$('feuille').hidden) briefJour(); });
  feuille(`${entete('jour', 'Mission du jour', dateFr(auj()))}<div class="corps duo"><div class="texte"><p>${d.sites.length} événements réels de 2026, choisis autour de la date d’aujourd’hui. Une nouvelle sélection arrive chaque jour.</p><p><b>${MODIFS[d.mod][0]}.</b> ${MODIFS[d.mod][1]}.</p><p>${fait ? 'Déjà réussie aujourd’hui. Tu peux la rejouer pour les crédits.' : 'Première réussite du jour : +150 crédits.'}</p></div><div><b>Au programme</b><ul class="prog">${d.sites.map(s => `<li><span>${TYPES[s[3]].nom}</span>${s[0]}</li>`).join('')}</ul><div id="pv"></div></div></div><div class="pied"><button id="go">Décoller</button><button class="alt" id="at">${nomGarage()}</button><button class="alt" id="r">Retour</button></div>`);
  const pv = prevoir({ id: 'jour', titre: 'Mission du jour', type: 'feu', debris: d.mod === 'debris' ? 4 : 2 }, d.sites, '2026-12-05', d.mod); $('pv').innerHTML = blocPrev(pv);
  clic('go', () => commencer('jour')); clic('at', () => garage(briefJour, { prev: pv })); clic('r', accueil);
}
function brief(i) {
  const m = MISSIONS[i]; let pv = null; S.briefG = m.graphe; mettreNuages(nuId(m.id)).then(() => { pv = prevoir(m, m.sites, DATES[m.id]); const z = $('pv'); if (z && z.dataset.m === m.id) z.innerHTML = blocPrev(pv); if (!$('feuille').hidden) $('dans').querySelectorAll(`.vue canvas[data-v=${m.id}]`).forEach(c => vue(c, m.id, m.sites, TEINTE[m.id])); });
  feuille(`${entete(m.id, m.titre, m.lieu, sauv.etoiles[m.id] ? etoiles(sauv.etoiles[m.id]) : '')}
  <div class="corps duo"><div class="texte"><p>${m.brief}</p><div><b>Défis, 40 crédits chacun</b>${listeDefis(i)}</div>${m.type === 'epave' ? '' : bandeCapteurs()}${tactile ? '' : '<dl class="touches"><dt><kbd>1</kbd>à<kbd>4</kbd></dt><dd>Choisir le capteur</dd><dt><kbd>←</kbd><kbd>→</kbd></dt><dd>Tourner</dd><dt><kbd>Espace</kbd></dt><dd>Observer</dd><dt><kbd>Maj</kbd></dt><dd>Accélérer</dd><dt><kbd>R</kbd></dt><dd>Relais laser</dd><dt><kbd>P</kbd></dt><dd>Pause</dd></dl>'}</div><div>${graphe(m.graphe, m.source)}<p class="pt">Nuages et Soleil réels du ${dateFr(DATES[m.id])}.</p><div id="pv" data-m="${m.id}"></div></div></div>
  <div class="pied"><button id="go">Décoller</button><button class="alt" id="at">${nomGarage()}</button><button class="alt" id="r">Missions</button></div>`, m.id);
  clic('go', () => commencer(i)); clic('at', () => garage(() => brief(i), { prev: pv })); clic('r', missions);
}
const EFFET = {
  relais: n => `Recharge en ${70 - 6 * n} s`, // valeur réelle de chaque amélioration selon son niveau
  panneaux: n => `Batterie de ${100 + 18 * n}`, capteur: n => `${(100 / (42 * (1 + .2 * n))).toLocaleString('fr-FR', { maximumFractionDigits: 1 })} s par relevé`, fauchee: n => `${fr(Math.round((.1 + .011 * n) * 2 * 637.1) * 10)} km de large`,
  memoire: n => `${2 + n} relevés à bord`, moteur: n => n ? `Vitesse +${(5.5 * n).toLocaleString('fr-FR')} %` : 'Vitesse de base', antenne: n => `Portée de ${fr(Math.round((.13 + .016 * n) * 637.1) * 10)} km`, blindage: n => n ? `${n} choc${n > 1 ? 's' : ''} absorbé${n > 1 ? 's' : ''}` : 'Aucun choc absorbé',
};
function atelier(retour, neuf) {
  S.briefG = null;
  feuille(`${entete('sat', reussies() ? 'Améliorations' : 'Atelier', 'Tes améliorations restent d’une mission à l’autre', `<div class="credits"><b>${fr(sauv.credits)}</b>crédits</div>`)}
  <div class="corps">${ongletsAtelier(0)}<div class="pieces">${AMELIOS.map(a => { const n = niv(a.id), max = n >= NIV_MAX; return `<div><div><h3>${a.nom}</h3><small>${a.d}</small></div><div class="effet">${EFFET[a.id](n)}${max ? '' : `<small>Ensuite : ${EFFET[a.id](n + 1).toLowerCase()}</small>`}<span class="niv" role="img" aria-label="Niveau ${n} sur ${NIV_MAX}">${Array.from({ length: NIV_MAX }, (_, i) => `<i class="${i < n ? 'p' : ''}${neuf === a.id && i === n - 1 ? ' neuf' : ''}"></i>`).join('')}</span></div>${max ? '<div class="max">Niveau max</div>' : `<button id="a-${a.id}" ${sauv.credits < prix(n) ? 'disabled' : ''} aria-label="Améliorer ${a.nom} pour ${prix(n)} crédits">${fr(prix(n))}</button>`}</div>`; }).join('')}</div></div>
  <div class="pied"><button class="alt" id="r">Retour</button></div>`);
  AMELIOS.forEach(a => clic('a-' + a.id, () => { const n = niv(a.id), p = prix(n); if (sauv.credits < p || n >= NIV_MAX) return; sauv.credits -= p; sauv.niv[a.id] = n + 1; garder(); const y = $('feuille').scrollTop; atelier(retour, a.id); $('feuille').scrollTop = y; const b = $('a-' + a.id); if (b && !b.disabled) b.focus({ preventScroll: true }); bip([523, 784]); }));
  clic('oFlo', () => flotte(retour)); clic('r', retour);
}
const apres = r => { if (reussies()) choix(() => garage(r)); else atelier(r); };
const nouvelle = (ouv = '') => { const n = aChoisir(); return n > 0 ? `<div class="reel neuve"><h3>${ouv || (n > 1 ? `${n} pièces à choisir` : 'Une nouvelle pièce t’attend')}</h3><p>${n > 1 ? 'Choisis tes nouvelles pièces, puis monte-les' : 'Choisis ta nouvelle pièce, puis monte-la'} dans ta station.</p><button id="np">${n > 1 ? 'Choisir mes pièces' : 'Choisir ma pièce'}</button></div>` : ''; };
const chiffres = L => `<div class="fin">${L.map(([v, t]) => `<span><b>${v}</b>${t}</span>`).join('')}</div>`;
function bilan() {
  if (S.mode !== 'jeu' || !S.fini) return; const gagne = S.pla > 0, m = S.def; S.mode = 'pause'; S.briefG = null; sauv.credits += S.gagne; $('hud').hidden = true; gare.visible = false; const bonnes = S.prev && gagne ? S.monte.filter(p => S.prev.bons.has(p.id)) : [], prime = Math.round(S.gagne * .1 * Math.min(3, bonnes.length)), avant = reussies(); sauv.credits += prime; S.gagne += prime;
  const equipe = gagne && S.monte.length ? `<p class="equipe"><b>${bonnes.length ? `Équipement adapté, +${prime} crédits` : 'Équipement peu adapté à cette mission'}</b>${bonnes.length ? bonnes.map(p => p.nom).join(', ') : 'Regarde les prévisions avant de choisir tes pièces.'}</p>` : ''; const g0 = grade().i; sauv.xp = (sauv.xp || 0) + S.faits * 10 + S.nets * 5 + S.urgOk * 20; if (grade().i > g0) sauv.dons++; const promo = grade().i > g0 ? `<p class="promo">Nouveau grade : ${grade().nom}</p>` : '';
  if (S.sansFin) {
    const rec = S.faits > sauv.record; if (rec) sauv.record = S.faits; garder();
    feuille(`${entete('nuit', gagne ? 'Année 2026 bouclée' : rec ? 'Nouveau record' : 'Fin de la veille', `Tu as tenu jusqu’au ${dateFr(S.date)}`)}<div class="corps">${promo}${chiffres([[S.faits, 'alertes transmises'], [S.nets, 'images nettes'], [fr(Math.round(S.tour / 6.2832 * 10) / 10), 'tours de la Terre'], ['+' + S.gagne, 'crédits']])}${barreGrade()}</div><div class="pied"><button id="re">Rejouer</button><button class="alt" id="at">${nomGarage()}</button><button class="alt" id="mi">Missions</button></div>`);
    clic('re', () => commencer('sansfin')); clic('at', () => apres(missions)); clic('mi', missions); return;
  }
  if (S.jourJ) {
    const prem = gagne && sauv.jour !== auj(); if (prem) { sauv.jour = auj(); sauv.credits += 150; sauv.dons++; } garder(); bip(gagne ? [523, 659, 784, 1046] : [330, 262, 196], 'triangle', .1, .13);
    feuille(`${entete('jour', gagne ? 'Mission du jour réussie' : 'La planète a trop souffert', dateFr(auj()), '', gagne ? '' : 'perdu')}<div class="corps">${promo}${chiffres([[S.faits, 'alertes transmises'], [S.nets, 'images nettes'], [S.urgOk, 'appels de la Charte'], ['+' + (S.gagne + (prem ? 150 : 0)), 'crédits']])}${equipe}${nouvelle()}${barreGrade()}</div><div class="pied"><button id="re">Rejouer</button><button class="alt" id="at">${nomGarage()}</button><button class="alt" id="mi">Accueil</button></div>`);
    clic('re', () => commencer('jour')); clic('at', () => apres(accueil)); clic('np', () => apres(accueil)); clic('mi', accueil); return;
  }
  const v = sauv.defis[m.id] = sauv.defis[m.id] || [], neufs = defis(S.m).map(([, f], k) => gagne && !v[k] && f() ? (v[k] = true) : false), bonus = 40 * neufs.filter(Boolean).length; sauv.credits += bonus;
  const i = S.m, n = !gagne ? 0 : S.perdus === 0 ? 3 : S.perdus === 1 ? 2 : 1, der = i === MISSIONS.length - 1; if (n) sauv.etoiles[m.id] = Math.max(sauv.etoiles[m.id] || 0, n); if (i === 0 && gagne) sauv.tuto = true; const ouvre = reussies() > avant && FAMILLES.find(f => f[2] === reussies()); garder(); bip(gagne ? [523, 659, 784, 1046] : [330, 262, 196], 'triangle', .1, .13);
  feuille(`${entete(m.id, !gagne ? 'La planète a trop souffert' : der ? 'La Terre peut compter sur toi' : 'Mission réussie', m.titre, etoiles(n, 1), gagne ? '' : 'perdu')}
  <div class="corps">${chiffres([m.type === 'epave' ? [S.faits, 'épaves retirées'] : [S.faits, S.faits > 1 ? 'alertes transmises' : 'alerte transmise'], m.type === 'epave' ? [S.nets, 'captures bien centrées'] : [S.nets, S.nets > 1 ? 'images nettes' : 'image nette'], ['+' + (S.gagne + bonus), 'crédits']])}${promo}${equipe}${nouvelle(ouvre && (ouvre[1] === 'Énergie' ? 'Ton garage orbital est ouvert' : `Nouvel emplacement : ${ouvre[1]}`))}<div><b>Défis</b>${listeDefis(i, neufs)}</div>${barreGrade()}
  ${gagne ? `<div class="reel"><h3>Tes relevés sont arrivés</h3><p>Passe en salle d’analyse : de vraies images satellite t’y attendent${sauv.vus[m.id] ? '' : ', avec jusqu’à 60 crédits à gagner'}.</p></div>` : '<p class="reel">Tes crédits sont gardés. Améliore ton satellite, puis réessaie en visant d’abord les cercles rouges.</p>'}
  </div>
  <div class="pied">${gagne ? `<button id="an">Analyser les données</button><button class="alt" id="su">${der ? 'Année 2026' : 'Mission suivante'}</button><button class="alt" id="at">${nomGarage()}</button>` : `<button id="at">${nomGarage()}</button>`}<button class="alt" id="re">Rejouer</button><button class="alt" id="mi">Missions</button></div>`, m.id);
  clic('an', () => analyse(i, () => der ? carnet() : brief(i + 1), der ? 'Voir le carnet' : 'Mission suivante')); clic('su', () => der ? commencer('sansfin') : brief(i + 1)); for (const b of ['at', 'np']) clic(b, () => apres(gagne && !der ? () => brief(i + 1) : missions)); clic('re', () => commencer(i)); clic('mi', missions);
}
/* ---------- constellation ---------- */
const PRIX_SAT = [300, 800, 1600], prixSat = n => Math.round(120 * 1.6 ** n / 10) * 10;
const flotteStat = n => ({ champ: .13 + .012 * n, tour: .42 + .07 * n, scan: 16 + 11 * n, soute: n > 2 ? 2 : 1 });
function creerFlotte() {
  (S.flotte || []).forEach(f => scene.remove(f.g, f.a)); S.flotte = [];
  if (S.tuto >= 0) return;
  sauv.flotte.forEach((f, i) => {
    const P = pos(0, enLL(S.J.P)[1] + 75 + i * 105), nord = cap(P, V(0, 1, 0)), c = CAPTEURS.find(x => x.id === f.c), st = flotteStat(f.n);
    const g = sat.clone(); g.children.filter(x => x.isSprite || x.name === 'pieces').forEach(x => g.remove(x)); g.scale.setScalar(.75); scene.add(g);
    const a = new T.Mesh(new T.RingGeometry(.96, 1, 48), new T.MeshBasicMaterial({ color: c.coul, transparent: true, opacity: .6, side: T.DoubleSide, depthWrite: false })); a.scale.setScalar(st.champ * R); scene.add(a);
    S.flotte.push({ P, F: nord.applyAxisAngle(P, 8.6 * DEG), c: f.c, nom: `${c.nom} ${i + 1}`, coul: c.coul, st, mem: [], g, a }); // inclinaison de 98,6°, celle de Sentinel-2
  });
}
function pasFlotte(dt) {
  for (const f of S.flotte) {
    // l'équipe au sol programme chaque satellite vers le danger adapté le plus proche
    let but = null, dm = 9; if (f.mem.length < f.st.soute) for (const e of S.ev) if (e.etat === 'actif' && e.type !== 'epave' && !voit(e, f.c) && !S.flotte.some(x => x !== f && x.but === e)) { const d = f.P.angleTo(e.P); if (d < dm) { dm = d; but = e; } }
    f.but = but; if (but && dm > .02) { const c = cap(f.P, but.P), a = Math.atan2(-c.dot(f.P.clone().cross(f.F)), c.dot(f.F)); f.F.applyAxisAngle(f.P, -clamp(a, -f.st.tour * dt, f.st.tour * dt)); }
    avance(f, .1 * dt); for (const v of [f.P, f.F]) v.applyAxisAngle(V(0, 1, 0), -dt * .008); // la Terre tourne sous l'orbite
    f.mem = f.mem.filter(e => e.etat === 'releve');
    for (const e of S.ev) if (e.etat === 'actif' && e.type !== 'epave' && f.mem.length < f.st.soute && f.P.angleTo(e.P) < f.st.champ && !voit(e, f.c)) {
      e.scan += f.st.scan * dt; if (e.scan >= 100) { e.scan = 100; e.etat = 'releve'; f.mem.push(e); f.t = 0; toast('Relevé de ta constellation', `${f.nom} : ${e.nom}`); bip([590, 740], 'sine', .06); photo(e); }
    }
    if (f.mem.length) { f.t += dt; if (f.t > 14 || stations.some(s => !s.off && f.P.angleTo(s.P) < .16)) { f.t = 0; transmettre(f.mem.shift(), .6, f.nom); S.aide_++; } }
  }
}
function dessinFlotte(jeu) {
  for (const f of S.flotte || []) {
    f.g.visible = f.a.visible = jeu; const x = f.P.clone().cross(f.F); f.g.position.copy(f.P).multiplyScalar(R + ALT + 2); f.g.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(x, f.P, f.F));
    f.a.position.copy(f.P).multiplyScalar(R + .8); f.a.quaternion.setFromUnitVectors(V(0, 0, 1), f.P);
  }
}
const ongletsAtelier = a => `<div class="onglets"><button id="oSat" aria-pressed="${a === 0}">Ton satellite</button><button id="oFlo" aria-pressed="${a === 1}">Constellation</button></div>`;
function flotte(retour) {
  S.briefG = null; const L = sauv.flotte, p = PRIX_SAT[L.length];
  feuille(`${entete('sat', 'Constellation', 'Des satellites qui travaillent seuls pendant que tu pilotes', `<div class="credits"><b>${fr(sauv.credits)}</b>crédits</div>`)}
  <div class="corps">${ongletsAtelier(1)}<p>Chacun part sur l’orbite inclinée de Sentinel-2, puis se dirige vers les dangers adaptés à son capteur. Ses alertes rapportent 60 % des crédits. Choisis des capteurs qui se complètent.</p>
  ${L.map((f, i) => { const s = flotteStat(f.n), max = f.n >= 5; return `<div class="cube"><div><h3>Satellite ${i + 1}</h3><small>Niveau ${f.n} sur 5, ${fr(Math.round(s.champ * 2 * 637.1) * 10)} km de large, ${s.soute} relevé${s.soute > 1 ? 's' : ''} à bord</small></div><div class="choixc" role="group" aria-label="Capteur du satellite ${i + 1}">${CAPTEURS.map(c => `<button id="f${i}-${c.id}" aria-pressed="${f.c === c.id}">${c.nom}</button>`).join('')}</div>${max ? '<div class="max">Niveau max</div>' : `<button id="fu${i}" ${sauv.credits < prixSat(f.n) ? 'disabled' : ''} aria-label="Améliorer le satellite ${i + 1} pour ${prixSat(f.n)} crédits">${fr(prixSat(f.n))}</button>`}</div>`; }).join('')}
  ${p ? `<div class="rang"><button id="fa" ${sauv.credits < p ? 'disabled' : ''}>Lancer ${L.length ? 'un autre satellite' : 'ton premier satellite'} pour ${fr(p)} crédits</button></div>` : '<p><b>Constellation complète.</b></p>'}</div>
  <div class="pied"><button class="alt" id="r">Retour</button></div>`);
  const re = () => { garder(); const y = $('feuille').scrollTop; flotte(retour); $('feuille').scrollTop = y; };
  L.forEach((f, i) => { CAPTEURS.forEach(c => clic(`f${i}-${c.id}`, () => { f.c = c.id; re(); })); clic('fu' + i, () => { const q = prixSat(f.n); if (sauv.credits < q || f.n >= 5) return; sauv.credits -= q; f.n++; re(); bip([523, 784]); }); });
  clic('fa', () => { if (sauv.credits < p) return; sauv.credits -= p; L.push({ c: CAPTEURS[(L.length * 2 + 2) % 4].id, n: 1 }); re(); bip([523, 659, 784, 1046]); });
  clic('oSat', () => atelier(retour)); clic('r', retour);
}

/* ---------- pièces du satellite ---------- */
const reussies = () => MISSIONS.filter(m => sauv.etoiles[m.id]).length;
const eq = id => sauv.equip[PIECES.find(p => p.id === id).f] === id; // pièce montée ?
const capacite = () => Math.min(12, 2 + reussies()), cout = () => PIECES.reduce((s, p) => s + (eq(p.id) ? p.cout : 0), 0);
const famOuverte = f => reussies() >= FAMILLES.find(x => x[0] === f)[2];
const aChoisir = () => { const reste = PIECES.filter(p => famOuverte(p.f) && !sauv.pieces.includes(p.id)).length; return Math.min(reste, reussies() + sauv.dons - sauv.recus); };
function offre() { // une pièce sur deux ; l'offre reste la même tant qu'on n'a pas choisi
  if (sauv.offre.length && sauv.offre.every(i => !sauv.pieces.includes(i))) return sauv.offre;
  const libre = PIECES.filter(p => famOuverte(p.f) && !sauv.pieces.includes(p.id)), melange = L => L.map(x => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
  const neuve = FAMILLES.find(f => famOuverte(f[0]) && !sauv.pieces.some(i => PIECES.find(p => p.id === i).f === f[0]));
  const L = melange(neuve ? libre.filter(p => p.f === neuve[0]) : libre).slice(0, 2); sauv.offre = L.map(p => p.id); garder(); return sauv.offre;
}
const nomGarage = () => reussies() ? 'Garage' : 'Atelier';

let MAT = null;
function matieres() {
  const m = (color, o = {}) => new T.MeshStandardMaterial({ color, roughness: .45, metalness: .25, ...o });
  return MAT = MAT || { blanc: m('#e9eef1'), gris: m('#8d9aa3', { metalness: .6 }), noir: m('#141b21', { roughness: .25 }), orange: m('#e2701b'), jaune: m('#f0c22e'), cuivre: m('#c0703a', { metalness: .7 }), rouge: m('#d8432a'), pan: new T.MeshStandardMaterial({ map: TX.panneau, metalness: .3, roughness: .35, emissive: '#1b3a7a', emissiveIntensity: .35, side: T.DoubleSide }),
    bleu: new T.MeshBasicMaterial({ color: '#7fd8ff' }), vert: new T.MeshBasicMaterial({ color: '#7dffb0' }), feu: new T.MeshBasicMaterial({ color: '#ff5a36' }), violet: new T.MeshBasicMaterial({ color: '#c9a0ff' }), chaud: new T.MeshBasicMaterial({ color: '#ffe3b0' }),
    voile: new T.MeshStandardMaterial({ color: '#dfe7ee', metalness: .8, roughness: .3, side: T.DoubleSide, transparent: true, opacity: .55 }), coque: new T.MeshStandardMaterial({ color: '#ffcf6a', metalness: .6, roughness: .3, transparent: true, opacity: .38, side: T.DoubleSide }) };
}
const G = { b: (x, y, z) => new T.BoxGeometry(x, y, z), c: (a, b, h, n = 20) => new T.CylinderGeometry(a, b, h, n), s: (r, n = 18) => new T.SphereGeometry(r, n, n / 2 + 3), t: (r, e) => new T.TorusGeometry(r, e, 8, 28), d: (r, a) => new T.SphereGeometry(r, 24, 8, 0, 6.3, 0, a) };
// place de chaque famille sur le satellite, dans son propre repère
const ANCRE = { energie: [1.5, 0, 0], moteur: [0, -.1, -1.2], instrument: [0, -1.1, .2], protection: [0, .1, 1.3], experimental: [0, 1, .3] };
function meshPiece(id) { // chaque pièce, centrée sur son point d'attache
  const M = matieres(), g = new T.Group(), a = (geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const o = new T.Mesh(geo, mat); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); g.add(o); return o; }, q = Math.PI / 2;
  ({
    panneaux() { for (const c of [0, -3]) { a(G.c(.16, .16, 1.9), M.blanc, c, 0, 0, q); a(G.b(.2, .05, 3), M.pan, c, .12, 0); } },
    batterie() { for (const c of [-.68, -2.32]) { a(G.b(.3, .55, 1.1), M.noir, c, -.1, -.2); for (const z of [-.5, -.2, .1]) a(G.b(.32, .57, .08), M.jaune, c, -.1, z); } },
    rtg() { a(G.c(.07, .07, 1.3, 8), M.gris, -2.5, .1, -1, q); a(G.c(.26, .26, 1.3), M.noir, -2.5, .1, -2.1, q); for (let i = 0; i < 6; i++) a(G.b(.9, .04, 1.2), M.gris, -2.5, .1, -2.1, 0, 0, i * 1.047); a(G.c(.14, .14, .06), M.feu, -2.5, .1, -2.78, q); },
    suiveur() { for (const c of [-.42, -2.58]) { a(G.s(.27), M.cuivre, c, 0, 0); a(G.t(.36, .06), M.jaune, c, 0, 0, 0, q); } },
    ionique() { a(G.c(.5, .58, .6), M.gris, 0, 0, -.15, q); a(G.t(.5, .08), M.cuivre, 0, 0, -.46); a(G.c(.42, .42, .05), M.bleu, 0, 0, -.45, q); },
    gyros() { for (const [x, y] of [[-.42, .3], [.42, .3], [-.42, -.42], [.42, -.42]]) { a(G.s(.24), M.blanc, x, y, -.12); a(G.t(.3, .05), M.cuivre, x, y, -.12, x, y * 2); } },
    hydrazine() { for (const x of [-.45, .45]) { a(G.s(.4), M.orange, x, .12, -.1); a(G.c(.1, .3, .5), M.noir, x, -.05, -.72, q); } },
    roues() { [[0, 0, 0], [q, 0, 0], [0, 0, q]].forEach((r, i) => { a(G.c(.34, .34, .13, 28), M.gris, (i - 1) * .62, .05, -.15, ...r); a(G.c(.1, .1, .2), M.jaune, (i - 1) * .62, .05, -.15, ...r); }); },
    radar() { a(G.b(5.4, .1, 1.1), M.blanc, 0, -.35, 0); for (let i = -4; i <= 4; i++) a(G.b(.5, .04, .96), M.cuivre, i * .59, -.42, 0); a(G.b(.4, .5, .4), M.gris, 0, 0, 0); },
    camera() { a(G.c(.58, .62, 1.5, 28), M.noir, 0, -.45, .25); a(G.c(.64, .64, .12, 28), M.blanc, 0, -1.18, .25); a(G.c(.5, .5, .04, 28), M.bleu, 0, -1.2, .25); },
    refroidi() { a(G.c(.34, .46, 1), M.cuivre, 0, -.35, .25); a(G.c(.3, .3, .05), M.feu, 0, -.88, .25); for (const c of [-1, 1]) a(G.b(.06, .9, 1.3), M.blanc, c * .85, -.05, 0, 0, 0, c * .35); },
    spectro() { a(G.b(1.2, .6, .9), M.blanc, 0, -.2, .1); a(G.b(1, .06, .12), M.noir, 0, -.52, .1); [M.violet, M.bleu, M.vert, M.jaune, M.feu].forEach((m, i) => a(G.b(.16, .06, .3), m, -.4 + i * .2, -.52, .36)); },
    angle() { a(G.c(.6, .5, .5, 28), M.noir, 0, -.1, .2); const d = a(G.d(.66, 1.5), new T.MeshStandardMaterial({ color: '#5fa8d8', roughness: .08, metalness: .3 }), 0, -.3, .2); d.rotation.x = Math.PI; },
    ia() { a(G.b(1, .5, 1), M.noir, 0, -.15, .1); for (let x = -1; x < 2; x++) for (let z = -1; z < 2; z++) a(G.b(.17, .04, .17), M.vert, x * .28, -.42, .1 + z * .28); },
    bouclier() { for (const [z, s] of [[.25, 1], [.6, 1.18]]) for (const [x, y] of [[0, 0], [1, 0], [-1, 0], [.5, .87], [-.5, .87], [.5, -.87], [-.5, -.87]]) a(G.c(.43 * s, .43 * s, .07, 6), z > .4 ? M.blanc : M.gris, x * .82 * s, y * .82 * s, z, q); },
    lidar() { a(G.c(.3, .36, .3), M.blanc, 0, .3, .1, q); a(G.d(.28, 1.6), M.feu, 0, .3, .24, q); a(G.t(.42, .05), M.gris, 0, .3, .16); },
    filet() { a(G.b(.9, .9, .35), M.gris, 0, 0, 0); for (const x of [-.28, .28]) for (const y of [-.28, .28]) a(G.c(.13, .13, .6), M.orange, x, y, .3, q); a(new T.SphereGeometry(.42, 8, 5), new T.MeshBasicMaterial({ color: '#ffffff', wireframe: true }), 0, 0, .55); },
    radio() { a(G.b(1.75, 1.65, 2.5), M.coque, 0, -.05, -1.3); for (const c of [-1, 1]) a(G.b(.08, 1.7, 2.55), M.jaune, c * .88, -.05, -1.3); },
    laser() { for (const c of [-.42, .42]) { a(G.c(.2, .26, .45), M.blanc, c, .1, -.1); a(G.c(.17, .17, .5), M.noir, c, .45, 0, .8); a(G.c(.13, .13, .04), M.vert, c, .63, .18, .8); } },
    essaim() { for (let i = 0; i < 4; i++) { const o = new T.Group(); const c = new T.Mesh(G.b(.34, .34, .34), M.blanc), p = new T.Mesh(G.b(1, .03, .3), M.pan); o.add(c, p); o.userData.n = i; o.position.set(Math.cos(i * 1.57) * 1.5, .7, Math.sin(i * 1.57) * 1.5); g.add(o); } a(G.b(.7, .3, .7), M.gris, 0, 0, 0); },
    antenne() { a(G.c(.06, .06, .9, 8), M.gris, 0, .3, 0); const d = a(G.d(1.5, 1), M.cuivre.clone(), 0, 2.1, 0); d.material.side = T.DoubleSide; d.rotation.x = Math.PI; for (let i = 0; i < 8; i++) a(G.b(.03, .03, 1.3), M.blanc, Math.sin(i * .785) * .62, .95, Math.cos(i * .785) * .62, -.5 * Math.cos(i * .785), i * .785, 0).rotation.set(-.55, i * .785, 0, 'YXZ'); },
    cristal() { a(new T.OctahedronGeometry(.42), M.bleu, 0, .4, 0); for (const y of [0, .8]) a(G.t(.45, .05), M.blanc, 0, y, 0, q); },
    voile() { const s = 2.3; for (let i = 0; i < 4; i++) { const f = new T.BufferGeometry(); f.setAttribute('position', new T.Float32BufferAttribute([0, 0, 0, s, 0, s, -s, 0, s], 3)); f.computeVertexNormals(); a(f, M.voile, 0, .7, 0, 0, i * q); a(G.b(.05, .05, s * 1.41), M.gris, Math.sin(i * q + .785) * s * .7, .7, Math.cos(i * q + .785) * s * .7, 0, i * q + .785); } a(G.c(.14, .14, .7), M.gris, 0, .35, 0); },
  })[id](); return g;
}
function habiller() { // remet sur le satellite ses pièces et sa peinture
  if (sat.pieces) sat.remove(sat.pieces); const g = sat.pieces = new T.Group(); g.name = 'pieces';
  for (const p of PIECES) if (eq(p.id) && !(gar.pose && gar.pose.id === p.id)) { const m = meshPiece(p.id); m.position.set(...ANCRE[p.f]); m.name = p.id; g.add(m); }
  sat.add(g); sat.or.color.set(PEINTURES[sauv.peint][1]); const large = eq('panneaux') && !(gar.pose && gar.pose.id === 'panneaux');
  sat.ailes.forEach(a => { a.scale.z = large ? 1.75 : 1; a.children.slice(1).forEach((p, i) => p.visible = i < 2 + Math.ceil(niv('panneaux') / 2)); });
}
function animPieces() {
  const e = sat.pieces && sat.pieces.getObjectByName('essaim'); if (e) for (const o of e.children) if (o.userData.n !== undefined) { const a = o.userData.n * 1.57 + S.tps * .6; o.position.set(Math.cos(a) * 1.6, .7 + Math.sin(a * 2) * .25, Math.sin(a) * 1.6); }
  sat.ailes.forEach(a => a.rotation.x = eq('suiveur') ? -.35 + Math.sin(S.tps * .5) * .45 : -.35);
}

/* ---------- station spatiale ---------- */
const gar = { t: 9, pose: null, rx: .35, ry: -.5, famille: 'energie' }; let gare = null;
function creerGare() {
  const M = matieres(); gare = new T.Group(); gare.P = pos(0, 0); gare.F = V(); gare.etages = [];
  const etage = () => { const g = new T.Group(); gare.add(g); gare.etages.push(g); return g; }, q = Math.PI / 2;
  const add = (g, geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) => { const o = new T.Mesh(geo, mat); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); g.add(o); return o; };
  const b = etage(); // cœur : module d'habitation, poutre, quai d'arrimage
  add(b, G.c(2.1, 2.1, 9, 28), M.blanc, 0, -6.4, -1, q); add(b, G.c(1.5, 2.1, 1.2, 28), M.gris, 0, -6.4, 4.1, q); add(b, G.c(2.1, 1.5, 1.2, 28), M.gris, 0, -6.4, -6.1, q);
  for (const z of [-4, -1, 2]) add(b, G.t(2.13, .1), M.gris, 0, -6.4, z); for (let i = 0; i < 5; i++) { add(b, G.c(.3, .3, .1), M.chaud, 1.62, -5.05, -4 + i * 1.6, 0, 0, -.85); add(b, G.c(.3, .3, .1), M.chaud, -1.62, -5.05, -4 + i * 1.6, 0, 0, .85); }
  add(b, G.b(9, .35, 7), M.gris, 0, -3.4, 0); add(b, G.b(8.4, .1, 6.4), M.noir, 0, -3.2, 0); for (const x of [-4.2, 4.2]) add(b, G.b(.25, .14, 6.6), M.jaune, x, -3.16, 0); for (const z of [-3.2, 3.2]) add(b, G.b(8.6, .14, .25), M.jaune, 0, -3.16, z);
  add(b, G.t(1.5, .12), M.chaud, 0, -3.12, 0, q); add(b, G.c(.35, .6, 1.2), M.gris, 0, -2.6, 0);
  for (let i = -5; i <= 5; i++) { add(b, G.b(.12, 1.3, .12), M.gris, i * 1.5, -8.9, -1); add(b, G.b(.09, 1.9, .09), M.gris, i * 1.5 + .7, -8.9, -1, 0, 0, i % 2 ? .85 : -.85); } for (const y of [-8.3, -9.5]) add(b, G.b(16.5, .14, .14), M.gris, 0, y, -1); add(b, G.c(.5, .5, 1), M.gris, 0, -8.2, -1);
  const e1 = etage(); // énergie : quatre grandes ailes solaires
  for (const x of [-1, 1]) { add(e1, G.b(4, .16, .16), M.gris, x * 10, -8.9, -1); for (const z of [-1, 1]) { add(e1, G.b(3.2, .06, 10), M.pan, x * 11.5, -8.9, -1 + z * 6.2, 0, 0, x * .22); add(e1, G.b(.14, .14, 11), M.blanc, x * 11.5, -8.85, -1 + z * 5.8); } }
  const e2 = etage(); // moteur : réservoirs et tuyères
  for (const x of [-1, 1]) { add(e2, G.s(1.15, 24), M.orange, x * 3.4, -6.4, -5.2); add(e2, G.c(.12, .12, 3), M.gris, x * 2, -6.4, -5.2, 0, 0, q); add(e2, G.c(.25, .8, 1.3), M.noir, x * 3.4, -6.4, -6.9, q); }
  const e3 = etage(); // instrument : laboratoire et grande antenne
  add(e3, G.c(1.6, 1.6, 5.5, 26), M.blanc, 5, -6.4, 1, 0, 0, q); add(e3, G.t(1.62, .1), M.cuivre, 4, -6.4, 1, 0, q); const d = add(e3, G.d(2, 1.05), M.blanc.clone(), 6.6, -2.9, 1); d.material.side = T.DoubleSide; d.rotation.set(Math.PI - .5, 0, .4); add(e3, G.c(.12, .2, 2.4), M.gris, 6.6, -4, 1); for (const z of [-.6, .6]) add(e3, G.c(.35, .35, .1), M.bleu, 5, -5, 1 + z * 1.4, z);
  const e4 = etage(); // protection : hangar autour du quai
  for (const z of [-3.2, 0, 3.2]) { if (z < 3) for (const x of [-1, 1]) add(e4, G.b(.28, 7, .28), M.blanc, x * 5.6, .1, z); add(e4, G.b(11.5, .28, .28), M.blanc, 0, 3.6, z); add(e4, G.b(2.4, .1, .16), M.chaud, 0, 3.4, z); } add(e4, G.b(.12, 5, 6.8), M.voile, -5.7, .3, 0); for (const x of [-3.7, 3.7]) add(e4, G.b(3.6, .14, 6.8), M.blanc, x, 3.75, 0);
  const e5 = etage(); // expérimental : anneau tournant
  gare.anneau = new T.Group(); gare.anneau.position.set(-5.6, -6.4, 1); e5.add(gare.anneau); add(gare.anneau, G.t(2.6, .42), M.blanc, 0, 0, 0, 0, q); for (let i = 0; i < 6; i++) { add(gare.anneau, G.b(.16, 2.5, .16), M.gris, 0, Math.cos(i * 1.047) * 1.3, Math.sin(i * 1.047) * 1.3, i * 1.047); add(gare.anneau, G.b(.3, .5, .5), M.violet, .35, Math.cos(i * 1.047) * 2.6, Math.sin(i * 1.047) * 2.6, i * 1.047); } add(e5, G.c(.7, .7, 4, 20), M.gris, -3.6, -6.4, 1, 0, 0, q);
  // bras robotisé
  const br = gare.bras = new T.Group(); gare.add(br); br.base = V(-4.4, -3, -2.4); add(br, G.c(.55, .75, .7), M.gris, -4.4, -3, -2.4);
  br.a = add(br, G.c(.26, .26, 1), M.blanc, 0, 0, 0); br.b = add(br, G.c(.21, .21, 1), M.blanc, 0, 0, 0); br.c = add(br, G.s(.42), M.jaune, 0, 0, 0); br.d = add(br, G.s(.34), M.jaune, 0, 0, 0); br.pince = [-1, 1].map(() => add(br, G.b(.12, .7, .24), M.noir, 0, 0, 0)); br.bout = V(-3, 1, -3);
  gare.lampe = new T.PointLight('#ffe6bd', 0, 40, 1.2); gare.lampe.position.set(2.5, 3.2, 4); gare.add(gare.lampe);
  gare.visible = false; scene.add(gare);
}
const etagesOuverts = () => FAMILLES.filter(f => famOuverte(f[0])).length;
function placerGare() { const m = new T.Matrix4().makeBasis(gare.P.clone().cross(gare.F), gare.P, gare.F); gare.quaternion.setFromRotationMatrix(m); const n = etagesOuverts(); gare.etages.forEach((e, i) => e.visible = i <= n); gare.anneau.rotation.x += .004; }
function bras(but) { // deux segments articulés qui rejoignent un point
  const B = gare.bras, L = 4.6, A = B.base, v = but.clone().sub(A), d = Math.min(v.length(), L * 1.98), u = v.normalize(), fin = A.clone().addScaledVector(u, d), haut = V(-.5, 1, -.35).addScaledVector(u, -V(-.5, 1, -.35).dot(u)).normalize(), c = A.clone().addScaledVector(u, d / 2).addScaledVector(haut, Math.sqrt(L * L - d * d / 4));
  const tige = (o, p, q) => { o.position.copy(p).add(q).multiplyScalar(.5); o.scale.y = p.distanceTo(q); o.quaternion.setFromUnitVectors(V(0, 1, 0), q.clone().sub(p).normalize()); };
  tige(B.a, A, c); tige(B.b, c, fin); B.c.position.copy(c); B.d.position.copy(fin); const w = fin.clone().sub(c).normalize(), t = w.clone().cross(V(0, 0, 1)).normalize();
  B.pince.forEach((p, i) => { p.position.copy(fin).addScaledVector(w, .4).addScaledVector(t, (i ? 1 : -1) * .24); p.quaternion.setFromUnitVectors(V(0, 1, 0), w); });
}
const lisse = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
function dessinGarage(dt) {
  const D = gar.duree, t = gar.t = Math.min(D + 1, gar.t + dt), k = clamp(t / D, 0, 1), port = innerWidth < 820, M = gare.matrix;
  avance(gare, dt * .006); placerGare(); gare.scale.setScalar(1); gare.position.copy(gare.P).multiplyScalar(R + ALT + 3); gare.visible = true; gare.updateMatrixWorld();
  // approche, prise par le bras, pose sur le quai
  const app = 1 - (1 - clamp(k / .58, 0, 1)) ** 3, pose = lisse((k - .76) / .2), loc = V(0, 5.5 - 4 * app - 1.5 * pose, -46 + 46 * app); if (loc.y < .01) loc.y = 0;
  if (gar.pose) { gar.pose.t += dt / 1.5; } const p = gar.pose, prise = V(0, .95, 0).add(loc), repos = V(-6.6, .6, -3);
  let but; if (k < 1) but = repos.clone().lerp(prise, lisse((k - .5) / .24)); else if (p) { const a = V(...ANCRE[p.f]).applyEuler(sat.rotGar), st = V(-7.2, -2.4, 1.5); but = p.t < .3 ? repos.clone().lerp(st, lisse(p.t / .3)) : p.t < .8 ? st.clone().lerp(a, lisse((p.t - .3) / .5)) : a.clone().lerp(repos, lisse((p.t - .8) / .3)); if (p.g) { p.g.position.copy(p.t < .3 ? st : but); p.g.rotation.copy(sat.rotGar); } if (p.t >= .8 && p.g) { gare.remove(p.g); p.g = null; const id = p.id; p.id = ''; habiller(); gar.eclat = 1; bip([523, 784, 1046], 'sine', .07); p.id = id; } if (p.t >= 1.1) gar.pose = null; } else but = repos;
  (gar.bout = gar.bout || but.clone()).lerp(but, Math.min(1, dt * (p ? 14 : 9))); bras(gar.bout);
  sat.rotGar = new T.Euler(gar.rx * lisse((k - .8) / .2), gar.ry * lisse((k - .8) / .2), 0, 'YXZ');
  sat.position.copy(loc).applyMatrix4(gare.matrixWorld); sat.quaternion.copy(gare.quaternion).multiply(new T.Quaternion().setFromEuler(sat.rotGar)); sat.flamme.scale.setScalar(k < .5 ? 2.5 + Math.sin(t * 30) * .6 : .01); animPieces();
  // caméra : de loin vers le quai ; le satellite reste visible à côté du panneau
  const z = lisse(k / .85), rec = port ? 1.35 : 1, cp = V(24 - 16.2 * z, 9 - 5 * z, -20 + 30.5 * z); cp.multiplyScalar(rec); const vise = loc.clone().multiplyScalar(1 - z).multiplyScalar(.55).add(V(0, -.7 * z, 0));
  cam.up.copy(gare.P); cam.position.copy(cp.applyMatrix4(gare.matrixWorld)); cam.lookAt(vise.applyMatrix4(gare.matrixWorld));
  const w = innerWidth, h = innerHeight, dec = lisse((k - .85) / .15); if (port) cam.setViewOffset(w, h, 0, h * .25 * dec, w, h); else cam.setViewOffset(w, h, Math.min(225, w * .2) * dec, 0, w, h); cam.updateMatrixWorld();
  soleil.copy(gare.P).multiplyScalar(.75).addScaledVector(gare.P.clone().cross(gare.F), .75).addScaledVector(gare.F, .55).normalize(); scene.getObjectByName('lum').position.copy(soleil).multiplyScalar(500); scene.getObjectByName('disque').position.copy(soleil).multiplyScalar(1300);
  gar.eclat = Math.max(0, (gar.eclat || 0) - dt * 1.8); gare.lampe.intensity = 26 * lisse((k - .8) / .12) + 60 * gar.eclat;
  anneau.visible = faisceau.visible = mire.visible = false; for (const s of stations) s.g.visible = false;
  if (k >= 1 && !gar.ouvert) { gar.ouvert = true; sauv.arrimages = (sauv.arrimages || 0) + 1; garder(); bip([392, 523, 784], 'sine', .08); panneauGarage(); }
  $('points').hidden = !gar.ouvert || !$('feuille').hidden || !!gar.pose; if (!$('points').hidden) for (const b of $('points').children) { const v = V(...ANCRE[b.dataset.f]).applyEuler(sat.rotGar); if (b.dataset.f === 'energie') v.set(3.4, 0, 0).applyEuler(sat.rotGar); v.applyMatrix4(gare.matrixWorld).project(cam); b.style.transform = `translate(${(v.x + 1) * w / 2 - 13}px,${(1 - v.y) * h / 2 - 13}px)`; }
  rend.render(scene, cam); if (S.sale) { const o = $('ov'); o.getContext('2d').clearRect(0, 0, o.width, o.height); S.sale = false; }
}
function garage(retour, opt = {}) { // opt.prev : prévisions de la mission à venir ; opt.vite : sans l'arrimage
  if (!reussies()) return atelier(retour);
  const deja = S.mode === 'garage'; S.mode = 'garage'; S.briefG = null; Object.assign(gar, { retour, prev: opt.prev || null, onglet: opt.onglet || 0 }); if (opt.famille) gar.famille = opt.famille; if (!famOuverte(gar.famille)) gar.famille = 'energie';
  $('accueil').hidden = $('feuille').hidden = true; $('garage').hidden = false; if (!sauv.pieces.some(i => PIECES.find(p => p.id === i).f === gar.famille)) { const q = sauv.pieces[0]; if (q) gar.famille = PIECES.find(p => p.id === q).f; }
  if (!deja) { S.ev.forEach(oter); S.debris.forEach(d => scene.remove(d.m)); (S.flotte || []).forEach(f => scene.remove(f.g, f.a)); S.ev = []; S.debris = []; S.flotte = []; S.gareOk = false; gare.P.copy(pos(18, alea(-30, 60))); gare.F.copy(cap(gare.P, pos(30, enLL(gare.P)[1] + 80))); gar.duree = sauv.arrimages ? 3.2 : 5.6; gar.t = opt.vite || calme ? gar.duree : 0; gar.ouvert = false; gar.pose = null; gar.bout = null; gar.rx = .35; gar.ry = -.5; habiller(); }
  else habiller();
  if (gar.ouvert) panneauGarage(); else { $('pg').hidden = true; $('passer').hidden = false; $('gtitre').hidden = false; $('gtitre').innerHTML = `<b>Arrimage</b>${sauv.arrimages ? '' : 'Ta station spatiale t’attend. Elle grandira avec tes missions.'}`; if (gar.t < gar.duree) bip([196, 262, 330], 'sine', .06, .5); }
}
function quitterGarage() { const f = gar.retour; if (gar.pose) { if (gar.pose.g) gare.remove(gar.pose.g); gar.pose = null; habiller(); } $('garage').hidden = true; cam.clearViewOffset(); gare.visible = false; S.mode = 'menu'; f(); }
const lignePrev = p => `<ul class="prev">${p.lignes.map(l => `<li><b>${l[0]}</b><span>${l[1]}</span></li>`).join('')}</ul>`;
function panneauGarage(garde) {
  const d = $('pg'), y = garde ? d.scrollTop : 0, n = aChoisir(), c = cout(), cp = capacite(), fam = FAMILLES.find(f => f[0] === gar.famille), L = PIECES.filter(p => p.f === gar.famille && sauv.pieces.includes(p.id)); $('passer').hidden = $('gtitre').hidden = true; d.hidden = false;
  const total = PIECES.filter(p => p.f === gar.famille).length;
  const pieces = () => `${gar.prev ? `<details class="bprev" ${(gar.plie === undefined ? innerWidth > 819 : !gar.plie) ? 'open' : ''}><summary>Prévisions : ${gar.prev.titre}</summary>${lignePrev(gar.prev)}</details>` : ''}
    <div class="nrj"><span>Puissance utilisée</span><b>${c} sur ${cp}</b><i role="img" aria-label="${c} sur ${cp}">${Array.from({ length: cp }, (_, i) => `<u class="${i < c ? 'p' : ''}"></u>`).join('')}</i></div>
    <div class="empl" role="group" aria-label="Emplacements">${FAMILLES.map(([id, nom, s]) => { const o = famOuverte(id), p = PIECES.find(p => p.id === sauv.equip[id]); return `<button data-f="${id}" aria-pressed="${id === gar.famille}" ${o ? '' : 'disabled'}><b>${nom}</b><small>${o ? p ? p.nom : 'Vide' : `${s} missions réussies`}</small></button>`; }).join('')}</div>
    <div class="lp"><h3>${fam[1]}</h3><p class="pt">${L.length} pièce${L.length > 1 ? 's' : ''} sur ${total}. Une seule à la fois dans cet emplacement.</p>${L.map(p => { const m = eq(p.id), av = PIECES.find(x => x.f === p.f && eq(x.id)), trop = !m && c - (av ? av.cout : 0) + p.cout > cp; return `<article class="${m ? 'mis' : ''}"><img data-p="${p.id}" alt=""><div><h4>${p.nom}</h4><p>${p.plus}.</p><p class="moins">${p.moins}.</p></div><div class="act"><span class="c">Puissance : ${p.cout}</span><button data-m="${p.id}" class="${m ? 'alt' : ''}" ${trop ? 'disabled' : ''}>${m ? 'Retirer' : trop ? 'Trop gourmand' : 'Installer'}</button></div></article>`; }).join('') || '<p>Aucune pièce pour cet emplacement. Tu en choisis une à chaque mission réussie pour la première fois.</p>'}</div>`;
  const peinture = () => `<div class="pots">${PEINTURES.map(([nom, coul, g], i) => { const o = grade().i >= g; return `<button data-c="${i}" aria-pressed="${i === sauv.peint}" ${o ? '' : 'disabled'}><i style="background:${coul}"></i><span><b>${nom}</b><small>${o ? i === sauv.peint ? 'Sur ton satellite' : 'Disponible' : `Grade « ${GRADES[g][1]} »`}</small></span></button>`; }).join('')}</div>`;
  d.innerHTML = `<div class="gt"><h2>Garage</h2><div class="credits"><b>${fr(sauv.credits)}</b>crédits</div></div>
    ${n ? `<button id="gch">Choisir une pièce${n > 1 ? `, ${n} en attente` : ''}</button>` : ''}
    <div class="onglets"><button id="g0" aria-pressed="${gar.onglet === 0}">Pièces</button><button id="g1">Améliorations</button><button id="g2">Constellation</button><button id="g3" aria-pressed="${gar.onglet === 3}">Peinture</button></div>
    ${gar.onglet === 3 ? peinture() : pieces()}<div class="gp"><button id="gq" class="${gar.prev ? '' : 'alt'}">${gar.prev ? 'Retour à la mission' : 'Quitter la station'}</button></div>`;
  const det = d.querySelector('details'); if (det) det.firstElementChild.onclick = () => { gar.plie = det.open; };
  d.scrollTop = y; d.querySelectorAll('img[data-p]').forEach(c => imagePiece(c, c.dataset.p));
  const re = () => garage(gar.retour, { prev: gar.prev }), tous = (s, f) => d.querySelectorAll(s).forEach(b => b.onclick = () => { bip([600]); f(b); });
  clic('gch', () => choix(re)); clic('g0', () => { gar.onglet = 0; panneauGarage(); }); clic('g1', () => atelier(re)); clic('g2', () => flotte(re)); clic('g3', () => { gar.onglet = 3; panneauGarage(); }); clic('gq', quitterGarage);
  tous('[data-f]', b => { gar.famille = b.dataset.f; panneauGarage(true); if (innerWidth < 820) d.querySelector('.lp').scrollIntoView({ block: 'start', behavior: calme ? 'auto' : 'smooth' }); }); tous('[data-c]', b => { sauv.peint = +b.dataset.c; garder(); habiller(); gar.eclat = .6; panneauGarage(true); });
  tous('[data-m]', b => monter(b.dataset.m));
  $('points').innerHTML = FAMILLES.filter(f => famOuverte(f[0])).map(f => `<button data-f="${f[0]}" aria-label="Emplacement ${f[1]}" aria-pressed="${f[0] === gar.famille}">${sauv.equip[f[0]] ? '' : '+'}</button>`).join(''); $('points').querySelectorAll('button').forEach(b => b.onclick = () => { bip([600]); gar.famille = b.dataset.f; gar.onglet = 0; panneauGarage(true); });
}
function monter(id) {
  const p = PIECES.find(x => x.id === id), av = PIECES.find(x => x.f === p.f && eq(x.id)); if (gar.pose && gar.pose.g) { gare.remove(gar.pose.g); } gar.pose = null;
  if (eq(id)) delete sauv.equip[p.f]; else { if (cout() - (av ? av.cout : 0) + p.cout > capacite()) return; sauv.equip[p.f] = id; if (!calme) { const g = meshPiece(id); g.position.set(-7.2, -2.4, 1.5); gare.add(g); gar.pose = { id, f: p.f, t: 0, g }; } else gar.eclat = 1; }
  garder(); habiller(); panneauGarage(true);
}
const VIGN = {};
function imagePiece(im, id) { // photo d'une pièce seule, gardée en mémoire
  const w = im.clientWidth, h = im.clientHeight; if (!w || !rend) return; const cle = [id, w, h].join(); if (VIGN[cle]) { im.src = VIGN[cle]; return; } const cv = document.createElement('canvas'); const sc = new T.Scene(), m = meshPiece(id); if (['panneaux', 'batterie', 'suiveur'].includes(id)) m.children.filter(c => c.position.x < -1.2).forEach(c => m.remove(c)); const e = rend.getPixelRatio(), gl = $('gl'), bo = new T.Box3().setFromObject(m), ce = bo.getCenter(V()), r = Math.min(3.2, bo.getSize(V()).length() / 2);
  m.position.sub(ce); const g = new T.Group(); g.add(m); g.rotation.set(id === 'panneaux' ? 1.05 : id === 'radar' || PIECES.find(p => p.id === id).f === 'instrument' ? -.55 : PIECES.find(p => p.id === id).f === 'moteur' ? .3 : .55, PIECES.find(p => p.id === id).f === 'moteur' ? 2.5 : -.6, 0); sc.add(g); sc.background = new T.Color('#0f2a3d');
  const l = new T.DirectionalLight('#fff4e2', 4); l.position.set(-4, 6, 7); const f = new T.DirectionalLight('#5fa8ff', 1.8); f.position.set(6, -3, 2); sc.add(l, f, new T.AmbientLight('#9fc0e0', 1.2));
  const c = new T.PerspectiveCamera(28, w / h, .1, 100); c.position.z = r / Math.sin(14 * DEG) * Math.max(.92, h / w); rend.setViewport(0, 0, w, h); rend.setScissor(0, 0, w, h); rend.setScissorTest(true); rend.render(sc, c);
  cv.width = w * e; cv.height = h * e; cv.getContext('2d').drawImage(gl, 0, gl.height - h * e, w * e, h * e, 0, 0, w * e, h * e); im.src = VIGN[cle] = cv.toDataURL('image/jpeg', .9); rend.setScissorTest(false); rend.setViewport(0, 0, innerWidth, innerHeight);
}
function choix(suite) { // une nouvelle pièce, parmi deux
  const n = aChoisir(); if (n <= 0) return suite(); const L = offre().map(i => PIECES.find(p => p.id === i)); S.briefG = null;
  feuille(`<div class="corps"><div><h2>${L.length > 1 ? 'Choisis une pièce' : 'Nouvelle pièce'}</h2><p>${L.length > 1 ? 'L’autre pourra revenir plus tard.' : 'C’est la dernière disponible pour l’instant.'}${n > 1 ? ` Il t’en reste ${n} à choisir.` : ''}</p></div>
  <div class="deux">${L.map(p => `<article><img data-p="${p.id}" alt=""><div><small>Emplacement ${FAMILLES.find(f => f[0] === p.f)[1].toLowerCase()}, puissance ${p.cout}</small><h3>${p.nom}</h3><p><b>${p.plus}.</b></p><p>${p.moins}.</p><p class="pt">En vrai : ${p.vrai}.</p></div><button id="p-${p.id}">Prendre</button></article>`).join('')}</div></div>`);
  $('dans').querySelectorAll('img[data-p]').forEach(c => imagePiece(c, c.dataset.p));
  L.forEach(p => clic('p-' + p.id, () => { sauv.pieces.push(p.id); sauv.recus++; sauv.offre = []; gar.famille = p.f; garder(); bip([523, 659, 784, 1046]); choix(suite); }));
}

/* ---------- prévisions avant une mission ---------- */
const nuId = id => ({ volcans: 'direct', nettoyage: 'direct', jour: 'direct' })[id] || id;
const SAA = pos(-26, -50); // centre de l'Anomalie de l'Atlantique Sud
function prevoir(def, sites, date, mod) {
  const N = NUAGES[nuId(def.id)]; if (!N || !N.d) return null; const garde = [couverture, soleil.clone()]; couverture = N.d; placerSoleil(date, sites[0][2]);
  const P = sites.map(s => pos(s[1], s[2])), T_ = sites.map(s => s[3] || def.type), epave = T_[0] === 'epave', part = f => P.filter(f).length / P.length;
  const nuit = part(p => p.dot(soleil) < -.05), nu = part(p => nuageSur(p) > .4), loin = P.slice(1).reduce((a, p, i) => a + p.angleTo(P[i]), 0) / (P.length - 1) * 6371, st = P.reduce((a, p) => a + Math.min(...stations.map(s => s.P.angleTo(p))), 0) / P.length * 6371, saa = P.some(p => p.angleTo(SAA) < .5);
  const besoin = {}; if (!epave) P.forEach((p, i) => { const c = BON[T_[i]][0].find(c => c !== 'optique' || !cache({ P: p })) || 'micro'; besoin[c] = (besoin[c] || 0) + 1; }); [couverture] = garde; soleil.copy(garde[1]);
  const tri = Object.entries(besoin).sort((a, b) => b[1] - a[1]), km = v => fr(Math.round(v / 100) * 100) + ' km', deb = def.debris, B = new Set(), ok = (c, ...l) => c && l.forEach(x => B.add(x));
  ok(nuit >= .35, 'rtg', 'batterie'); ok(nuit < .35, 'panneaux', 'suiveur'); ok(nuit < .2, 'voile'); ok(loin > 5500, 'ionique', 'hydrazine'); ok(loin <= 5500, 'gyros', 'roues'); ok(deb >= 3, 'bouclier', 'lidar', 'filet'); ok(epave, 'filet', 'gyros'); ok(saa || mod === 'soleil', 'radio'); ok(!epave && deb < 3 && !saa && mod !== 'soleil', 'lidar');
  ok(st > 2400, 'antenne', 'laser'); ok(st <= 2400 || mod === 'memoire', 'cristal'); ok(tri.length > 2, 'ia'); ok(!epave && loin <= 5500, 'angle'); ok(sites.length >= 9, 'essaim'); if (tri[0]) ok(tri[0][1] / P.length >= .4, { optique: 'camera', thermique: 'refroidi', micro: 'radar', gaz: 'spectro' }[tri[0][0]]);
  const lignes = [['Lumière', nuit < .02 ? `Tous les ${epave ? 'objets' : 'sites'} au soleil` : `${Math.round(nuit * 100)} % des ${epave ? 'objets' : 'sites'} dans la nuit`]]; if (!epave) lignes.push(['Nuages', nu < .02 ? 'Ciel dégagé' : `${Math.round(nu * 100)} % des sites couverts`]);
  lignes.push(['Distances', `${km(loin)} d’${epave ? 'une épave à l’autre' : 'un site à l’autre'}`]); if (!epave) lignes.push(['Stations au sol', `à ${km(st)} des sites en moyenne`]); lignes.push(['Débris', deb >= 3 ? 'Nombreux' : deb === 2 ? 'Quelques-uns' : 'Rares']);
  if (tri.length) lignes.push(['Capteurs utiles', tri.map(([c, n]) => `${CAPTEURS.find(x => x.id === c).nom} ${n}`).join(', ')]); if (epave) lignes.push(['Cibles', 'Des épaves qui se déplacent']); if (saa) lignes.push(['Radiations', 'Anomalie de l’Atlantique Sud sur ta route']); if (mod) lignes.push(['Aléa', MODIFS[mod][0]]);
  return { titre: def.titre, lignes, bons: B };
}
const blocPrev = p => p && reussies() ? `<div class="bprev"><h3>Prévisions</h3>${lignePrev(p)}<p class="pt">Chaque pièce bien choisie rapporte 10 % de crédits en plus.</p></div>` : '';

/* ---------- passage à la station pendant une mission ---------- */
function lancerGare() {
  const on = S.gareOk = reussies() > 0 && S.tuto < 0; gare.visible = on; gare.lampe.intensity = 0; gar.pose = null; bras(V(-6.6, .6, -3)); S.tGare = 0; if (!on) return;
  const o = { P: S.J.P.clone(), F: S.J.F.clone() }; avance(o, 1.25); o.F.applyAxisAngle(o.P, 1.9); avance(o, .25); gare.P.copy(o.P);
  const la = Math.asin(clamp(o.P.y, -1, 1)), az = Math.asin(clamp(Math.cos(51.6 * DEG) / Math.max(.01, Math.cos(la)), -1, 1)), est = V(0, 1, 0).cross(o.P).normalize(), nord = o.P.clone().cross(est); gare.F.copy(est.multiplyScalar(Math.sin(az)).addScaledVector(nord, Math.cos(az)).normalize()); // 51,6°, comme la Station spatiale internationale
}
function pasGare(dt) {
  if (!S.gareOk) return; avance(gare, dt * .035); S.tGare = Math.max(0, S.tGare - dt); const d = gare.P.angleTo(S.J.P);
  if (d < .55 && !sauv.vuGare && S.tGare <= 0) { sauv.vuGare = true; garder(); toast('Ta station est en vue', 'Passe dessous pour faire le plein et déposer tes relevés'); }
  if (d < .085 && S.tGare <= 0 && (S.bat < stat.batMax() * .92 || S.mem.length)) {
    S.tGare = 45; S.bat = stat.batMax(); S.vide = false; const n = S.mem.length; S.serie = 1; for (const e of S.mem.slice()) transmettre(e, 1, 'ta station'); S.escales++; if (!n) toast('Ravitaillement', 'Batterie pleine'); bip([392, 523, 659, 784], 'sine', .1);
  }
}

/* ---------- album ---------- */
function photo(e) {
  const a = ALBUM[e.nom]; if (!a) return; const neuf = !sauv.album[e.nom], d = $('photo');
  if (neuf) { sauv.album[e.nom] = 1; sauv.credits += 10; garder(); }
  d.innerHTML = `<img src="${a[0]}" alt=""><b>${neuf ? 'Nouvelle photo, +10' : 'Image reçue'}</b><span>${a[1]}</span>`; d.classList.add('vu'); clearTimeout(photo.t); photo.t = setTimeout(() => d.classList.remove('vu'), 5200);
}
const ongletsCarnet = a => `<div class="onglets">${[['oAna', 'Analyses'], ['oAlb', 'Album'], ['oLab', 'Atelier d’image']].map(([i, n], k) => `<button id="${i}" aria-pressed="${k === a}">${n}</button>`).join('')}</div>`;
const lierCarnet = () => { clic('oAna', carnet); clic('oAlb', album); clic('oLab', () => labo()); clic('r', accueil); };
function album() {
  S.briefG = null; const K = Object.keys(ALBUM), n = K.filter(k => sauv.album[k]).length;
  feuille(`<div class="corps"><h2>Carnet</h2>${ongletsCarnet(1)}<p>${n} photo${n > 1 ? 's' : ''} sur ${K.length}. Observe un lieu en mission pour recevoir sa vraie image satellite.</p>
  <div class="tuiles photos">${K.map((k, i) => sauv.album[k] ? `<button class="tuile" id="p${i}"><img src="${ALBUM[k][0]}" alt="" loading="lazy"><span><span><h3>${ALBUM[k][1]}</h3></span></span></button>` : `<div class="vide"><span>${k}</span><small>À photographier</small></div>`).join('')}</div>
  ${sauv.oeuvres.length ? `<div class="reel"><h3>Mes images</h3><div class="tuiles photos">${sauv.oeuvres.map((o, i) => `<button class="tuile" id="o${i}"><canvas data-o="${i}" width="360" height="288" aria-hidden="true"></canvas><span><span><h3>${SCENES.find(s => s.id === o.s).nom}</h3></span></span></button>`).join('')}</div></div>` : ''}</div>
  <div class="pied"><button class="alt" id="r">Retour</button></div>`);
  K.forEach((k, i) => clic('p' + i, () => {
    const a = ALBUM[k]; feuille(`<div class="corps"><figure><img class="grande" src="${a[0]}" alt="${a[1]}"></figure><div><h2>${a[1]}</h2><p>${a[2]}</p><p class="pt">${a[3]}. Image NASA GIBS.</p></div></div><div class="pied"><button class="alt" id="re">Retour à l’album</button></div>`); clic('re', album);
  }));
  sauv.oeuvres.forEach((o, i) => { clic('o' + i, () => labo(o, i)); scene2(o.s).then(d => { const c = $('dans').querySelector(`canvas[data-o="${i}"]`); if (c && d) composer(c, d, o); }); });
  lierCarnet();
}

/* ---------- atelier d'image ---------- */
const DONNEES = {};
function scene2(id) { // sépare les deux images de la NASA en cinq bandes
  return DONNEES[id] = DONNEES[id] || (async () => {
    try {
      const [v, i] = await Promise.all(['v', 'i'].map(k => image(`labo/${id}-${k}.jpg`, () => {}))), w = v.width, h = v.height, lire = im => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0); return g.getImageData(0, 0, w, h).data; };
      return { w, h, v: lire(v), i: lire(i) };
    } catch (e) { delete DONNEES[id]; return null; }
  })();
}
const OU = { bleu: ['v', 2], vert: ['v', 1], rouge: ['v', 0], pir: ['i', 1], swir: ['i', 0] };
function composer(cv, d, o) {
  const w = cv.width, h = cv.height, g = cv.getContext('2d'), im = g.createImageData(w, h), t = im.data, T3 = new Uint8ClampedArray(256); for (let i = 0; i < 256; i++) T3[i] = (i - 110) * o.k + 110 + o.l;
  const [a, b, c] = [o.r, o.v, o.b].map(x => [d[OU[x][0]], OU[x][1]]);
  for (let y = 0, p = 0; y < h; y++) for (let x = 0; x < w; x++, p += 4) {
    const q = ((y * d.h / h | 0) * d.w + (x * d.w / w | 0)) * 4; t[p + 3] = 255;
    if (o.m === 'ndvi') { const r = d.v[q], n = d.i[q + 1], z = clamp(((n - r) / (n + r + 1)) * o.k + o.l / 130, -1, 1); if (z < 0) { t[p] = 232 + 100 * z; t[p + 1] = 218 + 70 * z; t[p + 2] = 190 + 30 * z; } else { const u = Math.min(1, z * 1.7); t[p] = 232 - 226 * u; t[p + 1] = 218 - 122 * u; t[p + 2] = 190 - 160 * u; } continue; }
    t[p] = T3[a[0][q + a[1]]]; t[p + 1] = T3[b[0][q + b[1]]]; t[p + 2] = T3[c[0][q + c[1]]];
  }
  g.putImageData(im, 0, 0);
}
function labo(depart, num) {
  S.briefG = null; const o = Object.assign({ s: 'feux', r: 'rouge', v: 'vert', b: 'bleu', m: 'rvb', k: 1, l: 0 }, depart), sc = () => SCENES.find(s => s.id === o.s);
  feuille(`<div class="corps"><h2>Carnet</h2>${ongletsCarnet(2)}<p>Un satellite n’envoie pas une photo, mais une série d’images en gris, une par couleur. À toi de choisir laquelle va dans chaque canal de l’écran.</p>
  <div class="scenes">${SCENES.map(s => `<button id="s-${s.id}">${s.nom}${sauv.labo[s.id] ? ' ✓' : ''}</button>`).join('')}</div>
  <div class="paillasse"><figure><canvas id="toile" width="720" height="576" role="img" aria-label="Image composée"></canvas><p class="pt" id="lDate"></p></figure>
  <div class="regl"><div class="modes"><button id="m-rvb">Trois canaux</button><button id="m-ndvi">Indice de végétation</button></div>
  ${[['r', 'Canal rouge', '#e2401b'], ['v', 'Canal vert', '#1f9a4a'], ['b', 'Canal bleu', '#1763b8']].map(([k, n, c]) => `<label class="can"><i style="background:${c}"></i>${n}<select id="c-${k}">${BANDES.map(b => `<option value="${b[0]}">${b[1]}</option>`).join('')}</select></label>`).join('')}
  <label class="can">Contraste<input type="range" id="lk" min=".6" max="2.6" step=".05"></label><label class="can">Lumière<input type="range" id="ll" min="-70" max="90" step="2"></label>
  <button class="alt" id="nat">Couleurs naturelles</button></div></div>
  <div class="quiz"><h3>Défi de la scène</h3><p id="ld"></p><p id="lr" role="status"></p></div>
  <div class="reel"><h3>Les cinq bandes</h3><dl class="metiers">${BANDES.map(b => `<div><dt>${b[1]}</dt><dd>${b[2]}</dd></div>`).join('')}</dl><p class="pt">Bandes réelles du capteur MODIS (satellite Terra), via NASA GIBS. L’indice est calculé sur des images déjà éclaircies pour l’affichage : il montre bien les contrastes, mais ne sert pas à mesurer.</p></div></div>
  <div class="pied"><button id="gd">${num === undefined ? 'Garder cette image' : 'Enregistrer'}</button>${num === undefined ? '' : '<button class="alt" id="sup">Supprimer</button>'}<button class="alt" id="r">Retour</button></div>`);
  let att = 0;
  const maj = () => {
    const s = sc(); SCENES.forEach(x => $('s-' + x.id).setAttribute('aria-pressed', x.id === o.s)); ['rvb', 'ndvi'].forEach(m => $('m-' + m).setAttribute('aria-pressed', o.m === m));
    for (const k of ['r', 'v', 'b']) { $('c-' + k).value = o[k]; $('c-' + k).disabled = o.m === 'ndvi'; } $('lk').value = o.k; $('ll').value = o.l; $('lDate').textContent = `${s.nom}, ${s.date}`; $('ld').textContent = s.defi;
    if (s.ok(o) && !sauv.labo[s.id]) { sauv.labo[s.id] = 1; sauv.credits += 50; garder(); bip([660, 880, 1175, 1480]); $('s-' + s.id).textContent = s.nom + ' ✓'; $('lr').innerHTML = `<b>Réussi, +50 crédits.</b> ${s.bravo}`; } else $('lr').innerHTML = s.ok(o) ? `<b>Réussi.</b> ${s.bravo}` : '';
    const n = ++att; scene2(o.s).then(d => { const c = $('toile'); if (c && n === att) { if (d) composer(c, d, o); else $('lDate').textContent = 'Cette scène n’a pas pu se charger. Vérifie ta connexion, puis choisis-la à nouveau.'; } });
  };
  SCENES.forEach(s => clic('s-' + s.id, () => { o.s = s.id; maj(); })); clic('m-rvb', () => { o.m = 'rvb'; maj(); }); clic('m-ndvi', () => { o.m = 'ndvi'; maj(); });
  for (const k of ['r', 'v', 'b']) $('c-' + k).onchange = e => { o[k] = e.target.value; maj(); };
  $('lk').oninput = e => { o.k = +e.target.value; maj(); }; $('ll').oninput = e => { o.l = +e.target.value; maj(); };
  clic('nat', () => { Object.assign(o, { r: 'rouge', v: 'vert', b: 'bleu', m: 'rvb', k: 1, l: 0 }); maj(); });
  clic('gd', () => { if (num === undefined) { sauv.oeuvres.unshift({ ...o }); sauv.oeuvres.length = Math.min(12, sauv.oeuvres.length); } else sauv.oeuvres[num] = { ...o }; garder(); album(); });
  clic('sup', () => { sauv.oeuvres.splice(num, 1); garder(); album(); }); lierCarnet(); maj();
}

/* ---------- salle d'analyse et carnet ---------- */
function analyse(i, suite, nom) {
  const m = MISSIONS[i], a = ANALYSE[m.id], duo = !!a.b, vu = sauv.vus[m.id], mil = Math.round((a.min + a.max) / 2 / a.pas) * a.pas; S.briefG = null;
  feuille(`<div class="corps analyse"><div><h2>Salle d’analyse</h2><p class="pt">${m.titre}</p></div>
  <figure><div class="compare" style="--x:50%"><img src="images/${m.id}-a.jpg" alt="${duo ? a.a : a.img}" width="900" height="720">${duo ? `<img class="dessus" src="images/${m.id}-b.jpg" alt="${a.b}" width="900" height="720"><span class="ga">${a.a}</span><span class="dr">${a.b}</span><i></i><input type="range" id="cmp" min="0" max="100" value="50" aria-label="Comparer les deux images">` : ''}</div><p class="pt">${a.img}</p></figure>
  <div class="quiz"><h3>À toi d’estimer</h3><p>${a.q.replace(' ?', '\u00a0?')}</p><output id="est">${fr(mil)}</output><input type="range" id="val" min="${a.min}" max="${a.max}" step="${a.pas}" value="${mil}" aria-label="Ton estimation"><div class="ech"><span>${fr(a.min)}</span><span>${fr(a.max)}</span><b id="vrai" hidden></b></div><button id="ok">Valider</button><p id="rep" role="status" hidden></p></div>
  <div class="reel"><h3>Dans la réalité</h3><p>${m.reel}</p><p><b>À quoi ça sert.</b> ${a.usage}</p><p class="pt">Source : ${m.source}. Images : NASA GIBS.</p></div>
  <div class="reel"><h3>Quatre savoir-faire réunis</h3><dl class="metiers">${['Science', 'Technique', 'Numérique', 'Création'].map((t, k) => `<div><dt>${t}</dt><dd>${a.c[k]}</dd></div>`).join('')}</dl></div></div>
  <div class="pied"><button id="sv">${nom}</button><button class="alt" id="mi">Missions</button></div>`, m.id);
  const c = $('cmp'); if (c) c.oninput = () => c.parentElement.style.setProperty('--x', c.value + '%');
  $('val').oninput = () => $('est').textContent = fr(+$('val').value);
  clic('ok', () => {
    const x = +$('val').value, e = Math.abs(x - a.v) / (a.max - a.min), g = vu ? 0 : e <= .05 ? 60 : e <= .15 ? 35 : 15;
    $('val').disabled = true; $('ok').hidden = true; $('vrai').hidden = false; $('vrai').textContent = fr(a.v); $('vrai').style.left = `calc(${(a.v - a.min) / (a.max - a.min)} * (100% - 28px) + 14px)`;
    $('rep').hidden = false; $('rep').innerHTML = `<b>${e <= .05 ? 'Excellent !' : e <= .15 ? 'Bien vu !' : x < a.v ? 'C’est plus que ça.' : 'C’est moins que ça.'}</b> ${a.ex}${g ? ` <b>+${g} crédits</b>` : ''}`;
    if (!sauv.vus[m.id]) { sauv.vus[m.id] = true; sauv.credits += g; garder(); } bip(e <= .15 ? [660, 880, 1175] : [440, 520]);
  });
  clic('sv', suite); clic('mi', missions);
}
function carnet() {
  S.briefG = null; const nb = MISSIONS.filter(m => sauv.etoiles[m.id]).length;
  feuille(`<div class="corps"><h2>Carnet</h2>${ongletsCarnet(0)}<div><p>${nb ? `${nb} analyse${nb > 1 ? 's' : ''} sur ${MISSIONS.length} disponible${nb > 1 ? 's' : ''}.` : 'Réussis une mission pour ouvrir sa première analyse.'}</p></div>
  <div class="tuiles">${MISSIONS.map((m, i) => { const o = sauv.etoiles[m.id] > 0; return `<button class="tuile" id="c${i}" ${o ? '' : 'disabled'}>${o ? `<img src="images/${m.id}-${ANALYSE[m.id].b ? 'b' : 'a'}.jpg" alt="">` : `<canvas data-v="${m.id}" aria-hidden="true"></canvas>`}<span><span><h3>${m.titre}</h3><small>${o ? (sauv.vus[m.id] ? 'Analysé' : 'À analyser') : 'Mission à réussir'}</small></span></span></button>`; }).join('')}</div>
  <div class="reel"><h3>Les capteurs et leurs vrais satellites</h3><dl class="metiers">${CAPTEURS.map(c => `<div><dt>${c.nom}</dt><dd>${c.voit}<small>${c.vrais}</small></dd></div>`).join('')}</dl></div>
  <p class="pt">Images satellite : services Global Imagery Browse Services (GIBS) de la NASA. Terre du jeu : NASA Blue Marble et Black Marble, fournies par le projet three-globe (licence MIT). Données PRODES sous licence CC BY-SA 4.0. Événements de 2026 : NASA EONET. Débris : CelesTrak. Nuages tirés des images VIIRS et MODIS de chaque date ; sur l’Année 2026 et la Mission du jour, ce sont ceux du 5 décembre 2026.</p>
  <div class="reel"><h3>Ce qui est simplifié</h3><p>Le jeu accélère le temps : une seconde vaut environ 1,8 minute, ce qui donne un tour de la Terre en 55 secondes au lieu de 100 minutes. Un vrai satellite ne tourne pas aussi librement. La vitesse à laquelle les dangers grandissent, la taille du satellite, l’autonomie de la constellation, la reprise des feux, la couleur du méthane, la station-garage et la force des pièces sont inventées. Les pièces s’inspirent de technologies réelles. Les épaves ont leur vraie inclinaison d’orbite, mais leur position de départ est choisie par le jeu.</p></div></div>
  <div class="pied"><button class="alt" id="r">Retour</button></div>`);
  MISSIONS.forEach((m, i) => clic('c' + i, () => analyse(i, carnet, 'Retour au carnet'))); lierCarnet();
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
  if (S.mode === 'garage' && $('feuille').hidden) { if (!gar.ouvert && ['Enter', 'Space', 'Escape'].includes(e.code)) { e.preventDefault(); gar.t = gar.duree; } else if (gar.ouvert && e.code === 'Escape') quitterGarage(); else if (e.code === 'ArrowLeft') gar.ry -= .15; else if (e.code === 'ArrowRight') gar.ry += .15; return; }
  const nc = /^(?:Digit|Numpad)([1-4])$/.exec(e.code); if (nc && S.mode === 'jeu') { choisir(CAPTEURS[nc[1] - 1].id); tactile = false; return; }
  if (e.code === 'KeyP' || e.code === 'Escape') { if (S.mode === 'jeu') pause(); else if ($('go') && $('dans').querySelector('h2')?.textContent === 'Pause') reprise(); return; }
  if (S.mode !== 'jeu') return; if (e.code === 'KeyR' && !e.repeat) { relais(); return; } const c = CL[e.code]; if (c) { e.preventDefault(); S.touche[c] = true; initSon(); tactile = false; }
});
addEventListener('keyup', e => { const c = CL[e.code]; if (c) S.touche[c] = false; });
addEventListener('blur', () => { S.touche = {}; S.steer = 0; }); document.addEventListener('visibilitychange', () => document.hidden && pause());
{
  const z = $('gl'); let id = null, x0 = 0;
  z.addEventListener('pointerdown', e => { if (e.pointerType === 'touch') tactile = true; if (S.mode === 'garage') { if (!gar.ouvert) gar.t = gar.duree; else { gar.tenu = [e.clientX, e.clientY]; try { z.setPointerCapture(e.pointerId); } catch (_) {} } return; } if (S.mode !== 'jeu' || id !== null) return; id = e.pointerId; x0 = e.clientX; try { z.setPointerCapture(id); } catch (_) {} initSon(); });
  z.addEventListener('pointermove', e => { if (gar.tenu) { gar.ry += (e.clientX - gar.tenu[0]) * .008; gar.rx = clamp(gar.rx + (e.clientY - gar.tenu[1]) * .008, -1.4, 1.4); gar.tenu = [e.clientX, e.clientY]; return; } if (e.pointerId === id) { S.steer = clamp((e.clientX - x0) / 70, -1, 1); if (Math.abs(e.clientX - x0) > 90) x0 = e.clientX - 90 * Math.sign(e.clientX - x0); } });
  for (const n of ['pointerup', 'pointercancel']) z.addEventListener(n, e => { gar.tenu = null; if (e.pointerId === id) { id = null; S.steer = 0; } });
  for (const [b, c] of [['bScan', 'scan'], ['bBoost', 'boost']]) {
    const e = $(b); e.addEventListener('pointerdown', v => { v.preventDefault(); S.touche[c] = true; initSon(); try { e.setPointerCapture(v.pointerId); } catch (_) {} });
    for (const n of ['pointerup', 'pointercancel']) e.addEventListener(n, () => S.touche[c] = false); e.addEventListener('contextmenu', v => v.preventDefault());
  }
}
const majSon = () => { $('onde').style.display = sauv.son ? '' : 'none'; $('bSon').setAttribute('aria-label', sauv.son ? 'Couper le son' : 'Activer le son'); };
$('bSon').onclick = e => { sauv.son = !sauv.son; garder(); majSon(); e.currentTarget.blur(); }; $('bPause').onclick = pause; majSon();
clic('bJouer', () => { const i = MISSIONS.findIndex(m => !sauv.etoiles[m.id]); i < 0 ? missions() : brief(i); }); clic('bMissions', missions); clic('bCarnet', carnet); clic('bJour', briefJour); $('bRelais').onclick = e => { initSon(); relais(); e.currentTarget.blur(); };
$('capteurs').innerHTML = CAPTEURS.map((c, i) => `<button data-c="${c.id}" aria-pressed="false" style="--k:${c.coul}"><kbd>${i + 1}</kbd>${c.nom}</button>`).join('');
$('capteurs').querySelectorAll('button').forEach(b => b.onclick = () => { choisir(b.dataset.c); b.blur(); }); clic('bAtelier', () => garage(accueil)); $('passer').onclick = () => { gar.t = gar.duree; };
let rz; addEventListener('resize', () => { if (!rend) return; taille(); clearTimeout(rz); rz = setTimeout(peindre, 120); });

/* ---------- chargement ---------- */
const FICH = { jour: ['terre-jour.jpg', 1461877], nuit: ['terre-nuit.jpg', 146928], masque: ['terre-masque.jpg', 214743] };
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
window.vigie = { S, imagePiece, gar, garage, choix, monter, prevoir, PIECES, aChoisir, reussies, eq, habiller, capacite, cout, quitterGarage, NUAGES, gare: () => gare, album, labo, flotte, photo, creerFlotte, relais, briefJour, nuageSur, cache, detail, mettreNuages, soleil: () => soleil, enLL, heureUTC, choisir, voit, analyse, carnet, bilan, pause, pas, dessin, commencer, brief, missions, atelier, sauv, stations, stat };
charge().catch(e => { console.error(e); $('charge').hidden = true; $('msg').textContent = T ? 'La Terre 3D n’a pas pu démarrer. Vérifie ta connexion et que ton navigateur accepte la 3D (WebGL), puis recharge la page.' : 'La bibliothèque 3D n’a pas pu se charger. Vérifie ta connexion, puis recharge la page.'; });
}
