import { Kijkers, Leven, BRON } from './kijker.js';
const $ = q => document.querySelector(q), B = document.body, qs = new URLSearchParams(location.search);
const rustig = matchMedia('(prefers-reduced-motion: reduce)').matches, aanraak = matchMedia('(pointer: coarse)').matches;
const DIER = [
  { id: 'panda', woord: 'Panda', k: '#FF9ECF', cv: 'Kijkt graag. Werkt liever niet.', aard: { tempo: 9.5 } },
  { id: 'vos', woord: 'Vosje', k: '#9ADCFF', cv: 'Hoort alles. Vertelt niks.', aard: { tempo: 14, ogen: 34 } },
  { id: 'shiba', woord: 'Shiba', k: '#C8F08F', cv: 'Blijft braaf zitten. Voor een koekje.', aard: { tempo: 11.5 } },
  { id: 'koala', woord: 'Koala', k: '#FFE066', cv: 'Net wakker. Of nog niet, dat zien we wel.', aard: { tempo: 5.2, ogen: 13, moe: .34, ritme: 4 } },
];
let nu = Math.max(0, DIER.findIndex(d => d.id === qs.get('d'))), vw = 0, vh = 0, v = 0, zaal = [], held, tijd = 0, vorig = 0;
const muis = { x: 0, y: 0, laatst: 0 };
const K = new Kijkers($('#dieren'), 'dieren', aanraak || innerWidth < 760 ? { hi: 'md', budget: 24 } : { hi: 'hi', budget: 26 });
const klem = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), mix = (a, b, t) => a + (b - a) * t;
const zacht = (a, b, x) => { const t = klem((x - a) / (b - a)); return t * t * (3 - 2 * t); };

// ---- het reuzenwoord: altijd even breed, letters licht uit het lood ----
const meet = document.createElement('canvas').getContext('2d'), scheef = [[-1.6, .012], [1.3, -.018], [-.7, .01], [2.1, -.006], [-1.8, .016]];
function woord() {
  const t = DIER[nu].woord.toUpperCase(), gsm = vw < 760;
  meet.font = '200px Modak'; const m = meet.measureText(t), hoog = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent;
  const f = Math.min(200 * vw * .95 / (m.width * .93), 200 * vh * .62 / hoog), w = $('.woord');
  w.innerHTML = [...t].map((l, i) => `<span style="--r:${scheef[i][0]}deg;--dy:${scheef[i][1]}em">${l}</span>`).join(''); w.style.fontSize = f + 'px';
  // bovenkant van de letters op een vaste hoogte (de regelhoogte is 1, dus de letterkast zit gecentreerd)
  const A = m.fontBoundingBoxAscent / 200, Z = m.fontBoundingBoxDescent / 200, basis = (1 - A - Z) / 2 + A;
  w.style.paddingTop = Math.max(0, (gsm ? 88 : vh * .1) - (basis - m.actualBoundingBoxAscent / 200) * f) + 'px';
}
const zetAard = z => Object.assign(z.leven, { tempo: 11.5, ogen: 26, moe: 0, ritme: 2.8 }, DIER[z.d].aard);
function wissel(i, stoot = true) {
  nu = (i + DIER.length) % DIER.length; const d = DIER[nu]; B.dataset.dier = d.id; woord();
  $('.nr').textContent = `Kandidaat ${nu + 1} van ${DIER.length}`; $('.cv').textContent = d.cv; $('meta[name=theme-color]').content = d.k;
  document.querySelectorAll('.rij button').forEach((b, j) => b.setAttribute('aria-pressed', j === nu));
  if (!held) return;
  held.d = nu; zetAard(held); const h = held.leven; if (stoot && !rustig) { h.ov[0] += 150; h.ov[1] -= 130; } h.knip = -1; h.volgende = .5 + Math.random();
  if (v > .5) for (const z of zaal) if (z !== held) z.straks = { d: nu, t: tijd + Math.hypot(z.px - held.px, z.py - held.py) / vw * .34 };       // golf door de zaal
}

// ---- opstelling: de held vooraan, de rest op rijen erachter ----
function opstelling() {
  vw = innerWidth; vh = innerHeight; K.maat(vw, vh, Math.min(devicePixelRatio || 1, 2)); const gsm = vw < 760, oud = zaal; zaal = [];
  const sF = (gsm ? vw / 3.3 : klem(vw / 6.4, 190, 330)) / 900, rijen = gsm ? 6 : 5;
  for (let r = rijen - 1; r >= 0; r--) {
    const s = sF * .875 ** r, st = 900 * s * .93, n = Math.ceil(vw / st / 2) * 2 + (r % 2 ? 0 : 1); let y = vh * (gsm ? .93 : .985); for (let q = 0; q < r; q++) y -= 1060 * sF * .875 ** q * (gsm ? .5 : .45);
    for (let i = 0; i < n; i++) {
      const a = zaal.length, j = Math.sin(a * 12.9898) * 43758.5453, w = j - Math.floor(j), mid = r === 0 && i === (n - 1) / 2;
      zaal.push({ r, w, held: mid, s: s * (mid ? 1.06 : .95 + .1 * w), px: vw / 2 + (i - (n - 1) / 2) * st + (mid ? 0 : (w - .5) * st * .16), py: y + (mid ? 0 : (w - .5) * 14), d: oud[a]?.d ?? (i * 3 + r * 2 + (w > .6 ? 1 : 0)) % 4, leven: oud[a]?.leven || new Leven({ tempo: 11 }) });
    }
  }
  held = zaal.find(z => z.held); held.d = nu; zaal.forEach(zetAard);
  held.s0 = gsm ? Math.min(vw * .98 / 900, vh * .53 / 1060) : Math.min(vh * .725 / 1060, vw * .62 / 900); held.y0 = gsm ? vh - 206 : vh * .955; woord();
}

// ---- muis, vinger, toetsen ----
const raak = e => { muis.x = e.clientX; muis.y = e.clientY; muis.laatst = tijd; };
addEventListener('pointermove', raak, { passive: true }); addEventListener('pointerdown', raak, { passive: true }); addEventListener('touchmove', e => raak(e.touches[0]), { passive: true });
addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  if (e.key === 'ArrowRight') { wissel(nu + 1); e.preventDefault(); } else if (e.key === 'ArrowLeft') { wissel(nu - 1); e.preventDefault(); } else if (/^[1-4]$/.test(e.key)) wissel(+e.key - 1);
});
$('.volgende').addEventListener('click', () => wissel(nu + 1)); $('.terug').addEventListener('click', () => scrollTo({ top: 0, behavior: rustig ? 'auto' : 'smooth' }));
let veeg = null; addEventListener('touchstart', e => { veeg = [e.touches[0].clientX, e.touches[0].clientY]; }, { passive: true });
addEventListener('touchend', e => { if (!veeg) return; const t = e.changedTouches[0], dx = t.clientX - veeg[0], dy = t.clientY - veeg[1]; if (Math.abs(dx) > 60 && Math.abs(dx) > 2 * Math.abs(dy)) wissel(nu + (dx < 0 ? 1 : -1)); veeg = null; }, { passive: true });
addEventListener('click', e => {
  if (e.target.closest('a,button,summary')) return; if (v > .3) { if (v < 3.2) wissel(nu + 1); return; }
  if (Math.abs(e.clientX - vw / 2) < 450 * held.s0 && e.clientY > held.y0 - 1060 * held.s0) { const h = held.leven; h.knip = 0; h.vp -= 150; h.ov[1] += 260; h.ov[0] += 90; }      // tik op de neus
});
$('.rij').innerHTML = DIER.map((d, i) => `<button type="button" aria-label="${d.woord}" style="--b:${d.k};--i:url(../img/kop-${d.id}.webp);--r:${[-5, 3, -2, 6][i]}deg;--y:${[0, -3, 2, -1][i]}px"><i></i></button>`).join('');
document.querySelectorAll('.rij button').forEach((b, i) => { b.firstChild.style.backgroundImage = `url(img/kop-${DIER[i].id}.webp)`; b.addEventListener('click', () => wissel(i)); });

// ---- elk beeld ----
function doel(D, x, y, s, punt, diep) { const mx = (punt[0] - x) / s, my = (punt[1] - y) / s + BRON.Y0; if (!diep) return K.naar3(D, mx, my); const d = D.I.CD - diep; return [(mx - 540) / D.I.f * d, -diep, D.I.CZ + (960 - my) / D.I.f * d]; }
function tik(ms) {
  requestAnimationFrame(tik); const dt = Math.min(.05, (ms - vorig) / 1000 || .016); vorig = ms; tijd += dt; v = scrollY / vh;
  const open = zacht(.15, 1.05, v), nacht = zacht(2.35, 2.95, v), slaap = klem((v - 4.15) / .75), stil = tijd - muis.laatst, S = B.style;
  S.setProperty('--nacht', nacht.toFixed(3)); S.setProperty('--op', (zacht(0, .8, v) * 105).toFixed(2)); S.setProperty('--held', (1 - zacht(.08, .4, v)).toFixed(3)); S.setProperty('--ui', nacht > .5 ? 'var(--room)' : 'var(--inkt)');
  $('.z1').style.opacity = zacht(.95, 1.2, v) * (1 - zacht(2.1, 2.35, v)); $('.z2').style.opacity = zacht(2.85, 3.05, v) * (1 - zacht(3.85, 4.1, v)); $('.hero').style.visibility = v > .45 ? 'hidden' : '';
  let punt = [muis.x, muis.y]; if (stil > 2.6) { const t = tijd * .55; punt = rustig ? [vw * .5, vh * .6] : [vw * (.5 + .42 * Math.sin(t * 1.13) + .1 * Math.sin(t * 3.1)), vh * ((v > .5 ? .5 : .42) + .3 * Math.sin(t * .83 + 1))]; }   // niemand beweegt: rustig rondkijken
  K.begin();
  for (const z of zaal) {
    if (z.straks && tijd >= z.straks.t) { z.d = z.straks.d; z.straks = null; zetAard(z); if (!rustig) z.leven.ov[0] += 160; }
    const D = K.dieren[DIER[z.d].id]; if (!D) continue; let s = z.s, x = z.px, voet = z.py;
    if (z.held) { s = mix(z.s0, z.s, open); x = mix(vw / 2, z.px, open); voet = mix(z.y0, z.py, open); }
    else { const t = klem((v - .42 - z.r * .11 - z.w * .16) / .34); if (t <= 0) continue; const e = rustig ? 1 : 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2; voet += (1 - e) * 1150 * s; }
    const X = x - 540 * s, Y = voet - 1210 * s, dut = z.held ? (stil > 14 && v < .3 && !rustig ? 1 : 0) : slaap * 1.35 > z.w + .04 ? 1 : 0;
    const st = z.leven.stap(dt, K, D, doel(D, X, Y, s, punt, z.held && open < .02 ? 0 : mix(.8, 2, open)), dut); st.donker = nacht;
    if (z.held && open < .75) K.groot(D, st, X, Y, s); else K.klein(D, st, X, Y, s, s * K.dpr > .42 ? K.hi : 'lo');
  }
  // de andere drie staan al klaar in dezelfde stand, dus wisselen kost geen wachttijd
  if (v < .4 && !K.rij.length && K.bezig < 2 && held.leven.uit) for (const d of DIER) { const D = K.dieren[d.id]; if (D && d.id !== DIER[nu].id) for (const [k, g] of K.cel(D, held.leven.uit.yaw, held.leven.uit.pit)) if (g > .12) K.haal(d.id, K.hi, k); }
}
await document.fonts.load('100px Modak'); await K.laad(DIER[nu].id); opstelling(); muis.x = vw * .3; muis.y = vh * .3; wissel(nu, false); requestAnimationFrame(tik);
await Promise.all(DIER.map(d => K.dieren[d.id] || K.laad(d.id).catch(() => 0)));
// volgorde: eerst alles klein (dan werkt wisselen en de zaal), dan scherp: het dier van nu eerst, middelste standen vooraan
const ver = k => Math.abs(k[0] - 2) + Math.abs(k[1] - 3), alle = DIER.filter(d => K.dieren[d.id]).flatMap(d => Object.keys(K.dieren[d.id].I.standen).map(k => [d.id, k])).sort((a, b) => ver(a[1]) - ver(b[1]));
const eerst = DIER[nu].id; for (const mijn of [1, 0]) for (const [d, k] of alle) if ((d === eerst) == mijn) K.haal(d, 'lo', k);
const klaar = (async () => { while (K.rij.length) await new Promise(r => setTimeout(r, 200)); const rest = [...alle]; await Promise.all([1, 2, 3].map(async () => { while (rest.length) { const i = Math.max(0, rest.findIndex(q => q[0] === DIER[nu].id)), [[d, k]] = rest.splice(i, 1); await K.blobVan(`${d}/${K.hi}/${k}`).catch(() => 0); } })); })();
let rb; addEventListener('resize', () => { if (aanraak && innerWidth === vw && Math.abs(innerHeight - vh) < 130) return; clearTimeout(rb); rb = setTimeout(opstelling, 60); });
Object.assign(window, { K, kijkers: { klaar, wissel, get held() { return held; }, get nu() { return nu; }, get v() { return v; } } });
