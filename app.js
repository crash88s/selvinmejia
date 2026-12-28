/* selvinmejia.com — interfaz: idioma, tema, estado en vivo, bitácora, banco y terminal */
(function () {
    'use strict';

    const C = window.CONTENIDO;
    const root = document.documentElement;
    const $ = (s, el = document) => el.querySelector(s);
    const $$ = (s, el = document) => [...el.querySelectorAll(s)];
    const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const TZ = 'America/Guatemala';
    const REFRESCO = 60_000;

    /* Conteos anónimos para el panel (/panel): sin IPs ni datos personales.
       Si el navegador pide no rastrear, no se cuenta nada. */
    const NO_CONTAR = navigator.globalPrivacyControl === true || navigator.doNotTrack === '1' || window.doNotTrack === '1' || location.protocol === 'file:';
    function evento(tipo, detalle = '', extra = {}) {
        if (NO_CONTAR) return;
        try {
            const body = JSON.stringify({ t: tipo, d: detalle, ...extra });
            if (navigator.sendBeacon) navigator.sendBeacon('/api/evento', new Blob([body], { type: 'text/plain' }));
            else fetch('/api/evento', { method: 'POST', body, keepalive: true }).catch(() => {});
        } catch (e) { /* sin conteo */ }
    }
    function origenVisita() {
        let r = '';
        try {
            const q = new URLSearchParams(location.search);
            r = (q.get('ref') || q.get('utm_source') || '').toLowerCase();
            if (r) {
                q.delete('ref'); q.delete('utm_source'); q.delete('utm_medium'); q.delete('utm_campaign');
                history.replaceState(null, '', `${location.pathname}${q.toString() ? `?${q}` : ''}${location.hash}`);
            }
            if (!r && document.referrer) r = new URL(document.referrer).hostname.toLowerCase();
        } catch (e) { /* sin origen */ }
        if (!r) return 'directo';
        const M = [[/linkedin|lnkd/, 'linkedin'], [/facebook|^fb$|(^|\.)fb\./, 'facebook'], [/instagram/, 'instagram'], [/twitter|^x$|(^|\.)x\.com$|(^|\.)t\.co$/, 'x'],
            [/google/, 'google'], [/bing/, 'bing'], [/duckduckgo/, 'duckduckgo'], [/whatsapp|wa\.me/, 'whatsapp'], [/github/, 'github'],
            [/youtube|youtu\.be/, 'youtube'], [/tiktok/, 'tiktok'], [/reddit/, 'reddit'], [/selvinmejia\.com$/, 'sitio']];
        for (const [re, k] of M) if (re.test(r)) return k;
        return 'otro';
    }

    let lang = root.lang === 'en' ? 'en' : 'es';
    let estado = null;        // última respuesta de /api/estado
    let estadoError = false;

    const t = (k, vars) => {
        let s = (window.I18N[lang] && window.I18N[lang][k]) ?? window.I18N.es[k] ?? k;
        if (vars) for (const [a, b] of Object.entries(vars)) s = s.replaceAll(`{${a}}`, b);
        return s;
    };
    const L = (o) => (o && typeof o === 'object' ? o[lang] ?? o.es : o);
    const host = (u) => new URL(u).host;
    const num = (n) => new Intl.NumberFormat(lang === 'en' ? 'en-US' : 'es-GT').format(n);

    /* ------------------------------------------------------------ idioma */
    function aplicarIdioma() {
        root.lang = lang;
        document.title = t('meta.title');
        $('meta[name="description"]').setAttribute('content', t('meta.desc'));
        $$('[data-i18n]').forEach((el) => {
            const k = el.dataset.i18n;
            if (k === 'panel.cargando' && estado) return;
            el.textContent = t(k);
        });
        $$('[data-i18n-attr]').forEach((el) => {
            el.dataset.i18nAttr.split(',').forEach((par) => {
                const [attr, k] = par.split(':');
                el.setAttribute(attr.trim(), t(k.trim()));
            });
        });
        $$('.lang-switch button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.lang === lang)));
        if ($('#pie-hint')) $('#pie-hint').innerHTML = esc(t('pie.secreto', { k: '§' })).replace('§', '<kbd>`</kbd>');
        renderTodo();
    }
    function cambiarIdioma(nuevo) {
        lang = nuevo === 'en' ? 'en' : 'es';
        try { localStorage.setItem('sm.lang', lang); } catch (e) {}
        evento('idioma', lang);
        const u = new URL(location.href);
        if (u.searchParams.has('lang')) { u.searchParams.set('lang', lang); history.replaceState(null, '', u); }
        aplicarIdioma();
    }
    $$('.lang-switch button').forEach((b) => b.addEventListener('click', () => cambiarIdioma(b.dataset.lang)));

    /* -------------------------------------------------------------- tema */
    function cambiarTema(nuevo) {
        const tema = nuevo || (root.dataset.theme === 'dark' ? 'light' : 'dark');
        root.dataset.theme = tema;
        $('meta[name="theme-color"]').setAttribute('content', tema === 'dark' ? '#07090d' : '#f5f7fa');
        try { localStorage.setItem('sm.theme', tema); } catch (e) {}
        evento('tema', tema);
    }
    $('#tema').addEventListener('click', () => cambiarTema());

    /* ------------------------------------------------------------- reloj */
    function horaGT(fecha = new Date(), seg = true) {
        return new Intl.DateTimeFormat(lang === 'en' ? 'en-US' : 'es-GT', {
            timeZone: TZ, hour: '2-digit', minute: '2-digit', ...(seg ? { second: '2-digit' } : {}), hour12: false,
        }).format(fecha);
    }
    function fechaGT(fecha = new Date()) {
        return new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).format(fecha);
    }
    function hace(iso) {
        const s = Math.max(0, Math.round((Date.now() - new Date(iso)) / 1000));
        const rtf = new Intl.RelativeTimeFormat(lang, { numeric: 'auto' });
        if (s < 60) return rtf.format(-s, 'second');
        return rtf.format(-Math.round(s / 60), 'minute');
    }
    function tic() {
        $('#reloj').textContent = horaGT();
        if (estado) $('#revisado').textContent = t('panel.revisado', { t: hace(estado.actualizado) });
    }

    /* ------------------------------------------------------- clima (WMO) */
    const WMO = {
        es: { 0: 'despejado', 1: 'casi despejado', 2: 'parcialmente nublado', 3: 'nublado', 45: 'niebla', 48: 'niebla', 51: 'llovizna', 53: 'llovizna', 55: 'llovizna', 61: 'lluvia leve', 63: 'lluvia', 65: 'lluvia fuerte', 80: 'chubascos', 81: 'chubascos', 82: 'chubascos fuertes', 95: 'tormenta', 96: 'tormenta', 99: 'tormenta' },
        en: { 0: 'clear', 1: 'mostly clear', 2: 'partly cloudy', 3: 'overcast', 45: 'fog', 48: 'fog', 51: 'drizzle', 53: 'drizzle', 55: 'drizzle', 61: 'light rain', 63: 'rain', 65: 'heavy rain', 80: 'showers', 81: 'showers', 82: 'heavy showers', 95: 'thunderstorm', 96: 'thunderstorm', 99: 'thunderstorm' },
    };
    const climaTxt = (c) => (c ? `${Math.round(c.temp)} °C · ${WMO[lang][c.codigo] || '—'}` : '—');

    /* ----------------------------------------------------------- helpers */
    const svcEstado = (id) => (estado && estado.servicios ? estado.servicios.find((s) => s.id === id) : null);
    const barras = (ms) => (ms < 300 ? 4 : ms < 700 ? 3 : ms < 1500 ? 2 : 1);

    /* ------------------------------------------------------------ panel */
    function renderPanel() {
        const box = $('#estado-global');
        const txt = $('#estado-txt');
        const led = $('[data-led="global"]');
        let e = 'cargando';
        if (estadoError && !estado) { e = 'error'; txt.textContent = t('panel.sinDatos'); }
        else if (estado) {
            const malos = estado.servicios.filter((s) => !s.ok).length;
            e = malos === 0 ? 'ok' : malos === estado.servicios.length ? 'caido' : 'parcial';
            txt.textContent = malos === 0 ? t('panel.todos') : t('panel.parcial', { n: malos, t: estado.servicios.length });
        } else txt.textContent = t('panel.cargando');
        box.dataset.estado = e;
        led.className = 'led ' + (e === 'ok' ? 'ok' : e === 'parcial' ? 'warn' : e === 'cargando' ? '' : 'bad');

        // Cuadrícula: cada servicio en un cuadrito; si alguno falla, sube de primero, a lo ancho y con su error
        $('#estado-cuenta').textContent = e === 'ok' ? `${estado.servicios.length}/${estado.servicios.length}` : '';
        const filas = C.servicios.map((s) => ({ s, st: svcEstado(s.id) }));
        const mal = (x) => (x.st && !x.st.ok ? 0 : 1);
        $('#panel-lista').innerHTML = filas.sort((a, b) => mal(a) - mal(b)).map(({ s, st }) => {
            const cls = !st ? '' : st.ok ? 'ok' : 'bad';
            const dir = host(s.url);
            const detalle = !st ? '···' : st.ok ? `${st.ms} ms` : [st.codigo, st.error === 'timeout' && 'timeout', t('svc.caido')].filter(Boolean).join(' · ');
            const txtEstado = !st ? t('svc.revisando') : st.ok ? t('svc.operativo') : t('svc.caido');
            return `<li class="${cls}" title="${esc(`${dir} · ${txtEstado}${st && st.codigo ? ` · ${st.codigo}` : ''}`)}">
                <span class="host"><span class="led ${cls}" role="img" aria-label="${esc(txtEstado)}"></span><b>${esc(dir.replace(/\.selvinmejia\.com$/, ''))}</b></span>
                <span class="ms">${esc(detalle)}${st && st.ok ? `<span class="lat" data-n="${barras(st.ms)}" aria-hidden="true"><i></i><i></i><i></i><i></i></span>` : ''}${s.privado ? `<span class="candado" role="img" aria-label="${esc(t('app.privado'))}">🔒</span>` : ''}</span></li>`;
        }).join('');

        const c = estado && estado.clima;
        $('#clima').innerHTML = c ? `${Math.round(c.temp)} °C <small>${esc(WMO[lang][c.codigo] || '')}</small>` : '—';
        $('#clima').title = c && c.humedad != null ? t('panel.humedad', { n: c.humedad }) : '';
        tic();
    }

    // Bitácora: el nombre de cada app (no su id interno) y su color, el mismo de su tarjeta
    const COLOR_ORIGEN = { packetlens: 'packetlens', netkit: 'netkit', aves: 'aves', sonda: 'aves', gastos: 'gastos', redessociales: 'revelado', mired: 'mired', berfitness: 'berfitness', barrilete: 'barrilete', ofertas: 'ofertas', crash: 'crash' };
    function nombreOrigen(id) {
        if (id === 'selvinmejia' || id === 'selvinmejia.com') return 'selvinmejia.com';
        const s = C.servicios.find((x) => x.id === id);
        return s ? L(s.nombre) : id;
    }
    const colorOrigen = (id) => (COLOR_ORIGEN[id] ? ` style="color:var(--c-${COLOR_ORIGEN[id]})"` : '');

    /* ----------------------------------------------------------- tarjetas */
    const ICONO_SVC = {
        packetlens: '<svg viewBox="0 0 24 24"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5"/><path d="M6.5 10.5h1.6l1.2-2.6 2 5.2 1.2-2.6h1.5"/></svg>',
        netkit: '<svg viewBox="0 0 24 24"><rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8.5 7V5.5A1.5 1.5 0 0 1 10 4h4a1.5 1.5 0 0 1 1.5 1.5V7M3 12.5h18M10 12.5v2h4v-2"/></svg>',
        aves: '<svg viewBox="0 0 24 24"><path d="M16 7.5a3 3 0 0 0-5.8 1.1L4 13.5c2.5 3 7 3.6 10 1.3A6.5 6.5 0 0 0 16.6 9"/><path d="m16 7.5 3.5 1-3 .9"/><path d="m9 17-1 3.5M12 17.2l.5 3.3"/></svg>',
        mired: '<svg viewBox="0 0 24 24"><path d="M3.5 11 12 4l8.5 7"/><path d="M5.5 9.5V20h13V9.5"/><path d="M9 14.2a4.3 4.3 0 0 1 6 0M10.6 16.4a2 2 0 0 1 2.8 0"/></svg>',
        gastos: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="5.5"/><circle cx="11.6" cy="11.6" r="1.8"/><path d="m12.9 12.9 1.6 1.6"/><path d="M4.5 9a8 8 0 0 0 0 6M2 7.5a11 11 0 0 0 0 9M19.5 9a8 8 0 0 1 0 6M22 7.5a11 11 0 0 1 0 9"/></svg>',
        // la mancuerna en diagonal del ícono de la app, con dos discos por lado y su destello
        berfitness: '<svg viewBox="0 0 24 24"><g transform="rotate(-32 12 12)"><path d="M8.6 12h6.8"/><rect x="5.6" y="7.4" width="2.8" height="9.2" rx="1.2"/><rect x="15.6" y="7.4" width="2.8" height="9.2" rx="1.2"/><rect x="3.2" y="9.4" width="2.2" height="5.2" rx="1"/><rect x="18.6" y="9.4" width="2.2" height="5.2" rx="1"/></g><path d="M19 2.6v3M17.5 4.1h3"/></svg>',
        // el barrilete del ícono de la app, con sus varillas y su cola, en línea como los demás
        barrilete: '<svg viewBox="0 0 24 24"><path d="M12 2.5 19 9.6 12 17 5 9.6z"/><path d="M12 2.5V17M5 9.6h14"/><path d="M12 17c0 3.2-3.6 1.4-4.2 4.5"/></svg>',
        // las dos etiquetas del ícono de la app, con su porcentaje
        ofertas: '<svg viewBox="0 0 24 24"><path d="M4.2 8.3 8 3.5h5l3.8 4.8V20a1 1 0 0 1-1 1H5.2a1 1 0 0 1-1-1z"/><path d="M15.6 4.6 20 7.5v9.8"/><path d="M10.5 6.6h.01"/><path d="m13 11.3-5 6.2"/><circle cx="8.2" cy="12.2" r="1.1"/><circle cx="12.8" cy="16.6" r="1.1"/></svg>',
        // el casco de Crash: visor, audífono y antena
        crash: '<svg viewBox="0 0 24 24"><path d="M5 17.5V11a7.5 7.5 0 0 1 15 0v4a2.5 2.5 0 0 1-2.5 2.5z"/><path d="M11.5 8.5H20v6h-6.5a2 2 0 0 1-2-2z"/><circle cx="6.8" cy="12.5" r="2.2"/><path d="M6 6.5V2.5M7 20.5h11"/></svg>',
        redessociales: '<svg viewBox="0 0 24 24"><rect x="3" y="6.5" width="18" height="13.5" rx="2.5"/><path d="M8.5 6.5 10 4h4l1.5 2.5"/><circle cx="12" cy="13.2" r="3.6"/><path d="M17.5 9.5h.01"/></svg>',
    };
    const FLECHA = '<svg class="flecha" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17 17 7M9 7h8v8"/></svg>';

    // 7 min · 1 h 13 min · 2 d 3 h
    function lapso(m) {
        if (m < 60) return `${m} min`;
        if (m < 1440) return `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ''}`;
        return `${Math.floor(m / 1440)} d${Math.floor((m % 1440) / 60) ? ` ${Math.floor((m % 1440) / 60)} h` : ''}`;
    }
    const HERRAMIENTA_NK = {
        'mi-ip': { es: 'Mi IP', en: 'My IP' }, subredes: { es: 'Subredes IPv4', en: 'IPv4 subnets' }, ipv6: { es: 'IPv6', en: 'IPv6' },
        dns: { es: 'Consulta DNS', en: 'DNS lookup' }, correo: { es: 'SPF/DKIM/DMARC', en: 'SPF/DKIM/DMARC' }, mac: { es: 'Fabricante por MAC', en: 'MAC vendor' },
        whois: { es: 'Whois', en: 'Whois' }, http: { es: 'Cabeceras HTTP', en: 'HTTP headers' }, conversor: { es: 'Conversor de IP', en: 'IP converter' }, puertos: { es: 'Puertos', en: 'Ports' },
    };

    // La luz de la tarjeta ya dice que está operativa: aquí va un dato útil, o el aviso si se cayó
    const soloSiCae = (st, dato) => (st.ok ? ['', esc(dato), ''] : ['bad', `<b>${esc(t('svc.caido'))}</b>`, '']);

    /* Dato en vivo de cada app: [estado (ok|warn|bad|''), dato principal, detalle] */
    const VIVO = {
        packetlens() {
            const a = estado && estado.packetlens;
            return a ? ['', `<b>${num(a.analisis30)}</b> ${esc(t('app.capturas'))}`, t('app.visitas', { n: num(a.visitas30) })] : null;
        },
        netkit() {
            const n = estado && estado.netkit;
            if (!n) return null;
            const top = n.top ? L(HERRAMIENTA_NK[n.top] || { es: n.top, en: n.top }) : '';
            return ['', `<b>${num(n.usos30)}</b> ${esc(t('app.consultas'))}`, top ? t('app.top', { h: top }) : ''];
        },
        aves() {
            const s = estado && estado.sonda;
            if (!s) return null;
            const cls = s.estado === 'escuchando' ? 'ok' : s.estado === 'pausa' || s.estado === 'sin_audio' ? 'warn' : 'bad';
            const det = [];
            if (s.estado === 'sin_senal' || s.estado === 'sin_datos') { if (s.reporteMin != null) det.push(t('sonda.reporte', { m: lapso(s.reporteMin) })); }
            else {
                if (s.audioMin != null) det.push(s.audioMin < 1 ? t('app.audioYa') : t('app.audio', { m: lapso(s.audioMin) }));
                if (s.bateria != null) det.push(`${s.cargando ? '⚡' : '🔋'} ${s.bateria} %`);
            }
            return [cls, `${esc(t('sonda.titulo'))} <b>${esc(t('sonda.' + s.estado))}</b>`, det.join(' · ')];
        },
        mired() {
            const st = svcEstado('mired');
            if (!st) return null;
            return [st.ok ? 'ok' : 'bad', `${esc(t('mr.tunel'))} <b>${esc(st.ok ? t('mr.arriba') : t('mr.abajo'))}</b>`, t('app.privado')];
        },
        barrilete() {
            const st = svcEstado('barrilete');
            if (!st) return null;
            return soloSiCae(st, t('app.niveles'));
        },
        ofertas() {
            const st = svcEstado('ofertas');
            if (!st) return null;
            return soloSiCae(st, t('app.ofertas'));
        },
        crash() {
            const st = svcEstado('crash');
            if (!st) return null;
            return soloSiCae(st, t('app.crash'));
        },
        berfitness() {
            // Solo el estado de /health: nunca se muestran registros de nadie
            const st = svcEstado('berfitness');
            if (!st) return null;
            return soloSiCae(st, t('app.privado'));
        },
        gastos() {
            // Solo el estado de /health: nunca se muestran datos financieros
            const st = svcEstado('gastos');
            if (!st) return null;
            return soloSiCae(st, t('app.privado'));
        },
    };

    function actualizado(id) {
        const ts = estado && estado.actualizaciones && estado.actualizaciones.porProyecto && estado.actualizaciones.porProyecto[id];
        if (!ts) return '';
        const m = Math.max(1, Math.round((Date.now() - ts) / 60000));
        return t('app.actualizado', { t: lapso(m) });
    }
    function renderCards() {
        const cont = $('#cards');
        cont.classList.remove('par');
        cont.classList.add('lanzador');
        cont.innerHTML = C.servicios.map((s) => {
            const st = svcEstado(s.id);
            const e = !st ? 'cargando' : st.ok ? 'ok' : 'caido';
            const enlace = s.privado || s.soloEs ? s.url : `${s.url}${lang === 'en' ? (s.id === 'aves' ? '/en/' : '/?lang=en') : ''}`;
            const v = (VIVO[s.id] || (() => null))();
            const vivo = v
                ? `<span class="app-vivo ${v[0]}"><span class="v1">${v[1]}</span>${v[2] ? v[2].split(' · ').map((x) => `<span class="v2"> · ${esc(x)}</span>`).join('') : ''}</span>`
                : '<span class="app-vivo"><span class="skel" style="width:70%"></span></span>';
            const latencia = !st ? t('svc.revisando') : st.ok ? `${t('svc.operativo')} · ${st.ms} ms` : t('svc.caido');
            const pista = [latencia, v && v[2] !== t('app.privado') ? v[2] : '', s.privado ? t('app.privado') : '', actualizado(s.id)].filter(Boolean).join(' · ');
            return `<a class="svc app c-${esc(s.color || 'azul')}" href="${esc(enlace)}" rel="noopener" data-estado="${e}" data-id="${esc(s.id)}" title="${esc(pista)}">
                <span class="app-ico" aria-hidden="true">${ICONO_SVC[s.id] || ''}</span>
                <span class="app-txt">
                    <span class="app-nombre">${esc(L(s.nombre))}${s.beta ? '<span class="tag-beta">beta</span>' : ''}${s.privado ? '<span class="app-candado" aria-hidden="true">🔒</span>' : ''}</span>
                    <span class="app-lema">${esc(L(s.lema || s.tipo))}</span>
                    ${vivo}
                </span>
                <span class="app-led ${e === 'ok' ? 'ok' : e === 'caido' ? 'bad' : ''}" aria-hidden="true"></span>
            </a>`;
        }).join('');
    }

    /* ---------------------------------------------------------- bitácora */
    function eventosVivos() {
        if (!estado) return [];
        const ev = [];
        const hora = horaGT(new Date(estado.actualizado), false);
        for (const s of estado.servicios) {
            const nom = host(C.servicios.find((x) => x.id === s.id)?.url || `https://${s.id}`);
            if (!s.ok) ev.push({ t: hora, nivel: 'error', origen: s.id, texto: t('log.auto.caido', { s: nom, c: s.codigo || s.error || '—' }) });
            else if (s.ms > 2000) ev.push({ t: hora, nivel: 'aviso', origen: s.id, texto: t('log.auto.lento', { s: nom, ms: s.ms }) });
        }
        const a = estado.aves && (estado.aves[lang] || estado.aves.es || estado.aves.en);
        if (a && a.hallazgo) {
            ev.push({
                t: hora, nivel: 'info', origen: 'sonda',
                texto: t('log.auto.aves', { h: a.hallazgo, r: a.rareza ? ` (${a.rareza})` : '', e: a.especies, d: a.detecciones }),
            });
        }
        return ev;
    }
    function renderLog() {
        const vivos = eventosVivos().map((e) => ({ ...e, vivo: true }));
        const vistos = new Set();
        const auto = ((estado && estado.actualizaciones && estado.actualizaciones.ultimas) || [])
            .filter((u) => {
                if (u.m) return true;                       // con mensaje: siempre
                const k = `${u.p}|${fechaGT(new Date(u.ts))}`;  // sin mensaje: una por proyecto y día
                if (vistos.has(k)) return false;
                vistos.add(k);
                return true;
            })
            .map((u) => ({ t: fechaGT(new Date(u.ts)), ts: u.ts, nivel: 'deploy', origen: u.p, texto: u.m || t('log.nueva') }));
        // Varias novedades del mismo proyecto en un día van en una sola línea; al abrirla salen todas
        const grupos = new Map();
        for (const e of auto) {
            const k = `${e.origen}|${e.t}`;
            if (grupos.has(k)) grupos.get(k).textos.push(e.texto);
            else grupos.set(k, { ...e, textos: [e.texto] });
        }
        const fijos = [...grupos.values(), ...(C.bitacora || []).map((e) => ({ t: e.fecha, ts: Date.parse(`${e.fecha}T12:00:00-06:00`), nivel: e.nivel, origen: e.origen, texto: L(e.texto) }))]
            .sort((a, b) => b.ts - a.ts);
        const todos = [...vivos, ...fijos];
        // Una línea por novedad; al tocarla se abre completa (y sigue abierta cuando el estado se refresca)
        $('#log').innerHTML = todos.slice(0, logVisibles).map((e) => {
            const varias = e.textos && e.textos.length > 1;
            const k = varias ? `log|${e.origen}|${e.t}` : `log|${e.origen}|${e.texto}`;
            const texto = varias
                ? `<span class="cuantas">${esc(t('log.cambios', { n: e.textos.length }))}</span>${e.textos.map((x) => `<span class="uno">${esc(x)}</span>`).join(' ')}`
                : esc(e.texto);
            const alerta = e.nivel === 'error' || e.nivel === 'aviso' ? ` ${e.nivel}` : '';
            return `<li><button type="button" class="log-fila${e.vivo ? ' vivo' : ''}${alerta}" data-k="${esc(k)}" aria-expanded="${abiertos.has(k)}">
                <span class="t"${e.vivo ? '' : ` title="${esc(e.t)}"`}>${esc(e.vivo ? e.t : diaCorto(e.t))}</span>
                <i class="pt"${colorOrigen(e.origen)}></i>
                <span class="m"><span class="o"${colorOrigen(e.origen)}>${esc(nombreOrigen(e.origen))}</span> ${texto}</span></button></li>`;
        }).join('');
        const btn = $('#log-mas');
        const quedan = todos.length - logVisibles;
        btn.hidden = todos.length <= MAX_BITACORA;
        btn.textContent = quedan > 0 ? t('log.mas', { n: Math.min(MAX_BITACORA, quedan) }) : t('log.menos');
        btn.onclick = () => {
            logVisibles = quedan > 0 ? logVisibles + MAX_BITACORA : MAX_BITACORA;
            renderLog();
            if (quedan <= 0) $('#log').scrollIntoView({ block: 'nearest', behavior: 'smooth' });
        };
    }
    // hoy · ayer · 23 dic (con año si no es el actual)
    function diaCorto(f) {
        const hoy = fechaGT();
        if (f === hoy) return t('log.hoy');
        if (f === fechaGT(new Date(Date.now() - 864e5))) return t('log.ayer');
        return new Intl.DateTimeFormat(lang, { timeZone: TZ, day: 'numeric', month: 'short', ...(f.slice(0, 4) === hoy.slice(0, 4) ? {} : { year: '2-digit' }) }).format(new Date(`${f}T12:00:00-06:00`));
    }
    const abiertos = new Set(['tray|0']); // lo que está abierto en la bitácora, el banco y el perfil (de entrada, el puesto actual)
    const marcar = (k, si) => { if (si) abiertos.add(k); else abiertos.delete(k); };
    $('#log').addEventListener('click', (ev) => {
        const b = ev.target.closest('.log-fila');
        if (!b || String(getSelection()).length) return; // seleccionar texto no la cierra
        const si = b.getAttribute('aria-expanded') !== 'true';
        b.setAttribute('aria-expanded', si);
        marcar(b.dataset.k, si);
    });
    for (const id of ['#banco-lista', '#perfil-tray', '#perfil-dest']) $(id).addEventListener('toggle', (ev) => marcar(ev.target.dataset.k, ev.target.open), true);

    const MAX_BITACORA = 7;   // en honor a CR7 ⚽ · "Mostrar más" suma otros 7
    let logVisibles = MAX_BITACORA;

    /* -------------------------------------------------------------- banco */
    function renderBanco() {
        $('#banco-lista').innerHTML = (C.banco || []).map((b) => {
            const k = `banco|${b.nombre.es}`;
            const n = Number.isFinite(b.progreso) ? Math.max(0, Math.min(100, b.progreso)) : null;
            return `<li><details data-k="${esc(k)}"${abiertos.has(k) ? ' open' : ''}>
                <summary><h3>${esc(L(b.nombre))}</h3>${n == null ? '<span></span><span></span>' : `<span class="barra" role="progressbar" aria-valuenow="${n}" aria-valuemin="0" aria-valuemax="100" aria-label="${esc(L(b.nombre))}"><i style="width:${n}%"></i></span><span class="pct mono" aria-hidden="true">${n} %</span>`}</summary>
                <p><span class="est ${esc(b.estado)}">${esc(t('banco.' + b.estado))}</span> ${esc(L(b.desc))}</p></details></li>`;
        }).join('');
        const ideas = C.pizarra || [];
        $('#pizarra').hidden = !ideas.length;
        $('#pizarra-lista').innerHTML = ideas.map((x) => `<li>${esc(L(x))}</li>`).join('');
    }

    /* ------------------------------------------------------------- perfil */
    function renderPerfil() {
        const pf = C.perfil;
        if (!pf) { $('#perfil').hidden = true; return; }
        // Aquí solo lo que no se repite en la página; el comando whoami de la terminal la muestra completa
        const ficha = L(pf.ficha).filter((_, i) => !pf.enTarjeta || pf.enTarjeta.includes(i));
        const ancho = Math.max(...ficha.map(([k]) => k.length)) + 2;
        $('#perfil-txt').innerHTML =
            `<p class="out"><span class="p">$</span> cat ${ES() ? 'perfil' : 'profile'}.txt</p>` +
            ficha.map(([k, v]) => `<p class="kv"><span class="kk">${esc(k.padEnd(ancho))}</span><span>${esc(v)}</span></p>`).join('') +
            `<p><span class="p">$</span> <span class="cursor"></span></p>`;
        const pliegue = (k) => `data-k="${esc(k)}"${abiertos.has(k) ? ' open' : ''}`;
        $('#perfil-tray').innerHTML = pf.trayectoria.map((x, i) => `<li class="${i === 0 ? 'hoy' : ''}"><details ${pliegue(`tray|${i}`)}>
            <summary><span class="anios mono">${esc(L(x.anios).replace(' — ', '–'))}</span><h3>${esc(L(x.rol))}</h3></summary><p>${esc(L(x.desc))}</p></details></li>`).join('');
        $('#perfil-dest').innerHTML = (pf.destacados || []).map((d) => `<details class="dest" ${pliegue(`dest|${d.id}`)}>
            <summary><span class="dest-ico" aria-hidden="true">${ICONOS_DEST[d.id] || ''}</span><h3>${esc(L(d.titulo))}</h3></summary><p>${esc(L(d.desc))}</p></details>`).join('');
        $('#perfil-stack').innerHTML = pf.stack.map((g) => `<div class="grupo g-${esc(g.id)}">
            <h3>${ICONOS[g.id] || ''}${esc(L(g.titulo))}</h3>
            <ul>${g.items.map((x) => `<li${x && x.curso ? ' class="curso"' : ''}>${esc(L(x))}</li>`).join('')}</ul></div>`).join('');
    }
    const ICONOS_DEST = {
        segmentacion: '<svg viewBox="0 0 24 24"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>',
        firewall: '<svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18M3 14.5h18M9 4v5M15 9v5.5M9 14.5V20"/></svg>',
        rural: '<svg viewBox="0 0 24 24"><path d="M12 21V11"/><path d="M8.5 7.5a5 5 0 0 1 7 0M6 5a8.5 8.5 0 0 1 12 0"/><circle cx="12" cy="10" r="1.4"/><path d="M8 21h8"/></svg>',
        capacidad: '<svg viewBox="0 0 24 24"><path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/></svg>',
        auditoria: '<svg viewBox="0 0 24 24"><path d="M9 4h6l1 2h3v14H5V6h3Z"/><path d="m9 13 2 2 4-4"/></svg>',
        datacenter: '<svg viewBox="0 0 24 24"><rect x="4" y="3" width="16" height="6" rx="1.5"/><rect x="4" y="11" width="16" height="6" rx="1.5"/><path d="M8 6h.01M8 14h.01M4 21h16"/></svg>',
    };
    const ICONOS = {
        seguridad: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3 5 6v5c0 4.5 3 8.3 7 10 4-1.7 7-5.5 7-10V6Z"/><path d="m9 12 2 2 4-4"/></svg>',
        redes: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="5" rx="1"/><rect x="3" y="16" width="6" height="5" rx="1"/><rect x="15" y="16" width="6" height="5" rx="1"/><path d="M12 8v4M6 16v-2h12v2"/></svg>',
        monitoreo: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12h4l2-5 4 10 2-5h6"/></svg>',
        infra: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="3" width="16" height="7" rx="1.5"/><rect x="4" y="14" width="16" height="7" rx="1.5"/><path d="M8 6.5h.01M8 17.5h.01"/></svg>',
        certs: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="9" r="5"/><path d="m9 13.5-1.5 7.5 4.5-2.5 4.5 2.5-1.5-7.5"/></svg>',
    };

    function renderTodo() {
        renderPerfil();
        renderPanel();
        renderCards();
        renderLog();
        renderBanco();
    }

    /* ------------------------------------------------------ /api/estado */
    async function cargarEstado() {
        try {
            // cache: 'no-store': Cloudflare sube la caché del navegador a 4 h (Browser Cache TTL de la zona);
            // sin esto, la bitácora y el estado se quedaban viejos aunque el Worker ya tuviera lo nuevo.
            const r = await fetch('/api/estado', { cache: 'no-store', headers: { Accept: 'application/json' } });
            if (!r.ok) throw new Error(r.status);
            const j = await r.json();
            if (!j.servicios) throw new Error('formato');
            estado = j;
            estadoError = false;
        } catch (e) {
            estadoError = true;
        }
        renderTodo();
        return estado;
    }

    /* ============================================================ APOYO */
    const apoyo = $('#apoyo');
    let focoApoyo = null;
    $$('.monto', apoyo).forEach((a) => {
        const m = a.dataset.monto;
        a.href = m === 'otro' ? C.apoyar : `${C.apoyar}/${m}USD`;
        a.addEventListener('click', () => { $('#apoyo-gracias').hidden = false; evento('donar_clic', m); });
    });
    function abrirApoyo(desde) {
        evento('donar_ver', typeof desde === 'string' ? desde : 'pie');
        focoApoyo = document.activeElement;
        $('#apoyo-gracias').hidden = true;
        apoyo.hidden = false;
        setTimeout(() => $('.monto', apoyo).focus(), 20);
    }
    function cerrarApoyo() {
        apoyo.hidden = true;
        if (!term.hidden) input.focus();
        else if (focoApoyo && focoApoyo.focus) focoApoyo.focus();
    }
    $$('[data-apoyo]').forEach((b) => b.addEventListener('click', () => abrirApoyo(b.dataset.apoyo || 'pie')));
    $('[data-cerrar]', apoyo).addEventListener('click', cerrarApoyo);
    apoyo.addEventListener('click', (e) => { if (e.target === apoyo) cerrarApoyo(); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !apoyo.hidden) { e.stopImmediatePropagation(); cerrarApoyo(); } }, true);

    /* ===================== ANIMACIONES: solo corren mientras se ven en pantalla */
    if ('IntersectionObserver' in window) {
        const io = new IntersectionObserver((es) => es.forEach((e) => e.target.classList.toggle('fuera-de-vista', !e.isIntersecting)), { rootMargin: '100px 0px' });
        document.querySelectorAll('main > section, .pie, footer').forEach((el) => io.observe(el));
    }

    /* ======================================== NAVEGACIÓN (sección actual) */
    (function seccionActual() {
        const enlaces = [...document.querySelectorAll('.nav a[data-sec]')];
        const secciones = enlaces.map((a) => document.getElementById(a.dataset.sec)).filter(Boolean);
        if (!secciones.length || !('IntersectionObserver' in window)) return;
        const visibles = new Map();
        // Solo toca el DOM cuando cambia la sección, y nunca mueve la página: si el menú no cabe
        // (teléfono), desliza solo el menú, así no le corta la inercia al scroll.
        let actual;
        const marcar = () => {
            let mejor = null;
            // la que más se ve; si dos se ven casi igual (Bitácora y Banco van lado a lado), gana la primera
            for (const s of secciones) if ((visibles.get(s.id) || 0) > 0 && (!mejor || visibles.get(s.id) > visibles.get(mejor) + 0.15)) mejor = s.id;
            if (mejor === actual) return;
            actual = mejor;
            enlaces.forEach((a) => {
                const on = a.dataset.sec === mejor;
                a.classList.toggle('activo', on);
                if (on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
                const nav = a.parentElement;
                if (on && nav.scrollWidth > nav.clientWidth) nav.scrollTo({ left: a.offsetLeft - (nav.clientWidth - a.offsetWidth) / 2, behavior: 'smooth' });
            });
        };
        const io = new IntersectionObserver((entradas) => {
            for (const e of entradas) visibles.set(e.target.id, e.isIntersecting ? e.intersectionRatio * Math.min(1, innerHeight / Math.max(1, e.boundingClientRect.height)) : 0);
            marcar();
        }, { threshold: [0, 0.25, 0.5, 0.75, 1], rootMargin: '-70px 0px -35% 0px' });
        secciones.forEach((s) => io.observe(s));
    })();

    /* ================================================ HUEVOS DE PASCUA */
    const ALIAS_EXTRA = {};
    const HUEVOS = {
        matrix: { nombre: 'The Matrix', pista: { es: 'Hay que elegir una pastilla…', en: 'You have to pick a pill…' } },
        bttf: { nombre: 'Volver al futuro', pista: { es: 'A 88 millas por hora verás algo serio.', en: 'At 88 miles per hour you will see some serious stuff.' } },
        rpo: { nombre: 'Ready Player One', pista: { es: 'Un código clásico de consola, en la página.', en: 'A classic console code, on the page.' } },
        spiderman: { nombre: 'Spider-Man', pista: { es: 'Pide poderes de administrador.', en: 'Ask for admin powers.' } },
        ironman: { nombre: 'Iron Man', pista: { es: 'Llama al asistente de Tony.', en: "Call Tony's assistant." } },
        rapido: { nombre: 'Rápido y furioso', pista: { es: 'Un botón de óxido nitroso.', en: 'A nitrous oxide button.' } },
        tortugas: { nombre: 'Tortugas Ninja', pista: { es: 'Una palabra de surfistas y pizza.', en: 'A surfer word and pizza.' } },
        gadget: { nombre: 'Inspector Gadget', pista: { es: 'Go-go… ¿qué?', en: 'Go-go… what?' } },
        pokemon: { nombre: 'Pokémon', pista: { es: 'Consulta la enciclopedia de bolsillo.', en: 'Check the pocket encyclopedia.' } },
        gta: { nombre: 'GTA San Andreas', pista: { es: 'Un truco de San Andreas (salud, chaleco y dinero), tecleado en la página.', en: 'A San Andreas cheat (health, armor and money), typed on the page.' } },
        cisco: { nombre: 'Cisco IOS', pista: { es: 'Entra a modo privilegiado, como en cualquier router.', en: 'Enter privileged mode, like on any router.' } },
    };
    const encontrados = new Set();
    try { JSON.parse(localStorage.getItem('sm.huevos') || '[]').forEach((x) => HUEVOS[x] && encontrados.add(x)); } catch (e) {}
    let toastT = null;
    function huevo(id) {
        if (EFECTOS[id] && !matchMedia('(prefers-reduced-motion: reduce)').matches) EFECTOS[id]();
        if (!HUEVOS[id] || encontrados.has(id)) return;
        encontrados.add(id);
        evento('huevo', id);
        try { localStorage.setItem('sm.huevos', JSON.stringify([...encontrados])); } catch (e) {}
        let el = $('#toast');
        if (!el) { el = document.createElement('div'); el.id = 'toast'; el.setAttribute('role', 'status'); document.body.appendChild(el); }
        el.innerHTML = `<span>🥚</span><div><b>${esc(ES() ? 'Huevo encontrado' : 'Egg found')}: ${esc(HUEVOS[id].nombre)}</b><small>${encontrados.size} / ${Object.keys(HUEVOS).length}</small></div>`;
        el.className = 'ver';
        clearTimeout(toastT);
        toastT = setTimeout(() => { el.className = ''; }, 3800);
        contarHuevos();
    }
    function contarHuevos() {
        const c = $('#huevo-cuenta');
        if (c) c.textContent = `${encontrados.size} / ${Object.keys(HUEVOS).length}`;
        const b = $('#huevo-pie');
        if (b) b.classList.toggle('alguno', encontrados.size > 0);
    }

    /* ---------- efectos visuales de cada huevo */
    const capa = (clase, html = '', ms = 3000) => {
        const el = document.createElement('div');
        el.className = 'fx ' + clase;
        el.setAttribute('aria-hidden', 'true');
        el.innerHTML = html;
        document.documentElement.appendChild(el);   // fuera de <body>: el destello del 88 usa filter en body
        setTimeout(() => el.remove(), ms);
        return el;
    };
    function lluviaEmoji(emojis, n = 26) {
        const html = Array.from({ length: n }, () => {
            const e = emojis[Math.floor(Math.random() * emojis.length)];
            return `<i style="left:${Math.random() * 100}%;animation-delay:${(Math.random() * 1.2).toFixed(2)}s;animation-duration:${(1.8 + Math.random() * 1.6).toFixed(2)}s;font-size:${20 + Math.random() * 22}px">${e}</i>`;
        }).join('');
        capa('fx-lluvia', html, 4200);
    }
    const cruzar = (emoji, clase = '') => capa('fx-cruza ' + clase, `<i>${emoji}</i>`, 2600);
    function bocadilloPollito(texto) {
        const caja = $('.avatar-box');
        if (!caja) return;
        const b = document.createElement('span');
        b.className = 'pio';
        b.textContent = texto;
        caja.appendChild(b);
        setTimeout(() => b.remove(), 2200);
    }
    const EFECTOS = {
        bttf: () => { capa('fx-estela', '<i></i><i></i>', 1800); capa('fx-88 mono', '88 MPH', 1800); },
        rpo: () => lluviaEmoji(['🥚', '🥚', '🗝️', '🏆']),
        spiderman: () => capa('fx-telarana', '<svg viewBox="0 0 200 200"><g fill="none" stroke="currentColor" stroke-width="1.4"><path d="M200 0 0 200M200 0 60 200M200 0 130 200M200 0 0 130M200 0 0 60M200 0 0 0"/><path d="M170 0q-4 26 30 30M130 0q-8 62 70 70M88 0q-12 100 112 112M45 0q-14 140 155 155"/></g></svg>', 4200),
        ironman: () => capa('fx-hud', '<i></i><i></i><i></i><b class="mono">J.A.R.V.I.S. · ONLINE</b>', 3200),
        rapido: () => cruzar('🏎️', 'rapido'),
        tortugas: () => lluviaEmoji(['🍕', '🍕', '🐢']),
        gadget: () => cruzar('🚁', 'gadget'),
        pokemon: () => bocadilloPollito(ES() ? '¡Pío! ⚡' : 'Peep! ⚡'),
        gta: () => capa('fx-gta', `<b>${ES() ? 'TRUCO ACTIVADO' : 'CHEAT ACTIVATED'}</b><i>+$250,000</i><span>★★★★★★</span>`, 3200),
        cisco: () => capa('fx-cisco mono', [
            '%LINK-3-UPDOWN: Interface Selvin0/0, changed state to up',
            '%LINEPROTO-5-UPDOWN: Line protocol on Interface Cafe0/1, changed state to up',
            '%OSPF-5-ADJCHG: Process 1, Nbr 10.88.0.2 on Gi0/0 from LOADING to FULL',
            '%SYS-5-CONFIG_I: Configured from console by selvin on vty0',
        ].map((x, i) => `<p style="animation-delay:${i * 0.35}s">${x}</p>`).join(''), 4600),
    };

    // Lluvia de Matrix en toda la página (unos segundos)
    function lluviaMatrix(ms = 6000) {
        if (matchMedia('(prefers-reduced-motion: reduce)').matches || $('#lluvia')) return;
        const cv = document.createElement('canvas');
        cv.id = 'lluvia';
        document.body.appendChild(cv);
        const cx = cv.getContext('2d');
        const W = (cv.width = innerWidth), H = (cv.height = innerHeight);
        const f = 16, cols = Math.ceil(W / f), y = Array.from({ length: cols }, () => Math.random() * -50);
        const ch = 'ｱｲｳｴｵｶｷｸｹｺｻｼｽｾｿﾀﾁﾂﾃﾄﾅﾆﾇﾈﾉﾊﾋﾌﾍﾎﾏﾐﾑﾒﾓﾔﾕﾖﾗﾘﾙﾚﾛﾜﾝ0123456789';
        const fin = performance.now() + ms;
        (function cuadro(ahora) {
            cx.fillStyle = 'rgba(0, 8, 3, 0.12)';
            cx.fillRect(0, 0, W, H);
            cx.font = `${f}px ui-monospace, Menlo, monospace`;
            for (let i = 0; i < cols; i++) {
                cx.fillStyle = Math.random() > 0.96 ? '#d9ffe4' : '#22c55e';
                cx.fillText(ch[Math.floor(Math.random() * ch.length)], i * f, y[i] * f);
                if (y[i] * f > H && Math.random() > 0.975) y[i] = 0;
                y[i]++;
            }
            if (ahora < fin) requestAnimationFrame(cuadro);
            else { cv.classList.add('fuera'); setTimeout(() => cv.remove(), 800); }
        })(performance.now());
    }

    // Ready Player One: código Konami en la página
    const KONAMI = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];
    let kIdx = 0;
    document.addEventListener('keydown', (e) => {
        const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
        kIdx = k === KONAMI[kIdx] ? kIdx + 1 : k === KONAMI[0] ? 1 : 0;
        if (kIdx === KONAMI.length) {
            kIdx = 0;
            huevo('rpo');
        }
    });

    // Pokémon: clic al pollito
    const pollito = $('.avatar .av-ave');
    if (pollito) {
        pollito.style.cursor = 'pointer';
        pollito.addEventListener('click', (e) => { e.stopPropagation(); huevo('pokemon'); if (encontrados.has('pokemon')) bocadilloPollito(ES() ? '¡Pío!' : 'Peep!'); });
    }

    // Códigos escritos en cualquier parte de la página (sin abrir la terminal)
    const CODIGOS = { matrix: 'matrix', delorean: 'bttf', cowabunga: 'tortugas', jarvis: 'ironman', pikachu: 'pokemon', gadget: 'gadget', spidey: 'spiderman', toretto: 'rapido', hesoyam: 'gta' };
    let tecleo = '';
    document.addEventListener('keydown', (e) => {
        if (/^(INPUT|TEXTAREA)$/.test(document.activeElement?.tagName || '') || e.metaKey || e.ctrlKey || e.key.length !== 1) return;
        tecleo = (tecleo + e.key.toLowerCase()).slice(-12);
        for (const [palabra, id] of Object.entries(CODIGOS)) {
            if (tecleo.endsWith(palabra)) {
                tecleo = '';
                if (id === 'matrix') lluviaMatrix();
                if (id === 'bttf') { document.body.classList.add('flash'); setTimeout(() => document.body.classList.remove('flash'), 700); }
                huevo(id);
            }
        }
    });

    // Pistas discretas
    const reloj = $('#reloj');
    if (reloj) reloj.title = '88 mph → delorean';
    const av = $('.avatar');
    if (av) av.addEventListener('mouseenter', () => { av.querySelector('title').textContent = ES() ? 'Sigue al pollito blanco… (5 clics)' : 'Follow the white chick… (5 clicks)'; }, { once: true });
    try {
        console.log(`%c🥚 ¿Curioseando el código? Hay ${Object.keys(HUEVOS).length} huevos de pascua escondidos.\n%cAbre la terminal con \` y escribe: huevos\n…o prueba el código Konami. ↑↑↓↓←→←→BA`,
            'font: 600 14px system-ui; color: #fbbf24', 'font: 13px ui-monospace, monospace; color: #22d3ee');
    } catch (e) {}

    // Matrix: cinco clics al avatar
    let clicsAvatar = 0, clicsT = null;
    $('.avatar') && $('.avatar').addEventListener('click', () => {
        clicsAvatar++;
        clearTimeout(clicsT);
        clicsT = setTimeout(() => { clicsAvatar = 0; }, 1500);
        if (clicsAvatar >= 5) { clicsAvatar = 0; lluviaMatrix(); huevo('matrix'); }
    });

    /* ============================================ AVATAR POR TEMPORADA */
    // Los dibujos y las fechas están en temporadas.js. ?avatar=<tema> muestra uno sin esperar su fecha; /avatares, todos.
    (function temporada() {
        const T = window.TEMPORADAS;
        const svg = $('.avatar');
        if (!T || !svg) return;
        const pedido = new URLSearchParams(location.search).get('avatar');
        if (pedido === 'normal') return; // ?avatar=normal: el de todo el año
        const id = pedido && T.temas[pedido] ? pedido : T.elegir();
        const t = id && T.temas[id];
        if (!t) return;
        T.aplicar(svg, id);
        if (!t.cumple) return;
        // 24 de noviembre: confeti al abrir y, con un clic al avatar, se apagan (o se vuelven a encender) las velas
        const tranquilo = matchMedia('(prefers-reduced-motion: reduce)').matches;
        const velas = !!svg.querySelector('.llama'); // la versión fiesta trae pastel; la corona, no
        setTimeout(() => {
            if (!tranquilo) lluviaEmoji(['🎉', '🎂', '🎈', '🥳', '🎊'], 34);
            let el = $('#toast');
            if (!el) { el = document.createElement('div'); el.id = 'toast'; el.setAttribute('role', 'status'); document.body.appendChild(el); }
            el.innerHTML = `<span>🎂</span><div><b>${esc(ES() ? '¡Hoy cumple Selvin!' : "It's Selvin's birthday!")}</b><small>${esc(velas ? (ES() ? 'Haz clic en el avatar para apagar las velas' : 'Click the avatar to blow out the candles') : (ES() ? 'Gracias por pasar a saludar' : 'Thanks for stopping by'))}</small></div>`;
            el.className = 'ver';
            clearTimeout(toastT);
            toastT = setTimeout(() => { el.className = ''; }, 5200);
        }, 900);
        if (velas) svg.addEventListener('click', () => {
            const apagar = !svg.classList.contains('apagado');
            svg.classList.toggle('apagado', apagar);
            if (apagar && !tranquilo) lluviaEmoji(['🎉', '🎊', '✨'], 18);
        });
    })();

    /* =========================================================== TERMINAL */
    const term = $('#term');
    const out = $('#term-out');
    const input = $('#term-input');
    const historial = [];
    let hIdx = 0;
    let focoPrevio = null;

    const linea = (html, cls = '') => {
        const d = document.createElement('div');
        if (cls) d.className = cls;
        d.innerHTML = html;
        out.appendChild(d);
        out.scrollTop = out.scrollHeight;
    };
    const espera = (ms) => new Promise((r) => setTimeout(r, ms));
    const svcPorNombre = (n) => C.servicios.find((s) => s.id === n || host(s.url) === n || host(s.url).split('.')[0] === n);

    function abrirTerm(como) {
        if (!term.hidden) return;
        evento('terminal', como === 'tecla' ? 'tecla' : 'boton');
        focoPrevio = document.activeElement;
        term.hidden = false;
        document.body.style.overflow = 'hidden';
        if (!out.childElementCount) {
            linea(`<span class="c">selvinmejia.com</span> <span class="d">— NOC v1 · ${esc(fechaGT())} ${esc(horaGT())} GT</span>`);
            linea(t('term.bienvenida'));
            linea('');
        }
        setTimeout(() => input.focus(), 20);
    }
    function cerrarTerm() {
        if (ciscoEnable) { ciscoEnable = false; $('.prompt').textContent = 'selvin@noc:~$'; } // sale de modo privilegiado (huevo de Cisco)
        term.hidden = true;
        document.body.style.overflow = '';
        if (focoPrevio && focoPrevio.focus) focoPrevio.focus();
    }
    $$('[data-term-open]').forEach((b) => b.addEventListener('click', () => abrirTerm('boton')));
    $('#term-x').addEventListener('click', cerrarTerm);
    term.addEventListener('click', (e) => { if (e.target === term) cerrarTerm(); });
    document.addEventListener('keydown', (e) => {
        const enCampo = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName || '') && document.activeElement !== input;
        if ((e.key === '`' || e.key === '~') && term.hidden && !enCampo) { e.preventDefault(); abrirTerm('tecla'); }
        else if (e.key === 'Escape' && !term.hidden) cerrarTerm();
    });

    const ES = () => lang === 'es';
    const COMANDOS = {
        help() {
            const filas = ES() ? [
                ['whoami', 'quién soy'], ['ls', 'lista los servicios'], ['status', 'estado en vivo de todo'],
                ['ping <servicio>', 'ping a ' + C.servicios.map((x) => x.id).join(', ')], ['traceroute selvin', 'la ruta hasta mí'],
                ['open <servicio>', 'abre un proyecto'], ['aves', 'el hallazgo del día'], ['clima', 'el clima en Ciudad de Guatemala'],
                ['date', 'fecha y hora en Guatemala'], ['uptime', 'cuánto llevamos en línea'], ['lang es|en', 'cambia el idioma'],
                ['theme dark|light', 'cambia el tema'], ['apoyar', 'invítame un café'], ['contacto', 'mi correo'], ['history', 'comandos que escribiste'], ['clear', 'limpia la pantalla'], ['exit', 'cierra la terminal'],
            ] : [
                ['whoami', 'who I am'], ['ls', 'list services'], ['status', 'live status of everything'],
                ['ping <service>', 'ping ' + C.servicios.map((x) => x.id).join(', ')], ['traceroute selvin', 'the route to me'],
                ['open <service>', 'open a project'], ['birds', 'find of the day'], ['weather', 'weather in Guatemala City'],
                ['date', 'date and time in Guatemala'], ['uptime', 'how long the site has been up'], ['lang es|en', 'switch language'],
                ['theme dark|light', 'switch theme'], ['support', 'buy me a coffee'], ['contact', 'my email'], ['history', 'commands you typed'], ['clear', 'clear the screen'], ['exit', 'close the terminal'],
            ];
            linea(filas.map(([c, d]) => `  <span class="c">${esc(c.padEnd(20))}</span><span class="d">${esc(d)}</span>`).join('\n'));
            linea(`\n<span class="w">🥚 ${ES() ? 'Hay huevos de pascua escondidos en este sitio. Escribe' : 'There are easter eggs hidden on this site. Type'}</span> <span class="c">${ES() ? 'huevos' : 'eggs'}</span>`);
        },
        whoami() {
            const pf = C.perfil;
            if (pf) {
                const ficha = L(pf.ficha);
                const ancho = Math.max(...ficha.map(([k]) => k.length)) + 2;
                linea(`<b>selvin.mejia</b>\n` + ficha.map(([k, v]) => `<span class="d">${esc(k.padEnd(ancho))}</span>${esc(v)}`).join('\n') +
                    `\n<span class="d">${ES() ? 'Prefiero que hablen los proyectos: escribe ' : 'I let the projects speak: type '}</span><span class="c">ls</span>`);
                return;
            }
            linea(ES()
                ? '<b>Selvin Mejía</b> — ingeniero de redes en Guatemala.\nConstruyo herramientas pequeñas, útiles y gratuitas.\nCuando no estoy viendo paquetes en Wireshark, estoy escuchando aves.\n<span class="d">Prefiero que hablen los proyectos: escribe </span><span class="c">ls</span>'
                : '<b>Selvin Mejía</b> — network engineer in Guatemala.\nI build small, useful, free tools.\nWhen I am not reading packets in Wireshark, I am listening to birds.\n<span class="d">I let the projects speak: type </span><span class="c">ls</span>');
        },
        ls() {
            linea(C.servicios.map((s) => {
                const st = svcEstado(s.id);
                const e = !st ? '<span class="d">?</span>' : st.ok ? '<span class="ok">●</span>' : '<span class="e">●</span>';
                return `${e} <span class="c">${esc(s.id.padEnd(12))}</span>${s.privado ? '🔒' : '  '}<a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(host(s.url))}</a>  <span class="d">${esc(L(s.tipo))}</span>`;
            }).join('\n'));
        },
        async status() {
            linea(`<span class="d">${ES() ? 'consultando…' : 'querying…'}</span>`);
            await cargarEstado();
            if (!estado) return linea(`<span class="e">${esc(t('panel.sinDatos'))}</span>`);
            const malos = estado.servicios.filter((s) => !s.ok).length;
            linea(estado.servicios.map((s) => `${s.ok ? '<span class="ok">UP  </span>' : '<span class="e">DOWN</span>'}  ${esc(s.id.padEnd(12))} ${esc(String(s.codigo || '---'))}  ${esc(String(s.ms).padStart(5))} ms`).join('\n'));
            linea(malos === 0 ? `<span class="ok">${esc(t('panel.todos'))}</span>` : `<span class="w">${esc(t('panel.parcial', { n: malos, t: estado.servicios.length }))}</span>`);
        },
        async ping(args) {
            const s = svcPorNombre(args[0]);
            if (!s) return linea(`<span class="e">ping: ${esc(args[0] || '')}: ${ES() ? 'servicio desconocido. Prueba: ' : 'unknown service. Try: '}${C.servicios.map((x) => x.id).join(', ')}</span>`);
            const h = host(s.url);
            linea(`PING ${esc(h)}: ${ES() ? 'midiendo desde tu navegador' : 'measuring from your browser'}`);
            const tiempos = [];
            for (let i = 0; i < 4; i++) {
                const t0 = performance.now();
                try {
                    await fetch(`${s.url}/favicon.ico?p=${Date.now()}`, { mode: 'no-cors', cache: 'no-store' });
                    const ms = performance.now() - t0;
                    tiempos.push(ms);
                    linea(`${ES() ? 'respuesta de' : 'reply from'} ${esc(h)}: seq=${i} ${ES() ? 'tiempo' : 'time'}=${ms.toFixed(1)} ms`);
                } catch (e) {
                    linea(`<span class="e">${ES() ? 'tiempo agotado' : 'request timeout'} seq=${i}</span>`);
                }
                await espera(250);
            }
            const ok = tiempos.length;
            const prom = ok ? tiempos.reduce((a, b) => a + b, 0) / ok : 0;
            linea(`<span class="d">--- ${esc(h)} ping ---\n4 ${ES() ? 'enviados' : 'transmitted'}, ${ok} ${ES() ? 'recibidos' : 'received'}, ${Math.round((1 - ok / 4) * 100)}% ${ES() ? 'pérdida' : 'loss'}${ok ? `, ${ES() ? 'promedio' : 'avg'} ${prom.toFixed(1)} ms` : ''}</span>`);
        },
        async traceroute(args) {
            const dest = (args[0] || 'selvin').toLowerCase();
            const saltos = ES() ? [
                ['tu-navegador.local', 'el punto de partida'], ['cloudflare-edge', 'el borde más cercano a ti'],
                ['guatemala.gt', 'tierra de volcanes y quetzales'], ['cafe.dispensador', 'parada técnica obligatoria'],
                ['wireshark.pcapng', 'revisando que no haya retransmisiones'], ['patio.sonda', 'un clarinero responde primero'],
                ['selvin.mejia', 'llegaste. ¡Bienvenido!'],
            ] : [
                ['your-browser.local', 'the starting point'], ['cloudflare-edge', 'the edge closest to you'],
                ['guatemala.gt', 'land of volcanoes and quetzals'], ['coffee.dispenser', 'mandatory technical stop'],
                ['wireshark.pcapng', 'checking for retransmissions'], ['backyard.probe', 'a grackle answers first'],
                ['selvin.mejia', 'you made it. Welcome!'],
            ];
            if (dest !== 'selvin' && dest !== 'selvinmejia.com') return linea(`<span class="w">traceroute: ${ES() ? 'solo conozco la ruta hasta' : 'I only know the route to'} selvin</span>`);
            linea(`traceroute ${ES() ? 'a' : 'to'} selvin.mejia, 30 hops max`);
            for (let i = 0; i < saltos.length; i++) {
                await espera(280);
                const ms = (3 + i * 4 + Math.random() * 3).toFixed(1);
                linea(` ${String(i + 1).padStart(2)}  <span class="c">${esc(saltos[i][0].padEnd(20))}</span>${ms} ms  <span class="d">${esc(saltos[i][1])}</span>`);
            }
        },
        open(args) {
            const s = svcPorNombre(args[0]);
            if (!s) return linea(`<span class="e">open: ${ES() ? 'servicio desconocido' : 'unknown service'}</span>`);
            linea(`<span class="ok">→</span> ${ES() ? 'abriendo' : 'opening'} ${esc(host(s.url))}…${s.privado ? ` <span class="w">(${esc(t('mr.login'))})</span>` : ''}`);
            window.open(s.url, '_blank', 'noopener');
        },
        async aves() {
            if (!estado) await cargarEstado();
            const a = estado && estado.aves && (estado.aves[lang] || estado.aves.es || estado.aves.en);
            if (!a) return linea(`<span class="w">${esc(t('aves.sinDatos'))}</span>`);
            if (!a.hallazgo) return linea(esc(a.texto));
            linea(`<span class="v">🐦 ${esc(a.hallazgo)}</span>${a.rareza ? ` <span class="w">[${esc(a.rareza)}]</span>` : ''}\n${num(a.especies)} ${esc(t('aves.especies'))} · ${num(a.detecciones)} ${esc(t('aves.detecciones'))}\n<a href="https://aves.selvinmejia.com${ES() ? '/' : '/en/'}" target="_blank" rel="noopener">aves.selvinmejia.com</a>`);
        },
        async clima() {
            if (!estado) await cargarEstado();
            const c = estado && estado.clima;
            if (!c) return linea(`<span class="w">${ES() ? 'Sin datos del clima ahora mismo.' : 'No weather data right now.'}</span>`);
            linea(`${esc(t('panel.clima'))}: <b>${esc(climaTxt(c))}</b>${c.humedad != null ? ` · ${esc(t('panel.humedad', { n: c.humedad }))}` : ''}  <span class="d">(Open-Meteo)</span>`);
        },
        date() {
            const f = new Intl.DateTimeFormat(lang === 'en' ? 'en-US' : 'es-GT', { timeZone: TZ, dateStyle: 'full', timeStyle: 'medium' }).format(new Date());
            linea(`${esc(f)} <span class="d">(America/Guatemala, UTC−6)</span>`);
        },
        uptime() {
            const anios = new Date().getFullYear() - 2011;
            linea(`<span class="d">${ES() ? `ingeniero: up ${anios} años (desde 2011), 0 caídas graves reportadas` : `engineer: up ${anios} years (since 2011), 0 major outages reported`}</span>`);
            const d = Math.max(0, Math.floor((Date.now() - Date.parse(C.lanzamiento + 'T00:00:00-06:00')) / 86400e3));
            linea(ES() ? `${horaGT()} up ${d} ${d === 1 ? 'día' : 'días'}, 1 usuario (tú), carga: café 0.82, 0.91, 1.00` : `${horaGT()} up ${d} ${d === 1 ? 'day' : 'days'}, 1 user (you), load average: coffee 0.82, 0.91, 1.00`);
        },
        lang(args) {
            const n = (args[0] || '').toLowerCase();
            if (n !== 'es' && n !== 'en') return linea('<span class="w">lang es | lang en</span>');
            cambiarIdioma(n);
            linea(`<span class="ok">✓</span> ${n === 'es' ? 'Idioma: español' : 'Language: English'}`);
        },
        theme(args) {
            const n = (args[0] || '').toLowerCase();
            if (n && n !== 'dark' && n !== 'light') return linea('<span class="w">theme dark | theme light</span>');
            cambiarTema(n || undefined);
            linea(`<span class="ok">✓</span> theme: ${esc(root.dataset.theme)}`);
        },
        history() { linea(historial.map((h, i) => `${String(i + 1).padStart(4)}  ${esc(h)}`).join('\n') || '<span class="d">(vacío)</span>'); },
        clear() { out.innerHTML = ''; },
        exit() { cerrarTerm(); },
        sudo() {
            linea(`<span class="v">🕷 ${ES() ? 'Un gran poder conlleva una gran responsabilidad.' : 'With great power comes great responsibility.'}</span>\n<span class="e">${ES() ? 'selvin no está en el archivo sudoers. Este incidente será reportado.' : 'selvin is not in the sudoers file. This incident will be reported.'}</span>`);
            huevo('spiderman');
        },
        echo(args) { linea(esc(args.join(' '))); },
        contacto() {
            const c = correo();
            linea(`${ES() ? '¿Una consulta, una idea o un proyecto? Escríbeme:' : 'A question, an idea or a project? Write to me:'}\n<a href="mailto:${c}">${c}</a>`);
            evento('contacto', 'terminal');
        },
        apoyar() { linea(`<span class="v">♥</span> ${esc(t('apoyo.titulo'))}`); abrirApoyo('terminal'); },
        rm(args) {
            if (!args.join(' ').includes('-rf')) return linea(`<span class="e">rm: ${ES() ? 'permiso denegado' : 'permission denied'}</span>`);
            linea(`<span class="e">rm: ${ES() ? 'no se puede borrar «/»: es la red de producción. Abre un ticket de cambio primero.' : 'cannot remove "/": this is the production network. Open a change ticket first.'}</span>`);
        },
    };
    /* ------------------------------------------------- huevos de pascua */
    let ciscoEnable = false;
    const anioAzar = () => [1885, 1955, 1985, 2015][Math.floor(Math.random() * 4)];
    Object.assign(COMANDOS, {
        huevos() {
            const n = encontrados.size;
            linea(`<b>🥚 ${ES() ? 'Huevos de pascua' : 'Easter eggs'}: ${n} / ${Object.keys(HUEVOS).length}</b>`);
            linea(Object.entries(HUEVOS).map(([id, h]) => encontrados.has(id)
                ? `  <span class="ok">✓</span> ${esc(h.nombre)}`
                : `  <span class="d">· ${esc(L(h.pista))}</span>`).join('\n'));
            if (n === Object.keys(HUEVOS).length) linea(`<span class="ok">${ES() ? '¡Los encontraste todos! Eres un verdadero Gunter.' : 'You found them all! A true Gunter.'}</span>`);
        },
        matrix() {
            linea(`<span class="ok">${ES() ? 'Despierta, Neo…' : 'Wake up, Neo…'}</span>\n<span class="d">${ES() ? 'Sigue al pollito blanco. 🐤' : 'Follow the white chick. 🐤'}</span>`);
            lluviaMatrix();
            huevo('matrix');
        },
        pastilla(args) {
            const c = (args[0] || '').toLowerCase();
            if (c === 'azul' || c === 'blue') return linea(`<span class="c">${ES() ? 'Fin de la historia. Despiertas en tu cama y crees lo que quieras creer.' : 'The story ends. You wake up in your bed and believe whatever you want.'}</span>`);
            if (c === 'roja' || c === 'red') return COMANDOS.matrix();
            linea(`<span class="w">${ES() ? '¿Roja o azul?' : 'Red or blue?'}</span>`);
        },
        flux() {
            linea(`⚡ ${ES() ? 'Condensador de flujo: 1.21 gigawatts' : 'Flux capacitor: 1.21 gigawatts'}\n🚗 88 mph… <b>${ES() ? 'destino' : 'destination'}: ${anioAzar()}</b>`);
            document.body.classList.add('flash');
            setTimeout(() => document.body.classList.remove('flash'), 700);
            huevo('bttf');
        },
        jarvis() {
            linea(`<span class="c">J.A.R.V.I.S.: ${ES() ? 'todos los sistemas en línea, señor. El traje está listo.' : 'all systems online, sir. The suit is ready.'}</span>`);
            huevo('ironman');
        },
        nos() {
            linea(`<span class="c">🏎 NOS ${ES() ? 'activado' : 'engaged'}: ping → 0.25 ms</span> <span class="d">(${ES() ? 'en la vida real no' : 'not in real life'})</span>\n${ES() ? 'Lo más importante siempre será la familia.' : 'The most important thing will always be family.'}`);
            huevo('rapido');
        },
        cowabunga() {
            linea(`🍕 <b>${ES() ? '¡Cowabunga!' : 'Cowabunga!'}</b> ${ES() ? 'Cuatro pizzas entregadas en la alcantarilla.' : 'Four pizzas delivered to the sewer.'}`);
            huevo('tortugas');
        },
        gadget() {
            linea(`🕵️ <b>${ES() ? '¡Go-go-gadget terminal!' : 'Go-go-gadget terminal!'}</b>\n<span class="d">${ES() ? '…salió el helicóptero del sombrero. Otra vez.' : '…the hat helicopter came out. Again.'}</span>`);
            huevo('gadget');
        },
        pokedex(args) {
            linea(`<b>Pokédex #0088 — ${ES() ? 'Pollo' : 'Pollo'}</b>\n${ES() ? 'Tipo: Normal / Red. Habilidad: troubleshooting. Evoluciona con café.' : 'Type: Normal / Network. Ability: troubleshooting. Evolves with coffee.'}\n<span class="d">${ES() ? 'Suele verse en el hombro de su entrenador.' : 'Often seen on its trainer’s shoulder.'}</span>`);
            huevo('pokemon');
        },
        hesoyam() {
            linea(`<span class="ok">${ES() ? 'Truco activado' : 'Cheat activated'}:</span> ❤️ 100 · 🛡️ 100 · <b>+$250,000</b>
<span class="d">${ES() ? 'Ah sh*t, here we go again. — CJ, Grove Street' : 'Ah sh*t, here we go again. — CJ, Grove Street'}</span>`);
            huevo('gta');
        },
        enable() {
            ciscoEnable = true;
            linea(`Password: <span class="d">*****</span>  <span class="d">(${ES() ? 'cisco, como en todo laboratorio 😏' : 'cisco, like in every lab 😏'})</span>
<b>SELVIN-NOC#</b>`);
            $('.prompt').textContent = 'SELVIN-NOC#';
            huevo('cisco');
        },
        disable() {
            ciscoEnable = false;
            $('.prompt').textContent = 'selvin@noc:~$';
            linea('<b>SELVIN-NOC&gt;</b>');
        },
        show(args) {
            const q = args.join(' ').toLowerCase();
            if (/^run/.test(q) || /^start/.test(q)) {
                if (!ciscoEnable) return linea(`<span class="e">% ${ES() ? 'Comando no autorizado en modo usuario. Prueba' : 'Not authorized in user mode. Try'} </span><span class="c">enable</span>`);
                linea([
                    'Building configuration...', '', 'Current configuration : 2011 bytes', '!', 'version 15.9', 'hostname SELVIN-NOC', '!',
                    'enable secret 9 $9$cafe$****************', '!',
                    'interface GigabitEthernet0/0', ` description ${ES() ? 'Uplink a Guatemala' : 'Uplink to Guatemala'}`, ' ip address 10.88.0.1 255.255.255.0', ' no shutdown', '!',
                    'interface Cafe0/1', ` description ${ES() ? 'Café (tráfico crítico)' : 'Coffee (critical traffic)'}`, ' bandwidth 1000000', ' priority-queue out', '!',
                    'interface Aves0/2', ` description ${ES() ? 'Micrófono de la estación de aves' : 'Bird station microphone'}`, ' no shutdown', '!',
                    'router ospf 1', ' network 10.88.0.0 0.0.0.255 area 0', '!',
                    `banner motd ^C ${ES() ? 'Solo personal autorizado. Y aves.' : 'Authorized personnel only. And birds.'} ^C`, '!',
                    'line vty 0 4', ' transport input ssh', '!', 'end',
                ].map((l) => (l.startsWith('!') ? `<span class="d">${esc(l)}</span>` : esc(l))).join('\n'));
                return huevo('cisco');
            }
            if (/^ver/.test(q)) {
                const anios = new Date().getFullYear() - 2011;
                return linea(`Cisco IOS Software, SELVIN-NOC (Guatemala), Version 15.9(3)M
SELVIN-NOC uptime is ${anios} years
${ES() ? 'Procesador: café de Huehuetenango, 2 tazas por turno' : 'Processor: Huehuetenango coffee, 2 cups per shift'}
<span class="d">${ES() ? 'Configuración en' : 'Configuration register is'} 0x2102</span>`);
            }
            if (/^ip/.test(q) || /^int/.test(q)) return COMANDOS.ls();
            linea(`<span class="d">show running-config · show version · show ip interface brief</span>`);
        },
        conf() {
            if (!ciscoEnable) return linea(`<span class="e">% ${ES() ? 'Primero' : 'First'} </span><span class="c">enable</span>`);
            linea(`<span class="w">% ${ES() ? 'Esto es un portafolio, no un router de producción. Pide ventana de mantenimiento. 😏' : 'This is a portfolio, not a production router. Request a maintenance window. 😏'}</span>`);
        },
        write() { linea(`Building configuration...
<span class="ok">[OK]</span>`); },
        reload() { linea(`Proceed with reload? [confirm] <span class="d">${ES() ? '…mejor no, hay gente viendo. 😅' : '…better not, people are watching. 😅'}</span>`); },
    });
    Object.assign(ALIAS_EXTRA, {
        neo: 'matrix', morpheus: 'matrix', morfeo: 'matrix', pill: 'pastilla',
        '88': 'flux', delorean: 'flux', doc: 'flux', marty: 'flux',
        ironman: 'jarvis', stark: 'jarvis', familia: 'nos', family: 'nos', toretto: 'nos',
        pizza: 'cowabunga', tortugas: 'cowabunga', tmnt: 'cowabunga', 'go-go-gadget': 'gadget', inspector: 'gadget',
        pikachu: 'pokedex', pokemon: 'pokedex', 'pokémon': 'pokedex', pollo: 'pokedex',
        gta: 'hesoyam', cj: 'hesoyam', grove: 'hesoyam', en: 'enable', sh: 'show', configure: 'conf', wr: 'write', 'copy': 'write', cisco: 'enable', ios: 'show',
        eggs: 'huevos', easter: 'huevos', spiderman: 'sudo', spidey: 'sudo',
    });

    const ALIAS = { '?': 'help', ayuda: 'help', servicios: 'ls', services: 'ls', estado: 'status', birds: 'aves', weather: 'clima', fecha: 'date', abrir: 'open', tema: 'theme', idioma: 'lang', cls: 'clear', mail: 'contacto', email: 'contacto', correo: 'contacto', contact: 'contacto', donate: 'apoyar', support: 'apoyar', donar: 'apoyar', salir: 'exit', quit: 'exit', about: 'whoami', 'cat': 'whoami', tracert: 'traceroute' };

    async function ejecutar(texto) {
        const limpio = texto.trim();
        linea(esc(limpio), 'cmd');
        if (!limpio) return;
        historial.push(limpio);
        hIdx = historial.length;
        const [cmd, ...args] = limpio.split(/\s+/);
        const nombre = ALIAS[cmd.toLowerCase()] || ALIAS_EXTRA[cmd.toLowerCase()] || cmd.toLowerCase();
        const fn = COMANDOS[nombre];
        evento('comando', fn ? nombre.replace(/[^a-z0-9_]/g, '').slice(0, 24) : 'desconocido');
        if (!fn) return linea(`<span class="e">${esc(cmd)}: ${ES() ? 'comando no encontrado. Escribe' : 'command not found. Type'} </span><span class="c">help</span>`);
        input.disabled = true;
        try { await fn(args); } finally { input.disabled = false; if (!term.hidden) input.focus(); }
    }
    $('#term-form').addEventListener('submit', (e) => {
        e.preventDefault();
        const v = input.value;
        input.value = '';
        ejecutar(v);
    });
    input.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowUp' && historial.length) { e.preventDefault(); hIdx = Math.max(0, hIdx - 1); input.value = historial[hIdx]; }
        else if (e.key === 'ArrowDown') { e.preventDefault(); hIdx = Math.min(historial.length, hIdx + 1); input.value = historial[hIdx] || ''; }
        else if (e.key === 'Tab') {
            e.preventDefault();
            const v = input.value.trimStart();
            const partes = v.split(/\s+/);
            const opciones = partes.length <= 1
                ? Object.keys(COMANDOS).filter((c) => c.startsWith(partes[0]))
                : C.servicios.map((s) => s.id).filter((c) => c.startsWith(partes[partes.length - 1]));
            if (opciones.length === 1) { partes[partes.length - 1] = opciones[0]; input.value = partes.join(' ') + ' '; }
            else if (opciones.length > 1) linea(`<span class="d">${esc(opciones.join('  '))}</span>`);
        }
        else if (e.key === 'l' && e.ctrlKey) { e.preventDefault(); out.innerHTML = ''; }
    });

    /* ----------------------------------------------------------- contacto */
    // El correo se arma en el navegador (menos spam de robots que leen el HTML)
    const correo = () => ['info', 'selvinmejia.com'].join('@');
    function pintarContacto() {
        const c = correo();
        $$('[data-correo]').forEach((a) => { a.href = `mailto:${c}`; a.querySelector('[data-correo-txt]') ? (a.querySelector('[data-correo-txt]').textContent = c) : (a.textContent = c); });
    }
    $$('[data-correo]').forEach((a) => a.addEventListener('click', () => evento('contacto', 'correo')));
    const copiar = $('#copiar-correo');
    if (copiar) copiar.addEventListener('click', async () => {
        try { await navigator.clipboard.writeText(correo()); } catch (e) { return; }
        copiar.classList.add('ok');
        copiar.querySelector('span').textContent = t('contacto.copiado');
        evento('contacto', 'copiar');
        setTimeout(() => { copiar.classList.remove('ok'); copiar.querySelector('span').textContent = t('contacto.copiar'); }, 1800);
    });
    $('#cards').addEventListener('click', (e) => {
        const a = e.target.closest('a.svc');
        if (a && a.dataset.id) evento('proyecto', a.dataset.id);
    });

    /* -------------------------------------------------------------- inicio */
    $('#anio').textContent = fechaGT().slice(0, 4);
    aplicarIdioma();
    pintarContacto();
    contarHuevos();
    {
        let nueva = true, vuelve = 0;
        try {
            nueva = !sessionStorage.getItem('sm.v');
            sessionStorage.setItem('sm.v', '1');
            vuelve = localStorage.getItem('sm.visto') ? 1 : 0;
            localStorage.setItem('sm.visto', '1');
        } catch (e) { /* modo privado */ }
        if (nueva) evento('visita', lang, { o: origenVisita(), r: vuelve, th: root.dataset.theme });
    }
    if ($('#huevo-pie')) $('#huevo-pie').addEventListener('click', () => { abrirTerm(); setTimeout(() => ejecutar('huevos'), 60); });
    cargarEstado();
    setInterval(tic, 1000);
    setInterval(() => { if (!document.hidden) cargarEstado(); }, REFRESCO);
    document.addEventListener('visibilitychange', () => {
        if (!document.hidden && estado && Date.now() - Date.parse(estado.actualizado) > REFRESCO) cargarEstado();
    });
})();
