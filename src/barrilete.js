// selvinmejia.com · panel de Barrilete (pestaña del panel).
//
// Barrilete no tiene panel propio: este se arma aquí, leyendo su base D1 (binding BARRILETE, solo SELECT).
// Muestra SOLO conteos de todas las cuentas juntas. A propósito, las consultas nunca piden nombres, correos
// ni los textos que la gente escribe en las lecciones. Quien estudia sin cuenta guarda su avance en su
// dispositivo, así que no aparece aquí.

const DIA = 864e5;
const NIVELES = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];
const GAJOS = 12; // unidades por nivel
const LENGUAS = { en: 'Inglés', it: 'Italiano', pt: 'Portugués' };
// Lecciones que cuentan para terminar una unidad (igual que public/js/contenido.js de Barrilete; «reto» es opcional)
const LECCIONES = ['palabras1', 'palabras2', 'frases', 'gramatica', 'dialogo'];
const LECCIONES_C = [...LECCIONES, 'palabras3', 'lectura'];

const diaGT = (ms) => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Guatemala' }).format(new Date(ms));
const sumaDias = (f, n) => new Date(Date.parse(`${f}T12:00:00Z`) + n * DIA).toISOString().slice(0, 10);
const num = (n) => Math.round(n).toLocaleString('es-GT');
const leer = (t) => { try { const x = JSON.parse(t); return x && typeof x === 'object' ? x : {}; } catch { return {}; } };
const completa = (unidad, hechas) => (unidad[0] === 'c' ? LECCIONES_C : LECCIONES).every((x) => hechas?.[x] > 0);

/** Días seguidos con práctica; hoy sin practicar todavía no la rompe. */
function racha(dias, hoy) {
    let f = dias[hoy] > 0 ? hoy : sumaDias(hoy, -1), n = 0;
    while (dias[f] > 0) { n++; f = sumaDias(f, -1); }
    return n;
}

export async function datosBarrilete(db, ahora = Date.now()) {
    const hoy = diaGT(ahora), desde = sumaDias(hoy, -29), semana = sumaDias(hoy, -6);
    const campos = Object.keys(LENGUAS).flatMap((l) => ['l', 'ex', 'nivel', 'inicio'].map((c) => `json_extract(json, '$.prog.${l}.${c}') AS ${l}_${c}`));
    const [cuentas, progreso] = await db.batch([
        db.prepare('SELECT COUNT(*) AS total, COALESCE(SUM(creada >= ?1), 0) AS nuevas FROM cuentas').bind(ahora - 30 * DIA),
        db.prepare(`SELECT json_extract(json, '$.dias') AS dias, ${campos.join(', ')} FROM progreso`),
    ]);
    const porDia = Object.fromEntries(Array.from({ length: 30 }, (_, i) => [sumaDias(desde, i), { puntos: 0, personas: 0 }]));
    const lenguas = Object.fromEntries(Object.keys(LENGUAS).map((l) => [l, { personas: 0, unidades: 0, lecciones: 0, niveles: NIVELES.map(() => 0) }]));
    const gajos = {}, examenes = Object.fromEntries(NIVELES.map((n) => [n, 0]));
    const r = { hoy, desde, cuentas: cuentas.results[0].total, nuevas: cuentas.results[0].nuevas, activas7: 0, activas30: 0, rachas: 0, rachaMayor: 0, puntos: 0, unidades: 0, lecciones: 0, porDia, lenguas, gajos, examenes };
    for (const f of progreso.results || []) {
        const dias = leer(f.dias);
        let en7 = false, en30 = false;
        for (const [d, n] of Object.entries(dias)) {
            if (!porDia[d] || !(n > 0)) continue;
            porDia[d].puntos += n; porDia[d].personas++; r.puntos += n;
            en30 = true; if (d >= semana) en7 = true;
        }
        r.activas7 += en7; r.activas30 += en30;
        const s = racha(dias, hoy);
        if (s >= 2) r.rachas++;
        r.rachaMayor = Math.max(r.rachaMayor, s);
        for (const [l, x] of Object.entries(lenguas)) {
            const hechas = leer(f[`${l}_l`]);
            const n = Object.values(hechas).reduce((t, u) => t + Object.values(u || {}).filter((v) => v > 0).length, 0);
            if (!n && !f[`${l}_inicio`]) continue; // nunca empezó este idioma
            x.personas++; x.lecciones += n; r.lecciones += n;
            x.niveles[Math.min(Math.max(Number(f[`${l}_nivel`]) || 0, 0), NIVELES.length - 1)]++;
            for (const [u, m] of Object.entries(hechas)) if (completa(u, m)) { gajos[u] = (gajos[u] || 0) + 1; x.unidades++; r.unidades++; }
            for (const [n2, nota] of Object.entries(leer(f[`${l}_ex`]))) if (nota >= 80 && n2 in examenes) examenes[n2]++;
        }
    }
    return r;
}

// ------------------------------------------------------------------ dibujo
const COLORES = ['#2349D8', '#E0263C', '#FFC629', '#17A9BC'];

/** El barrilete de todos: 6 anillos (A1 al centro) de 12 gajos; un gajo se pinta cuando alguien termina esa unidad. */
function barrilete(d) {
    const max = Math.max(1, ...Object.values(d.gajos));
    const p = (r, k) => { const a = ((k * 30 - 90) * Math.PI) / 180; return `${(r * Math.cos(a)).toFixed(1)} ${(r * Math.sin(a)).toFixed(1)}`; };
    let s = '';
    NIVELES.forEach((nivel, i) => {
        const r0 = 18 + i * 25, r1 = r0 + 24;
        for (let k = 0; k < GAJOS; k++) {
            const n = d.gajos[`${nivel.toLowerCase()}-${String(k + 1).padStart(2, '0')}`] || 0;
            const color = n ? `fill="${COLORES[(k + i) % 4]}" fill-opacity="${(0.45 + 0.55 * (n / max)).toFixed(2)}"` : 'class="vacio"';
            s += `<path d="M${p(r0, k)}L${p(r1, k)}L${p(r1, k + 1)}L${p(r0, k + 1)}Z" ${color}><title>${nivel} · unidad ${k + 1}: ${n ? `terminada ${n} ${n === 1 ? 'vez' : 'veces'}` : 'nadie la ha terminado'}</title></path>`;
        }
    });
    return `<svg class="kite" viewBox="-172 -172 344 344" role="img" aria-label="Unidades terminadas entre todas las cuentas, por nivel">${s}</svg>`;
}

function columnas(d, campo, unidad) {
    const dias = Object.entries(d.porDia), max = Math.max(...dias.map(([, x]) => x[campo]));
    if (!max) return '<p class="nada">Nadie con cuenta ha practicado en estos 30 días.</p>';
    const corta = (f) => `${Number(f.slice(8))}/${Number(f.slice(5, 7))}`;
    return `<div class="cols">${dias.map(([f, x]) => `<i style="height:${x[campo] ? Math.max(3, (x[campo] / max) * 100).toFixed(1) : 0}%" title="${corta(f)}: ${num(x[campo])} ${unidad}"></i>`).join('')}</div>
      <div class="eje"><span>${corta(d.desde)}</span><span>máximo en un día: ${num(max)}</span><span>${corta(d.hoy)}</span></div>`;
}

export function paginaBarrilete(d) {
    const kpi = (l, v, s) => `<article class="card kpi"><span class="l">${l}</span><span class="v">${v}</span><span class="s">${s}</span></article>`;
    const card = (t, sub, c) => `<article class="card"><header><h3>${t}</h3><span>${sub}</span></header>${c}</article>`;
    const una = (n, a, b) => `${num(n)} ${n === 1 ? a : b}`;
    const maxP = Math.max(1, ...Object.values(d.lenguas).map((x) => x.personas));
    const idiomas = Object.entries(d.lenguas).sort((a, b) => b[1].personas - a[1].personas).map(([l, x]) =>
        `<li><div><b>${LENGUAS[l]}</b><span>${una(x.personas, 'persona', 'personas')}</span></div><div class="barra"><i style="width:${(x.personas / maxP) * 100}%"></i></div><small>${una(x.lecciones, 'lección hecha', 'lecciones hechas')} · ${una(x.unidades, 'unidad terminada', 'unidades terminadas')}</small></li>`).join('');
    const celda = (n) => `<td class="${n ? '' : 'cero'}">${n || '·'}</td>`;
    const niveles = `<table><thead><tr><th>Nivel</th>${Object.values(LENGUAS).map((n) => `<th>${n}</th>`).join('')}<th>Exámenes aprobados</th></tr></thead><tbody>${NIVELES.map((n, i) => `<tr><th>${n}</th>${Object.keys(LENGUAS).map((l) => celda(d.lenguas[l].niveles[i])).join('')}${celda(d.examenes[n])}</tr>`).join('')}</tbody></table>`;
    return `<!DOCTYPE html><html lang="es" data-theme="dark"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex, nofollow"><title>Barrilete · Panel</title>
<script>try{document.documentElement.dataset.theme=localStorage.getItem('sm.theme')==='light'?'light':'dark'}catch(e){}</script>
<style>
:root { color-scheme: dark; --bg: #0E1740; --papel: #17225A; --hueco: #212E70; --linea: #3B4A94; --tinta: #EDF2FF; --suave: #B3BFEA; --azul: #8FA8FF; }
[data-theme="light"] { color-scheme: light; --bg: #DFEEFA; --papel: #fff; --hueco: #E3ECF6; --linea: #B9CFE4; --tinta: #16204A; --suave: #4C5884; --azul: #2349D8; }
* { box-sizing: border-box; }
body { margin: 0; background: var(--bg); color: var(--tinta); font: 15px/1.5 ui-sans-serif, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; }
main { max-width: 1240px; margin: 0 auto; padding: 24px; display: grid; gap: 16px; }
.top { display: flex; align-items: center; gap: 12px; padding: 10px 16px; background: var(--papel); border-bottom: 1px solid var(--linea); }
.top svg { flex: none; width: 40px; height: 40px; padding: 7px; border-radius: 11px; background: linear-gradient(145deg, #4A6CF0, #1A38AD); fill: none; stroke: #fff; stroke-width: 1.7; stroke-linecap: round; stroke-linejoin: round; }
.top h1 { margin: 0; font-size: 18px; line-height: 1.25; letter-spacing: -.01em; }
.top p { margin: 0; font-size: 13px; color: var(--suave); }
.card { background: var(--papel); border: 1px solid var(--linea); border-radius: 16px; padding: 16px 18px; min-width: 0; }
.card header { display: flex; justify-content: space-between; align-items: baseline; gap: 6px 12px; flex-wrap: wrap; margin-bottom: 12px; }
.card h3 { margin: 0; font-size: 16px; } .card header span { color: var(--suave); font-size: 13px; }
.kpis { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px; }
.kpi { display: flex; flex-direction: column; gap: 2px; } .kpi .l, .kpi .s { color: var(--suave); font-size: 13px; } .kpi .v { font-size: 32px; line-height: 1.15; font-weight: 700; font-variant-numeric: tabular-nums; }
.dos { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; }
.kite { display: block; width: min(100%, 420px); margin: 0 auto; } .kite path { stroke: var(--papel); stroke-width: 1.5; } .kite .vacio { fill: var(--hueco); }
.cols { display: flex; align-items: flex-end; gap: 3px; height: 150px; border-bottom: 1px solid var(--linea); } .cols i { flex: 1; min-width: 0; background: var(--azul); border-radius: 3px 3px 0 0; }
.eje { display: flex; justify-content: space-between; margin-top: 6px; color: var(--suave); font-size: 12.5px; }
.pila { display: grid; gap: 16px; align-content: start; }
ul { list-style: none; margin: 0; padding: 0; display: grid; gap: 14px; } li > div:first-child { display: flex; justify-content: space-between; } li small, li span { color: var(--suave); }
.barra { height: 8px; border-radius: 4px; background: var(--hueco); margin: 5px 0 4px; overflow: hidden; } .barra i { display: block; height: 100%; background: var(--azul); border-radius: 4px; }
.tabla { overflow-x: auto; } table { width: 100%; border-collapse: collapse; font-variant-numeric: tabular-nums; } th, td { padding: 8px; text-align: right; border-top: 1px solid var(--linea); } thead th { border: 0; color: var(--suave); font-size: 13px; font-weight: 500; } tr > :first-child { text-align: left; } .cero { color: var(--suave); }
.nada, .nota { color: var(--suave); margin: 0; } .nota { font-size: 13px; }
@media (max-width: 860px) { .kpis { grid-template-columns: repeat(2, minmax(0, 1fr)); } .dos { grid-template-columns: minmax(0, 1fr); } main { padding: 16px; } }
</style></head><body><div class="top"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5 19 9.6 12 17 5 9.6z"/><path d="M12 2.5V17M5 9.6h14"/><path d="M12 17c0 3.2-3.6 1.4-4.2 4.5"/></svg><div><h1>Panel de Barrilete</h1><p>Cuánto se practica, sin nombres ni correos</p></div></div>
<main>
<section class="kpis">
${kpi('Cuentas', num(d.cuentas), `${una(d.nuevas, 'nueva', 'nuevas')} en 30 días`)}
${kpi('Practicaron esta semana', num(d.activas7), `${num(d.activas30)} en 30 días`)}
${kpi('Unidades terminadas', num(d.unidades), una(d.lecciones, 'lección hecha', 'lecciones hechas'))}
${kpi('Racha más larga hoy', una(d.rachaMayor, 'día', 'días'), `${una(d.rachas, 'cuenta', 'cuentas')} con racha de 2 días o más`)}
</section>
<section class="dos">
${card('El barrilete de todos', 'un gajo por unidad; A1 al centro, C2 afuera', barrilete(d))}
<div class="pila">
${card('Puntos por día', `${num(d.puntos)} en 30 días`, columnas(d, 'puntos', 'puntos'))}
${card('Idiomas que estudian', 'una persona puede llevar varios', `<ul>${idiomas}</ul>`)}
</div>
</section>
${card('En qué nivel van', 'personas por idioma', `<div class="tabla">${niveles}</div>`)}
<p class="nota">Solo cuenta a quien entró con Google. Sin cuenta, el avance se queda en el dispositivo y no llega aquí. Barrilete no mide visitas; los clics desde este sitio están en la pestaña Central.</p>
</main></body></html>`;
}

/** Lo que sirve la pestaña /panel/app/barrilete/panel (la sesión ya la revisó src/index.js). */
export async function panelBarrilete(request, env) {
    if (request.method !== 'GET' && request.method !== 'HEAD') return new Response('No permitido', { status: 405 });
    if (new URL(request.url).pathname.replace(/\/+$/, '') !== '/panel') return new Response('No encontrado', { status: 404 });
    if (!env.BARRILETE) throw new Error('falta la base BARRILETE');
    return new Response(paginaBarrilete(await datosBarrilete(env.BARRILETE)), { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
}
