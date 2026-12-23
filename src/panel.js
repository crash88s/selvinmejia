// selvinmejia.com · páginas del panel privado (/panel). Las sirve el Worker; no están en los archivos públicos.
// Usa las variables de color del sitio (/styles.css) y Chart.js de /vendor.
import { MAPA } from './mapa.js';
import { APPS, PREFIJO } from './apps.js';

const seguro = (obj) => JSON.stringify(obj).replace(/</g, '\\u003c');
// Wrangler (esbuild) agrega __name(...) dentro de las funciones al empaquetar; en el navegador no existe
const SHIM = 'var __name = function (f) { return f; };';

const SVG_MAPA = `<svg class="mapa" viewBox="0 0 ${MAPA.w} ${MAPA.h}" role="img" aria-label="Mapa de visitas por país">${Object.entries(MAPA.paises)
    .map(([c, d]) => `<path data-c="${c}" d="${d}"/>`).join('')}</svg>`;

const CABECERA = `<meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0">
<meta name="robots" content="noindex, nofollow"><link rel="icon" href="/favicon.svg" type="image/svg+xml">
<script>(function(){var t='dark';try{t=localStorage.getItem('sm.theme')||(matchMedia('(prefers-color-scheme: light)').matches?'light':'dark')}catch(e){}document.documentElement.dataset.theme=t==='light'?'light':'dark'})();</script>
<link rel="stylesheet" href="/styles.css">`;

const ESTILO = `<style>
:root { --f: var(--sans); --carta: #111823; --hueco: #FFFFFF14; --serie: #2BD675; --brillo: #3DFF8A; --activo: #3DFF8A; --activo-t: #04130A; --hero-suave: #B9DCCB; --noche-l: #0E211A; --hero: #0A1913; --piso: #0B1D16; --alto-piso: .0367; --noche: #0E211A; }
[data-theme="light"] { --carta: #FFFFFF; --hueco: #E4EAF0; --serie: #0B8F5C; }
.hidden { display: none !important; }
.adm-top { position: sticky; top: 0; z-index: 10; display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 12px 24px; background: color-mix(in srgb, var(--bg) 85%, transparent); border-bottom: 1px solid var(--border); backdrop-filter: blur(10px); flex-wrap: wrap; }
.adm-top .left { display: flex; align-items: center; gap: 14px; }
.adm-top .marca { display: flex; align-items: center; gap: 9px; font: 600 15px var(--mono); color: var(--text-strong); text-decoration: none; }
.adm-top .marca img { border-radius: 7px; }
.adm-top .tag { font: 700 11px var(--mono); letter-spacing: 0.14em; text-transform: uppercase; color: var(--naranja); }
.adm-top .right { display: flex; align-items: center; gap: 10px; color: var(--muted); font-size: 12.5px; flex-wrap: wrap; }
.card { background: var(--surface); border: 1px solid var(--border); border-radius: 14px; min-width: 0; }
.btn { display: inline-flex; align-items: center; justify-content: center; gap: 6px; height: 32px; padding: 0 14px; border-radius: 9px; border: 1px solid var(--border-strong); background: var(--surface); color: var(--text); font: 600 13px var(--sans); cursor: pointer; }
.btn:hover { border-color: var(--cyan); color: var(--cyan); }
.btn-primary { background: var(--green); color: var(--btn-text); border-color: transparent; }
.btn-primary:hover { color: var(--btn-text); filter: brightness(1.08); }
.del { width: 28px; height: 28px; border-radius: 8px; border: 1px solid var(--border); background: none; color: var(--muted); cursor: pointer; }
.del:hover { color: var(--red); border-color: var(--red); }
.login { min-height: 100vh; display: grid; place-items: center; padding: 24px; }
.login .card { width: min(420px, 100%); padding: 30px 28px; display: flex; flex-direction: column; gap: 14px; align-items: center; text-align: center; }
.login .marca { display: flex; align-items: center; gap: 10px; font: 600 17px var(--mono); color: var(--text-strong); }
.login p { margin: 0; color: var(--text-2); font-size: 13.5px; line-height: 1.5; }
.login code { font: 12px var(--mono); background: var(--surface-2); padding: 3px 6px; border-radius: 6px; }
.login .err { color: var(--red); font-size: 13px; min-height: 18px; }
.stack { display: flex; height: 4px; border-radius: 2px; background: var(--surface-2); overflow: hidden; margin: 4px 0 2px; }
.stack i { display: block; height: 100%; }
.dot { display: inline-block; width: 8px; height: 8px; border-radius: 2px; margin-right: 8px; vertical-align: 1px; }
.ia-reparto { display: grid; grid-template-columns: 190px 1fr; gap: 18px; align-items: center; }
.ia-dona { position: relative; height: 190px; }
.ia-centro { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; pointer-events: none; text-align: center; }
.ia-centro b { font: 700 24px/1.1 var(--mono); color: var(--text-strong); }
.ia-centro span { font-size: 11px; color: var(--muted); margin-top: 2px; }
.ia-apps { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 12px; }
.ia-app-top { display: flex; justify-content: space-between; gap: 8px; font-size: 13px; color: var(--text-2); }
.ia-app-top b { font: 600 12.5px var(--mono); color: var(--text); }
.ia-app-top em { font-style: normal; font-weight: 400; color: var(--muted); }
.ia-mini { height: 34px; margin-top: 4px; position: relative; border-bottom: 1px solid var(--border); }
.act-pie { display: flex; justify-content: center; padding: 10px 0 0; }
.act-resumen { display: flex; flex-wrap: wrap; gap: 6px; }
.act-chip { display: inline-flex; align-items: center; gap: 6px; height: 24px; padding: 0 9px; border-radius: 999px; border: 1px solid var(--border); background: var(--surface-2); font-size: 12px; color: var(--text-2); }
.act-chip i { width: 7px; height: 7px; border-radius: 50%; background: var(--app); }
.act-chip b { font: 600 11.5px var(--mono); color: var(--text); }
.act-tl { padding: 0; }
.act-dia h4 { margin: 14px 0 6px; font: 700 14px var(--sans); color: var(--text-2); }
.act-dia h4::first-letter { text-transform: uppercase; }
.act-lista { list-style: none; margin: 0; padding: 0; position: relative; }
.act-lista::before { content: ""; position: absolute; left: 5px; top: 10px; bottom: 10px; width: 1px; background: var(--border-strong); }
.act { position: relative; display: grid; grid-template-columns: 12px minmax(0, 1fr) auto; gap: 12px; align-items: start; padding: 9px 4px 9px 0; border-radius: 10px; }
.act + .act { border-top: 1px dashed var(--border); }
.act-punto { position: relative; z-index: 1; width: 11px; height: 11px; margin-top: 5px; border-radius: 50%; background: var(--app); box-shadow: 0 0 0 3px var(--carta), 0 0 10px color-mix(in srgb, var(--app) 45%, transparent); }
.act-top { display: flex; align-items: baseline; gap: 10px; flex-wrap: wrap; }
.act-app { font: 700 12.5px var(--mono); color: var(--app); }
.act-meta { font-size: 12px; color: var(--muted); }
.act-meta code { font: 11.5px var(--mono); padding: 1px 5px; border-radius: 5px; background: var(--surface-2); color: var(--text-2); }
.act-off { color: var(--amber); }
.act-msg { margin: 3px 0 0; font-size: 13.5px; line-height: 1.5; color: var(--text); }
.act.oculto .act-msg, .act.oculto .act-app { opacity: .45; }
.act.oculto .act-punto { background: var(--surface-2); box-shadow: 0 0 0 3px var(--carta), inset 0 0 0 1.5px var(--app); }
.act-ojo { display: grid; place-items: center; width: 30px; height: 30px; border-radius: 8px; border: 1px solid var(--border); background: none; color: var(--muted); cursor: pointer; opacity: .55; transition: opacity .15s, color .15s, border-color .15s; }
.act:hover .act-ojo, .act-ojo:focus-visible { opacity: 1; }
.act-ojo:hover { color: var(--cyan); border-color: var(--cyan); }
.act.oculto .act-ojo { opacity: 1; color: var(--amber); }
.act-ojo svg { width: 16px; height: 16px; fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; }
.tema-btn { width: 32px; padding: 0; }
.tema-btn svg { width: 16px; height: 16px; fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; }
[data-theme="dark"] .tema-btn .i-luna, [data-theme="light"] .tema-btn .i-sol { display: none; }
.tabs .dot { width: 7px; height: 7px; border-radius: 50%; margin-right: 7px; vertical-align: 1px; }
@media (max-width: 760px) { .ia-reparto { grid-template-columns: 1fr; } .ia-dona { height: 170px; } }
.tabs { position: sticky; top: var(--alto-top, 57px); z-index: 9; display: flex; gap: 2px; padding: 0 24px; background: color-mix(in srgb, var(--bg) 92%, transparent); border-bottom: 1px solid var(--border); backdrop-filter: blur(10px); overflow-x: auto; scrollbar-width: none; }
.tabs::-webkit-scrollbar { display: none; }
.tabs button { position: relative; flex: none; height: 42px; padding: 0 14px; border: 0; background: none; color: var(--text-2); font: 600 13px var(--sans); cursor: pointer; white-space: nowrap; }
.tabs button:hover { color: var(--text-strong); }
.tabs button[aria-selected="true"] { color: var(--text-strong); }
.tabs button[aria-selected="true"]::after { content: ""; position: absolute; left: 10px; right: 10px; bottom: -1px; height: 2px; border-radius: 2px; background: var(--cyan); }
.tabs .sep { flex: none; width: 1px; margin: 12px 6px; background: var(--border-strong); }
.app-tab { display: flex; flex-direction: column; height: calc(100dvh - var(--alto-top, 57px) - 43px); }
.app-bar { display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 8px 24px; font-size: 12.5px; color: var(--muted); border-bottom: 1px solid var(--border); flex-wrap: wrap; }
.app-bar .acc { display: flex; gap: 8px; }
.app-bar .btn { height: 28px; padding: 0 11px; font-size: 12px; text-decoration: none; }
.app-frame { position: relative; flex: 1; min-height: 0; }
.app-frame iframe { position: absolute; inset: 0; width: 100%; height: 100%; border: 0; background: var(--bg); }
.app-frame .cargando { position: absolute; inset: 0; display: grid; place-items: center; color: var(--muted); font-size: 13px; pointer-events: none; }
@media (max-width: 760px) { .tabs { padding: 0 8px; } .app-bar { padding: 6px 12px; justify-content: flex-end; } .app-bar > span:first-child { display: none; } }
/* ---------- Familia visual de los paneles: portada ilustrada, cifras sueltas y tarjetas sin borde (igual que Barrilete y Aves) */
.portada { position: relative; border: 0; overflow: hidden; color: #fff; background: var(--hero); }
.portada .arte { position: absolute; left: 50%; bottom: 0; width: var(--an); height: auto; margin-left: calc(var(--an) / -2); display: block; font-family: var(--f); }
.portada { --an: min(1240px, 100vw); }
.portada::before { content: ""; position: absolute; left: 0; right: 0; bottom: 0; height: calc(var(--an) * var(--alto-piso, 0)); background: var(--piso, none); }
@media (min-width: 701px) and (max-width: 1220px) { .portada .portada-in { padding-bottom: calc(var(--an) * .1834 + 8px); } }
@media (max-width: 1220px) { .portada { --an: min(158vw, 1000px); } .portada .arte { margin-left: calc(var(--an) * -.654); } }
.portada-in { position: relative; z-index: 1; max-width: 1240px; margin: 0 auto; padding: 24px 24px 0; min-height: calc(var(--an) * .1834 + 4px); display: flex; flex-wrap: wrap; align-items: flex-start; align-content: flex-start; gap: 14px 16px; }
.portada-in img { border-radius: 12px; flex: none; }
.portada-t { flex: 0 1 335px; min-width: 0; }
.portada h1 { margin: 0; font: 800 2rem/1.12 var(--f); letter-spacing: -.03em; color: #fff; text-shadow: none; }
.portada p { margin: 4px 0 0; color: var(--hero-suave); font-size: 15px; line-height: 1.45; }
.portada-c { margin-left: auto; display: flex; flex-wrap: wrap; align-items: center; justify-content: flex-end; gap: 10px; color: var(--hero-suave); font-size: 13px; }
.seg { display: flex; gap: 2px; padding: 4px; border-radius: 14px; background: #FFFFFF1F; border: 0; }
.seg button { height: 34px; padding: 0 14px; border: 0; border-radius: 10px; background: none; color: #fff; font: 700 14px var(--f); white-space: nowrap; cursor: pointer; }
.seg button:hover { background: #FFFFFF1F; color: #fff; }
.seg button[aria-pressed="true"] { background: var(--activo); color: var(--activo-t); box-shadow: none; }
.portada .plano { display: inline-flex; align-items: center; justify-content: center; gap: 6px; min-width: 42px; height: 42px; padding: 0 14px; border: 0; border-radius: 14px; background: #FFFFFF1F; color: #fff; font: 700 14px var(--f); text-decoration: none; cursor: pointer; box-shadow: none; }
.portada .plano:hover { background: #FFFFFF38; color: #fff; }
.portada :focus-visible { outline: 3px solid var(--activo); outline-offset: 2px; }
.custom { display: flex; align-items: center; gap: 6px; }
.custom input, .custom select { height: 42px; padding: 0 10px; border-radius: 12px; border: 0; background: #FFFFFF1F; color: #fff; font: 600 14px var(--f); color-scheme: dark; }
.custom input { width: 70px; }
.adm { max-width: 1240px; margin: 0 auto; padding: 34px 24px 60px; display: grid; grid-template-columns: minmax(0, 1fr); gap: 46px; }
.bloque { display: grid; grid-template-columns: minmax(0, 1fr); gap: 18px; min-width: 0; }
.adm h2 { margin: 0; font: 780 1.55rem/1.2 var(--f); letter-spacing: -.02em; text-transform: none; color: var(--text-strong); }
.cab { display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: 6px 20px; }
.cab p, .note { margin: 0; color: var(--text-2); font-size: 14px; line-height: 1.55; max-width: 78ch; }
.adm .card { min-width: 0; padding: 18px 20px 20px; background: var(--carta); border: 0; border-radius: 20px; box-shadow: none; overflow: hidden; }
.adm .card-head { display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: 4px 14px; padding: 0 0 12px; }
.adm .card-head h3 { margin: 0; display: block; font: 700 1.05rem/1.3 var(--f); color: var(--text-strong); letter-spacing: -.01em; }
.card-sub { font-size: 13px; font-weight: 400; letter-spacing: 0; color: var(--text-2); }
.adm .card > .note { padding: 12px 0 0; }
.grid-2 { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 18px; }
.grid-3, .grid-3b { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 18px; }
.mini, .bars, .big { position: relative; height: 210px; padding: 0; }
.adm .kpis { display: grid; grid-template-columns: repeat(var(--col, 5), minmax(0, 1fr)); gap: 28px 0; }
.adm .kpi { display: flex; flex-direction: column; gap: 2px; min-width: 0; padding: 0 18px; border-left: 2px solid var(--border-strong); }
.kpi .l { font-size: 14px; line-height: 1.35; color: var(--text-2); }
.kpi .v { font: 800 2.2rem/1.15 var(--f); letter-spacing: -.03em; color: var(--text-strong); font-variant-numeric: tabular-nums; }
.kpi .s { font-size: 13.5px; line-height: 1.4; color: var(--text-2); }
.kpi .meter, .meter { display: block; height: 6px; margin: 5px 0; border-radius: 3px; background: var(--hueco); overflow: hidden; }
.meter i { display: block; height: 100%; border-radius: 3px; background: var(--serie); }
.mlist { list-style: none; margin: 0; padding: 0; display: grid; gap: 11px; }
.mlist li { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 0 10px; align-items: baseline; font-size: 14.5px; color: var(--text); }
.mlist .pos { display: none; }
.mlist .nm { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.mlist b { font: 700 14.5px var(--f); color: var(--text-strong); font-variant-numeric: tabular-nums; }
.mlist b em, .mlist b small { font: 400 13px var(--f); color: var(--text-2); margin-left: 4px; }
.mlist .bar { grid-column: 1 / -1; height: 6px; margin-top: 5px; border-radius: 3px; background: var(--hueco); overflow: hidden; }
.mlist .bar i { display: block; height: 100%; border-radius: 3px; background: var(--serie); }
.puestos .mlist li { grid-template-columns: 1.7rem minmax(0, 1fr) auto; }
.puestos .mlist .pos { display: block; font: 400 13.5px var(--f); color: var(--text-2); font-variant-numeric: tabular-nums; }
.puestos .mlist .bar { grid-column: 2 / -1; }
.empty-note, .mlist li.empty-note { display: block; padding: 6px 0; color: var(--text-2); font-size: 14px; line-height: 1.5; }
.flag { display: inline-block; min-width: 1.35em; margin-right: 8px; font-size: 17px; line-height: 1; vertical-align: -2px; font-family: "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif; }
.flag.cod { min-width: 0; padding: 2px 4px; border: 1px solid var(--border-strong); border-radius: 4px; font: 600 9.5px/1 var(--mono); color: var(--text-2); vertical-align: 1px; }
/* Secciones de noche: iguales en modo claro y oscuro */
.noche { padding: 24px 26px 26px; border-radius: 28px; background: var(--noche); color: #fff; --text-strong: #fff; --text: #F2F7F8; --text-2: var(--hero-suave); --muted: var(--hero-suave); --border-strong: #FFFFFF38; --hueco: #FFFFFF24; --serie: var(--brillo); }
.mundo { display: grid; grid-template-columns: minmax(0, 1fr) 21rem; gap: 14px 36px; align-items: start; }
.mundo h3 { margin: 0 0 12px; font: 700 1.05rem/1.3 var(--f); color: #fff; }
.mapa { display: block; width: 100%; height: auto; }
.mapa path { fill: #FFFFFF1A; stroke: var(--noche-l); stroke-width: .6; }
.mapa path:hover { stroke: #fff; stroke-width: 1.2; }
.leyenda { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; margin-top: 10px; font-size: 13.5px; color: var(--text-2); }
.leyenda i { width: 20px; height: 11px; border-radius: 3px; }
.leyenda span { margin-right: 10px; }
.mtip { position: fixed; z-index: 50; pointer-events: none; max-width: 280px; padding: 8px 12px; border-radius: 12px; background: #fff; border: 0; color: #10202a; font: 14px/1.4 var(--f); box-shadow: 0 10px 30px -8px #0009; }
.dtable { width: 100%; border-collapse: collapse; font-size: 14px; }
.adm .dtable th { padding: 0 12px 8px; text-align: left; font: 600 13px var(--f); letter-spacing: 0; text-transform: none; color: var(--text-2); background: none; border-bottom: 1px solid var(--border-strong); }
.adm .dtable td { padding: 10px 12px; border-bottom: 1px solid var(--border); color: var(--text); }
.adm .dtable tr:last-child td { border-bottom: 0; }
.adm .dtable th:first-child, .adm .dtable td:first-child { padding-left: 0; }
.adm .dtable th:last-child, .adm .dtable td:last-child { padding-right: 0; }
.adm .dtable td.n, .adm .dtable th.n, .adm .dtable td.num, .adm .dtable th.num { text-align: right; }
.adm .dtable td.n, .adm .dtable td.num { font: 700 14px var(--f); font-variant-numeric: tabular-nums; white-space: nowrap; }
.dform { display: grid; grid-template-columns: 150px 110px 90px 1fr 1fr auto; gap: 10px; padding: 4px 0 18px; align-items: end; }
.dform label { display: flex; flex-direction: column; gap: 5px; min-width: 0; font-size: 13px; font-weight: 600; color: var(--text-2); }
.dform input, .dform select { width: 100%; min-width: 0; height: 40px; padding: 0 12px; border-radius: 12px; border: 1px solid var(--border-strong); background: var(--bg); color: var(--text); font: 14px var(--f); }
.dform .btn { height: 40px; border-radius: 12px; }
#t-don { overflow-x: auto; }
@media (max-width: 1000px) { .adm .kpis { grid-template-columns: repeat(3, minmax(0, 1fr)); } .grid-3, .grid-3b { grid-template-columns: repeat(2, minmax(0, 1fr)); } .mundo { grid-template-columns: minmax(0, 1fr); } .dform { grid-template-columns: repeat(3, minmax(0, 1fr)); } }
@media (max-width: 700px) {
  .portada-in { padding: 18px 16px calc(var(--an) * .1834 + 6px); } .portada h1 { font-size: 1.65rem; } .portada-t { flex: 1 1 220px; } .portada-c { justify-content: flex-start; width: 100%; margin-left: 0; } .seg { max-width: 100%; overflow-x: auto; scrollbar-width: none; } .seg button { padding: 0 11px; }
  .adm { padding: 26px 16px 44px; gap: 38px; } .grid-2, .grid-3, .grid-3b { grid-template-columns: minmax(0, 1fr); }
  .adm .kpis { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 24px 0; } .adm .kpi { padding: 0 12px; } .kpi .v { font-size: 1.75rem; }
  .noche { margin-inline: -8px; padding: 20px 16px; border-radius: 24px; } .dform { grid-template-columns: repeat(2, minmax(0, 1fr)); } .adm .card { padding: 16px; }
}
/* Lo propio del panel central */
.adm { --col: 4; }
.bloque .k5 { --col: 5; }
.noche { --c-packetlens: #22d3ee; --c-netkit: #f5a524; --c-aves: #7fc06f; --c-gastos: #a8c9b2; --c-revelado: #e8a33d; --c-mired: #7aa5f7; --c-berfitness: #b98af5; --c-barrilete: #ffd84d; --c-ofertas: #ff8a66; }
.kpi .v small { font: 500 13px var(--sans); color: var(--text-2); letter-spacing: 0; margin-left: 4px; }
.kpi .pct { font-weight: 700; color: var(--text-strong); }
.kpi.alto .meter i { background: var(--amber); } .kpi.alto .pct { color: var(--amber); }
.kpi.lleno .meter i { background: var(--red); } .kpi.lleno .pct { color: var(--red); }
.kpi .err { font-size: 13px; color: var(--amber); }
.ia-card .kpi { padding: 0; border: 0; margin-bottom: 18px; }
.mlist .nm em.sd { font-style: normal; color: var(--text-2); }
.sec-meta { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 14px; font-size: 14px; color: var(--text-2); }
/* La topología: este sitio arriba y cada proyecto como un equipo conectado */
.topo { display: grid; justify-items: center; }
.topo-raiz { padding: 11px 20px; border-radius: 12px; background: var(--brillo); color: #04140C; font: 800 15px var(--f); }
.topo svg { display: block; width: 100%; height: 96px; }
.equipos { list-style: none; margin: 0; padding: 0; width: 100%; display: grid; grid-template-columns: repeat(var(--n), minmax(0, 1fr)); }
.equipos li { --c: #cfe5da; display: flex; flex-direction: column; align-items: center; min-width: 0; padding: 0 6px; text-align: center; }
.equipo { width: 100%; max-width: 124px; height: 44px; display: flex; align-items: center; justify-content: center; gap: 5px; border: 2px solid var(--c); border-radius: 9px; background: #07140F; }
.equipo i { width: 9px; height: 12px; border-radius: 2px; background: var(--c); opacity: .22; } .equipo i.on { opacity: 1; }
.equipos strong { margin-top: 10px; font: 700 14.5px/1.3 var(--f); color: #fff; } .equipos span { font-size: 13.5px; line-height: 1.45; color: var(--hero-suave); } .equipos span b { color: #fff; }
@media (max-width: 900px) {
  .topo { justify-items: start; } .topo svg { display: none; } .equipos { grid-template-columns: minmax(0, 1fr); margin-left: 22px; width: calc(100% - 22px); border-left: 3px solid #3DFF8A66; padding-top: 18px; }
  .equipos li { display: grid; grid-template-columns: 26px 104px minmax(0, 1fr); align-items: center; gap: 0 12px; padding: 0 0 14px; text-align: left; } .equipos li:last-child { padding-bottom: 0; }
  .equipos li::before { content: ""; width: 38px; height: var(--g); background: var(--c); } .equipos li::before, .equipo { grid-row: 1 / 3; } .equipos strong { margin: 0; align-self: end; } .equipos span { grid-column: 3; align-self: start; }
}
#hero-estado { padding: 0; border: 0; background: none; color: #fff; font: 700 15px var(--sans); text-align: left; text-decoration: underline; text-decoration-color: #FFFFFF66; text-underline-offset: 3px; cursor: pointer; }
#hero-estado:hover { text-decoration-color: #fff; }
@media (max-width: 1000px) { .bloque .k5 { --col: 3; } }
@media (max-width: 700px) { .adm { scroll-margin-top: 100px; } }
</style>`;

const MARCA = '<img src="/favicon.svg" alt="" width="26" height="26"><span>selvinmejia<span style="color:var(--muted)">.com</span></span>';

// Portada: la Tierra de noche con un nodo por proyecto, unidos por sus enlaces
const PORTADA = `<svg class="arte" viewBox="0 0 1200 220" aria-hidden="true"><rect x="424" y="18" width="61" height="56" rx="4" fill="#07140F" stroke="#2C4A3D" stroke-width="2"/><polyline fill="none" stroke="#7FC06F" stroke-width="2" stroke-linejoin="round" points="431,34 437,36 443,45 449,50 454,43 460,46 466,36 472,49 478,44"/><rect x="424" y="80" width="61" height="56" rx="4" fill="#07140F" stroke="#2C4A3D" stroke-width="2"/><rect x="431" y="115" width="5" height="13" rx="0" fill="#FFD84D" /><rect x="438" y="102" width="5" height="26" rx="0" fill="#FFD84D" /><rect x="445" y="89" width="5" height="39" rx="0" fill="#FFD84D" /><rect x="452" y="108" width="5" height="20" rx="0" fill="#FFD84D" /><rect x="459" y="95" width="5" height="33" rx="0" fill="#FFD84D" /><rect x="466" y="114" width="5" height="14" rx="0" fill="#FFD84D" /><rect x="473" y="101" width="5" height="27" rx="0" fill="#FFD84D" /><rect x="490" y="18" width="61" height="56" rx="4" fill="#07140F" stroke="#2C4A3D" stroke-width="2"/><rect x="497" y="49" width="5" height="17" rx="0" fill="#22D3EE" /><rect x="504" y="36" width="5" height="30" rx="0" fill="#22D3EE" /><rect x="511" y="55" width="5" height="11" rx="0" fill="#22D3EE" /><rect x="518" y="42" width="5" height="24" rx="0" fill="#22D3EE" /><rect x="525" y="29" width="5" height="37" rx="0" fill="#22D3EE" /><rect x="532" y="48" width="5" height="18" rx="0" fill="#22D3EE" /><rect x="539" y="35" width="5" height="31" rx="0" fill="#22D3EE" /><rect x="490" y="80" width="61" height="56" rx="4" fill="#07140F" stroke="#2C4A3D" stroke-width="2"/><circle cx="510" cy="108" r="12" fill="none" stroke="#FF7A5C" stroke-width="6" stroke-dasharray="50 76"/><rect x="530" y="94" width="15" height="4" rx="2" fill="#FF7A5C" /><rect x="530" y="105" width="12" height="4" rx="2" fill="#FF7A5C" /><rect x="530" y="116" width="9" height="4" rx="2" fill="#FF7A5C" /><rect x="556" y="18" width="61" height="56" rx="4" fill="#07140F" stroke="#2C4A3D" stroke-width="2"/><circle cx="576" cy="46" r="12" fill="none" stroke="#F5A524" stroke-width="6" stroke-dasharray="50 76"/><rect x="596" y="32" width="15" height="4" rx="2" fill="#F5A524" /><rect x="596" y="43" width="12" height="4" rx="2" fill="#F5A524" /><rect x="596" y="54" width="9" height="4" rx="2" fill="#F5A524" /><rect x="556" y="80" width="61" height="56" rx="4" fill="#07140F" stroke="#2C4A3D" stroke-width="2"/><polyline fill="none" stroke="#A8C9B2" stroke-width="2" stroke-linejoin="round" points="563,93 569,118 575,99 581,115 586,92 592,118 598,95 604,100 610,96"/><rect x="622" y="18" width="61" height="56" rx="4" fill="#07140F" stroke="#2C4A3D" stroke-width="2"/><polyline fill="none" stroke="#FFD84D" stroke-width="2" stroke-linejoin="round" points="629,52 635,38 641,40 647,44 652,51 658,35 664,35 670,43 676,43"/><rect x="622" y="80" width="61" height="56" rx="4" fill="#07140F" stroke="#2C4A3D" stroke-width="2"/><rect x="629" y="120" width="5" height="8" rx="0" fill="#B98AF5" /><rect x="636" y="107" width="5" height="21" rx="0" fill="#B98AF5" /><rect x="643" y="94" width="5" height="34" rx="0" fill="#B98AF5" /><rect x="650" y="113" width="5" height="15" rx="0" fill="#B98AF5" /><rect x="657" y="100" width="5" height="28" rx="0" fill="#B98AF5" /><rect x="664" y="119" width="5" height="9" rx="0" fill="#B98AF5" /><rect x="671" y="106" width="5" height="22" rx="0" fill="#B98AF5" /><rect x="688" y="18" width="61" height="56" rx="4" fill="#07140F" stroke="#2C4A3D" stroke-width="2"/><rect x="695" y="54" width="5" height="12" rx="0" fill="#FF7A5C" /><rect x="702" y="41" width="5" height="25" rx="0" fill="#FF7A5C" /><rect x="709" y="28" width="5" height="38" rx="0" fill="#FF7A5C" /><rect x="716" y="47" width="5" height="19" rx="0" fill="#FF7A5C" /><rect x="723" y="34" width="5" height="32" rx="0" fill="#FF7A5C" /><rect x="730" y="53" width="5" height="13" rx="0" fill="#FF7A5C" /><rect x="737" y="40" width="5" height="26" rx="0" fill="#FF7A5C" /><rect x="688" y="80" width="61" height="56" rx="4" fill="#07140F" stroke="#2C4A3D" stroke-width="2"/><circle cx="708" cy="108" r="12" fill="none" stroke="#7AA5F7" stroke-width="6" stroke-dasharray="50 76"/><rect x="728" y="94" width="15" height="4" rx="2" fill="#7AA5F7" /><rect x="728" y="105" width="12" height="4" rx="2" fill="#7AA5F7" /><rect x="728" y="116" width="9" height="4" rx="2" fill="#7AA5F7" /><path d="M400 176h374l34 44H366z" fill="#16352A"/><rect x="428" y="146" width="88" height="34" rx="4" fill="#050D0A" stroke="#3DFF8A" stroke-opacity=".5" stroke-width="2"/><polyline fill="none" stroke="#3DFF8A" stroke-width="1.8" stroke-linejoin="round" points="436,153 444,152 452,151 460,161 468,157 476,167 484,152 492,154 500,167 508,153"/><rect x="466" y="180" width="12" height="8" rx="0" fill="#2C4A3D" /><rect x="543" y="146" width="88" height="34" rx="4" fill="#050D0A" stroke="#3DFF8A" stroke-opacity=".5" stroke-width="2"/><polyline fill="none" stroke="#3DFF8A" stroke-width="1.8" stroke-linejoin="round" points="551,153 559,155 567,156 575,152 583,157 591,160 599,161 607,157 615,151 623,157"/><rect x="581" y="180" width="12" height="8" rx="0" fill="#2C4A3D" /><rect x="658" y="146" width="88" height="34" rx="4" fill="#050D0A" stroke="#3DFF8A" stroke-opacity=".5" stroke-width="2"/><polyline fill="none" stroke="#3DFF8A" stroke-width="1.8" stroke-linejoin="round" points="666,155 674,155 682,167 690,153 698,154 706,154 714,156 722,152 730,154 738,153"/><rect x="696" y="180" width="12" height="8" rx="0" fill="#2C4A3D" /><rect x="900" y="96" width="58" height="124" rx="4" fill="#07140F" stroke="#2C4A3D" stroke-width="2"/><rect x="907" y="105" width="44" height="11" rx="2" fill="#16352A" /><circle cx="914" cy="110.5" r="1.8" fill="#2C4A3D" /><circle cx="921" cy="110.5" r="1.8" fill="#22D3EE" /><circle cx="928" cy="110.5" r="1.8" fill="#F5A524" /><rect x="907" y="123" width="44" height="11" rx="2" fill="#16352A" /><circle cx="914" cy="128.5" r="1.8" fill="#22D3EE" /><circle cx="921" cy="128.5" r="1.8" fill="#2C4A3D" /><circle cx="928" cy="128.5" r="1.8" fill="#3DFF8A" /><rect x="907" y="141" width="44" height="11" rx="2" fill="#16352A" /><circle cx="914" cy="146.5" r="1.8" fill="#F5A524" /><circle cx="921" cy="146.5" r="1.8" fill="#3DFF8A" /><circle cx="928" cy="146.5" r="1.8" fill="#2C4A3D" /><rect x="907" y="159" width="44" height="11" rx="2" fill="#16352A" /><circle cx="914" cy="164.5" r="1.8" fill="#3DFF8A" /><circle cx="921" cy="164.5" r="1.8" fill="#22D3EE" /><circle cx="928" cy="164.5" r="1.8" fill="#F5A524" /><rect x="907" y="177" width="44" height="11" rx="2" fill="#16352A" /><circle cx="914" cy="182.5" r="1.8" fill="#2C4A3D" /><circle cx="921" cy="182.5" r="1.8" fill="#F5A524" /><circle cx="928" cy="182.5" r="1.8" fill="#3DFF8A" /><rect x="907" y="195" width="44" height="11" rx="2" fill="#16352A" /><circle cx="914" cy="200.5" r="1.8" fill="#F5A524" /><circle cx="921" cy="200.5" r="1.8" fill="#2C4A3D" /><circle cx="928" cy="200.5" r="1.8" fill="#22D3EE" /><rect x="968" y="96" width="58" height="124" rx="4" fill="#07140F" stroke="#2C4A3D" stroke-width="2"/><rect x="975" y="105" width="44" height="11" rx="2" fill="#16352A" /><circle cx="982" cy="110.5" r="1.8" fill="#22D3EE" /><circle cx="989" cy="110.5" r="1.8" fill="#2C4A3D" /><circle cx="996" cy="110.5" r="1.8" fill="#3DFF8A" /><rect x="975" y="123" width="44" height="11" rx="2" fill="#16352A" /><circle cx="982" cy="128.5" r="1.8" fill="#F5A524" /><circle cx="989" cy="128.5" r="1.8" fill="#3DFF8A" /><circle cx="996" cy="128.5" r="1.8" fill="#2C4A3D" /><rect x="975" y="141" width="44" height="11" rx="2" fill="#16352A" /><circle cx="982" cy="146.5" r="1.8" fill="#3DFF8A" /><circle cx="989" cy="146.5" r="1.8" fill="#22D3EE" /><circle cx="996" cy="146.5" r="1.8" fill="#F5A524" /><rect x="975" y="159" width="44" height="11" rx="2" fill="#16352A" /><circle cx="982" cy="164.5" r="1.8" fill="#2C4A3D" /><circle cx="989" cy="164.5" r="1.8" fill="#F5A524" /><circle cx="996" cy="164.5" r="1.8" fill="#3DFF8A" /><rect x="975" y="177" width="44" height="11" rx="2" fill="#16352A" /><circle cx="982" cy="182.5" r="1.8" fill="#F5A524" /><circle cx="989" cy="182.5" r="1.8" fill="#2C4A3D" /><circle cx="996" cy="182.5" r="1.8" fill="#22D3EE" /><rect x="975" y="195" width="44" height="11" rx="2" fill="#16352A" /><circle cx="982" cy="200.5" r="1.8" fill="#3DFF8A" /><circle cx="989" cy="200.5" r="1.8" fill="#22D3EE" /><circle cx="996" cy="200.5" r="1.8" fill="#2C4A3D" /><rect x="1036" y="96" width="58" height="124" rx="4" fill="#07140F" stroke="#2C4A3D" stroke-width="2"/><rect x="1043" y="105" width="44" height="11" rx="2" fill="#16352A" /><circle cx="1050" cy="110.5" r="1.8" fill="#F5A524" /><circle cx="1057" cy="110.5" r="1.8" fill="#3DFF8A" /><circle cx="1064" cy="110.5" r="1.8" fill="#2C4A3D" /><rect x="1043" y="123" width="44" height="11" rx="2" fill="#16352A" /><circle cx="1050" cy="128.5" r="1.8" fill="#3DFF8A" /><circle cx="1057" cy="128.5" r="1.8" fill="#22D3EE" /><circle cx="1064" cy="128.5" r="1.8" fill="#F5A524" /><rect x="1043" y="141" width="44" height="11" rx="2" fill="#16352A" /><circle cx="1050" cy="146.5" r="1.8" fill="#2C4A3D" /><circle cx="1057" cy="146.5" r="1.8" fill="#F5A524" /><circle cx="1064" cy="146.5" r="1.8" fill="#3DFF8A" /><rect x="1043" y="159" width="44" height="11" rx="2" fill="#16352A" /><circle cx="1050" cy="164.5" r="1.8" fill="#F5A524" /><circle cx="1057" cy="164.5" r="1.8" fill="#2C4A3D" /><circle cx="1064" cy="164.5" r="1.8" fill="#22D3EE" /><rect x="1043" y="177" width="44" height="11" rx="2" fill="#16352A" /><circle cx="1050" cy="182.5" r="1.8" fill="#3DFF8A" /><circle cx="1057" cy="182.5" r="1.8" fill="#22D3EE" /><circle cx="1064" cy="182.5" r="1.8" fill="#2C4A3D" /><rect x="1043" y="195" width="44" height="11" rx="2" fill="#16352A" /><circle cx="1050" cy="200.5" r="1.8" fill="#22D3EE" /><circle cx="1057" cy="200.5" r="1.8" fill="#F5A524" /><circle cx="1064" cy="200.5" r="1.8" fill="#3DFF8A" /><rect x="1104" y="96" width="58" height="124" rx="4" fill="#07140F" stroke="#2C4A3D" stroke-width="2"/><rect x="1111" y="105" width="44" height="11" rx="2" fill="#16352A" /><circle cx="1118" cy="110.5" r="1.8" fill="#3DFF8A" /><circle cx="1125" cy="110.5" r="1.8" fill="#22D3EE" /><circle cx="1132" cy="110.5" r="1.8" fill="#F5A524" /><rect x="1111" y="123" width="44" height="11" rx="2" fill="#16352A" /><circle cx="1118" cy="128.5" r="1.8" fill="#2C4A3D" /><circle cx="1125" cy="128.5" r="1.8" fill="#F5A524" /><circle cx="1132" cy="128.5" r="1.8" fill="#3DFF8A" /><rect x="1111" y="141" width="44" height="11" rx="2" fill="#16352A" /><circle cx="1118" cy="146.5" r="1.8" fill="#F5A524" /><circle cx="1125" cy="146.5" r="1.8" fill="#2C4A3D" /><circle cx="1132" cy="146.5" r="1.8" fill="#22D3EE" /><rect x="1111" y="159" width="44" height="11" rx="2" fill="#16352A" /><circle cx="1118" cy="164.5" r="1.8" fill="#3DFF8A" /><circle cx="1125" cy="164.5" r="1.8" fill="#22D3EE" /><circle cx="1132" cy="164.5" r="1.8" fill="#2C4A3D" /><rect x="1111" y="177" width="44" height="11" rx="2" fill="#16352A" /><circle cx="1118" cy="182.5" r="1.8" fill="#22D3EE" /><circle cx="1125" cy="182.5" r="1.8" fill="#F5A524" /><circle cx="1132" cy="182.5" r="1.8" fill="#3DFF8A" /><rect x="1111" y="195" width="44" height="11" rx="2" fill="#16352A" /><circle cx="1118" cy="200.5" r="1.8" fill="#2C4A3D" /><circle cx="1125" cy="200.5" r="1.8" fill="#3DFF8A" /><circle cx="1132" cy="200.5" r="1.8" fill="#22D3EE" /></svg>`;

/* ------------------------------------------------------------------ inicio de sesión */
function clienteEntrar() {
    setTimeout(() => {
        if (!window.google || !window.google.accounts) document.getElementById('err').textContent = 'No cargó el botón de Google. Revisa tu conexión o desactiva el bloqueador de anuncios en esta página.';
    }, 8000);
    window.entrarConGoogle = async (r) => {
        const err = document.getElementById('err');
        err.textContent = 'Verificando…';
        try {
            const res = await fetch('/panel/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ credential: r.credential }) });
            if (res.ok) { location.reload(); return; }
            err.textContent = res.status === 403 ? 'Esa cuenta de Google no tiene acceso a este panel.' : 'No se pudo verificar el inicio de sesión. Intenta otra vez.';
        } catch { err.textContent = 'Sin conexión. Intenta otra vez.'; }
    };
}

export function paginaEntrar({ clientId, falta }) {
    const cuerpo = falta
        ? `<p>El panel todavía no está configurado.</p><p>En tu Mac corre:<br><code>bash ~/Documents/Proyectos_SGMC/selvinmejia/configurar-panel.sh</code></p>`
        : `<p>Panel privado de visitas y apoyo.</p>
           <div id="g_id_onload" data-client_id="${String(clientId).replace(/"/g, '')}" data-callback="entrarConGoogle" data-auto_prompt="false" data-ux_mode="popup"></div>
           <div class="g_id_signin" data-type="standard" data-theme="filled_black" data-size="large" data-text="signin_with" data-shape="pill" data-locale="es"></div>
           <div class="err" id="err"></div>
           <script>${SHIM}(${clienteEntrar.toString()})();</script>
           <script src="https://accounts.google.com/gsi/client" async></script>`;
    return `<!DOCTYPE html><html lang="es" data-theme="dark"><head>${CABECERA}<title>Panel · selvinmejia.com</title>${ESTILO}</head>
<body><main class="login"><section class="card"><div class="marca">${MARCA}</div>${cuerpo}
<a href="/">Volver al sitio</a></section></main></body></html>`;
}

/* ------------------------------------------------------------------ panel */
function clientePanel(INICIO) {
    const $ = (s, r = document) => r.querySelector(s);
    const $$ = (s, r = document) => [...r.querySelectorAll(s)];
    const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const fmt = (n) => Number(n || 0).toLocaleString('es-GT');
    const money = (n, cur = 'USD') => `${cur === 'GTQ' ? 'Q' : '$'}${Number(n || 0).toLocaleString('es-GT', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
    const sum = (obj) => Object.values(obj || {}).reduce((s, v) => s + v, 0);
    const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0);
    const dark = () => document.documentElement.dataset.theme !== 'light';
    const C = () => (dark()
        ? { bar: '#2bd675', hover: '#8affbb', b2: '#fb923c', text: '#a3afbd', muted: '#8a96a5', grid: 'rgba(255,255,255,0.07)', axis: 'rgba(255,255,255,0.14)', carta: '#111823' }
        : { bar: '#0b8f5c', hover: '#06603d', b2: '#d9540b', text: '#475569', muted: '#5c6a7c', grid: 'rgba(15,23,42,0.08)', axis: 'rgba(15,23,42,0.16)', carta: '#ffffff' });
    const RAMPA = ['#1a6b45', '#1f9a5f', '#25c777', '#3dff8a', '#c6ffde']; // de menos a más visitas; el mapa va siempre sobre fondo de noche

    // Color de cada app: el mismo de su tarjeta en el sitio (variables --c-* de /styles.css), que sale de su propio diseño
    const ALIAS_APP = { 'ber fitness': 'berfitness', redessociales: 'revelado', tshoot: 'packetlens', bird: 'aves', 'diario de aves': 'aves', 'mi red': 'mired', 'mi red (respaldo)': 'mired', 'selvinmejia.com': 'selvinmejia' };
    const colorApp = (id) => {
        const k = ALIAS_APP[String(id).toLowerCase()] || String(id).toLowerCase();
        const css = getComputedStyle(document.documentElement);
        return (k === 'selvinmejia' ? css.getPropertyValue('--green') : css.getPropertyValue(`--c-${k}`)).trim() || css.getPropertyValue('--muted').trim();
    };
    const PROYECTO = { packetlens: 'PacketLens', netkit: 'NetKit', aves: 'Diario de Aves', mired: 'Mi Red', gastos: 'Gastos', redessociales: 'Revelado', berfitness: 'Ber Fitness', barrilete: 'Barrilete', ofertas: 'Ofertas', selvinmejia: 'selvinmejia.com' };
    const LLEGAN = { directo: 'Directo (link o favorito)', linkedin: 'LinkedIn', facebook: 'Facebook', instagram: 'Instagram', x: 'X (Twitter)', google: 'Google', bing: 'Bing', duckduckgo: 'DuckDuckGo', whatsapp: 'WhatsApp', github: 'GitHub', youtube: 'YouTube', tiktok: 'TikTok', reddit: 'Reddit', sitio: 'Tus otros sitios', otro: 'Otros sitios' };
    const DISP = { escritorio: 'Computadora', movil: 'Teléfono', tablet: 'Tablet' };
    const NAV = { chrome: 'Chrome', safari: 'Safari', edge: 'Edge', firefox: 'Firefox', opera: 'Opera', samsung: 'Samsung Internet', otro: 'Otro' };
    const SO = { ios: 'iPhone / iPad', android: 'Android', windows: 'Windows', macos: 'macOS', linux: 'Linux', otro: 'Otro' };
    const IDIOMA = { es: 'Español', en: 'Inglés' };
    const VISITANTE = { nuevo: 'Primera vez', vuelve: 'Ya habían venido' };
    const TEMA = { dark: 'Modo oscuro', light: 'Modo claro' };
    const HUEVO = { matrix: 'The Matrix', bttf: 'Volver al futuro', rpo: 'Ready Player One', spiderman: 'Spider-Man', ironman: 'Iron Man', rapido: 'Rápido y furioso', tortugas: 'Tortugas Ninja', gadget: 'Inspector Gadget', pokemon: 'Pokémon', gta: 'GTA San Andreas', cisco: 'Cisco IOS' };
    const CONTACTO = { correo: 'Abrieron el correo', copiar: 'Copiaron la dirección', terminal: 'Lo vieron en la terminal' };
    const ORIGEN = { cabecera: 'Corazón de la barra superior', pie: 'Botón del pie de página', terminal: 'Comando apoyar (terminal)' };
    const MONTO = { 3: '$3 · un café', 5: '$5 · dos cafés', 10: '$10 · un almuerzo', otro: 'Otro monto' };
    const TERMINAL = { boton: 'Botón >_', tecla: 'Tecla `', '': 'Otro' };

    let nombrePais;
    try { const dn = new Intl.DisplayNames(['es'], { type: 'region' }); nombrePais = (c) => (c === 'xx' ? 'Desconocido' : c === 't1' ? 'Red Tor' : dn.of(c.toUpperCase()) || c.toUpperCase()); } catch { nombrePais = (c) => c.toUpperCase(); }
    const conBanderas = (() => {
        try {
            const cv = document.createElement('canvas');
            cv.width = cv.height = 32;
            const cx = cv.getContext('2d', { willReadFrequently: true });
            cx.font = '24px sans-serif';
            cx.textBaseline = 'top';
            const pintar = (t) => { cx.clearRect(0, 0, 32, 32); cx.fillText(t, 0, 0); return cx.getImageData(0, 0, 32, 32).data.join(''); };
            return pintar('\u{1F1EC}\u{1F1F9}') !== pintar('\u{1F1EC}​\u{1F1F9}');
        } catch { return true; }
    })();
    function bandera(c) {
        if (c === 'xx') return '<span class="flag" aria-hidden="true">🌐</span>';
        if (c === 't1') return '<span class="flag" aria-hidden="true">🧅</span>';
        if (!/^[a-z]{2}$/.test(c)) return '';
        if (!conBanderas) return `<span class="flag cod" aria-hidden="true">${c.toUpperCase()}</span>`;
        return `<span class="flag" aria-hidden="true">${String.fromCodePoint(...[...c.toUpperCase()].map((l) => 0x1F1A5 + l.charCodeAt(0)))}</span>`;
    }

    const hoyGT = () => new Date(Date.now() - 6 * 3600e3);
    const ymd = (d) => d.toISOString().slice(0, 10);
    let rango = { dias: 30 };
    const charts = {};
    let ultimo = null;

    const tooltip = () => { return { backgroundColor: '#ffffff', titleColor: '#10202a', bodyColor: '#10202a', padding: 10, cornerRadius: 12, displayColors: false }; };
    function columnas(canvas, labels, values, unidad, titulos, color) {
        const c = C();
        return new Chart(canvas, {
            type: 'bar',
            data: { labels, datasets: [{ data: values, backgroundColor: color || c.bar, hoverBackgroundColor: c.hover, borderRadius: 5, borderSkipped: 'start', maxBarThickness: 26, categoryPercentage: 0.8, barPercentage: 0.9 }] },
            options: {
                responsive: true, maintainAspectRatio: false, animation: { duration: 200 },
                interaction: { mode: 'index', intersect: false },
                scales: {
                    x: { grid: { display: false }, border: { color: c.axis }, ticks: { color: c.muted, maxRotation: 0, autoSkipPadding: 14, font: { size: 12 } } },
                    y: { beginAtZero: true, grid: { color: c.grid }, border: { display: false }, ticks: { color: c.muted, precision: 0, maxTicksLimit: 4, font: { size: 12 }, callback: (v) => fmt(v) } },
                },
                plugins: { legend: { display: false }, tooltip: { ...tooltip(), callbacks: { title: (it) => titulos[it[0].dataIndex], label: (it) => ` ${fmt(it.raw)} ${unidad}` } } },
            },
        });
    }
    const lista = (obj, nombres) => Object.entries(obj || {}).sort((a, b) => b[1] - a[1]).map(([k, v]) => [nombres ? nombres[k] || k : k, v, k]);
    function medidores(id, filas, vacio, icono, colorDe) {
        const total = filas.reduce((s, x) => s + x[1], 0);
        $(id).innerHTML = filas.length
            ? `<ul class="mlist">${filas.map(([k, v, clave], i) => {
                const col = colorDe ? colorDe(clave, k) : '';
                return `<li><span class="pos">${i + 1}</span><span class="nm" title="${esc(k)}">${col ? `<i class="dot" style="background:${col}"></i>` : ''}${icono ? icono(clave) : ''}${esc(k)}</span><b>${fmt(v)} <em>· ${pct(v, total)}%</em></b><span class="bar"><i style="width:${Math.max(2, (v / filas[0][1]) * 100)}%${col ? `;background:${col}` : ''}"></i></span></li>`;
            }).join('')}</ul>`
            : `<div class="empty-note">${esc(vacio || 'Todavía no hay datos.')}</div>`;
    }
    function agrupar(d) {
        const porMes = d.dias.length > 92;
        const claves = [], titulos = [], cortas = [], idx = new Map();
        for (const dia of d.dias) {
            const k = porMes ? dia.slice(0, 7) : dia;
            if (!idx.has(k)) {
                idx.set(k, claves.length);
                claves.push(k);
                const f = new Date(`${porMes ? `${k}-15` : k}T12:00:00`);
                titulos.push(porMes ? f.toLocaleDateString('es-GT', { month: 'long', year: 'numeric' }) : f.toLocaleDateString('es-GT', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }));
                cortas.push(porMes ? f.toLocaleDateString('es-GT', { month: 'short', year: '2-digit' }) : f.toLocaleDateString('es-GT', { day: 'numeric', month: 'short' }));
            }
        }
        const serie = (t) => {
            const out = new Array(claves.length).fill(0);
            for (const [dia, n] of Object.entries(d.serie[t] || {})) {
                const i = idx.get(porMes ? dia.slice(0, 7) : dia);
                if (i != null) out[i] += n;
            }
            return out;
        };
        return { porMes, titulos, cortas, serie };
    }

    function pintarMapa(paises) {
        const vals = Object.entries(paises || {}).filter(([k]) => k !== 'xx' && k !== 't1');
        const nums = vals.map((x) => x[1]).sort((a, b) => a - b);
        const dist = [...new Set(nums)];
        let clase;
        if (dist.length <= 5) clase = (v) => (dist.length === 1 ? 3 : Math.round((dist.indexOf(v) / (dist.length - 1)) * 4));
        else {
            const cortes = [0.2, 0.4, 0.6, 0.8].map((q) => dist[Math.floor(q * dist.length)]);
            clase = (v) => cortes.filter((x) => v >= x).length;
        }
        const mapa = new Map(vals);
        $$('#mapa path').forEach((p) => {
            const v = mapa.get(p.dataset.c) || 0;
            p.style.fill = v ? RAMPA[clase(v)] : '';
            p.classList.toggle('on', v > 0);
        });
        const usadas = [...new Set(nums.map(clase))].sort();
        const minDe = (k) => nums.find((x) => clase(x) === k), maxDe = (k) => [...nums].reverse().find((x) => clase(x) === k);
        $('#leyenda').innerHTML = nums.length
            ? `<span>Visitas:</span>${usadas.map((k) => `<i style="background:${RAMPA[k]}"></i><span>${minDe(k) === maxDe(k) ? fmt(minDe(k)) : `${fmt(minDe(k))}–${fmt(maxDe(k))}`}</span>`).join('')}<i style="background:#FFFFFF1A"></i><span>sin visitas</span>`
            : '<span>Las visitas aparecerán aquí por país.</span>';
    }
    const tip = document.createElement('div');
    tip.className = 'mtip hidden';
    document.body.appendChild(tip);
    const ubicar = (e) => {
        tip.classList.remove('hidden');
        tip.style.left = `${Math.max(8, Math.min(window.innerWidth - tip.offsetWidth - 8, e.clientX + 12))}px`;
        tip.style.top = `${e.clientY + tip.offsetHeight + 24 > window.innerHeight ? e.clientY - tip.offsetHeight - 12 : e.clientY + 14}px`;
    };
    $('#mapa').addEventListener('pointermove', (e) => {
        const p = e.target.closest('path');
        if (!p || !ultimo) { tip.classList.add('hidden'); return; }
        const v = (ultimo.detalle.pais || {})[p.dataset.c] || 0;
        tip.innerHTML = `${bandera(p.dataset.c)}<b>${esc(nombrePais(p.dataset.c))}</b> · ${fmt(v)} ${v === 1 ? 'visita' : 'visitas'}`;
        ubicar(e);
    });
    $('#mapa').addEventListener('pointerleave', () => tip.classList.add('hidden'));
    addEventListener('scroll', () => tip.classList.add('hidden'), { passive: true });

    // La topología: cada proyecto es un equipo conectado a este sitio. Enlace más grueso y más puertos encendidos = más clics.
    function topologia(clics) {
        const ids = [...new Set([...Object.keys(PROYECTO).filter((k) => !['selvinmejia', 'redessociales'].includes(k)), ...Object.keys(clics)])]
            .map((k) => [k, clics[k] || 0]).sort((a, b) => b[1] - a[1]);
        const max = Math.max(1, ids[0][1]), total = ids.reduce((s, x) => s + x[1], 0), n = ids.length;
        const color = (k) => `var(--c-${esc(k)}, #cfe5da)`, grosor = (v) => (v ? 2 + 10 * (v / max) : 1.5).toFixed(1);
        $('#sistema').innerHTML = `<div class="topo"><div class="topo-raiz">selvinmejia.com</div>
          <svg viewBox="0 0 1000 96" preserveAspectRatio="none" aria-hidden="true">${ids.map(([k, v], i) => `<path d="M500 0V46H${((i + 0.5) * 1000 / n).toFixed(1)}V96" fill="none" style="stroke:${color(k)}" stroke-width="${grosor(v)}" stroke-linejoin="round" vector-effect="non-scaling-stroke" ${v ? '' : 'stroke-dasharray="3 6" stroke-opacity=".6"'}/>`).join('')}</svg>
          <ul class="equipos" style="--n:${n}">${ids.map(([k, v]) => { const p = v ? Math.max(1, Math.round((v / max) * 6)) : 0; return `<li style="--c:${color(k)};--g:${grosor(v)}px"><div class="equipo" aria-hidden="true">${[0, 1, 2, 3, 4, 5].map((q) => `<i${q < p ? ' class="on"' : ''}></i>`).join('')}</div><strong>${esc(PROYECTO[k] || k)}</strong><span><b>${v === 1 ? '1 clic' : `${fmt(v)} clics`}</b>${v ? ` · ${pct(v, total)}%` : ''}</span></li>`; }).join('')}</ul></div>`;
    }

    function pintar(d) {
        ultimo = d;
        Object.keys(charts).forEach((k) => { charts[k].destroy(); delete charts[k]; });
        const G = agrupar(d);
        const tot = (t) => sum(d.serie[t]);
        const det = (t) => d.detalle[t] || {};
        const visitas = tot('visita');
        const paises = Object.keys(det('pais')).filter((k) => k !== 'xx').length;
        const proy = lista(det('proyecto'), PROYECTO);
        const huevosUnicos = Object.keys(det('huevo')).filter((k) => HUEVO[k]).length;
        const enRango = d.donaciones.filter((x) => x.fecha >= d.desde && x.fecha <= d.hasta);
        const donado = enRango.reduce((s, x) => s + (x.moneda === 'USD' ? x.monto : 0), 0);
        const kpis = [
            ['Visitas', fmt(visitas), `${fmt(paises)} ${paises === 1 ? 'país' : 'países'} · ${pct(det('visitante').vuelve || 0, visitas)}% regresan`],
            ['Clics a proyectos', fmt(tot('proyecto')), proy.length ? `más visitado: ${proy[0][0]}` : 'nadie ha abierto un proyecto aún'],
            ['Terminal abierta', fmt(tot('terminal')), `${fmt(tot('comando'))} comandos escritos`],
            ['Huevos encontrados', fmt(tot('huevo')), `${huevosUnicos} de ${Object.keys(HUEVO).length} distintos descubiertos`],
            ['Contacto', fmt(tot('contacto')), `${fmt(det('contacto').correo || 0)} abrieron el correo`],
            ['Abrieron "Apoya"', fmt(tot('donar_ver')), `${fmt(tot('donar_clic'))} fueron a PayPal`],
            ['Donaciones', money(donado), `${fmt(enRango.length)} registradas en el periodo`],
            ['Clics por visita', visitas ? (tot('proyecto') / visitas).toFixed(2) : '—', 'proyectos abiertos por cada visita'],
        ];
        $('#kpis').innerHTML = kpis.map(([l, v, s]) => `<article class="kpi"><span class="l">${esc(l)}</span><span class="v">${esc(v)}</span><span class="s" title="${esc(s)}">${esc(s)}</span></article>`).join('');
        const u = G.porMes ? 'por mes' : 'por día';
        $$('[data-unidad]').forEach((el) => { el.textContent = u; });
        charts.v = columnas($('#c-visitas'), G.cortas, G.serie('visita'), 'visitas', G.titulos);
        charts.p = columnas($('#c-proyectos'), G.cortas, G.serie('proyecto'), 'clics', G.titulos, C().b2);
        // hora del día (Guatemala)
        const horas = Array.from({ length: 24 }, (_, h) => det('hora')[String(h).padStart(2, '0')] || 0);
        charts.h = columnas($('#c-hora'), horas.map((_, h) => `${h}h`), horas, 'visitas', horas.map((_, h) => `${String(h).padStart(2, '0')}:00 – ${String(h).padStart(2, '0')}:59 (hora de Guatemala)`));
        // dónde
        pintarMapa(det('pais'));
        medidores('#top-paises', lista(det('pais')).slice(0, 10).map(([k, v]) => [nombrePais(k), v, k]), 'Todavía no hay visitas con país.', bandera);
        medidores('#t-llegan', lista(det('origen'), LLEGAN));
        medidores('#t-disp', lista(det('disp'), DISP));
        medidores('#t-so', lista(det('so'), SO));
        medidores('#t-nav', lista(det('nav'), NAV));
        medidores('#t-idioma', lista(det('visita'), IDIOMA));
        medidores('#t-visitante', lista(det('visitante'), VISITANTE));
        // interacción
        topologia(det('proyecto'));
        medidores('#t-comandos', lista(det('comando')).slice(0, 12), 'Nadie ha escrito en la terminal todavía.');
        medidores('#t-huevos', lista(det('huevo'), HUEVO).filter((x) => HUEVO[x[2]]), 'Nadie ha encontrado un huevo todavía.');
        medidores('#t-contacto', lista(det('contacto'), CONTACTO), 'Nadie ha usado el correo todavía.');
        medidores('#t-terminal', lista(det('terminal'), TERMINAL), 'Nadie ha abierto la terminal todavía.');
        medidores('#t-tema', [...lista(det('tema_ini'), TEMA).map(([k, v, c]) => [`${k} (al llegar)`, v, c]), ...lista(det('tema'), TEMA).map(([k, v, c]) => [`Cambiaron a ${k.toLowerCase()}`, v, c])]);
        // apoyo
        medidores('#t-origen', lista(det('donar_ver'), ORIGEN), 'Todavía nadie ha abierto la ventana de apoyo.');
        medidores('#t-monto', lista(det('donar_clic'), MONTO), 'Todavía nadie ha ido a PayPal.');
        $('#t-don').innerHTML = d.donaciones.length
            ? `<table class="dtable"><thead><tr><th>Fecha</th><th class="n">Monto</th><th>De</th><th>Nota</th><th></th></tr></thead><tbody>${d.donaciones.map((x) => `<tr><td>${esc(x.fecha)}</td><td class="n">${esc(`${x.monto} ${x.moneda}`)}</td><td>${esc(x.nombre || '—')}</td><td>${esc(x.nota || '')}</td><td><button class="del" data-del="${x.id}" title="Borrar" aria-label="Borrar">×</button></td></tr>`).join('')}</tbody></table>`
            : '<div class="empty-note">Aún no has registrado donaciones.</div>';
        $('#don-total').textContent = d.totales.length ? `Total desde el inicio: ${d.totales.map((x) => `${money(x.total, x.moneda)} (${fmt(x.n)})`).join(' · ')}` : '';
        const fecha = (x) => new Date(`${x}T12:00:00`).toLocaleDateString('es-GT', { day: 'numeric', month: 'short', year: 'numeric' });
        $('#rango').textContent = `${fecha(d.desde)} – ${fecha(d.hasta)}`;
        $('#desde-inicio').textContent = d.primerDia ? `Contando desde el ${fecha(d.primerDia)}.` : '';
    }

    // ---------- IA de Cloudflare por app (cada app mide sus tokens; se compara con el dato oficial)
    let iaChart = null, oficialHoy = null, iaApps = 0;
    const nivel = (p) => (p >= 100 ? ' lleno' : p >= 80 ? ' alto' : '');
    function compararOficial() {
        const s = $('#ia-oficial');
        if (!s || oficialHoy == null) return;
        const dif = oficialHoy - iaApps;
        const lejos = Math.abs(dif) > Math.max(50, oficialHoy * 0.1);
        s.textContent = ` Cloudflare registra ${fmt(oficialHoy)} hoy${!lejos ? ', igual que la suma de las apps' : dif > 0 ? `; ${fmt(dif)} no son de ninguna app (pruebas, consola u otra herramienta)` : '; es menos de lo que suman las apps'}.`;
    }
    async function cargarIA() {
        try {
            const r = await fetch('/panel/api/ia', { cache: 'no-store' });
            if (!r.ok) throw new Error();
            const d = await r.json();
            iaApps = d.apps.reduce((s, a) => s + a.hoy, 0);
            const p = pct(iaApps, d.cuota);
            const falta = Math.max(0, d.reinicio - Date.now());
            $('#ia-reinicio').textContent = `se reinicia a las 6:00 p. m. · faltan ${Math.floor(falta / 3600e3)} h ${Math.floor((falta % 3600e3) / 60e3)} min`;
            const mes = (a) => sum(a.por_dia);
            const total30 = d.apps.reduce((s, a) => s + mes(a), 0);
            const orden = [...d.apps].sort((a, b) => mes(b) - mes(a));
            $('#ia-hoy').innerHTML = `
              <div class="kpi${nivel(p)}" style="padding-top:4px">
                <span class="l">Neuronas de las apps</span>
                <span class="v">${fmt(iaApps)}</span>
                <span class="meter"><i style="width:${Math.min(100, Math.max(iaApps ? 2 : 0, p))}%"></i></span>
                <span class="s"><span class="pct">${p}%</span> de ${fmt(d.cuota)} al día</span>
              </div>
              <ul class="mlist">${orden.map((a, i) => `<li><span class="pos">${i + 1}</span><span class="nm"><i class="dot" style="background:${colorApp(a.id)}"></i>${esc(a.nombre)}${a.ok ? '' : ' <em class="sd">· sin datos</em>'}</span><b>${fmt(a.hoy)} <em>hoy · ${fmt(mes(a))} en 30 días</em></b><span class="bar"><i style="width:${Math.max(2, pct(mes(a), total30))}%;background:${colorApp(a.id)}"></i></span></li>`).join('')}</ul>
              <p class="note">Cada app mide sus tokens reales con la tarifa publicada.<span id="ia-oficial"></span> Si se agota, Gastos usa su modo básico y PacketLens avisa.</p>`;
            compararOficial();
            (Array.isArray(iaChart) ? iaChart : []).forEach((ch) => ch.destroy());
            iaChart = [];
            const c = C();
            const largo = (x) => new Date(`${x}T12:00:00`).toLocaleDateString('es-GT', { weekday: 'short', day: 'numeric', month: 'short' });
            // dona: reparto de los últimos 30 días
            iaChart.push(new Chart($('#c-ia'), {
                type: 'doughnut',
                data: { labels: orden.map((a) => a.nombre), datasets: [{ data: orden.map(mes), backgroundColor: orden.map((a) => colorApp(a.id)), borderColor: c.carta, borderWidth: 4, hoverOffset: 6 }] },
                options: {
                    responsive: true, maintainAspectRatio: false, cutout: '68%', animation: { duration: 250 },
                    plugins: { legend: { display: false }, tooltip: { ...tooltip(), displayColors: true, callbacks: { label: (it) => ` ${it.label}: ${fmt(it.raw)} neuronas (${pct(it.raw, total30)}%)` } } },
                },
            }));
            $('#ia-centro').innerHTML = `<b>${fmt(total30)}</b><span>neuronas · 30 días</span>`;
            // una mini gráfica por app, cada una con su propia escala
            $('#ia-apps').innerHTML = orden.map((a, i) => `<li><div class="ia-app-top"><span><i class="dot" style="background:${colorApp(a.id)}"></i>${esc(a.nombre)}</span><b>${fmt(mes(a))} <em>· ${pct(mes(a), total30)}%</em></b></div><div class="ia-mini"><canvas id="ia-mini-${i}" aria-label="Neuronas por día de ${esc(a.nombre)}"></canvas></div></li>`).join('');
            orden.forEach((a, i) => {
                iaChart.push(new Chart($(`#ia-mini-${i}`), {
                    type: 'bar',
                    data: { labels: d.dias, datasets: [{ data: d.dias.map((x) => a.por_dia[x] || 0), backgroundColor: colorApp(a.id), borderRadius: 2, maxBarThickness: 8, categoryPercentage: 0.9, barPercentage: 0.9 }] },
                    options: {
                        responsive: true, maintainAspectRatio: false, animation: { duration: 200 },
                        scales: { x: { display: false }, y: { display: false, beginAtZero: true } },
                        plugins: { legend: { display: false }, tooltip: { ...tooltip(), callbacks: { title: (it) => largo(d.dias[it[0].dataIndex]), label: (it) => ` ${fmt(it.raw)} neuronas` } } },
                    },
                }));
            });
        } catch { $('#ia-hoy').innerHTML = '<div class="empty-note">No se pudo cargar el consumo de IA.</div>'; }
    }

    // ---------- Consumo de planes gratis (Cloudflare y GitHub, datos oficiales)
    async function cargarConsumo(fresco) {
        try {
            const r = await fetch(`/panel/api/consumo${fresco ? '?fresco=1' : ''}`, { cache: 'no-store' });
            if (!r.ok) throw new Error();
            const d = await r.json();
            const cf = d.cloudflare || {}, g = d.github || {};
            // Mismo formato que «Visitas al sitio»: rótulo corto, número limpio y una frase debajo
            const medidor = (titulo, usado, limite, periodo, error) => {
                if (error) return `<article class="kpi"><span class="l">${esc(titulo)}</span><span class="v">—</span><span class="err" title="${esc(error)}">No disponible: ${esc(String(error).slice(0, 90))}</span></article>`;
                const p = pct(usado, limite);
                const aviso = p >= 100 ? ' · se pasó del plan gratis' : p >= 80 ? ' · cerca del límite' : '';
                return `<article class="kpi${nivel(p)}"><span class="l">${esc(titulo)}</span><span class="v">${fmt(usado)}</span><span class="meter"><i style="width:${Math.min(100, Math.max(usado ? 2 : 0, p))}%"></i></span><span class="s"><span class="pct">${p}%</span> de ${fmt(limite)} ${esc(periodo)}${aviso}</span></article>`;
            };
            const falta = (t, secret) => `<article class="kpi"><span class="l">${t}</span><span class="v">—</span><span class="err">Falta el secret ${secret}.</span></article>`;
            const tarjetas = [];
            if (cf.falta_token) tarjetas.push(falta('Cloudflare', 'CF_TOKEN_LECTURA'));
            else {
                const e = cf.errores || {};
                tarjetas.push(medidor('Neuronas de IA', cf.ia?.hoy || 0, cf.ia?.limite || 10000, 'al día', e.ia || e.general));
                tarjetas.push(medidor('Peticiones a Workers', cf.workers?.hoy || 0, cf.workers?.limite || 100000, 'al día', e.workers || e.general));
                tarjetas.push(medidor('Filas leídas en D1', cf.d1?.lecturas || 0, cf.d1?.limite_lecturas || 5000000, 'al día', e.d1 || e.general));
                tarjetas.push(medidor('Filas escritas en D1', cf.d1?.escrituras || 0, cf.d1?.limite_escrituras || 100000, 'al día', e.d1 || e.general));
            }
            if (g.falta_token) tarjetas.push(falta('GitHub Actions', 'GITHUB_TOKEN_LECTURA'));
            else {
                const mesNom = new Date(`${g.mes}-15T12:00:00`).toLocaleDateString('es-GT', { month: 'long' });
                const err = g.minutos == null ? Object.values(g.errores || {}).join('; ') || 'sin datos' : null;
                tarjetas.push(medidor('Minutos de Actions', g.minutos || 0, g.limite || 2000, `en ${mesNom}${g.fuente === 'facturacion' ? '' : ' (aprox.)'}`, err));
            }
            $('#consumo').innerHTML = tarjetas.join('');
            // En la portada, el plan gratis que va más lleno; al tocarlo baja a esa sección
            const planes = [cf.ia && ['las neuronas de IA', cf.ia.hoy, cf.ia.limite], cf.workers && ['las peticiones a Workers', cf.workers.hoy, cf.workers.limite], cf.d1 && ['las lecturas en D1', cf.d1.lecturas, cf.d1.limite_lecturas], cf.d1 && ['las escrituras en D1', cf.d1.escrituras, cf.d1.limite_escrituras], g.minutos != null && ['los minutos de Actions', g.minutos, g.limite]]
                .filter((x) => x && x[2]).map(([n, u, l]) => [n, pct(u || 0, l)]).sort((a, b) => b[1] - a[1]);
            $('#hero-estado').textContent = !planes.length ? '' : planes[0][1] >= 80 ? `Atención: ${planes[0][0]} van al ${planes[0][1]} % del plan gratis` : `Planes gratis con espacio: lo más usado son ${planes[0][0]}, al ${planes[0][1]} %`;
            if (cf.ia) { oficialHoy = cf.ia.hoy; compararOficial(); }
            // Detalle con las mismas listas de medidores del resto del panel
            const card = (t, id) => `<article class="card"><header class="card-head"><h3>${t}</h3></header><div id="${id}"></div></article>`;
            $('#consumo-det').innerHTML = cf.falta_token && g.falta_token ? '' : [
                card('Peticiones por Worker <span class="card-sub">hoy</span>', 'det-workers'),
                card('Bases de datos D1 <span class="card-sub">filas leídas hoy</span>', 'det-d1'),
                card('Minutos de Actions por repo <span class="card-sub">este mes</span>', 'det-gh'),
            ].join('');
            if (!cf.falta_token) {
                medidores('#det-workers', (cf.workers?.por_worker || []).map((x) => [x.nombre, x.n, x.nombre]), 'Sin peticiones hoy.', null, (n) => colorApp(n));
                medidores('#det-d1', (cf.d1?.por_base || []).map((x) => [`${x.nombre} · ${fmt(x.escrituras)} escritas`, x.lecturas, x.nombre]), 'Sin uso hoy.', null, (n) => colorApp(n));
                $('#det-workers')?.querySelectorAll('li .nm').forEach((el) => { if (el.textContent.includes('Sin identificar')) el.title = 'Peticiones que Cloudflare no asocia a ningún Worker con nombre (por ejemplo, de un Worker ya borrado o de sus propios procesos). No consumen nada aparte: ya están dentro del total.'; });
            }
            if (!g.falta_token) medidores('#det-gh', (g.por_repo || []).map((x) => [x.nombre, x.n, x.nombre]), 'Sin minutos este mes.', null, (n) => colorApp(n));
            const hora = (iso) => new Date(iso).toLocaleTimeString('es-GT', { timeZone: 'America/Guatemala', hour: 'numeric', minute: '2-digit' });
            const vence = [cf.token_vence && ['Cloudflare', cf.token_vence], g.token_vence && ['GitHub', g.token_vence]].filter(Boolean)
                .map(([n, f]) => { const dias = Math.round((Date.parse(String(f).replace(' UTC', 'Z').replace(' ', 'T')) - Date.now()) / 864e5); return Number.isFinite(dias) ? `token de ${n} vence en ${dias} días` : ''; }).filter(Boolean);
            $('#consumo-act').textContent = `Datos oficiales · actualizado ${hora(d.generado)}${vence.length ? ` · ${vence.join(' · ')}` : ''}`;
        } catch { $('#consumo').innerHTML = '<article class="kpi"><span class="l">Consumo</span><span class="err">No se pudo cargar el consumo.</span></article>'; }
    }
    $('#hero-estado').addEventListener('click', () => $('#planes').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }));
    $('#consumo-refrescar').addEventListener('click', () => { $('#consumo-act').textContent = 'Actualizando…'; cargarConsumo(true); });

    async function pedir(qs) {
        const r = await fetch(`/panel/api/stats?${qs}`, { cache: 'no-store' });
        if (r.status === 401) { location.reload(); return null; }
        if (!r.ok) throw new Error(String(r.status));
        return r.json();
    }
    async function cargar() {
        if (INICIO.sinDatos) { $('#estado').textContent = 'Falta la base de datos: vuelve a publicar con bash publicar.sh.'; return; }
        $('#estado').textContent = 'Cargando…';
        try {
            const d = await pedir(rango.desde ? `desde=${rango.desde}` : `dias=${rango.dias}`);
            if (!d) return;
            $('#estado').textContent = '';
            pintar(d);
        } catch { $('#estado').textContent = 'No se pudieron cargar los datos.'; }
    }

    $$('.seg [data-r]').forEach((b) => b.addEventListener('click', () => {
        $$('.seg [data-r]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
        const r = b.dataset.r;
        $('#custom').classList.toggle('hidden', r !== 'custom');
        if (r === 'custom') { $('#c-n').focus(); return; }
        rango = { dias: Number(r) };
        cargar();
    }));
    $('#c-aplicar').addEventListener('click', () => {
        const n = Math.max(1, Math.min(120, Number($('#c-n').value) || 1));
        const u = $('#c-u').value;
        const d = hoyGT();
        if (u === 'd') d.setUTCDate(d.getUTCDate() - (n - 1));
        else if (u === 'm') d.setUTCMonth(d.getUTCMonth() - n);
        else d.setUTCFullYear(d.getUTCFullYear() - n);
        rango = { desde: ymd(d) };
        cargar();
    });
    $('#salir').addEventListener('click', async () => { await fetch('/panel/logout', { method: 'POST' }); location.reload(); });
    $('#f-fecha').value = ymd(hoyGT());
    $('#dform').addEventListener('submit', async (e) => {
        e.preventDefault();
        const form = e.currentTarget;
        const r = await fetch('/panel/api/donacion', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(Object.fromEntries(new FormData(form).entries())) });
        if (r.ok) { form.reset(); $('#f-fecha').value = ymd(hoyGT()); cargar(); }
        else alert('Revisa el monto.');
    });
    $('#t-don').addEventListener('click', async (e) => {
        const b = e.target.closest('[data-del]');
        if (!b || !confirm('¿Borrar esta donación del registro?')) return;
        await fetch(`/panel/api/donacion?id=${b.dataset.del}`, { method: 'DELETE' });
        cargar();
    });
    const OJO = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.5 12s3.5-6.5 9.5-6.5 9.5 6.5 9.5 6.5-3.5 6.5-9.5 6.5S2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="2.8"/></svg>';
    const OJO_NO = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.5 12s3.5-6.5 9.5-6.5c2 0 3.7.7 5.1 1.7M21.5 12s-3.5 6.5-9.5 6.5c-2 0-3.7-.7-5.1-1.7"/><path d="m4 20 16-16"/></svg>';
    async function cargarAct() {
        try {
            const r = await fetch('/panel/api/actualizaciones', { cache: 'no-store' });
            if (!r.ok) throw new Error();
            const { lista } = await r.json();
            const TZG = { timeZone: 'America/Guatemala' };
            const diaDe = (ts) => new Date(ts).toLocaleDateString('en-CA', TZG);
            const hoyD = diaDe(Date.now()), ayerD = diaDe(Date.now() - 864e5);
            const tituloDia = (d) => (d === hoyD ? 'Hoy' : d === ayerD ? 'Ayer' : new Date(`${d}T12:00:00`).toLocaleDateString('es-GT', { weekday: 'long', day: 'numeric', month: 'long' }));
            const hora = (ts) => new Date(ts).toLocaleTimeString('es-GT', { ...TZG, hour: 'numeric', minute: '2-digit' });
            const fila = (x) => {
                const col = colorApp(x.proyecto);
                return `<li class="act${x.oculto ? ' oculto' : ''}" style="--app:${col}">
                  <span class="act-punto" aria-hidden="true"></span>
                  <div class="act-cuerpo">
                    <div class="act-top"><span class="act-app">${esc(PROYECTO[x.proyecto] || x.proyecto)}</span><span class="act-meta">${esc(hora(x.ts))}${x.commit_id ? ` · <code>${esc(x.commit_id)}</code>` : ''}${x.oculto ? ' · <span class="act-off">oculta en el sitio</span>' : ''}</span></div>
                    <p class="act-msg">${esc(x.mensaje || 'Nueva versión publicada')}</p>
                  </div>
                  <button class="act-ojo" type="button" data-ocultar="${x.id}" data-v="${x.oculto ? 0 : 1}" title="${x.oculto ? 'Mostrar en el sitio' : 'Ocultar del sitio'}" aria-label="${x.oculto ? 'Mostrar en el sitio' : 'Ocultar del sitio'}">${x.oculto ? OJO_NO : OJO}</button>
                </li>`;
            };
            const grupos = (filas) => {
                const out = [];
                let dia = null;
                for (const x of filas) {
                    const d = diaDe(x.ts);
                    if (d !== dia) { if (dia) out.push('</ol></div>'); out.push(`<div class="act-dia"><h4>${esc(tituloDia(d))}</h4><ol class="act-lista">`); dia = d; }
                    out.push(fila(x));
                }
                if (dia) out.push('</ol></div>');
                return out.join('');
            };
            const VISIBLES = 8;
            const conteo = {};
            for (const x of lista) conteo[x.proyecto] = (conteo[x.proyecto] || 0) + 1;
            $('#act-resumen').innerHTML = Object.entries(conteo).sort((a, b) => b[1] - a[1])
                .map(([k, n]) => `<span class="act-chip" style="--app:${colorApp(k)}"><i></i>${esc(PROYECTO[k] || k)} <b>${n}</b></span>`).join('');
            $('#t-act').innerHTML = lista.length
                ? `<div class="act-tl">${grupos(lista.slice(0, VISIBLES))}</div>${lista.length > VISIBLES ? `<div class="act-tl act-mas" hidden>${grupos(lista.slice(VISIBLES))}</div><div class="act-pie"><button class="btn" id="act-toggle" type="button">Ver las ${lista.length - VISIBLES} anteriores</button></div>` : ''}`
                : '<div class="empty-note">Todavía no llega ninguna publicación. Aparecerán aquí cuando corras el publicar.sh de cualquier proyecto.</div>';
        } catch { $('#t-act').innerHTML = '<div class="empty-note">No se pudo cargar.</div>'; }
    }
    $('#t-act').addEventListener('click', async (e) => {
        const tg = e.target.closest('#act-toggle');
        if (tg) {
            const mas = $('#t-act .act-mas');
            mas.hidden = !mas.hidden;
            tg.textContent = mas.hidden ? `Ver las ${mas.querySelectorAll('.act').length} anteriores` : 'Ver menos';
            return;
        }
        const b = e.target.closest('[data-ocultar]');
        if (!b) return;
        await fetch('/panel/api/actualizacion', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: Number(b.dataset.ocultar), oculto: b.dataset.v === '1' }) });
        cargarAct();
    });
    // ---------- Pestañas: la central y el panel propio de cada app (se carga la primera vez que la abres)
    const top = $('.adm-top');
    const medir = () => document.documentElement.style.setProperty('--alto-top', `${top.offsetHeight}px`);
    medir();
    addEventListener('resize', medir);
    function abrir(id, empujar) {
        if (!$(`#tab-${id}`)) id = 'central';
        $$('.tabs [data-tab]').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.tab === id)));
        $(`.tabs [data-tab="${id}"]`).scrollIntoView({ block: 'nearest', inline: 'nearest' });
        $$('[data-panel]').forEach((el) => el.classList.toggle('hidden', el.dataset.panel !== id));
        medir();
        const marco = $(`#tab-${id} .app-frame`);
        if (marco && !marco.querySelector('iframe')) {
            const f = document.createElement('iframe');
            f.src = marco.dataset.src;
            f.title = `Panel de ${marco.dataset.nombre}`;
            f.addEventListener('load', () => { const c = marco.querySelector('.cargando'); if (c) c.classList.add('hidden'); });
            marco.appendChild(f);
        }
        if (empujar) history.replaceState(null, '', id === 'central' ? location.pathname : `#${id}`);
        if (id === 'central') Object.values(charts).forEach((c) => c.resize());
    }
    $$('.tabs [data-tab]').forEach((b) => b.addEventListener('click', () => abrir(b.dataset.tab, true)));
    // Modo claro u oscuro: el mismo ajuste del sitio (sm.theme); repinta las gráficas y las pestañas ya abiertas
    $('#tema').addEventListener('click', () => {
        const claro = document.documentElement.dataset.theme !== 'light';
        document.documentElement.dataset.theme = claro ? 'light' : 'dark';
        try { localStorage.setItem('sm.theme', claro ? 'light' : 'dark'); } catch {}
        for (const [id, t] of Object.entries(INICIO.temas || {})) { try { localStorage.setItem(t[0], claro ? t[2] : t[1]); } catch {} const f = $(`#tab-${id} iframe`); if (f) f.src = f.src; }
        $$('.tabs [data-tab] .dot').forEach((d) => { d.style.background = colorApp(d.parentElement.dataset.tab); });
        if (ultimo) pintar(ultimo);
        cargarIA();
        cargarAct();
        cargarConsumo();
    });
    $$('.tabs [data-tab] .dot').forEach((d) => { d.style.background = colorApp(d.parentElement.dataset.tab); });
    $$('[data-recargar]').forEach((b) => b.addEventListener('click', () => {
        const f = $(`#tab-${b.dataset.recargar} iframe`);
        if (f) f.src = f.src;
    }));
    addEventListener('hashchange', () => abrir(location.hash.slice(1) || 'central'));
    abrir(location.hash.slice(1) || 'central');

    cargar();
    cargarAct();
    cargarIA();
    cargarConsumo();
}

export function paginaPanel({ email, sinDatos }) {
    const card = (titulo, cuerpo) => `<article class="card"><header class="card-head"><h3>${titulo}</h3></header>${cuerpo}</article>`;
    return `<!DOCTYPE html><html lang="es" data-theme="dark"><head>${CABECERA}<title>Panel · selvinmejia.com</title>${ESTILO}
<script defer src="/vendor/chart.umd.min.js"></script></head>
<body>
<header class="adm-top">
  <div class="left"><a class="marca" href="/">${MARCA}</a><span class="tag">Panel</span></div>
  <div class="right">
    <span>${String(email).replace(/[<>&"]/g, '')}</span>
    <button class="btn tema-btn" id="tema" type="button" title="Modo claro u oscuro" aria-label="Cambiar a modo claro u oscuro"><svg class="i-sol" viewBox="0 0 24 24"><circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2.2M12 19.3v2.2M4.6 4.6l1.6 1.6M17.8 17.8l1.6 1.6M2.5 12h2.2M19.3 12h2.2M4.6 19.4l1.6-1.6M17.8 6.2l1.6-1.6"/></svg><svg class="i-luna" viewBox="0 0 24 24"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z"/></svg></button>
    <button class="btn" id="salir">Salir</button>
  </div>
</header>
<nav class="tabs" role="tablist" aria-label="Paneles">
  <button role="tab" data-tab="central" aria-selected="true">Central</button><span class="sep" aria-hidden="true"></span>
  ${Object.entries(APPS).map(([id, a]) => `<button role="tab" data-tab="${id}" aria-selected="false"><i class="dot" aria-hidden="true"></i>${a.nombre}</button>`).join('')}
</nav>
${Object.entries(APPS).map(([id, a]) => `<section class="app-tab hidden" id="tab-${id}" data-panel="${id}" role="tabpanel" aria-label="Panel de ${a.nombre}">
  <div class="app-bar"><span>Panel de <b>${a.nombre}</b> · ${a.nota ? a.nota : a.local ? 'solo conteos de su base de datos, sin nombres ni correos' : `el mismo de ${a.origen.replace('https://', '')}${a.inicio.replace(/\/$/, '')}, sin volver a iniciar sesión`}</span>
    <span class="acc"><button class="btn" type="button" data-recargar="${id}">Recargar</button><a class="btn" href="${a.origen}${a.local || a.nota ? '/' : a.inicio}" target="_blank" rel="noopener">${a.local || a.nota ? 'Abrir la app' : 'Abrir en su sitio'} ↗</a></span></div>
  <div class="app-frame" data-src="${PREFIJO}${id}${a.inicio}" data-nombre="${a.nombre}"><div class="cargando">Cargando el panel de ${a.nombre}…</div></div>
</section>`).join('\n')}
<main id="tab-central" data-panel="central" role="tabpanel" aria-label="Central">
<header class="portada">${PORTADA}<div class="portada-in">
  <img src="/favicon.svg" alt="" width="48" height="48">
  <div class="portada-t"><h1>Centro de operaciones</h1><p><span id="rango">Todos los proyectos en un solo lugar</span></p><button id="hero-estado" type="button"></button></div>
  <div class="portada-c">
    <div class="custom hidden" id="custom">
      <span>Últimos</span><input type="number" id="c-n" min="1" max="120" value="6" aria-label="Cantidad">
      <select id="c-u" aria-label="Unidad"><option value="d">días</option><option value="m" selected>meses</option><option value="a">años</option></select>
      <button class="plano" id="c-aplicar">Aplicar</button>
    </div>
    <div class="seg" role="group" aria-label="Periodo">
      <button data-r="7" aria-pressed="false">7 días</button><button data-r="30" aria-pressed="true">30 días</button><button data-r="90" aria-pressed="false">90 días</button><button data-r="365" aria-pressed="false">1 año</button><button data-r="custom" aria-pressed="false">Personalizado</button>
    </div>
  </div>
</div></header>
<div class="adm">
  <section class="bloque">
    <p class="note" id="estado"></p>
    <div class="cab"><h2>Visitas al sitio</h2></div>
    <div class="kpis" id="kpis"></div>
  </section>

  <section class="noche bloque">
    <div class="cab"><h2>Topología de proyectos</h2><p>Los clics que cada proyecto recibe desde este sitio: enlace más grueso, más clics.</p></div>
    <div id="sistema"></div>
  </section>

  <section class="grid-2">
    ${card('Visitas <span class="card-sub" data-unidad>por día</span>', '<div class="mini"><canvas id="c-visitas" role="img" aria-label="Visitas"></canvas></div>')}
    ${card('Clics a proyectos <span class="card-sub" data-unidad>por día</span>', '<div class="mini"><canvas id="c-proyectos" role="img" aria-label="Clics a proyectos"></canvas></div>')}
  </section>

  <section class="noche bloque">
    <div class="cab"><h2>De dónde te visitan</h2></div>
    <div class="mundo"><div><div id="mapa">${SVG_MAPA}</div><div class="leyenda" id="leyenda"></div></div><div class="puestos"><h3>Top 10 países</h3><div id="top-paises"></div></div></div>
  </section>

  <section class="bloque">
    <div class="cab"><h2>Cómo llegan</h2></div>
    <div class="grid-3">
    ${card('Cómo llegan <span class="card-sub">usa ?ref=linkedin en tus enlaces</span>', '<div id="t-llegan"></div>')}
    ${card('Nuevos y recurrentes', '<div id="t-visitante"></div>')}
    ${card('Idioma', '<div id="t-idioma"></div>')}
    ${card('Dispositivo', '<div id="t-disp"></div>')}
    ${card('Sistema operativo', '<div id="t-so"></div>')}
    ${card('Navegador', '<div id="t-nav"></div>')}
    </div>
    ${card('A qué hora te visitan <span class="card-sub">hora de Guatemala</span>', '<div class="big"><canvas id="c-hora" role="img" aria-label="Visitas por hora del día"></canvas></div>')}
  </section>

  <section class="bloque">
    <div class="cab"><h2>Qué hacen en el sitio</h2></div>
    <div class="grid-3">
    ${card('Comandos de la terminal', '<div id="t-comandos"></div>')}
    ${card('Huevos de pascua encontrados', '<div id="t-huevos"></div>')}
    ${card('Contacto (info@selvinmejia.com)', '<div id="t-contacto"></div>')}
    ${card('Cómo abren la terminal', '<div id="t-terminal"></div>')}
    ${card('Tema', '<div id="t-tema"></div>')}
    </div>
  </section>

  <section class="bloque" id="planes">
    <div class="cab"><h2>Consumo de planes gratis</h2><div class="sec-meta"><span id="consumo-act"></span><button class="btn" id="consumo-refrescar" type="button">Actualizar</button></div></div>
    <div class="kpis k5" id="consumo"><article class="kpi"><span class="l">Consumo</span><span class="s">Cargando datos de Cloudflare y GitHub…</span></article></div>
    <div class="grid-3" id="consumo-det"></div>
  </section>

  <section class="bloque">
    <div class="cab"><h2>IA de Cloudflare por app</h2></div>
    <div class="grid-2">
    ${card('Cuota de hoy <span class="card-sub" id="ia-reinicio"></span>', '<div id="ia-hoy"></div>').replace('class="card"', 'class="card ia-card"')}
    ${card('Neuronas por app <span class="card-sub">últimos 30 días</span>', '<div class="ia-reparto"><div class="ia-dona"><canvas id="c-ia" role="img" aria-label="Reparto de neuronas por app"></canvas><div class="ia-centro" id="ia-centro"></div></div><ul class="ia-apps" id="ia-apps"></ul></div>')}
    </div>
  </section>

  <section class="bloque">
    <div class="cab"><h2>Apoyo</h2></div>
    <div class="grid-2">
    ${card('Desde dónde abren "Apoya los proyectos"', '<div id="t-origen"></div>')}
    ${card('Monto que eligen en PayPal', '<div id="t-monto"></div>')}
    </div>
    <article class="card">
    <header class="card-head"><h3>Donaciones recibidas <span class="card-sub">PayPal.me no avisa a la página: cuando te llegue una, regístrala aquí</span></h3><span class="card-sub" id="don-total"></span></header>
    <form class="dform" id="dform">
      <label>Fecha<input type="date" name="fecha" id="f-fecha" required></label>
      <label>Monto<input type="number" name="monto" min="0.01" step="0.01" required placeholder="5"></label>
      <label>Moneda<select name="moneda"><option>USD</option><option>GTQ</option></select></label>
      <label>De (opcional)<input type="text" name="nombre" maxlength="80" placeholder="Nombre"></label>
      <label>Nota (opcional)<input type="text" name="nota" maxlength="200" placeholder="Mensaje"></label>
      <button class="btn btn-primary" type="submit">Registrar</button>
    </form>
    <div id="t-don"></div>
    </article>
  </section>

  <section class="bloque">
    <div class="cab"><h2>Bitácora automática</h2><p>Llega sola desde el publicar.sh de cada proyecto. Con el ojo decides si se muestra en la bitácora del sitio.</p></div>
    <article class="card"><header class="card-head"><h3>Publicaciones recibidas</h3><div class="act-resumen" id="act-resumen"></div></header>
    <div id="t-act"></div></article>
  </section>
  <p class="note">Los conteos son anónimos: no se guardan IPs ni datos personales. El país viene de Cloudflare. Los navegadores con "No rastrear" y los robots no se cuentan. <span id="desde-inicio"></span></p>
</div>
</main>
<script>${SHIM}window.addEventListener('DOMContentLoaded', function () { (${clientePanel.toString()})(${seguro({ sinDatos: !!sinDatos, temas: Object.fromEntries(Object.entries(APPS).filter(([, a]) => a.tema).map(([id, a]) => [id, a.tema])) })}); });</script>
</body></html>`;
}
