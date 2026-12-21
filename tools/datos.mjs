// Reúne los datos públicos de la cuenta en GitHub y los guarda en <salida>/datos.json.
// Lo ejecuta la acción .github/workflows/perfil.yml cada pocas horas.
//
//   GITHUB_TOKEN=<token> node tools/datos.mjs
//
// La cuenta y el tipo (persona u organización) salen de PERFIL en tools/config.mjs.
// Solo se leen datos públicos: repositorios públicos propios (sin bifurcaciones), estrellas,
// seguidores, lenguajes, actividad del último año y eventos públicos recientes.
import { writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PERFIL, DESTACADOS } from './config.mjs';

const AQUI = join(dirname(fileURLToPath(import.meta.url)), '..');
const { cuenta: CUENTA, tipo: TIPO } = PERFIL;
const TOKEN = process.env.GITHUB_TOKEN;
if (!TOKEN) { console.error('Falta GITHUB_TOKEN'); process.exit(1); }
const H = { Authorization: `Bearer ${TOKEN}`, Accept: 'application/vnd.github+json', 'User-Agent': 'perfil-willedtech' };
const espera = (ms) => new Promise((ok) => setTimeout(ok, ms));

async function rest(ruta, { reintentar202 = false } = {}) {
  for (let i = 0; i < 6; i++) {
    const res = await fetch(`https://api.github.com${ruta}`, { headers: H });
    if (res.status === 202 && reintentar202) { await espera(3000); continue; } // GitHub calcula la estadística
    if (res.status === 204) return [];
    if (!res.ok) throw new Error(`${ruta}: HTTP ${res.status}`);
    return res.json();
  }
  return null;
}
async function paginas(ruta, max = 10) {
  const todo = [];
  for (let p = 1; p <= max; p++) {
    const lote = await rest(`${ruta}${ruta.includes('?') ? '&' : '?'}per_page=100&page=${p}`);
    todo.push(...lote);
    if (lote.length < 100) break;
  }
  return todo;
}

const org = TIPO === 'org';
const cuenta = await rest(org ? `/orgs/${CUENTA}` : `/users/${CUENTA}`);
const repos = (await paginas(org ? `/orgs/${CUENTA}/repos?type=public` : `/users/${CUENTA}/repos?type=owner`))
  .filter((r) => !r.fork && !r.private);

// Lenguajes: bytes por lenguaje en los repos públicos con actividad en los dos últimos años.
const corte = Date.now() - 2 * 365 * 864e5;
const activos = repos.filter((r) => Date.parse(r.pushed_at) > corte && !r.archived);
const bytes = {};
for (const r of activos) {
  for (const [l, b] of Object.entries(await rest(`/repos/${r.full_name}/languages`))) bytes[l] = (bytes[l] ?? 0) + b;
}
const total = Object.values(bytes).reduce((a, b) => a + b, 0) || 1;
const ordenados = Object.entries(bytes).sort((a, b) => b[1] - a[1]);
const lenguajes = ordenados.slice(0, 5).map(([nombre, b]) => ({ nombre, pct: (100 * b) / total }));
const resto = ordenados.slice(5).reduce((a, [, b]) => a + b, 0);
if (resto) lenguajes.push({ nombre: 'Otros', pct: (100 * resto) / total });

// Actividad del último año, como semanas de [fecha, cantidad].
let semanas, contribuciones;
if (org) {
  // Una organización no tiene calendario: se suman los commits diarios de sus repos públicos.
  const porSemana = new Map();
  for (const r of activos) {
    const st = await rest(`/repos/${r.full_name}/stats/commit_activity`, { reintentar202: true });
    for (const w of st ?? []) {
      const prev = porSemana.get(w.week) ?? [0, 0, 0, 0, 0, 0, 0];
      porSemana.set(w.week, prev.map((n, i) => n + w.days[i]));
    }
  }
  // 53 semanas que terminan en la actual, empezando en domingo.
  const hoy = new Date(); hoy.setUTCHours(0, 0, 0, 0);
  const inicio = new Date(hoy); inicio.setUTCDate(hoy.getUTCDate() - hoy.getUTCDay() - 52 * 7);
  semanas = [];
  for (let s = 0; s < 53; s++) {
    const t = new Date(inicio); t.setUTCDate(inicio.getUTCDate() + s * 7);
    const dias = porSemana.get(t.getTime() / 1000) ?? [0, 0, 0, 0, 0, 0, 0];
    const sem = [];
    for (let d = 0; d < 7; d++) {
      const f = new Date(t); f.setUTCDate(t.getUTCDate() + d);
      if (f <= hoy) sem.push([f.toISOString().slice(0, 10), dias[d]]);
    }
    semanas.push(sem);
  }
  contribuciones = semanas.flat().reduce((a, [, n]) => a + n, 0);
} else {
  const consulta = `query($u:String!){user(login:$u){contributionsCollection{contributionCalendar{totalContributions weeks{contributionDays{date contributionCount}}}}}}`;
  const gql = await fetch('https://api.github.com/graphql', { method: 'POST', headers: H, body: JSON.stringify({ query: consulta, variables: { u: CUENTA } }) }).then((r) => r.json());
  if (gql.errors) throw new Error('GraphQL: ' + JSON.stringify(gql.errors));
  const cal = gql.data.user.contributionsCollection.contributionCalendar;
  semanas = cal.weeks.map((w) => w.contributionDays.map((d) => [d.date, d.contributionCount]));
  contribuciones = cal.totalContributions;
}

// Eventos públicos recientes: repos nuevos, versiones, commits, PR e issues.
const eventos = await rest(org ? `/orgs/${CUENTA}/events?per_page=100` : `/users/${CUENTA}/events/public?per_page=100`);
const descripciones = Object.fromEntries(repos.map((r) => [r.full_name, r.description]));
const actividad = [];
for (const e of eventos) {
  const repo = e.repo.name, fecha = e.created_at, p = e.payload ?? {};
  let tipo = null, detalle = {};
  if (e.type === 'CreateEvent' && p.ref_type === 'repository') { tipo = 'repo'; detalle = { descripcion: p.description || descripciones[repo] || '' }; }
  else if (e.type === 'ReleaseEvent' && p.action === 'published') { tipo = 'version'; detalle = { tag: p.release?.tag_name, url: p.release?.html_url }; }
  else if (e.type === 'PushEvent') { tipo = 'commits'; detalle = { n: p.size ?? p.distinct_size ?? p.commits?.length ?? null, antes: p.before, despues: p.head }; }
  else if (e.type === 'PullRequestEvent' && (p.action === 'opened' || (p.action === 'closed' && p.pull_request?.merged))) {
    tipo = p.action === 'opened' ? 'pr' : 'fusion'; detalle = { numero: p.number, titulo: p.pull_request?.title, url: p.pull_request?.html_url };
  } else if (e.type === 'IssuesEvent' && p.action === 'opened') { tipo = 'issue'; detalle = { numero: p.issue?.number, titulo: p.issue?.title, url: p.issue?.html_url }; }
  if (!tipo) continue;
  // Los commits del mismo repo en el mismo día se agrupan en una sola línea.
  const dia = fecha.slice(0, 10), previo = actividad.find((a) => a.tipo === 'commits' && tipo === 'commits' && a.repo === repo && a.fecha.slice(0, 10) === dia);
  if (previo) { previo.n = previo.n == null || detalle.n == null ? null : previo.n + detalle.n; continue; }
  actividad.push({ tipo, repo, fecha, ...detalle });
}

// La API de eventos ya no siempre trae el detalle: se completa con consultas al repo.
for (const a of actividad.slice(0, 12)) {
  try {
    if ((a.tipo === 'pr' || a.tipo === 'fusion') && a.numero && !a.titulo) {
      const pr = await rest(`/repos/${a.repo}/pulls/${a.numero}`); a.titulo = pr.title; a.url = pr.html_url;
    } else if (a.tipo === 'issue' && a.numero && !a.titulo) {
      const is = await rest(`/repos/${a.repo}/issues/${a.numero}`); a.titulo = is.title; a.url = is.html_url;
    } else if (a.tipo === 'commits' && a.n == null && a.antes && a.despues && !/^0+$/.test(a.antes)) {
      a.n = (await rest(`/repos/${a.repo}/compare/${a.antes}...${a.despues}`)).total_commits;
    }
  } catch { /* si el repo dejó de ser público, la línea queda sin detalle */ }
  if ((a.tipo === 'pr' || a.tipo === 'fusion') && !a.url && a.numero) a.url = `https://github.com/${a.repo}/pull/${a.numero}`;
  if (a.tipo === 'issue' && !a.url && a.numero) a.url = `https://github.com/${a.repo}/issues/${a.numero}`;
  delete a.antes; delete a.despues;
}

// Repositorios nuevos (los más recientes, aunque su creación ya no esté en los eventos).
const recientes = [...repos].sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at)).slice(0, 4)
  .map((r) => ({ repo: r.full_name, url: r.html_url, descripcion: r.description || '', creado: r.created_at, lenguaje: r.language }));

// Proyectos destacados: estrellas, bifurcaciones y lenguaje principal.
const destacados = [];
for (const d of DESTACADOS) {
  try {
    const r = await rest(`/repos/${d.repo}`);
    destacados.push({ repo: d.repo, estrellas: r.stargazers_count, bifurcaciones: r.forks_count, lenguaje: r.language });
  } catch (e) { console.warn(`Sin datos de ${d.repo}: ${e.message}`); }
}

const datos = {
  cuenta: CUENTA,
  tipo: TIPO,
  actualizado: new Date().toISOString().slice(0, 10),
  seguidores: cuenta.followers ?? 0,
  repos: repos.length,
  estrellas: repos.reduce((a, r) => a + r.stargazers_count, 0),
  contribuciones,
  semanas,
  lenguajes,
  destacados,
  recientes,
  actividad: actividad.slice(0, 12),
};
const salida = join(AQUI, PERFIL.salida);
mkdirSync(salida, { recursive: true });
writeFileSync(join(salida, 'datos.json'), JSON.stringify(datos, null, 1) + '\n');
console.log(`datos.json · ${datos.repos} repos · ${datos.estrellas} estrellas · ${datos.contribuciones} contribuciones · ${datos.actividad.length} eventos`);
