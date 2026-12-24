// selvinmejia.com · panel de Barrilete (pestaña del panel).
//
// Barrilete no tiene panel propio: este se arma aquí, leyendo su base D1 (binding BARRILETE, solo SELECT). Dos fuentes:
//   conteos   sumas anónimas por día (visitas, países, lecciones…) de todo el mundo, con o sin cuenta
//   progreso  avance de quienes entraron con Google, para saber niveles, unidades y rachas
//   ia_uso    neuronas de IA gastadas por día, entre todos
//   miembros  cuántos grupos de amigos hay (nunca quién está con quién)
//   cuentas   quién se registró, cuándo y su última conexión (fecha, país, aparato)
// Todo son conteos salvo la lista de usuarios (nombre, correo y resumen de avance). Lo que muestra está dicho en la
// privacidad de Barrilete (public/privacidad.html): si se agrega un dato personal, va primero ahí.
// A propósito, las consultas nunca piden los textos que la gente escribe.

import { MAPA } from './mapa.js';

const DIA = 864e5;
const NIVELES = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];
const LENGUAS = { en: 'Inglés' };
export const PERIODOS = [7, 30, 90, 365];
// Lecciones que cuentan para terminar una unidad (igual que public/js/contenido.js de Barrilete; «reto» es opcional)
const LECCIONES = ['palabras1', 'palabras2', 'frases', 'gramatica', 'dialogo', 'palabras3', 'lectura', 'palabras4', 'oido'];
const LECCIONES_C = [...LECCIONES, 'lectura2'];
// Antes del refuerzo (diciembre de 2026) las unidades tenían menos lecciones; quien ya las había terminado las conserva
const DE_ANTES = LECCIONES.slice(0, 5), DE_ANTES_C = LECCIONES.slice(0, 7);

const diaGT = (ms) => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Guatemala' }).format(new Date(ms));
const sumaDias = (f, n) => new Date(Date.parse(`${f}T12:00:00Z`) + n * DIA).toISOString().slice(0, 10);
const num = (n) => Math.round(n).toLocaleString('es-GT');
const una = (n, a, b) => `${num(n)} ${n === 1 ? a : b}`;
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const leer = (t) => { try { const x = JSON.parse(t); return x && typeof x === 'object' ? x : {}; } catch { return {}; } };
const total = (o) => Object.values(o || {}).reduce((s, v) => s + v, 0);
const completa = (unidad, hechas, antes, curso) => {
    const c = unidad[0] === 'c', todas = (lista) => lista.every((x) => hechas?.[x] > 0);
    // Sin «curso», la persona no ha vuelto a abrir la app desde el refuerzo
    return antes?.[unidad] > 0 || todas(c ? LECCIONES_C : LECCIONES) || (!(curso >= 2) && todas(c ? DE_ANTES_C : DE_ANTES));
};

/** Lecciones terminadas, y el nivel en el que va. */
const lecciones = (hechas) => Object.values(hechas).reduce((t, u) => t + Object.values(u || {}).filter((v) => v > 0).length, 0);
const nivelDe = (n) => NIVELES[Math.min(Math.max(Number(n) || 0, 0), NIVELES.length - 1)];
const MAX_LISTA = 200; // filas de la lista de usuarios: los que se conectaron más recientemente

/** Días seguidos con práctica; hoy sin practicar todavía no la rompe. */
function racha(dias, hoy) {
    let f = dias[hoy] > 0 ? hoy : sumaDias(hoy, -1), n = 0;
    while (dias[f] > 0) { n++; f = sumaDias(f, -1); }
    return n;
}

export async function datosBarrilete(db, dias = 30, ahora = Date.now()) {
    const hoy = diaGT(ahora), desde = sumaDias(hoy, 1 - dias), previo = sumaDias(desde, -dias), semana = sumaDias(hoy, -6);
    const campos = Object.keys(LENGUAS).flatMap((l) => ['l', 'antes', 'ex', 'nivel', 'inicio'].map((c) => `json_extract(json, '$.prog.${l}.${c}') AS ${l}_${c}`));
    const inicio = (f) => Date.parse(`${f}T06:00:00Z`); // medianoche de Guatemala
    const mes = sumaDias(hoy, -29);
    const [cuentas, progreso, sumas, diario, antes, primero, registros, conexiones, gente] = await db.batch([
        db.prepare('SELECT COUNT(*) AS total, COALESCE(SUM(creada >= ?1), 0) AS nuevas, COALESCE(SUM(creada >= ?2), 0) AS nuevasHoy FROM cuentas').bind(inicio(desde), inicio(hoy)),
        db.prepare(`SELECT json_extract(json, '$.dias') AS dias, json_extract(json, '$.curso') AS curso, ${campos.join(', ')} FROM progreso`),
        db.prepare('SELECT tipo, detalle, SUM(n) AS n FROM conteos WHERE dia >= ?1 GROUP BY tipo, detalle').bind(desde),
        db.prepare("SELECT dia, tipo, SUM(n) AS n FROM conteos WHERE dia >= ?1 AND tipo IN ('visita', 'leccion', 'conexion') GROUP BY dia, tipo").bind(desde),
        db.prepare("SELECT tipo, SUM(n) AS n FROM conteos WHERE dia >= ?1 AND dia < ?2 AND tipo IN ('visita', 'leccion') GROUP BY tipo").bind(previo, desde),
        db.prepare("SELECT MIN(dia) AS dia, MIN(CASE WHEN tipo = 'conexion' THEN dia END) AS conexion FROM conteos"),
        db.prepare("SELECT date(creada / 1000 - 21600, 'unixepoch') AS dia, COUNT(*) AS n FROM cuentas WHERE creada >= ?1 GROUP BY 1").bind(inicio(desde)),
        // La última señal de vida: abrir la app o guardar avance. Agrupada: ninguna fila es de una persona en particular
        db.prepare(`SELECT pais, disp, so, nav, CASE WHEN vez >= ?1 THEN 'hoy' WHEN vez >= ?2 THEN 'semana' WHEN vez >= ?3 THEN 'mes' ELSE 'antes' END AS cuando, COUNT(*) AS n
            FROM (SELECT c.pais, c.disp, c.so, c.nav, MAX(c.ultima, COALESCE(p.actualizado, 0)) AS vez FROM cuentas c LEFT JOIN progreso p ON p.id = c.id) GROUP BY 1, 2, 3, 4, 5`).bind(inicio(hoy), inicio(semana), inicio(mes)),
        db.prepare(`SELECT c.nombre, c.correo, c.creada, c.pais, c.disp, c.so, c.nav, MAX(c.ultima, COALESCE(p.actualizado, 0)) AS vez, json_extract(json, '$.dias') AS dias, ${campos.join(', ')}
            FROM cuentas c LEFT JOIN progreso p ON p.id = c.id ORDER BY vez DESC LIMIT ${MAX_LISTA}`),
    ]);
    // Uso de la IA y grupos: solo sumas. Aparte y con tolerancia, por si la base todavía no tiene esas tablas
    const extra = await db.batch([
        db.prepare("SELECT dia, neuronas AS n FROM ia_uso WHERE id = '' AND dia >= ?1").bind(desde),
        db.prepare('SELECT COUNT(DISTINCT grupo) AS n, COUNT(DISTINCT cuenta) AS gente FROM miembros WHERE fuera = 0'),
    ]).catch(() => null);
    const u = { pais: {}, disp: {}, so: {}, nav: {}, cuando: { hoy: 0, semana: 0, mes: 0, antes: 0 } };
    for (const x of conexiones.results) for (const k of Object.keys(u)) { const v = x[k] || 'falta'; u[k][v] = (u[k][v] || 0) + x.n; }
    const c = {}; // c.pais.gt = 14
    for (const { tipo, detalle, n } of sumas.results) (c[tipo] ||= {})[detalle] = n;
    const porDia = Object.fromEntries(Array.from({ length: dias }, (_, i) => [sumaDias(desde, i), { visita: 0, leccion: 0, conexion: 0, registro: 0 }]));
    for (const { dia, tipo, n } of diario.results) if (porDia[dia]) porDia[dia][tipo] = n;
    for (const { dia, n } of registros.results) if (porDia[dia]) porDia[dia].registro = n;
    const cuentaDesde = primero.results[0]?.dia || null;
    const personas = gente.results.map((f) => {
        const suyos = leer(f.dias);
        const cursos = Object.keys(LENGUAS).flatMap((l) => {
            const n = lecciones(leer(f[`${l}_l`]));
            return n || f[`${l}_inicio`] ? [{ l, n, nivel: nivelDe(f[`${l}_nivel`]) }] : [];
        });
        return { nombre: f.nombre || f.correo.split('@')[0], correo: f.correo, creada: f.creada, vez: f.vez, pais: f.pais, disp: f.disp, so: f.so, nav: f.nav, cursos,
            lecciones: cursos.reduce((s, x) => s + x.n, 0), puntos: total(suyos), racha: racha(suyos, hoy) };
    });
    const r = {
        ia: { hoy: extra?.[0].results.find((x) => x.dia === new Date(ahora).toISOString().slice(0, 10))?.n || 0, mayor: Math.max(0, ...(extra?.[0].results || []).map((x) => x.n)) }, grupos: extra?.[1].results[0] || { n: 0, gente: 0 },
        personas, dias, hoy, desde, c, porDia, cuentaDesde, u, conexionDesde: primero.results[0]?.conexion || null,
        // Solo se compara si el periodo anterior se contó completo
        antes: cuentaDesde && cuentaDesde <= previo ? Object.fromEntries(antes.results.map((x) => [x.tipo, x.n])) : null,
        cuentas: cuentas.results[0].total, nuevas: cuentas.results[0].nuevas, nuevasHoy: cuentas.results[0].nuevasHoy, activas7: 0, activas: 0, rachas: 0, rachaMayor: 0, puntos: 0, unidades: 0,
        lenguas: Object.fromEntries(Object.keys(LENGUAS).map((l) => [l, { personas: 0, unidades: 0, lecciones: 0, gajos: {} }])),
        niveles: NIVELES.map(() => 0), aprobados: NIVELES.map(() => 0),
    };
    for (const f of progreso.results || []) {
        const suyos = leer(f.dias);
        let en7 = false, enPeriodo = false;
        for (const [d, n] of Object.entries(suyos)) {
            if (!(n > 0) || d > hoy) continue;
            if (d >= desde) { r.puntos += n; enPeriodo = true; }
            if (d >= semana) en7 = true;
        }
        r.activas7 += en7; r.activas += enPeriodo;
        const s = racha(suyos, hoy);
        if (s >= 2) r.rachas++;
        r.rachaMayor = Math.max(r.rachaMayor, s);
        for (const [l, x] of Object.entries(r.lenguas)) {
            const hechas = leer(f[`${l}_l`]), previas = leer(f[`${l}_antes`]);
            const n = lecciones(hechas);
            if (!n && !f[`${l}_inicio`]) continue; // nunca empezó
            x.personas++; x.lecciones += n;
            r.niveles[NIVELES.indexOf(nivelDe(f[`${l}_nivel`]))]++;
            for (const [u, m] of Object.entries(hechas)) if (completa(u, m, previas, f.curso)) { x.gajos[u] = (x.gajos[u] || 0) + 1; x.unidades++; r.unidades++; }
            for (const [n2, nota] of Object.entries(leer(f[`${l}_ex`]))) if (nota >= 80 && NIVELES.includes(n2)) r.aprobados[NIVELES.indexOf(n2)]++;
        }
    }
    return r;
}

// ------------------------------------------------------------------ el barrilete (mismo dibujo y colores que public/js/barrilete.js de la app)
const PAPEL = { crema: '#FFF0CF', maiz: '#FFB627', coral: '#FF6B4A', fucsia: '#EE2A74', rosa: '#FF9CC0', violeta: '#9A4BE0', anil: '#5A55F0', turquesa: '#27C4D3', jade: '#12B48B', lima: '#C5DC4B' };
const COMBINA = {
    en: [['crema', 'maiz'], ['maiz', 'coral'], ['coral', 'fucsia'], ['fucsia', 'violeta'], ['violeta', 'anil'], ['anil', 'turquesa']],
};
const RADIOS = [12, 31, 46, 60, 73, 84.5, 95];
const punto = (r, g) => { const a = ((g - 90) * Math.PI) / 180; return `${(r * Math.cos(a)).toFixed(2)} ${(r * Math.sin(a)).toFixed(2)}`; };
function barrilete(l, { gajos, personas }) {
    const max = Math.max(1, ...Object.values(gajos));
    let s = '';
    for (let i = 0; i < 48; i++) { const a = i * 7.5; s += `<path d="M${punto(95, a)}L${punto(103.5, a + 3.75)}L${punto(95, a + 7.5)}Z" fill="${PAPEL[COMBINA[l][5][i % 2]]}"/>`; }
    NIVELES.forEach((nivel, k) => {
        const r1 = RADIOS[k], r2 = RADIOS[k + 1];
        for (let u = 0; u < 12; u++) {
            const n = gajos[`${nivel.toLowerCase()}-${String(u + 1).padStart(2, '0')}`] || 0, a1 = u * 30, a2 = a1 + 30;
            const pinta = n ? ` style="fill:${PAPEL[COMBINA[l][k][u % 2]]};fill-opacity:${(0.4 + 0.6 * (n / max)).toFixed(2)}"` : '';
            s += `<path class="gajo" d="M${punto(r1, a1)}L${punto(r2, a1)}A${r2} ${r2} 0 0 1 ${punto(r2, a2)}L${punto(r1, a2)}A${r1} ${r1} 0 0 0 ${punto(r1, a1)}Z"${pinta} data-t="${nivel}, unidad ${u + 1}|${n ? `${una(n, 'cuenta la terminó', 'cuentas la terminaron')}` : 'Nadie la ha terminado'}"/>`;
        }
    });
    s += `<circle r="12" fill="${PAPEL[COMBINA[l][0][1]]}"/><circle r="6.5" fill="${PAPEL[COMBINA[l][0][0]]}"/>`;
    return `<svg class="barrilete" viewBox="-106 -106 212 212" role="img" aria-label="${LENGUAS[l]}: ${total(gajos)} unidades terminadas entre ${personas} cuentas">${s}</svg>`;
}

// ------------------------------------------------------------------ gráficas
/** Tope «redondo» y marcas del eje para que las cifras se lean sin cuentas raras. */
function eje(max) {
    if (max <= 4) return Array.from({ length: Math.max(max, 1) + 1 }, (_, i) => i);
    const base = 10 ** Math.floor(Math.log10(max / 4)), paso = Math.ceil([1, 2, 2.5, 5, 10].find((x) => x * base * 4 >= max) * base);
    return Array.from({ length: Math.ceil(max / paso) + 1 }, (_, i) => i * paso);
}
function columnas(puntos, unidad, vacio) {
    const max = Math.max(...puntos.map((p) => p.n));
    if (!max) return `<p class="nada alto">${vacio}</p>`;
    const marcas = eje(max), tope = marcas.at(-1), cada = Math.ceil(puntos.length / 6);
    return `<div class="grafica"><div class="rejilla" aria-hidden="true">${marcas.map((m) => `<span style="bottom:${(m / tope) * 100}%"><b>${num(m)}</b></span>`).join('')}</div>
      <div class="cols">${puntos.map((p) => `<div data-t="${esc(p.largo)}|${una(p.n, ...unidad)}"><i style="height:${((p.n / tope) * 100).toFixed(2)}%"></i></div>`).join('')}</div>
      <div class="fechas" aria-hidden="true">${puntos.map((p, i) => `<span>${i % cada ? '' : esc(p.corto)}</span>`).join('')}</div></div>`;
}
const fecha = (f, o) => new Date(`${f}T12:00:00Z`).toLocaleDateString('es-GT', { timeZone: 'UTC', ...o });
/** Serie por día; con más de 3 meses, por mes. */
function serie(d, campo) {
    if (d.dias <= 92) return Object.entries(d.porDia).map(([f, x]) => ({ n: x[campo], corto: fecha(f, { day: 'numeric', month: 'short' }), largo: fecha(f, { weekday: 'long', day: 'numeric', month: 'long' }) }));
    const meses = {};
    for (const [f, x] of Object.entries(d.porDia)) meses[f.slice(0, 7)] = (meses[f.slice(0, 7)] || 0) + x[campo];
    return Object.entries(meses).map(([m, n]) => ({ n, corto: fecha(`${m}-15`, { month: 'short' }), largo: fecha(`${m}-15`, { month: 'long', year: 'numeric' }) }));
}
/** Lista con barra: nombre, cifra y su parte. «de» fija el 100 % (si no, la suma). */
function lista(filas, vacio, de = filas.reduce((s, f) => s + f[1], 0)) {
    if (!filas.some((f) => f[1])) return `<p class="nada">${vacio}</p>`;
    const max = Math.max(...filas.map((f) => f[1]));
    return `<ul class="lista">${filas.map(([t, n]) => `<li><span>${esc(t)}</span><b>${num(n)}</b><small>${de ? Math.round((n / de) * 100) : 0} %</small><i style="--n:${n / max}"></i></li>`).join('')}</ul>`;
}
const filas = (o, nombres) => Object.entries(o || {}).sort((a, b) => b[1] - a[1]).map(([k, n]) => [nombres[k] || k, n]);

const ORIGEN = { directo: 'Directo (enlace o favorito)', linkedin: 'LinkedIn', facebook: 'Facebook', instagram: 'Instagram', x: 'X (Twitter)', google: 'Google', bing: 'Bing', duckduckgo: 'DuckDuckGo', whatsapp: 'WhatsApp', github: 'GitHub', youtube: 'YouTube', tiktok: 'TikTok', reddit: 'Reddit', sitio: 'selvinmejia.com', otro: 'Otro sitio' };
const DISP = { movil: 'Teléfono', escritorio: 'Computadora', tablet: 'Tablet' };
const SO = { ios: 'iPhone o iPad', android: 'Android', windows: 'Windows', macos: 'macOS', linux: 'Linux', otro: 'Otro' };
const NAV = { chrome: 'Chrome', safari: 'Safari', edge: 'Edge', firefox: 'Firefox', opera: 'Opera', samsung: 'Samsung Internet', otro: 'Otro' };
const CUANDO = [['hoy', 'Hoy'], ['semana', 'Hace 1 a 6 días'], ['mes', 'Hace 7 a 29 días'], ['antes', 'Hace 30 días o más']];
const FALTA = { falta: 'Todavía sin dato' };
let regiones;
try { regiones = new Intl.DisplayNames(['es'], { type: 'region' }); } catch { /* se muestra el código */ }
const paisDe = (c) => { if (c === 'falta') return FALTA.falta; if (c === 'xx') return 'Sin identificar'; if (c === 't1') return 'Red Tor'; try { return regiones.of(c.toUpperCase()); } catch { return c.toUpperCase(); } };
const TIPO = { palabras1: 'Palabras, primera parte', palabras2: 'Palabras, segunda parte', palabras3: 'Palabras, tercera parte', palabras4: 'Palabras, cuarta parte', frases: 'Frases', gramatica: 'Gramática', lectura: 'Lectura', lectura2: 'Segunda lectura', oido: 'Escuchar', dialogo: 'Diálogo', reto: 'Escribir' };
const PARTE = { inicio: 'Al inicio', mitad: 'A la mitad', final: 'Casi al terminar' };
const CHARLA = { cafe: 'En la cafetería', conocer: 'Conocer a alguien', hotel: 'Llegar al hotel', finde: 'Planes para el sábado', entrevista: 'Entrevista de trabajo', medico: 'Cita con la doctora', reclamo: 'Un reclamo difícil', remoto: '¿Trabajar desde casa?', inversion: 'Convencer a una inversionista', noticias: 'Debate en la radio', ironia: 'Cena con humor británico', mediar: 'Mediar en un conflicto' };
/** «a1-04.frases» → «A1, unidad 4: frases» */
const leccionDe = (k) => { const [, n, u, x] = /^(\w\d)-(\d+)\.(\w+)$/.exec(k) || []; return n ? `${n.toUpperCase()}, unidad ${Number(u)}: ${(TIPO[x] || x).toLowerCase()}` : k; };
const PERIODO = { 7: '7 días', 30: '30 días', 90: '90 días', 365: '1 año' };

const SVG_MAPA = `<svg class="mapa" viewBox="0 0 ${MAPA.w} ${MAPA.h}" role="img" aria-label="Mapa por país; las cifras están en la lista de países">${Object.entries(MAPA.paises).map(([c, d]) => `<path data-c="${c}" d="${d}"/>`).join('')}</svg>`;
// Los volcanes de Agua, Acatenango y Fuego, como en la portada de la app
const VOLCANES = '<svg class="volcanes" viewBox="0 0 1440 320" preserveAspectRatio="none" aria-hidden="true"><path fill="#14606B" d="M0 236C150 214 232 92 306 34q14-10 30 0c76 58 170 176 330 200 130 20 180 8 230-20 66-38 112-108 150-134q14-9 26 2l34 30 30-44q12-14 26-2c56 48 130 128 278 156v98H0z"/><path class="loma" d="M0 284c190-34 330-22 520-14 250 10 420-30 620-26 130 3 220 20 300 34v60H0z"/></svg>';
const MARCA = '<svg class="logo" viewBox="0 0 32 32" aria-hidden="true"><path fill="#EE2A74" d="M16 1v13H3z"/><path fill="#FFB627" d="M16 1l13 13H16z"/><path fill="#5A55F0" d="M3 14h13v13z"/><path fill="#27C4D3" d="M29 14L16 27V14z"/><path fill="none" stroke="#FFF0CF" stroke-width="1.6" stroke-linecap="round" d="M16 27c0 3-3 1.600-3.600 4"/></svg>';

// Corre en el navegador: mapa, lista de países y globos con la cifra exacta
const CLIENTE = `(function(){
var P=JSON.parse(document.getElementById('datos').textContent),q=function(s){return document.querySelector(s)},qa=function(s){return Array.prototype.slice.call(document.querySelectorAll(s))};
var R=['#8A6226','#B07E24','#D69A20','#FFB627','#FFE0A3'],fmt=function(n){return Number(n).toLocaleString('es-GT')},dn;
try{dn=new Intl.DisplayNames(['es'],{type:'region'})}catch(e){}
function nombre(c){if(c==='xx')return 'Sin identificar';if(c==='t1')return 'Red Tor';try{return dn.of(c.toUpperCase())}catch(e){return c.toUpperCase()}}
function bandera(c){return c==='xx'||c==='t1'?'🌐':String.fromCodePoint.apply(null,c.toUpperCase().split('').map(function(l){return 0x1F1A5+l.charCodeAt(0)}))}
var M={usuarios:['usuario','usuarios','Aparecerá cuando alguien con cuenta abra la app.'],visitas:['visita','visitas','El primer país aparecerá aquí con la próxima visita.'],lecciones:['lección','lecciones','Aparecerá con la próxima lección terminada.']};
function que(n){return fmt(n)+' '+M[modo][n===1?0:1]}
var modo='visitas';
function pintar(){
 var d=P[modo],todos=Object.keys(d).map(function(k){return[k,d[k]]}).sort(function(a,b){return b[1]-a[1]}),suma=todos.reduce(function(s,x){return s+x[1]},0);
 var nums=todos.filter(function(x){return x[0]!=='xx'&&x[0]!=='t1'}).map(function(x){return x[1]}).sort(function(a,b){return a-b}),dist=nums.filter(function(x,i){return nums.indexOf(x)===i});
 var cortes=[.2,.4,.6,.8].map(function(p){return dist[Math.floor(p*dist.length)]});
 function clase(v){return dist.length===1?3:dist.length<=5?Math.round(dist.indexOf(v)/(dist.length-1)*4):cortes.filter(function(x){return v>=x}).length}
 qa('.mapa path').forEach(function(p){var v=d[p.dataset.c]||0;p.style.fill=v?R[clase(v)]:''});
 var usadas=[0,1,2,3,4].filter(function(k){return nums.some(function(v){return clase(v)===k})});
 q('#leyenda').innerHTML=nums.length?usadas.map(function(k){var g=nums.filter(function(v){return clase(v)===k}),a=g[0],b=g[g.length-1];return '<span><i style="background:'+R[k]+'"></i>'+(a===b?fmt(a):fmt(a)+' a '+fmt(b))+'</span>'}).join('')+'<span><i class="cero"></i>'+'sin '+M[modo][1]+'</span>':'';
 var reales=todos.filter(function(x){return x[0]!=='xx'&&x[0]!=='t1'}),fuera=suma-reales.reduce(function(s,x){return s+x[1]},0),top=reales.slice(0,10),max=top.length?top[0][1]:1;
 q('#paises').innerHTML=top.length?top.map(function(x,i){return '<li><em>'+(i+1)+'</em><span><u aria-hidden="true">'+bandera(x[0])+'</u>'+nombre(x[0])+'</span><b>'+fmt(x[1])+'</b><small>'+Math.round(x[1]/suma*100)+' %</small><i style="--n:'+x[1]/max+'"></i></li>'}).join(''):'<li class="nada">'+M[modo][2]+'</li>';
 q('#cuantos').textContent=reales.length>10?'10 de '+reales.length+' países':'';
 q('#fuera').textContent=fuera?que(fuera)+' sin país identificado':'';
 qa('[data-modo]').forEach(function(b){b.setAttribute('aria-pressed',b.dataset.modo===modo)});
}
qa('[data-modo]').forEach(function(b){b.onclick=function(){modo=b.dataset.modo;pintar()}});
var b=q('#buscar');
if(b)b.oninput=function(){var t=b.value.trim().toLowerCase(),n=0;qa('[data-busca]').forEach(function(f){f.hidden=f.dataset.busca.indexOf(t)<0;if(!f.hidden)n++});q('#nadie').hidden=n>0};
var g=q('#globo');
function mostrar(e){
 var t=e.target.closest&&e.target.closest('[data-t],[data-c]');if(!t){g.hidden=true;return}
 var a=t.dataset.c?[bandera(t.dataset.c)+' '+nombre(t.dataset.c),que(P[modo][t.dataset.c]||0)]:t.dataset.t.split('|');
 g.innerHTML='<b></b><span></span>';g.firstChild.textContent=a[1];g.lastChild.textContent=a[0];g.hidden=false;
 g.style.left=Math.max(8,Math.min(innerWidth-g.offsetWidth-8,e.clientX+14))+'px';g.style.top=(e.clientY+g.offsetHeight+24>innerHeight?e.clientY-g.offsetHeight-12:e.clientY+16)+'px';
}
document.addEventListener('pointermove',mostrar);document.addEventListener('pointerdown',mostrar);document.addEventListener('scroll',function(){g.hidden=true},true);document.addEventListener('pointerleave',function(){g.hidden=true});
pintar();
})();`;

const ESTILO = `
@font-face { font-family: Gabarito; src: url(fuentes/gabarito.woff2) format('woff2'); font-weight: 400 900; font-display: swap; }
@font-face { font-family: Atkinson; src: url(fuentes/atkinson-400.woff2) format('woff2'); font-weight: 400; font-display: swap; }
@font-face { font-family: Atkinson; src: url(fuentes/atkinson-700.woff2) format('woff2'); font-weight: 700; font-display: swap; }
:root { color-scheme: dark; --cielo: #051D26; --papel: #0B2C37; --hueco: #15404C; --linea: #1D4A57; --tinta: #EDF8F5; --suave: #A5C3C5; --serie: #D08A0C; --serie-2: #FFB627; --bien: #82E093; }
[data-theme="light"] { color-scheme: light; --cielo: #F3F7F5; --papel: #FFFFFF; --hueco: #E4EDEB; --linea: #D6E2E0; --tinta: #08303A; --suave: #486269; --serie: #00839C; --serie-2: #064B56; --bien: #1A7539; }
* { box-sizing: border-box; }
body { margin: 0; background: var(--cielo); color: var(--tinta); font: 400 15.5px/1.5 Atkinson, Verdana, sans-serif; }
h1, h2, h3 { margin: 0; font-family: Gabarito, 'Trebuchet MS', sans-serif; line-height: 1.15; letter-spacing: -.01em; }
h2 { font-size: 1.5rem; font-weight: 800; } h3 { font-size: 1.08rem; font-weight: 700; }
ul, dl, dd, p { margin: 0; padding: 0; } ul { list-style: none; } small { font-size: .84rem; }
button { font: inherit; color: inherit; background: none; border: 0; cursor: pointer; }
:focus-visible { outline: 3px solid var(--serie-2); outline-offset: 2px; }
.ancho { max-width: 1240px; margin: 0 auto; padding-inline: 24px; }
.alba { position: relative; overflow: clip; color: #F3FBF8; background: linear-gradient(180deg, #06283A, #0A4A5B 45%, #2A8385 74%, #A9C596 calc(100% - 6px), var(--cielo) calc(100% - 6px)) no-repeat; }
.alba .ancho { position: relative; z-index: 1; display: flex; flex-wrap: wrap; align-items: center; gap: 14px 16px; padding-block: 22px 104px; }
.volcanes { position: absolute; inset: auto 0 -1px; width: 100%; height: 118px; display: block; } .loma { fill: var(--cielo); }
.logo { width: 46px; height: 46px; } .alba h1 { font-size: 2rem; font-weight: 900; letter-spacing: -.03em; } .alba p { color: #C4DEDD; } .alba .titulo { flex: 1 1 260px; }
.periodo, .modo { display: flex; gap: 2px; padding: 4px; border-radius: 14px; background: #FFFFFF1F; } .periodo a, .modo button { padding: 7px 14px; border-radius: 10px; color: #F3FBF8; font-weight: 700; text-decoration: none; white-space: nowrap; line-height: 1.3; }
.periodo a:hover, .modo button:hover { background: #FFFFFF1F; } .periodo [aria-current], .modo [aria-pressed=true] { background: #FFB627; color: #08303A; }
main { display: grid; gap: 44px; padding-bottom: 48px; } main > section { display: grid; gap: 16px; min-width: 0; }
.cifras { display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 24px 0; margin-top: 4px; } .cifras div { padding-inline: 18px; border-left: 2px solid var(--linea); display: flex; flex-direction: column; } .cifras div:first-child { padding-left: 0; border: 0; }
.cifras dt { order: 0; color: var(--suave); } .cifras .v { font: 800 2.3rem/1.15 Gabarito, sans-serif; letter-spacing: -.02em; } .cifras .s { color: var(--suave); font-size: .9rem; line-height: 1.35; } .cifras .sube { color: var(--bien); font-weight: 700; }
.cifras.dos { grid-template-columns: repeat(2, minmax(0, 1fr)); } .cifras.dos div:nth-child(n) { padding-left: 0; border: 0; } .cifras.dos .v { font-size: 1.7rem; } .hoja tbody th { text-align: left; font-weight: 400; white-space: normal; }
.noche { color: #F3FBF8; background: linear-gradient(175deg, #06283A, #07323F 45%, #0B4F5D); border-radius: 28px; padding: 22px 24px; --suave: #C4DEDD; --hueco: #FFFFFF24; --linea: #FFFFFF2B; --serie: #FFB627; --tinta: #F3FBF8; }
.cab { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px 20px; } .cab p { color: var(--suave); }
.mundo { display: grid; grid-template-columns: minmax(0, 1fr) 21rem; gap: 12px 36px; align-items: start; } .mundo .modo { background: #FFFFFF1F; }
.mapa { display: block; width: 100%; height: auto; } .mapa path { fill: #FFFFFF1A; stroke: #07323F; stroke-width: .6; } .mapa path:hover { stroke: #fff; stroke-width: 1.2; }
.leyenda { display: flex; flex-wrap: wrap; gap: 4px 16px; min-height: 1.5rem; color: var(--suave); font-size: .9rem; } .leyenda span { display: flex; align-items: center; gap: 6px; } .leyenda i { width: 20px; height: 11px; border-radius: 3px; } .leyenda .cero { background: #FFFFFF1A; }
.lista { display: grid; gap: 11px; } .lista li { display: grid; grid-template-columns: minmax(0, 1fr) auto 3.1rem; column-gap: 8px; align-items: baseline; } .lista span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; } .lista b, .lista small { font-variant-numeric: tabular-nums; text-align: right; } .lista small { color: var(--suave); }
.lista i { grid-column: 1/-1; height: 6px; margin-top: 4px; border-radius: 3px; background: linear-gradient(var(--serie), var(--serie)) 0/calc(var(--n) * 100%) 100% no-repeat var(--hueco); }
#paises li:not(.nada) { grid-template-columns: 1.3rem minmax(0, 1fr) auto 3.1rem; } #paises em { font-style: normal; color: var(--suave); font-variant-numeric: tabular-nums; } #paises i { grid-column: 2/-1; } #paises u { text-decoration: none; margin-right: 8px; } #paises .nada { display: block; }
.par { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 20px; } .tres { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 20px; } .horas { display: grid; }
.hoja { background: var(--papel); border-radius: 20px; padding: 18px 20px 20px; min-width: 0; display: grid; gap: 14px; align-content: start; } .hoja header { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: baseline; gap: 2px 12px; } .hoja header span, .hoja > p { color: var(--suave); font-size: .92rem; } .hoja h3 + .lista { margin-top: 0; } .hoja h3:not(:first-child) { margin-top: 10px; }
.grafica { position: relative; padding-left: 38px; } .rejilla { position: absolute; inset: 8px 0 auto 0; height: 170px; } .rejilla span { position: absolute; left: 38px; right: 0; border-top: 1px solid var(--linea); } .rejilla b { position: absolute; right: calc(100% + 8px); top: -9px; font-weight: 400; font-size: 12px; line-height: 18px; color: var(--suave); }
.cols { position: relative; display: flex; height: 178px; padding-top: 8px; } .cols div { flex: 1; min-width: 0; display: flex; align-items: flex-end; justify-content: center; padding-inline: 1px; } .cols i { width: 100%; max-width: 24px; background: var(--serie); border-radius: 4px 4px 0 0; } .cols div:hover i { background: var(--serie-2); }
.fechas { display: flex; margin-top: 6px; height: 1.2rem; color: var(--suave); font-size: 12px; } .fechas span { flex: 1; min-width: 0; white-space: nowrap; overflow: visible; }
.horas .cols { height: 118px; } .horas .rejilla { height: 110px; }
.vuelo { display: grid; justify-items: center; } .vuelo > div { display: grid; justify-items: center; text-align: center; gap: 2px; } .barrilete { width: min(100%, 420px); height: auto; margin-bottom: 8px; } .gajo { fill: #FFFFFF14; stroke: #FFFFFF45; stroke-width: .5; } .gajo:hover { stroke: #fff; stroke-width: 1.4; } .vuelo h3 { font-size: 1.35rem; } .vuelo p { color: var(--suave); }
.tabla { overflow-x: auto; } table { width: 100%; border-collapse: collapse; font-variant-numeric: tabular-nums; } th, td { padding: 9px 10px; text-align: right; border-top: 1px solid var(--linea); white-space: nowrap; } thead th { border: 0; color: var(--suave); font-size: .9rem; font-weight: 400; white-space: normal; vertical-align: bottom; } tr > :first-child { text-align: left; padding-left: 0; } .no { color: var(--suave); }
.gente table { min-width: 940px; } .gente th, .gente td { text-align: left; vertical-align: top; } .gente thead th { white-space: nowrap; } .gente .n { text-align: right; } .gente tbody th { font-weight: 400; } .gente td small, .gente th small { display: block; color: var(--suave); } .gente .tabla { max-height: 34rem; overflow: auto; }
#buscar { font: inherit; color: inherit; width: min(100%, 22rem); min-height: 44px; padding: 8px 14px; border: 1px solid var(--linea); border-radius: 12px; background: var(--hueco); } #buscar::placeholder { color: var(--suave); opacity: 1; }
.nada { color: var(--suave); } .nada.alto { min-height: 170px; display: grid; place-items: center; text-align: center; }
details summary { cursor: pointer; font-weight: 700; min-height: 2rem; } .nota { color: var(--suave); font-size: .92rem; max-width: 80ch; } a { color: inherit; }
#globo { position: fixed; z-index: 9; pointer-events: none; display: grid; padding: 8px 12px; border-radius: 10px; background: #06283A; color: #F3FBF8; border: 1px solid #FFFFFF38; max-width: 260px; } #globo[hidden] { display: none; } #globo span { color: #C4DEDD; font-size: .88rem; }
@media (max-width: 1000px) { .cifras { grid-template-columns: repeat(3, minmax(0, 1fr)); } .cifras div:nth-child(3n + 1) { padding-left: 0; border: 0; } .mundo { grid-template-columns: minmax(0, 1fr); } .tres { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
@media (max-width: 680px) { .gente table { min-width: 0; } .gente table, .gente tbody { display: block; } .gente thead { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); } .gente tr:not([hidden]) { display: grid; grid-template-columns: 1fr 1fr; gap: 10px 14px; padding-block: 16px; border-top: 1px solid var(--linea); } .gente tbody th, .gente tbody td { display: block; padding: 0; border: 0; text-align: left; white-space: normal; overflow-wrap: anywhere; } .gente tbody .n { text-align: left; } .gente tbody th { grid-column: 1/-1; } .gente td::before { content: attr(data-l); display: block; color: var(--suave); font-size: .84rem; } .gente .tabla { max-height: 38rem; } #buscar { width: 100%; }
@media (max-width: 680px) { .ancho { padding-inline: 16px; } .alba .ancho { box-sizing: border-box; min-height: 242px; align-content: flex-start; padding-block: 20px 64px; } main { gap: 34px; } .cifras { grid-template-columns: repeat(2, minmax(0, 1fr)); } .cifras div:nth-child(n) { padding-left: 14px; border-left: 2px solid var(--linea); } .cifras div:nth-child(odd) { padding-left: 0; border: 0; } .par, .tres { grid-template-columns: minmax(0, 1fr); } .noche { padding: 18px 16px; border-radius: 22px; } .vuelo { gap: 8px; } .vuelo h3 { font-size: 1.05rem; } .vuelo p { font-size: .84rem; } .periodo { width: 100%; } .periodo a { flex: 1; text-align: center; padding-inline: 4px; } }
`;

export function paginaBarrilete(d) {
    const c = d.c, visitas = total(c.visita), lecciones = total(c.leccion), paises = Object.keys(c.pais || {}).filter((k) => k !== 'xx' && k !== 't1').length;
    const cuando = d.dias === 365 ? 'en un año' : `en ${d.dias} días`;
    const cambio = (tipo, n) => {
        const a = d.antes?.[tipo];
        if (!a) return '';
        const p = Math.round(((n - a) / a) * 100);
        return `<span class="s ${p > 0 ? 'sube' : ''}">${p > 0 ? '+' : p < 0 ? '−' : ''}${num(Math.abs(p))} % frente al periodo anterior</span>`;
    };
    const kpi = (t, v, s, extra = '') => `<div><dt>${t}</dt><dd class="v">${v}</dd><dd class="s">${s}</dd>${extra.replace(/span/g, 'dd')}</div>`;
    const hoja = (t, sub, x) => `<article class="hoja"><header><h3>${t}</h3>${sub ? `<span>${sub}</span>` : ''}</header>${x}</article>`;
    const nuevas = c.visita?.nueva || 0;
    const camino = [['Visitas por primera vez', nuevas], ['Empezaron el curso', c.paso?.idioma || 0], ['Terminaron su primera lección', c.paso?.leccion || 0], ['Crearon su cuenta', d.nuevas]];
    const horas = Array.from({ length: 24 }, (_, h) => { const k = String(h).padStart(2, '0'); return { n: c.hora?.[k] || 0, corto: `${h} h`, largo: `De ${h}:00 a ${h}:59` }; });
    const celda = (n) => `<td class="${n ? '' : 'no'}">${n ? num(n) : '0'}</td>`;
    const niveles = NIVELES.map((n, i) => {
        const k = n.toLowerCase(), si = c.examen?.[`${k}-si`] || 0, no = c.examen?.[`${k}-no`] || 0;
        return `<tr><th>${n}</th>${Object.keys(LENGUAS).map((l) => celda(c.leccion?.[`${l}-${k}`] || 0)).join('')}<td class="${si + no ? '' : 'no'}">${si + no ? `${num(si)} de ${num(si + no)}` : '0'}</td>${celda(d.niveles[i])}</tr>`;
    }).join('');
    const sv = serie(d, 'visita'), sl = serie(d, 'leccion'), sr = serie(d, 'registro'), sc = serie(d, 'conexion');
    const { u } = d, conectados7 = u.cuando.hoy + u.cuando.semana, conectados30 = conectados7 + u.cuando.mes;
    const deUsuarios = (o, nombres) => filas(o, { ...nombres, ...FALTA });
    const vacioU = 'Todavía no hay usuarios registrados.';
    const momento = (ms, hora) => new Date(ms).toLocaleString('es-GT', { timeZone: 'America/Guatemala', day: 'numeric', month: 'short', year: 'numeric', ...(hora ? { hour: 'numeric', minute: '2-digit' } : {}) });
    const sin = '<span class="no">Sin dato</span>';
    const usuario = (p) => `<tr data-busca="${esc(`${p.nombre} ${p.correo}`.toLowerCase())}"><th scope="row"><b>${esc(p.nombre)}</b><small>${esc(p.correo)}</small></th><td data-l="Última conexión">${momento(p.vez, true)}</td><td data-l="País">${p.pais ? esc(paisDe(p.pais)) : sin}</td><td data-l="Dispositivo">${p.disp ? `${DISP[p.disp] || esc(p.disp)}<small>${SO[p.so] || 'Otro'}, ${NAV[p.nav] || 'Otro'}</small>` : sin}</td><td data-l="Nivel">${p.cursos.map((x) => x.nivel).join('<br>') || '<span class="no">Sin empezar</span>'}</td><td class="n" data-l="Lecciones">${num(p.lecciones)}</td><td class="n" data-l="Puntos">${num(p.puntos)}</td><td class="n" data-l="Racha">${una(p.racha, 'día', 'días')}</td><td data-l="Se registró">${momento(p.creada)}</td></tr>`;
    const listaUsuarios = `<article class="hoja gente"><header><h3>Lista de usuarios</h3><span id="gente-n">${d.cuentas > d.personas.length ? `los ${num(d.personas.length)} más recientes de ${num(d.cuentas)}` : una(d.cuentas, 'usuario', 'usuarios')}</span></header>${d.personas.length ? `${d.personas.length > 8 ? '<input type="search" id="buscar" placeholder="Buscar por nombre o correo" aria-label="Buscar por nombre o correo" autocomplete="off">' : ''}
<div class="tabla" tabindex="0" role="region" aria-label="Lista de usuarios"><table><thead><tr><th>Usuario</th><th>Última conexión</th><th>País</th><th>Dispositivo</th><th>Nivel</th><th class="n">Lecciones</th><th class="n">Puntos</th><th class="n">Racha</th><th>Se registró</th></tr></thead><tbody>${d.personas.map(usuario).join('')}</tbody></table></div><p id="nadie" hidden>Nadie coincide con esa búsqueda.</p>` : `<p class="nada">${vacioU}</p>`}</article>`;
    // Solo lecciones con 5 intentos o más: con menos, una persona que salió pesa demasiado
    const intentos = Object.entries(c.deja || {}).map(([k, n]) => ({ k, n, de: n + (c.termina?.[k] || 0) })), claras = intentos.filter((x) => x.de >= 5).sort((a, b) => b.n / b.de - a.n / a.de || b.n - a.n).slice(0, 12);
    const atoradas = `<div class="par">${hoja('Lecciones que más se dejan a medias', 'con 5 intentos o más', claras.length ? `<div class="tabla"><table><thead><tr><th>Lección</th><th>La dejaron</th><th>Parte de los intentos</th></tr></thead><tbody>${claras.map((x) => `<tr><th>${esc(leccionDe(x.k))}</th><td>${num(x.n)} de ${num(x.de)}</td><td>${Math.round((x.n / x.de) * 100)} %</td></tr>`).join('')}</tbody></table></div>` : `<p class="nada">${intentos.length ? `Ya hay ${una(total(c.deja), 'lección dejada', 'lecciones dejadas')} a medias, pero todavía ninguna junta 5 intentos.` : 'Se empieza a contar con la próxima lección que alguien deje a medias.'}</p>`)}
${hoja('En qué parte se van', '', lista(['inicio', 'mitad', 'final'].map((k) => [PARTE[k], c.deja_en?.[k] || 0]), 'Todavía no hay datos.'))}</div>`;
    const datos = JSON.stringify({ visitas: c.pais || {}, usuarios: Object.fromEntries(Object.entries(d.u.pais).filter(([k]) => k !== 'falta')), lecciones: c.leccion_pais || {} }).replace(/</g, '\\u003c');
    return `<!DOCTYPE html><html lang="es" data-theme="dark"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex, nofollow"><title>Barrilete · Panel</title>
<script>try{document.documentElement.dataset.theme=localStorage.getItem('sm.theme')==='light'?'light':'dark'}catch(e){}</script>
<style>${ESTILO}</style></head><body>
<header class="alba"><div class="ancho">${MARCA}<div class="titulo"><h1>Panel de Barrilete</h1><p>Quién lo visita, desde dónde y cuánto aprende</p></div>
<nav class="periodo" aria-label="Periodo">${PERIODOS.map((p) => `<a href="?dias=${p}"${p === d.dias ? ' aria-current="true"' : ''}>${PERIODO[p]}</a>`).join('')}</nav></div>${VOLCANES}</header>
<main class="ancho">
<section class="noche"><div class="cab"><h2>Desde dónde aprenden</h2><div class="modo" role="group" aria-label="Qué mostrar en el mapa"><button type="button" data-modo="visitas" aria-pressed="true">Visitas</button><button type="button" data-modo="usuarios" aria-pressed="false">Usuarios</button><button type="button" data-modo="lecciones" aria-pressed="false">Lecciones</button></div></div>
<div class="mundo"><div>${SVG_MAPA}<div class="leyenda" id="leyenda"></div></div><div><div class="cab" style="margin-bottom:14px"><h3>Top 10 de países</h3><p id="cuantos"></p></div><ul class="lista" id="paises"></ul><p class="nota" id="fuera" style="margin-top:12px"></p></div></div></section>
<section aria-label="Resumen"><dl class="cifras">
${kpi('Usuarios registrados', num(d.cuentas), `${una(d.nuevas, 'nuevo', 'nuevos')} ${cuando}`)}
${kpi('Visitas', num(visitas), visitas ? `${num(((c.visita?.vuelve || 0) / visitas) * 100)} % ya conocía la app` : 'Todavía no hay visitas', cambio('visita', visitas))}
${kpi('Países', num(paises), paises ? `${cuando}` : 'Aparecen con cada visita')}
${kpi('Lecciones terminadas', num(lecciones), una(total(c.repaso), 'repaso', 'repasos'), cambio('leccion', lecciones))}
${kpi('Unidades completas', num(d.unidades), 'entre todos los usuarios')}
${kpi('Racha más larga', una(d.rachaMayor, 'día', 'días'), `${una(d.rachas, 'usuario', 'usuarios')} con 2 días o más`)}
</dl></section>
<section><h2>Usuarios registrados</h2><dl class="cifras">
${kpi('Nuevos hoy', num(d.nuevasHoy), `${num(d.nuevas)} ${cuando}`)}
${kpi('Conectados hoy', num(u.cuando.hoy), `de ${una(d.cuentas, 'usuario', 'usuarios')}`)}
${kpi('Esta semana', num(conectados7), 'conectados en 7 días')}
${kpi('Este mes', num(conectados30), 'conectados en 30 días')}
${kpi('Practican', num(d.activas7), `esta semana; ${num(d.activas)} ${cuando}`)}
${kpi('Sin volver', num(u.cuando.antes), 'hace 30 días o más')}
</dl><div class="par">
${hoja('Registros nuevos', `${num(d.nuevas)} ${cuando}`, columnas(sr, ['registro', 'registros'], 'Nadie se ha registrado en este periodo.'))}
${hoja('Usuarios conectados', d.dias > 92 ? 'suma de cada día' : 'cada uno cuenta una vez al día', columnas(sc, d.dias > 92 ? ['conexión', 'conexiones'] : ['usuario', 'usuarios'], 'Se empieza a contar con la próxima conexión.'))}
</div><div class="tres">
${hoja('Desde qué país', 'última conexión', lista(filas(u.pais, {}).map(([k, n]) => [paisDe(k), n]).slice(0, 10), vacioU, d.cuentas))}
${hoja('Última vez que entraron', '', lista(d.cuentas ? CUANDO.map(([k, t]) => [t, u.cuando[k]]) : [], vacioU))}
${hoja('Con qué dispositivo', 'última conexión', lista(deUsuarios(u.disp, DISP), vacioU))}
${hoja('Sistema', 'última conexión', lista(deUsuarios(u.so, SO), vacioU))}
${hoja('Navegador', 'última conexión', lista(deUsuarios(u.nav, NAV), vacioU))}
${hoja('En qué nivel van', 'según su curso', lista(d.niveles.map((n, k) => [NIVELES[k], n]).filter(([, n]) => n), 'Nadie con cuenta ha empezado el curso.', d.cuentas))}
</div>${listaUsuarios}${u.pais.falta ? `<p class="nota">«Todavía sin dato» son usuarios que no han vuelto a abrir la app desde que se anota el país y el dispositivo, o que piden no ser rastreados.</p>` : ''}</section>
<section><h2>${d.dias > 92 ? 'Mes a mes' : 'Día a día'}</h2><div class="par">
${hoja('Visitas', `${num(visitas)} ${cuando}`, columnas(sv, ['visita', 'visitas'], 'Todavía no hay visitas en este periodo.'))}
${hoja('Lecciones terminadas', `${num(lecciones)} ${cuando}`, columnas(sl, ['lección', 'lecciones'], 'Todavía no hay lecciones en este periodo.'))}
</div><details><summary>Ver estas cifras en una tabla</summary><div class="tabla"><table><thead><tr><th>Fecha</th><th>Visitas</th><th>Lecciones</th><th>Registros</th><th>Usuarios conectados</th></tr></thead><tbody>${sv.map((p, i) => `<tr><td>${esc(p.largo)}</td>${celda(p.n)}${celda(sl[i].n)}${celda(sr[i].n)}${celda(sc[i].n)}</tr>`).reverse().join('')}</tbody></table></div></details></section>
<section class="noche"><div class="cab"><h2>El barrilete de todos</h2><p>Un papelito por unidad. Entre más intenso, más cuentas la terminaron.</p></div>
<div class="vuelo">${Object.entries(d.lenguas).map(([l, x]) => `<div>${barrilete(l, x)}<p>${una(x.personas, 'persona', 'personas')}</p><p>${una(x.unidades, 'unidad', 'unidades')} y ${una(x.lecciones, 'lección', 'lecciones')}</p></div>`).join('')}</div></section>
<section><h2>Cómo llegan</h2><div class="tres">
${hoja('De la visita a la cuenta', '', lista(camino, 'Se llenará con las primeras visitas.', nuevas))}
${hoja('Por dónde entran', '', lista(filas(c.origen, ORIGEN).slice(0, 8), 'Todavía no hay visitas.'))}
${hoja('Con qué dispositivo', c.modo?.instalada ? `${una(c.modo.instalada, 'visita', 'visitas')} con la app instalada` : '', lista(filas(c.disp, DISP), 'Todavía no hay visitas.'))}
<div class="horas">${hoja('A qué hora', 'hora de Guatemala', columnas(horas, ['visita', 'visitas'], 'Todavía no hay visitas.'))}</div>
${hoja('Sistema', '', lista(filas(c.so, SO).slice(0, 6), 'Todavía no hay visitas.'))}
${hoja('Navegador', '', lista(filas(c.nav, NAV).slice(0, 6), 'Todavía no hay visitas.'))}</div></section>
<section><h2>Qué practican</h2><div class="par">
${hoja('Tipo de lección', `${num(lecciones)} ${cuando}`, lista(filas(c.leccion_tipo, TIPO), 'Aparecerá con la próxima lección terminada.'))}
${hoja('Por nivel', '', `<div class="tabla"><table><thead><tr><th>Nivel</th>${Object.values(LENGUAS).map(() => `<th>Lecciones</th>`).join('')}<th>Exámenes aprobados</th><th>Usuarios en este nivel</th></tr></thead><tbody>${niveles}</tbody></table></div>`)}
</div></section>
<section><h2>Dónde se atoran</h2>${atoradas}</section>
<section><h2>IA y amigos</h2><div class="tres">
${hoja('Conversaciones terminadas', `${num(total(c.charla))} ${cuando}`, lista(filas(c.charla, CHARLA).slice(0, 8), 'Aparecerá con la primera conversación terminada.'))}
${hoja('Textos corregidos', `${num(total(c.correccion))} ${cuando}`, lista(NIVELES.map((n) => [n, c.correccion?.[n.toLowerCase()] || 0]).filter(([, n]) => n), 'Aparecerá con la primera corrección.'))}
${hoja('Uso de la IA y grupos', '', `<dl class="cifras dos">${kpi('IA hoy', `${num(d.ia.hoy)}`, 'neuronas, de 5,000 al día')}${kpi('Día más alto', num(d.ia.mayor), `neuronas, ${cuando}`)}${kpi('Grupos', num(d.grupos.n), 'activos ahora')}${kpi('En un grupo', num(d.grupos.gente), 'usuarios')}</dl>`)}
</div></section>
</main><div id="globo" role="status" hidden></div><script type="application/json" id="datos">${datos}</script><script>${CLIENTE}</script></body></html>`;
}

const FUENTES = new Set(['/fuentes/gabarito.woff2', '/fuentes/atkinson-400.woff2', '/fuentes/atkinson-700.woff2']);

/** Lo que sirve la pestaña /panel/app/barrilete/… (la sesión ya la revisó src/index.js). */
export async function panelBarrilete(request, env) {
    if (request.method !== 'GET' && request.method !== 'HEAD') return new Response('No permitido', { status: 405 });
    const url = new URL(request.url), ruta = url.pathname.replace(/\/+$/, '');
    if (FUENTES.has(ruta)) return fetch(`https://barrilete.selvinmejia.com${ruta}`); // las mismas letras de la app
    if (ruta !== '/panel') return new Response('No encontrado', { status: 404 });
    if (!env.BARRILETE) throw new Error('falta la base BARRILETE');
    const pedido = Number(url.searchParams.get('dias'));
    return new Response(paginaBarrilete(await datosBarrilete(env.BARRILETE, PERIODOS.includes(pedido) ? pedido : 30)), { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
}
