// Consumo de los planes gratis de Cloudflare y GitHub para el NOC (solo lectura, solo números).
// Tokens (secrets, solo lectura): CF_TOKEN_LECTURA (Account Analytics: Read) y GITHUB_TOKEN_LECTURA (Actions + Plan: Read).

const CUENTA = '8dd333aead63ae0b567cf76b996f4b20';
const GITHUB_USUARIO = 'crash88s';

// Límites diarios/mensuales de los planes gratis
export const LIMITES = {
    workers: 100_000, // peticiones al día (UTC)
    d1Lectura: 5_000_000, // filas leídas al día
    d1Escritura: 100_000, // filas escritas al día
    neuronas: 10_000, // Workers AI al día
    actions: 2_000, // minutos al mes (repos privados, GitHub Free)
};

// Nombres amigables
const WORKER = { __unknown__: 'Sin identificar (Cloudflare)', selvinmejia: 'selvinmejia.com', gastos: 'Gastos', berfitness: 'Ber Fitness', barrilete: 'Barrilete', ofertas: 'Ofertas', tshoot: 'PacketLens', netkit: 'NetKit', aves: 'Diario de Aves', 'amigo-secreto': 'Amigo Secreto', mired: 'Mi Red', 'pronostico-mellizos': 'Pronóstico mellizos', revelado: 'Revelado' };
const BASE = {
    '5ada0bbe-bbf7-4aec-8f5e-d350746ef591': 'Gastos',
    '77498241-4e08-45a8-a0f5-be5b0b9015b6': 'NetKit',
    '3b649232-9954-48ad-9ba8-72b514f6d613': 'selvinmejia.com',
    'ce460e8a-04fb-4b19-9946-505d97f4cec7': 'Diario de Aves',
    '816a4172-cc52-4a8b-878f-a5e54fb819a9': 'PacketLens',
    '36e95cc6-0b22-4071-b67c-1967dd836b0d': 'Amigo Secreto',
    '444483db-afba-4956-b7d8-137802a55ed0': 'Pronóstico mellizos',
    'b3eb1c58-3dae-4ca3-8378-7d5acfdd8775': 'Revelado',
    'd075b33c-c434-4a45-a4a9-bac9e4bbbebf': 'Ber Fitness',
    '2d0818f3-4aaa-4d22-a328-af8e0484347c': 'Barrilete',
    'cd11c2ee-9f78-4add-b179-c9dd7aa2a28e': 'Ofertas',
};
const REPO = { bird: 'Diario de Aves', packetlens: 'PacketLens', gastos: 'Gastos', berfitness: 'Ber Fitness', barrilete: 'Barrilete', ofertas: 'Ofertas', netkit: 'NetKit', mired: 'Mi Red', selvinmejia: 'selvinmejia.com', 'pronostico-mellizos': 'Pronóstico mellizos', 'mired-respaldo': 'Mi Red (respaldo)', redessociales: 'Revelado' };

const diaUTC = (ms = Date.now()) => new Date(ms).toISOString().slice(0, 10);
const sumar = (mapa, clave, n) => { mapa[clave] = (mapa[clave] || 0) + (Number(n) || 0); };
const ordenar = (mapa, nombres) => Object.entries(mapa).map(([k, v]) => ({ id: k, nombre: nombres[k] || k, n: Math.round(v) })).sort((a, b) => b.n - a.n);

// ------------------------------------------------------------------ Cloudflare (GraphQL Analytics)
async function graphql(token, query, variables) {
    const r = await fetch('https://api.cloudflare.com/client/v4/graphql', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ query, variables }),
    });
    const d = await r.json().catch(() => ({}));
    if (!r.ok || d.errors?.length) throw new Error(d.errors?.map((e) => e.message).join('; ') || `HTTP ${r.status}`);
    return d.data.viewer.accounts[0];
}

/** Una consulta por conjunto de datos: si una falla (permiso o nombre), las demás siguen. */
async function cloudflare(token) {
    const hoy = diaUTC();
    const desde = diaUTC(Date.now() - 13 * 86400e3); // 14 días
    const vars = { a: CUENTA, d1: desde, d2: hoy, t1: `${desde}T00:00:00Z`, t2: new Date().toISOString() };
    const salida = { hoy, desde, errores: {} };

    const tareas = {
        workers: graphql(token, `query($a:String!,$d1:Date!,$d2:Date!){viewer{accounts(filter:{accountTag:$a}){workersInvocationsAdaptive(limit:5000,filter:{date_geq:$d1,date_leq:$d2}){sum{requests errors}dimensions{scriptName date}}}}}`, vars),
        d1: graphql(token, `query($a:String!,$d1:Date!,$d2:Date!){viewer{accounts(filter:{accountTag:$a}){d1AnalyticsAdaptiveGroups(limit:5000,filter:{date_geq:$d1,date_leq:$d2}){sum{rowsRead rowsWritten readQueries writeQueries}dimensions{databaseId date}}}}}`, vars),
        ia: graphql(token, `query($a:String!,$t1:Time!,$t2:Time!){viewer{accounts(filter:{accountTag:$a}){aiInferenceAdaptiveGroups(limit:5000,filter:{datetime_geq:$t1,datetime_leq:$t2}){count sum{totalNeurons}dimensions{modelId date}}}}}`, vars),
    };
    const res = await Promise.allSettled(Object.values(tareas));
    const [w, d, ia] = res;

    if (w.status === 'fulfilled') {
        const hoyPor = {}, dia = {}, errHoy = {};
        for (const g of w.value.workersInvocationsAdaptive) {
            sumar(dia, g.dimensions.date, g.sum.requests);
            if (g.dimensions.date === hoy) { sumar(hoyPor, g.dimensions.scriptName, g.sum.requests); sumar(errHoy, g.dimensions.scriptName, g.sum.errors); }
        }
        const lista = ordenar(hoyPor, WORKER).map((x) => ({ ...x, errores: errHoy[x.id] || 0 }));
        salida.workers = { hoy: lista.reduce((s, x) => s + x.n, 0), limite: LIMITES.workers, por_worker: lista, por_dia: dia };
    } else salida.errores.workers = w.reason.message;

    if (d.status === 'fulfilled') {
        const lee = {}, escribe = {}, diaL = {}, diaE = {};
        for (const g of d.value.d1AnalyticsAdaptiveGroups) {
            sumar(diaL, g.dimensions.date, g.sum.rowsRead);
            sumar(diaE, g.dimensions.date, g.sum.rowsWritten);
            if (g.dimensions.date === hoy) { sumar(lee, g.dimensions.databaseId, g.sum.rowsRead); sumar(escribe, g.dimensions.databaseId, g.sum.rowsWritten); }
        }
        const ids = new Set([...Object.keys(lee), ...Object.keys(escribe)]);
        const por = [...ids].map((id) => ({ id, nombre: BASE[id] || `Base nueva (${id.slice(0, 8)})`, lecturas: Math.round(lee[id] || 0), escrituras: Math.round(escribe[id] || 0) })).sort((a, b) => b.lecturas - a.lecturas);
        salida.d1 = {
            lecturas: por.reduce((s, x) => s + x.lecturas, 0), escrituras: por.reduce((s, x) => s + x.escrituras, 0),
            limite_lecturas: LIMITES.d1Lectura, limite_escrituras: LIMITES.d1Escritura, por_base: por, lecturas_dia: diaL, escrituras_dia: diaE,
        };
    } else salida.errores.d1 = d.reason.message;

    if (ia.status === 'fulfilled') {
        const dia = {}, modelos = {};
        for (const g of ia.value.aiInferenceAdaptiveGroups) {
            sumar(dia, g.dimensions.date, g.sum.totalNeurons);
            if (g.dimensions.date === hoy) sumar(modelos, g.dimensions.modelId.replace(/^@cf\/[^/]+\//, ''), g.sum.totalNeurons);
        }
        salida.ia = { hoy: Math.round(dia[hoy] || 0), limite: LIMITES.neuronas, por_modelo: ordenar(modelos, {}), por_dia: dia };
    } else salida.errores.ia = ia.reason.message;

    // ¿Cuándo vence el token?
    try {
        const v = await (await fetch('https://api.cloudflare.com/client/v4/user/tokens/verify', { headers: { Authorization: `Bearer ${token}` } })).json();
        salida.token_vence = v.result?.expires_on || null;
    } catch { /* no es importante */ }
    return salida;
}

// ------------------------------------------------------------------ GitHub (minutos de Actions del mes)
async function gh(token, ruta) {
    const r = await fetch(`https://api.github.com${ruta}`, {
        headers: { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28', 'User-Agent': 'selvinmejia-noc' },
    });
    const vence = r.headers.get('github-authentication-token-expiration');
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw Object.assign(new Error(d.message || `HTTP ${r.status}`), { status: r.status });
    return { d, vence };
}

async function github(token) {
    const ahora = new Date();
    const anio = ahora.getUTCFullYear(), mes = ahora.getUTCMonth() + 1;
    const salida = { mes: `${anio}-${String(mes).padStart(2, '0')}`, limite: LIMITES.actions, errores: {} };
    // 1) Dato oficial: reporte de facturación (permiso "Plan: Read")
    try {
        const { d, vence } = await gh(token, `/users/${GITHUB_USUARIO}/settings/billing/usage?year=${anio}&month=${mes}`);
        salida.token_vence = vence;
        const porRepo = {};
        let total = 0;
        for (const it of d.usageItems || []) {
            if (it.product !== 'actions' || !/minute/i.test(it.unitType || '')) continue;
            total += Number(it.quantity) || 0;
            sumar(porRepo, it.repositoryName || 'otro', it.quantity);
        }
        salida.fuente = 'facturacion';
        salida.minutos = Math.round(total);
        salida.por_repo = ordenar(porRepo, REPO);
        return salida;
    } catch (e) {
        salida.errores.facturacion = e.message;
    }
    // 2) Respaldo: sumar la duración de las corridas del mes en cada repo (aproximado)
    try {
        const { d: repos, vence } = await gh(token, '/user/repos?per_page=100&affiliation=owner');
        salida.token_vence = vence;
        const inicio = `${salida.mes}-01`;
        const porRepo = {};
        await Promise.all(repos.filter((r) => r.private).map(async (r) => {
            const { d } = await gh(token, `/repos/${r.full_name}/actions/runs?per_page=100&created=%3E%3D${inicio}`);
            for (const x of d.workflow_runs || []) {
                const min = (Date.parse(x.updated_at) - Date.parse(x.run_started_at || x.created_at)) / 60e3;
                if (min > 0) sumar(porRepo, r.name, Math.ceil(min));
            }
        }));
        salida.fuente = 'corridas';
        salida.por_repo = ordenar(porRepo, REPO);
        salida.minutos = salida.por_repo.reduce((s, x) => s + x.n, 0);
    } catch (e) {
        salida.errores.corridas = e.message;
    }
    return salida;
}

/** Todo junto, con caché de 10 minutos para no gastar llamadas en cada recarga del panel. */
export async function consumo(env, fresco = false) {
    const cache = caches.default;
    const clave = new Request('https://selvinmejia.com/_cache/consumo-v1');
    const guardado = await cache.match(clave);
    if (guardado && !fresco) return guardado.json();
    const [cf, g] = await Promise.all([
        env.CF_TOKEN_LECTURA ? cloudflare(env.CF_TOKEN_LECTURA).catch((e) => ({ errores: { general: e.message } })) : { falta_token: true },
        env.GITHUB_TOKEN_LECTURA ? github(env.GITHUB_TOKEN_LECTURA).catch((e) => ({ errores: { general: e.message } })) : { falta_token: true },
    ]);
    const datos = { generado: new Date().toISOString(), cloudflare: cf, github: g };
    await cache.put(clave, new Response(JSON.stringify(datos), { headers: { 'Cache-Control': 'max-age=600' } })).catch(() => {});
    return datos;
}
