// Genera las imágenes del perfil de GitHub con el kit de marca WillEdTech (BRAND.md).
//
//   node tools/generar.mjs [--datos <ruta a datos.json>]
//
// Sirve para un perfil personal o para una organización: lo decide PERFIL en tools/config.mjs.
// Lee la copia del kit en brand/ (declarada en brand.lock.json y sincronizada con
// tools/brand-sync.mjs de willedtech/brand) y el contenido de tools/config.mjs.
// Escribe en PERFIL.salida, en modo claro y oscuro (GitHub muestra el del modo del sistema):
//   banner-*.svg      cabecera con nombre, rol y chips
//   terminal-*.svg    "whoami" en una terminal
//   panel-*.svg       cifras, actividad del último año y lenguajes   (necesita datos.json)
//   stack-*.svg       herramientas por área
//   proyecto-<n>-*.svg tarjetas de proyectos destacados
//   familia-*.svg     los productos de la familia WillEdTech
// y reescribe la sección de actividad del README entre <!-- ACTIVIDAD:INICIO --> y <!-- ACTIVIDAD:FIN -->.
//
// El texto va convertido a trazos con los contornos de brand/fonts, porque GitHub muestra
// los SVG como imagen y no carga fuentes externas. La terminal usa la pila monoespaciada del
// sistema, que es el token `mono` de la marca. Logos, monogramas e iconos van tal cual.
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PERFIL, BANNER, TERMINAL, STACK, DESTACADOS } from './config.mjs';

const AQUI = join(dirname(fileURLToPath(import.meta.url)), '..');
const arg = (n, def) => { const i = process.argv.indexOf(n); return i > 0 ? resolve(process.argv[i + 1]) : def; };
const SALIDA = join(AQUI, PERFIL.salida);
const DATOS = arg('--datos', join(SALIDA, 'datos.json'));
const ORG = PERFIL.tipo === 'org';
const BRAND = join(AQUI, 'brand');
const leer = (p) => readFileSync(join(BRAND, p), 'utf8');
const version = leer('VERSION').trim();
const datos = existsSync(DATOS) ? JSON.parse(readFileSync(DATOS, 'utf8')) : null;

// ── Tokens (tokens/tailwind.config.js) ─────────────────────────────────────
const v = { 50: '#F4F7FD', 100: '#E6EBFA', 200: '#CAD5F3', 300: '#A7B6E7', 400: '#7E90D6', 500: '#5464BF', 600: '#4550A9', 700: '#363B93', 800: '#2A2C73', 900: '#1E1E54', 950: '#121137' };
const Y = '#F2E205', O = '#F27405', WH = '#FFFFFF', K = 0.3706, GR = '#B3B3B3';
const EASE = 'cubic-bezier(0.23, 1, 0.32, 1)'; // --wt-ease-out
const MONO = "ui-monospace, SFMono-Regular, Menlo, Consolas, 'Liberation Mono', monospace"; // token mono
const r = (n) => Math.round(n * 10) / 10;

const MODO = {
  oscuro: { bg: v[950], tinta: WH, suave: v[200], tenue: v[300], acento: v[300], cristal: v[300], cristalA: 0.14, canto: 0.18, grano: 0.22,
    tarjeta: 'rgba(255,255,255,0.04)', borde: 'rgba(255,255,255,0.14)', vacio: 'rgba(255,255,255,0.06)',
    escala: [v[800], v[600], v[400], v[200]], chip: 'rgba(255,255,255,0.06)' },
  claro: { bg: v[50], tinta: v[950], suave: v[800], tenue: v[600], acento: v[500], cristal: WH, cristalA: 0.5, canto: 0.55, grano: 0.14, sombra: true, bordeVidrio: v[300],
    tarjeta: WH, borde: v[200], vacio: v[100], escala: [v[200], v[400], v[600], v[800]], chip: WH },
};

// ── Texto en trazos ────────────────────────────────────────────────────────
const FUENTE = {
  titulo: JSON.parse(leer('fonts/merriweather-sans-800.json')),
  texto: JSON.parse(leer('fonts/atkinson-hyperlegible-700.json')),
};
const limpiar = (s, f) => [...s].filter((c) => FUENTE[f].glifos[c]).join('');
function medir(s, f, size, track = 0) {
  const F = FUENTE[f]; let x = 0;
  for (let i = 0; i < s.length; i++) {
    const g = F.glifos[s[i]];
    x += g.a + (F.kern[s[i] + (s[i + 1] ?? '')] ?? 0) + (i < s.length - 1 ? track * F.upm : 0);
  }
  return (x * size) / F.upm;
}
function trazar(s, f, size, x, y, track = 0) {
  const F = FUENTE[f], k = size / F.upm; let cx = 0, d = '';
  for (let i = 0; i < s.length; i++) {
    const g = F.glifos[s[i]];
    d += g.d.replace(/([MLHVCQZ])([^MLHVCQZ]*)/gi, (_, cmd, args) => {
      const n = args.trim() ? args.trim().split(/[\s,]+/).map(Number) : [];
      const X = (a) => r(x + (cx + a) * k), Yy = (b) => r(y - b * k);
      const c = cmd.toUpperCase();
      if (c === 'Z') return 'Z';
      if (c === 'H') return 'H' + n.map(X).join(' ');
      if (c === 'V') return 'V' + n.map(Yy).join(' ');
      const o = []; for (let j = 0; j < n.length; j += 2) o.push(X(n[j]) + ' ' + Yy(n[j + 1]));
      return c + o.join(' ');
    });
    cx += g.a + (F.kern[s[i] + (s[i + 1] ?? '')] ?? 0) + track * F.upm;
  }
  return d;
}
function texto(s, f, size, x, y, color, { track = 0, ancla = 'inicio' } = {}) {
  s = limpiar(s, f);
  const w = medir(s, f, size, track);
  const x0 = ancla === 'fin' ? x - w : ancla === 'centro' ? x - w / 2 : x;
  return `<path fill="${color}" d="${trazar(s, f, size, x0, y, track)}"/>`;
}
const titulo = (s, size, x, y, color, o = {}) => texto(s, 'titulo', size, x, y, color, { track: -0.02, ...o }); // Merriweather Sans 800, −0,02em
function partir(s, f, size, ancho) {
  const lineas = []; let actual = '';
  for (const p of limpiar(s, f).split(/ (?!\d)/)) { // no parte antes de una cifra (LTI 1.3)
    const prueba = actual ? actual + ' ' + p : p;
    if (actual && medir(prueba, f, size) > ancho) { lineas.push(actual); actual = p; } else actual = prueba;
  }
  if (actual) lineas.push(actual);
  return lineas;
}
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const cifra = (n) => n >= 10000 ? `${r(n / 1000)} mil` : n.toLocaleString('es-CO');

// ── Logos, monogramas e iconos tal cual ────────────────────────────────────
function insertar(ruta, x, y, alto, color) {
  const src = leer(ruta);
  const [, , vw, vh] = src.match(/viewBox="([^"]+)"/)[1].split(/\s+/).map(Number);
  const cuerpo = src.replace(/^<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '');
  const ancho = (vw * alto) / vh;
  return { ancho, svg: `<g style="color:${color}"><svg x="${r(x)}" y="${r(y)}" width="${r(ancho)}" height="${alto}" viewBox="0 0 ${vw} ${vh}" fill="currentColor">${cuerpo}</svg></g>` };
}
const icono = (n, x, y, t, c) => insertar(`icons/${n}.svg`, x, y, t, c).svg;
const marca = (n, x, y, t, c) => insertar(`products/${n}-marca.svg`, x, y, t, c).svg;

/** Rectángulo con radios asimétricos 1:3 (token `rounded-asym`: 1rem 3rem 1rem 3rem). */
const asim = (x, y, w, h, a = 12, b = 36) =>
  `M${r(x + a)} ${r(y)}H${r(x + w - b)}A${b} ${b} 0 0 1 ${r(x + w)} ${r(y + b)}V${r(y + h - a)}A${a} ${a} 0 0 1 ${r(x + w - a)} ${r(y + h)}H${r(x + b)}A${b} ${b} 0 0 1 ${r(x)} ${r(y + h - b)}V${r(y + a)}A${a} ${a} 0 0 1 ${r(x + a)} ${r(y)}Z`;
const tarjeta = (M, x, y, w, h) => `<path fill="${M.tarjeta}" stroke="${M.borde}" stroke-width="1.5" d="${asim(x + 0.75, y + 0.75, w - 1.5, h - 1.5)}"/>`;
const fondoPlano = (M, w, h) => `<path fill="${M.bg}" d="${asim(0, 0, w, h, 16, 48)}"/>`;

// Movimiento A (BRAND.md §8): aparición única; solo transform y opacidad; respeta movimiento reducido.
const ENTRADA = `<style>@media (prefers-reduced-motion: no-preference){.pilar{animation:sube 700ms ${EASE} both}.p1{animation-delay:120ms}.p2{animation-delay:240ms}.entra{animation:entra 600ms ${EASE} 200ms both}.barra{transform-box:fill-box;transform-origin:left;animation:crece 700ms ${EASE} 300ms both}}@keyframes sube{from{transform:translateY(60px);opacity:0}to{transform:none;opacity:1}}@keyframes entra{from{transform:translateY(8px);opacity:0}to{transform:none;opacity:1}}@keyframes crece{from{transform:scaleX(0)}to{transform:none}}</style>`;

const envolver = (W, H, etiqueta, defs, cuerpo) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${esc(etiqueta)}">\n<!-- Generado por tools/generar.mjs con WillEdTech Brand ${version}. No se edita a mano. -->\n<defs>${defs}</defs>\n${cuerpo}\n</svg>\n`;

// ── Fondo "Luz y vidrio" (BRAND.md §12), adaptado a una cabecera ────────────
function fondoVidrio(W, H, m) {
  const M = MODO[m], d = m === 'oscuro', defs = [], capas = [];
  const luz = (id, cx, cy, rx, ry, color, a) => {
    defs.push(`<radialGradient id="${id}" cx="${cx}" cy="${cy}" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(${cx} ${cy}) scale(${rx} ${ry}) translate(${-cx} ${-cy})"><stop offset="0" stop-color="${color}" stop-opacity="${a}"/><stop offset=".45" stop-color="${color}" stop-opacity="${r(a * 0.45)}"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></radialGradient>`);
    capas.push(`<rect width="${W}" height="${H}" fill="url(#${id})"/>`);
  };
  luz('lv', W * 0.08, -60, 900, 520, v[500], d ? 0.5 : 0.36);
  luz('lp', W - 520, H - 120, 620, 420, d ? v[400] : v[300], d ? 0.34 : 0.45);
  luz('lo', W - 160, H + 40, 640, 380, O, d ? 0.55 : 0.2);
  luz('ly', W - 40, H + 60, 340, 220, Y, 0.22);
  if (M.sombra) defs.push(`<filter id="sombra" x="-30%" y="-10%" width="160%" height="130%"><feDropShadow dx="-10" dy="14" stdDeviation="16" flood-color="${v[600]}" flood-opacity=".22"/></filter>`);
  // Tres pilares de vidrio a la derecha, de menor a mayor, con el techo en el corte de 20,3°.
  const PW = 150, PG = 38, x0 = W - 3 * PW - 2 * PG - 60, c = H + K * x0 - 90;
  [0, 1, 2].forEach((i) => {
    const x = x0 + i * (PW + PG), w = i === 2 ? W + 20 - x : PW, y0 = c - K * x, y1 = c - K * (x + w), base = H + 20;
    const a = M.cristalA + i * 0.05;
    defs.push(`<linearGradient id="v${i}" x1="0" y1="${r(Math.min(y0, y1))}" x2="0" y2="${H}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${M.cristal}" stop-opacity="${a}"/><stop offset="1" stop-color="${M.cristal}" stop-opacity="${r(a * 0.25)}"/></linearGradient>`);
    const filo = i === 2 ? Y : WH, filoA = i === 2 ? 1 : d ? 0.55 : 0.95, grosor = i === 2 ? 5 : 2;
    capas.push(`<g class="pilar p${i}"><path fill="url(#v${i})"${M.sombra ? ' filter="url(#sombra)"' : ''} d="M${r(x)} ${r(y0)}L${r(x + w)} ${r(y1)}V${base}H${r(x)}Z"/><path fill="none" stroke="${M.bordeVidrio || WH}" stroke-opacity="${M.canto}" stroke-width="1.5" d="M${r(x + 0.75)} ${base}V${r(y0)}"/><path fill="none" stroke="${filo}" stroke-opacity="${filoA}" stroke-width="${grosor}" stroke-linecap="round" d="M${r(x)} ${r(y0)}L${r(x + w)} ${r(y1)}"/></g>`);
  });
  defs.push(`<filter id="grano" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 .5  0 0 0 0 .5  0 0 0 0 .5  0 0 0 1 0"/></filter>`);
  capas.push(`<rect width="${W}" height="${H}" filter="url(#grano)" opacity="${M.grano}" style="mix-blend-mode:overlay"/>`);
  return { defs: ENTRADA + defs.join(''), capas: `<path fill="${M.bg}" d="${asim(0, 0, W, H, 16, 48)}"/>` + capas.join('') };
}

const W = 1600, X = 88;
// Puntos de color de los chips: el canon de la marca (violeta, amarillo, naranja), solo como relleno.
const PUNTOS = [v[500], Y, O];

function chips(M, lista, x, y, size = 22, puntos = PUNTOS) {
  let cx = x; const o = [];
  lista.forEach((t, i) => {
    const w = medir(limpiar(t, 'texto'), 'texto', size) + 64, h = size + 26;
    o.push(`<rect x="${r(cx)}" y="${y}" width="${r(w)}" height="${h}" rx="${h / 2}" fill="${M.chip}" stroke="${M.borde}" stroke-width="1.5"/>`);
    o.push(`<circle cx="${r(cx + 24)}" cy="${y + h / 2}" r="6" fill="${puntos[i % puntos.length]}"${puntos[i % puntos.length] === Y ? ` stroke="${M.tinta}" stroke-width="1.5"` : ''}/>`);
    o.push(texto(t, 'texto', size, cx + 40, y + h / 2 + size * 0.36, M.suave));
    cx += w + 14;
  });
  return o.join('');
}

// ── 1. Cabeceras ───────────────────────────────────────────────────────────
function banner(m) {
  const M = MODO[m], B = BANNER, H = B.alto, f = fondoVidrio(W, H, m);
  const o = [insertar(B.logo, X, 64, B.logoAlto, M.tinta).svg];
  B.titulo.forEach((l, i) => o.push(titulo(l, B.tam, X - 4, B.y.titulo + i * B.tam * 1.17, M.tinta)));
  o.push(texto(B.subtitulo, 'texto', B.tamSub, X, B.y.sub, ORG ? M.tenue : M.suave));
  if (B.chips?.length) o.push(chips(M, B.chips, X, B.y.chips));
  return envolver(W, H, `${B.titulo.join(' ')} · ${B.subtitulo}`, f.defs, f.capas + `<g class="entra">${o.join('')}</g>`);
}

// ── 2. Terminal ────────────────────────────────────────────────────────────
function terminal(m) {
  const M = MODO[m], LH = 40, barra = 64, pad = 40;
  const lineas = TERMINAL.reduce((n, [, sal]) => n + 1 + sal.length + 0.5, 0);
  const H = Math.ceil(barra + pad * 2 + lineas * LH + LH);
  const o = [fondoPlano(M, W, H), `<path fill="${M.chip}" d="M0 ${barra}H${W}"/><path stroke="${M.borde}" stroke-width="1.5" d="M0 ${barra}H${W}"/>`,
    icono('terminal', 32, 16, 32, M.acento), texto(PERFIL.prompt, 'texto', 22, 78, 40, M.tenue)];
  const t = (s, x, y, c, peso = 400) => `<text x="${x}" y="${y}" fill="${c}" font-family="${MONO}" font-size="26" font-weight="${peso}" xml:space="preserve">${esc(s)}</text>`;
  let y = barra + pad + 26;
  for (const [cmd, sal] of TERMINAL) {
    o.push(t('$', X - 40, y, M.acento, 700), t(cmd, X - 8, y, M.tinta, 700));
    y += LH;
    for (const s of sal) { o.push(t(s, X - 8, y, M.suave)); y += LH; }
    y += LH / 2;
  }
  o.push(t('$', X - 40, y, M.acento, 700), `<rect x="${X - 6}" y="${y - 24}" width="14" height="30" fill="${Y}"/>`);
  const alt = TERMINAL.map(([c, s]) => `$ ${c}: ${s.join('; ')}`).join(' · ');
  return envolver(W, H, alt, '', o.join(''));
}

// ── 3. Panel con datos reales ──────────────────────────────────────────────
function panel(m) {
  const M = MODO[m], d = datos, pad = 28, gap = 20;
  const cifras = [
    ['code', d.repos, 'Repositorios públicos'],
    ['star', d.estrellas, 'Estrellas recibidas'],
    ['trend-up', d.contribuciones, ORG ? 'Commits en el año' : 'Contribuciones en el año'],
    ['users', d.seguidores, ORG ? 'Personas que la siguen' : 'Personas que me siguen'],
  ];
  const cw = (W - 2 * pad - 3 * gap) / 4, chH = 170, o = [];
  cifras.forEach(([ic, n, et], i) => {
    const x = pad + i * (cw + gap), y = pad;
    o.push(tarjeta(M, x, y, cw, chH), icono(ic, x + 28, y + 28, 40, M.acento),
      titulo(cifra(n), 56, x + 28, y + 128, M.tinta), texto(et, 'texto', 20, x + 28, y + 156, M.tenue));
  });
  // Actividad: 53 semanas × 7 días.
  const ay = pad + chH + gap, aw = 1000, ah = 300;
  o.push(tarjeta(M, pad, ay, aw, ah), icono('calendar', pad + 28, ay + 26, 32, M.acento), texto('Actividad del último año', 'texto', 24, pad + 72, ay + 51, M.tinta));
  const semanas = d.semanas.slice(-53), celda = 15, paso = 17.4, gx = pad + 28 + 0, gy = ay + 104;
  const max = Math.max(1, ...semanas.flat().map(([, n]) => n));
  const nivel = (n) => n === 0 ? -1 : Math.min(3, Math.floor((n / max) * 4 * 0.999));
  const meses = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
  let mesPrevio = -1;
  semanas.forEach((sem, i) => {
    sem.forEach(([fecha, n]) => {
      const dia = new Date(fecha + 'T00:00:00Z').getUTCDay(), l = nivel(n);
      o.push(`<rect x="${r(gx + i * paso)}" y="${r(gy + dia * paso)}" width="${celda}" height="${celda}" rx="3" fill="${l < 0 ? M.vacio : M.escala[l]}"/>`);
    });
    const mes = new Date(sem[0][0] + 'T00:00:00Z').getUTCMonth();
    if (mes !== mesPrevio && i < 51) { o.push(texto(meses[mes], 'texto', 16, gx + i * paso, gy - 14, M.tenue)); mesPrevio = mes; }
  });
  const ly = gy + 7 * paso + 40;
  o.push(texto('Menos', 'texto', 16, gx, ly, M.tenue));
  [M.vacio, ...M.escala].forEach((c, i) => o.push(`<rect x="${gx + 58 + i * 20}" y="${ly - 14}" width="15" height="15" rx="3" fill="${c}"/>`));
  o.push(texto('Más', 'texto', 16, gx + 166, ly, M.tenue));
  // Lenguajes.
  const lx = pad + aw + gap, lw = W - pad - lx, colores = [v[500], O, Y, v[300], v[700], GR];
  o.push(tarjeta(M, lx, ay, lw, ah), icono('code', lx + 28, ay + 26, 32, M.acento), texto(ORG ? 'Lenguajes en sus repos' : 'Lenguajes en mis repos', 'texto', 24, lx + 72, ay + 51, M.tinta));
  if (!d.lenguajes.length) partir('Los repositorios públicos son documentación y talleres en Markdown: no tienen código que medir todavía.', 'texto', 20, lw - 56).forEach((l, i) => o.push(texto(l, 'texto', 20, lx + 28, ay + 110 + i * 28, M.tenue)));
  d.lenguajes.slice(0, 6).forEach((l, i) => {
    const y = ay + 96 + i * 32, bx = lx + 200, bw = lw - 200 - 100;
    o.push(texto(l.nombre, 'texto', 19, lx + 28, y + 13, M.suave),
      `<rect x="${bx}" y="${y}" width="${bw}" height="14" rx="7" fill="${M.vacio}"/>`,
      `<rect class="barra" x="${bx}" y="${y}" width="${r(Math.max(6, (bw * l.pct) / 100))}" height="14" rx="7" fill="${colores[i]}"${colores[i] === Y ? ` stroke="${M.tinta}" stroke-width="1"` : ''}/>`,
      texto(`${r(l.pct)} %`.replace('.', ','), 'texto', 18, lx + lw - 28, y + 13, M.tenue, { ancla: 'fin' }));
  });
  const H = ay + ah + 56;
  o.push(texto(`Datos públicos de GitHub · actualizado el ${d.actualizado}`, 'texto', 17, W - pad, H - 20, M.tenue, { ancla: 'fin' }));
  const alt = `${d.repos} repositorios públicos, ${d.estrellas} estrellas, ${d.contribuciones} contribuciones en el último año y ${d.seguidores} seguidores. Lenguajes: ${d.lenguajes.map((l) => `${l.nombre} ${Math.round(l.pct)} %`).join(', ')}.`;
  return envolver(W, H, alt, ENTRADA, fondoPlano(M, W, H) + o.join(''));
}

// ── 4. Herramientas ────────────────────────────────────────────────────────
function stack(m) {
  const M = MODO[m], pad = 36, fila = 64, o = [];
  const H = pad * 2 + STACK.length * fila - 12;
  STACK.forEach(([area, items], i) => {
    const y = pad + i * fila;
    o.push(texto(area, 'texto', 22, pad + 8, y + 33, M.tenue));
    o.push(chips(M, items, pad + 230, y, 22, [M.acento]));
  });
  const alt = STACK.map(([a, it]) => `${a}: ${it.join(', ')}`).join('. ');
  return envolver(W, H, alt, '', fondoPlano(M, W, H) + o.join(''));
}

// ── 5. Proyectos destacados ────────────────────────────────────────────────
const PW = 780, PH = 250;
function proyecto(p, m) {
  const M = MODO[m], o = [fondoPlano(M, PW, PH)];
  o.push(p.marca ? marca(p.marca, 32, 32, 48, M.tinta) : icono(p.icono || 'code', 28, 28, 56, M.acento));
  let size = 28; while (medir(limpiar(p.titulo, 'titulo'), 'titulo', size) > PW - 140) size -= 1;
  o.push(titulo(p.titulo, size, 104, 66, M.tinta));
  o.push(texto(p.repo, 'texto', 18, 104, 94, M.tenue));
  partir(p.texto, 'texto', 21, PW - 64).slice(0, 2).forEach((l, i) => o.push(texto(l, 'texto', 21, 32, 148 + i * 30, M.suave)));
  const info = datos?.destacados?.find((x) => x.repo === p.repo);
  if (info) {
    let x = 32; const y = PH - 30;
    if (info.lenguaje) { o.push(`<circle cx="${x + 7}" cy="${y - 7}" r="7" fill="${v[500]}"/>`, texto(info.lenguaje, 'texto', 18, x + 22, y, M.tenue)); x += 40 + medir(limpiar(info.lenguaje, 'texto'), 'texto', 18); }
    if (info.estrellas > 0) o.push(icono('star', x, y - 20, 22, M.acento), texto(cifra(info.estrellas), 'texto', 18, x + 28, y, M.tenue));
  }
  return envolver(PW, PH, `${p.titulo}: ${p.texto}`, '', o.join(''));
}

// ── 6. Familia de productos (BRAND.md §2) ──────────────────────────────────
const PRODUCTOS = [
  ['learning', 'WillEdTech Learning', 'Aprendizaje en tu LMS · LTI 1.3'],
  ['campus', 'WillEdTech Campus', 'Tu aula virtual'],
  ['author', 'WillEdTech Author', 'Crea presentaciones interactivas'],
  ['interact', 'WillEdTech Interact', 'Interacción en vivo con tu audiencia'],
  ['forge', 'WillEdTech Forge', 'Fábrica de recursos interactivos'],
  ['platform-studio', 'WillEdTech Platform Studio', 'Generador de contenido'],
  ['pad', 'Pad by WillEdTech', 'Escritura colaborativa en tiempo real'],
  ['livecodes', 'LiveCodes by WillEdTech', 'Programación en vivo en el navegador'],
  ['openproject', 'OpenProject by WillEdTech', 'Planea y sigue tus proyectos'],
  ['iot', 'IoT by WillEdTech', 'Sensores y datos en tiempo real'],
];
function familia(m) {
  const M = MODO[m], cols = 5, gap = 20, pad = 28, cw = (W - 2 * pad - (cols - 1) * gap) / cols, ch = 230;
  const filas = Math.ceil(PRODUCTOS.length / cols), FH = filas * ch + (filas - 1) * gap + 2 * pad;
  const o = [fondoPlano(M, W, FH)];
  PRODUCTOS.forEach(([slug, nombre, desc], i) => {
    const x = pad + (i % cols) * (cw + gap), y = pad + Math.floor(i / cols) * (ch + gap), ix = x + 28;
    o.push(tarjeta(M, x, y, cw, ch), marca(slug, ix, y + 28, 64, M.tinta));
    let size = 22; while (medir(nombre, 'texto', size) > cw - 56) size -= 0.5;
    o.push(texto(nombre, 'texto', size, ix, y + 136, M.tinta));
    partir(desc, 'texto', 18, cw - 56).forEach((l, j) => o.push(texto(l, 'texto', 18, ix, y + 170 + j * 24, M.tenue)));
  });
  return envolver(W, FH, 'Familia WillEdTech: ' + PRODUCTOS.map(([, n, d]) => `${n} (${d})`).join(', '), '', o.join(''));
}

// ── Escritura ──────────────────────────────────────────────────────────────
const ambos = (fn, base) => Object.fromEntries(['claro', 'oscuro'].map((m) => [`${base}-${m}.svg`, fn(m)]));
function escribir(dir, archivos) {
  mkdirSync(dir, { recursive: true });
  for (const [n, t] of Object.entries(archivos)) writeFileSync(join(dir, n), t);
  console.log(`${Object.keys(archivos).length} archivos en ${dir}`);
}
escribir(SALIDA, {
  ...ambos(banner, 'banner'), ...ambos(terminal, 'terminal'), ...ambos(familia, 'familia'),
  ...(STACK.length ? ambos(stack, 'stack') : {}),
  ...(datos ? ambos(panel, 'panel') : {}),
  ...Object.assign({}, ...DESTACADOS.map((p, i) => ambos((m) => proyecto(p, m), `proyecto-${i + 1}`))),
});
if (!datos) console.log('Sin datos.json: no se generó el panel ni la actividad (los genera la acción con tools/datos.mjs).');

// ── 7. Actividad en el README (texto con enlaces, cambia sola con el modo) ──
const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const diaCorto = (iso) => { const f = new Date(new Date(iso).toLocaleString('en-US', { timeZone: 'America/Bogota' })); return `${f.getDate()} ${MESES[f.getMonth()]}`; };
const md = (t) => String(t ?? '').replace(/[|<>\[\]]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 140);
const ref = (a) => a.titulo ? `[#${a.numero} ${md(a.titulo)}](${a.url})` : `[#${a.numero}](${a.url})`;
const enlaceRepo = (r) => `[${r.split('/')[1]}](https://github.com/${r})`;
function lineaActividad(a) {
  const yo = !ORG;
  switch (a.tipo) {
    case 'repo': return `${yo ? 'Creé' : 'Nuevo repositorio:'} ${yo ? 'el repositorio ' : ''}${enlaceRepo(a.repo)}${a.descripcion ? `: ${md(a.descripcion)}` : ''}`;
    case 'version': return `${yo ? 'Publiqué' : 'Se publicó'} la versión [${md(a.tag)}](${a.url || `https://github.com/${a.repo}/releases`}) de ${enlaceRepo(a.repo)}`;
    case 'commits': return a.n ? `${a.n} ${a.n === 1 ? 'commit' : 'commits'} en ${enlaceRepo(a.repo)}` : `Cambios en ${enlaceRepo(a.repo)}`;
    case 'pr': return `${yo ? 'Abrí' : 'Se abrió'} ${ref(a)} en ${enlaceRepo(a.repo)}`;
    case 'fusion': return `${yo ? 'Fusioné' : 'Se fusionó'} ${ref(a)} en ${enlaceRepo(a.repo)}`;
    case 'issue': return `${yo ? 'Abrí' : 'Se abrió'} ${ref(a)} en ${enlaceRepo(a.repo)}`;
  }
}
const README = join(AQUI, PERFIL.readme);
if (datos && existsSync(README)) {
  const actual = readFileSync(README, 'utf8');
  const ini = '<!-- ACTIVIDAD:INICIO -->', fin = '<!-- ACTIVIDAD:FIN -->';
  if (actual.includes(ini) && actual.includes(fin)) {
    const act = (datos.actividad ?? []).slice(0, 8).map((a) => `- **${diaCorto(a.fecha)}** · ${lineaActividad(a)}`);
    const nuevos = (datos.recientes ?? []).map((r) => `- ${enlaceRepo(r.repo)}${r.descripcion ? ` · ${md(r.descripcion)}` : ''} · <sub>${diaCorto(r.creado)}${r.lenguaje ? ` · ${r.lenguaje}` : ''}</sub>`);
    const bloque = [ini, '',
      '<table><tr><td valign="top" width="58%">', '', '**Actividad reciente**', '',
      ...(act.length ? act : ['- Sin actividad pública en los últimos 90 días.']), '',
      '</td><td valign="top">', '', '**Repositorios nuevos**', '', ...nuevos, '',
      '</td></tr></table>', '',
      `<sub>Se actualiza sola cada pocas horas con la actividad pública de GitHub · última vez: ${datos.actualizado}</sub>`, '', fin].join('\n');
    const nuevo = actual.slice(0, actual.indexOf(ini)) + bloque + actual.slice(actual.indexOf(fin) + fin.length);
    if (nuevo !== actual) { writeFileSync(README, nuevo); console.log(`Actividad actualizada en ${PERFIL.readme}`); }
  }
}
