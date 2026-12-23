// selvinmejia.com · pestañas del panel con el panel propio de cada app.
//
// Cada app expone un entrypoint privado "NocPanel" (service binding, sin URL pública) que deja ver SOLO su panel,
// sin pedir su propio inicio de sesión. Aquí se sirve bajo selvinmejia.com/panel/app/<id>/… y solo si ya entraste
// a este panel con Google. Así la pestaña muestra el panel original de la app (con sus gráficas y su diseño) y,
// cuando la app cambia su panel, la pestaña cambia sola. Los paneles de cada sitio siguen funcionando igual.

import { panelBarrilete } from './barrilete.js';

export const APPS = {
    aves: { nombre: 'Aves', binding: 'AVES_PANEL', origen: 'https://aves.selvinmejia.com', inicio: '/panel/', tema: ['aves-tema', 'oscuro', 'claro'] },
    packetlens: { nombre: 'PacketLens', binding: 'PACKETLENS_PANEL', origen: 'https://packetlens.selvinmejia.com', inicio: '/panel', tema: ['packetlens.theme', 'dark', 'light'] },
    netkit: { nombre: 'NetKit', binding: 'NETKIT_PANEL', origen: 'https://netkit.selvinmejia.com', inicio: '/panel', tema: ['netkit.theme', 'dark', 'light'] },
    gastos: { nombre: 'Gastos', binding: 'GASTOS_PANEL', origen: 'https://gastos.selvinmejia.com', inicio: '/panel', tema: ['gastos.tema', 'oscuro', 'claro'] },
    berfitness: { nombre: 'Ber Fitness', binding: 'BERFITNESS_PANEL', origen: 'https://berfitness.selvinmejia.com', inicio: '/panel', tema: ['ber.tema', 'oscuro', 'claro'] },
    // Barrilete no tiene panel propio: se arma en este Worker con los conteos de su base (src/barrilete.js)
    barrilete: { nombre: 'Barrilete', local: panelBarrilete, origen: 'https://barrilete.selvinmejia.com', inicio: '/panel', tema: ['barrilete.panel', 'dark', 'light'] },
    // Su panel solo existe aquí (el sitio público no lo muestra): por eso lleva nota y el botón abre la app
    ofertas: { nombre: 'Ofertas', nota: 'estado de las tiendas y conteos anónimos de visitas', binding: 'OFERTAS_PANEL', origen: 'https://ofertas.selvinmejia.com', inicio: '/panel', tema: ['ofertas.panel', 'dark', 'light'] },
};

export const PREFIJO = '/panel/app/';

/** /panel/app/<id>/<ruta> → { id, ruta } */
export function rutaDeApp(pathname) {
    if (!pathname.startsWith(PREFIJO)) return null;
    const resto = pathname.slice(PREFIJO.length);
    const i = resto.indexOf('/');
    const id = i < 0 ? resto : resto.slice(0, i);
    if (!Object.hasOwn(APPS, id)) return null;
    return { id, ruta: i < 0 ? '/' : resto.slice(i) };
}

/**
 * Lo que el panel de una app pide con rutas absolutas desde su código (fetch('/api/…'), imágenes, módulos…)
 * llega sin el prefijo; el Referer dice de qué pestaña viene. Solo cuenta si viene de este mismo sitio.
 */
export function appDelReferer(request, url) {
    const ref = request.headers.get('Referer');
    if (!ref) return null;
    try {
        const r = new URL(ref);
        if (r.origin !== url.origin) return null;
        const a = rutaDeApp(r.pathname);
        return a ? a.id : null;
    } catch { return null; }
}

// Lo primero que corre en la página de la app: sin service worker (no debe instalarse en selvinmejia.com),
// el mismo tema claro u oscuro que este panel y, en aves, sin pedir la clave (NocPanel ya no la exige).
function guion(id) {
    const app = APPS[id];
    const tema = app.tema ? `var t=localStorage.getItem('sm.theme')==='light';localStorage.setItem(${JSON.stringify(app.tema[0])},t?${JSON.stringify(app.tema[2])}:${JSON.stringify(app.tema[1])});` : '';
    const extra = id === 'aves' ? "if(!localStorage.getItem('aves-clave'))localStorage.setItem('aves-clave','panel-central');localStorage.setItem('aves-no-contar','1');" : '';
    return `(function(){try{var s=navigator.serviceWorker;if(s)s.register=function(){return Promise.reject(new Error('panel central'))}}catch(e){}try{${tema}${extra}}catch(e){}})();`;
}

const QUITAR = ['set-cookie', 'content-security-policy', 'content-security-policy-report-only', 'x-frame-options', 'cross-origin-opener-policy',
    'cross-origin-embedder-policy', 'cross-origin-resource-policy', 'clear-site-data', 'report-to', 'nel', 'strict-transport-security', 'link'];
const PASAR = ['accept', 'accept-language', 'content-type', 'range', 'if-none-match', 'if-modified-since', 'x-requested-with'];
const textoR = (msg, status) => new Response(msg, { status, headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow' } });

export async function proxyApp(request, env, id, ruta, search) {
    const app = APPS[id];
    const servicio = app.local ? { fetch: (r) => app.local(r, env) } : env[app.binding];
    if (!servicio) return textoR(`Sin conexión con ${app.nombre} (falta el service binding ${app.binding}).`, 503);
    if (/(^|\/)sw\.js$/.test(ruta)) return textoR('', 404); // nunca un service worker de otra app en este dominio

    const destino = new URL(ruta + (search || ''), app.origen);
    const h = new Headers();
    for (const k of PASAR) { const v = request.headers.get(k); if (v) h.set(k, v); }
    const init = { method: request.method, headers: h, redirect: 'manual' };
    if (request.method !== 'GET' && request.method !== 'HEAD') init.body = await request.arrayBuffer();
    let res;
    try {
        res = await servicio.fetch(new Request(destino, init));
    } catch (e) {
        console.log(`panel ${id}:`, e.message);
        return textoR(`No se pudo abrir el panel de ${app.nombre}: ${e.message}`, 502);
    }

    const out = new Headers(res.headers);
    for (const k of QUITAR) out.delete(k);
    out.set('X-Frame-Options', 'SAMEORIGIN');
    out.set('Content-Security-Policy', "frame-ancestors 'self'; base-uri 'self'; form-action 'self'");
    out.set('Referrer-Policy', 'same-origin'); // para que lo que pida la app lleve el Referer de su pestaña
    out.set('X-Robots-Tag', 'noindex, nofollow');
    out.set('X-Content-Type-Options', 'nosniff');
    const base = PREFIJO + id;
    const loc = out.get('Location');
    if (loc) {
        const l = new URL(loc, destino);
        if (l.origin === app.origen) out.set('Location', base + l.pathname + l.search + l.hash);
    }
    if (!(out.get('Content-Type') || '').includes('text/html')) return new Response(res.body, { status: res.status, headers: out });

    out.set('Cache-Control', 'no-store');
    out.delete('Content-Length');
    out.delete('ETag');
    const absoluta = (v) => typeof v === 'string' && v.startsWith('/') && !v.startsWith('//');
    const prefijar = (attr) => ({
        element(el) {
            const v = el.getAttribute(attr);
            if (absoluta(v) && !v.startsWith(`${base}/`)) el.setAttribute(attr, base + v);
        },
    });
    return new HTMLRewriter()
        .on('head', { element: (el) => el.prepend(`<script>${guion(id)}</script>`, { html: true }) })
        .on('link[rel="manifest"]', { element: (el) => el.remove() })
        // Enlaces a otras páginas de la app: se abren en la app misma, en otra pestaña del navegador
        .on('a[href]', {
            element(el) {
                const v = el.getAttribute('href');
                if (!absoluta(v)) return;
                el.setAttribute('href', app.origen + v);
                el.setAttribute('target', '_blank');
                el.setAttribute('rel', 'noopener');
            },
        })
        .on('link[href]', prefijar('href'))
        .on('[src]', prefijar('src'))
        .on('form[action]', prefijar('action'))
        .transform(new Response(res.body, { status: res.status, headers: out }));
}
