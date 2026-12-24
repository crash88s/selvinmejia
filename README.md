# selvinmejia.com · NOC personal

Sitio principal de Selvin Mejía: un portafolio vivo con estética de centro de operaciones de red (NOC).
Cada proyecto se revisa en vivo y hay una terminal escondida (tecla <kbd>`</kbd> o el botón `>_`).

## Qué muestra

- **Estado general**: código HTTP y latencia de packetlens, netkit, aves, barrilete, ofertas, crash, gastos, berfitness y mired (de las privadas solo /health, nunca datos), revisados por el Worker cada 60 s.
- **Diario de aves**: hallazgo del día, rareza, especies y detecciones (se leen de las etiquetas `og:` de aves.selvinmejia.com, en español y en inglés).
- **NetKit**: consultas de los últimos 30 días y la herramienta más usada (base D1 `netkit-datos`, solo lectura).
- **PacketLens**: capturas analizadas en 30 días y en total, y visitas (base D1 `tshoot-datos` de PacketLens, solo lectura).
- **Hora y clima** de Ciudad de Guatemala (Open-Meteo).
- **Bitácora** (eventos automáticos + los que escribas) y **Banco de trabajo**.
- **Terminal**: `help`, `whoami`, `ls`, `status`, `ping aves`, `traceroute selvin`, `open packetlens`, `aves`, `clima`, `date`, `uptime`, `lang en`, `theme light`, `history`, `clear`, `exit`… con historial (↑ ↓) y autocompletar (Tab).
- **Avatar animado** (SVG dentro de index.html): respira, parpadea, se sube los lentes cada 12 s (o al pasar el mouse) y la garza del hombro canta.
- **Perfil** (sección 04): ficha estilo terminal, trayectoria y stack por categorías, editables en `contenido.js` → `perfil`. Sin datos de contacto a propósito.
- **Apoya los proyectos**: botón en el pie que abre la ventana con $3, $5, $10 u otro monto (PayPal), igual que en aves. También con el comando `apoyar`.
- Español e inglés (`?lang=en`), modo oscuro y claro, adaptado a teléfono.

## Avatar por temporada

`temporadas.js` cambia el avatar del NOC según la fecha de Guatemala: Año Nuevo, Día del Cariño, Carnaval,
Jacarandas y Cuaresma, Star Wars (4 may), Día del Internet (17 may), Aves Migratorias (2.º sábado de mayo y octubre),
Día del Padre (17 jun), fútbol (durante cada torneo de la lista `TORNEOS`), Sysadmin (último viernes de julio),
Feria de Agosto, Independencia, Ciberseguridad (1–23 oct), Halloween, Barriletes (1–3 nov), el cumpleaños de Selvin
(24 nov: un año fiesta con velas que se apagan con un clic, el otro corona; confeti y aviso al abrir) y Navidad.
Desde diciembre 2026 también hay fechas geek: Pi (14 mar), Respaldo (31 mar), Contraseña (1.er jueves de mayo), Ethernet (22 may),
Orgullo Friki (25 may), Linux (25 ago), Gamer (29 ago), Programador (día 256) e Inocentes (28 dic, el avatar sale de cabeza).
Si dos caen el mismo día, gana el más corto. Para ver uno sin esperar: `https://selvinmejia.com/?avatar=halloween` (`?avatar=normal` quita el tema).
**Galería:** `https://selvinmejia.com/avatares` (enlace en el pie de página) muestra todos en orden del año, cuál toca hoy y la próxima fecha de cada uno.
Toma el dibujo base de la portada y los temas de `temporadas.js`, así que un tema nuevo aparece ahí solo.
Para un torneo nuevo, agrega sus fechas a `TORNEOS`.

## Contacto

El correo **info@selvinmejia.com** aparece en la sección 05 · Contacto, en el pie de página y con el comando `contacto` de la terminal.
Se arma en el navegador para que los robots que leen el HTML no lo encuentren tan fácil.

## Panel privado (/panel)

https://selvinmejia.com/panel, con "Iniciar sesión con Google" (solo el correo que configures). La sesión dura 30 días y se renueva cada vez que abres el panel; para cerrar todas las sesiones de golpe, cambia el secret `SESION_SECRETO`. Tiene pestañas:

- **Central**: consumo de planes gratis, IA de Cloudflare de todas las apps, visitas, apoyo y bitácora de este sitio.
- **Aves, PacketLens, NetKit, Gastos, Ber Fitness y Ofertas**: el panel propio de cada app, igual al de su sitio y sin volver a iniciar sesión.
  Se sirve en `/panel/app/<id>/` a través del canal privado `NocPanel` de cada app (service binding, sin URL pública),
  que solo deja pasar su panel. Código en `src/apps.js`. Si una app cambia su panel, la pestaña cambia sola.
- **Barrilete**: no tiene panel propio; se arma aquí (`src/barrilete.js`) leyendo su base `barrilete-datos`: la tabla `conteos` (sumas anónimas
  por día que manda la app: visitas, países, dispositivos, lecciones) y, de quienes entraron con Google, registros, última conexión (fecha, país, dispositivo), niveles, unidades y rachas, más la lista de usuarios (nombre, correo y resumen de avance). Nunca pide los textos que escriben; lo que muestra tiene que estar en la privacidad de Barrilete. Si Barrilete cambia sus lecciones obligatorias, actualiza `LECCIONES` (y `DE_ANTES`, lo que bastaba antes para darlas por terminadas).
  Probar en local: `publicar.sh --local` abre `/panel` sin Google (solo en la Mac) y las pestañas leen las apps publicadas.

La pestaña central muestra:

- Visitas, clics a proyectos, terminal, huevos de pascua, contacto, apoyo y donaciones (con periodo de 7, 30, 90, 365 días o personalizado).
- **De dónde te visitan:** mapa por país y top 10, cómo llegan (usa `?ref=linkedin` en tus enlaces), nuevos y recurrentes, idioma, dispositivo, sistema operativo, navegador y a qué hora (hora de Guatemala).
- **Qué hacen en el sitio:** proyectos que abren, comandos de la terminal, huevos encontrados, uso del correo, cómo abren la terminal y tema.
- **Apoyo:** desde dónde abren la ventana, monto elegido y registro de donaciones (PayPal.me no avisa a la página).

Los conteos son anónimos (sin IPs) y se guardan en la base D1 `selvinmejia-datos`, que `publicar.sh` crea la primera vez.
Configúralo una sola vez con `bash configurar-panel.sh` (puedes reutilizar el ID de cliente de Google de PacketLens agregando el origen https://selvinmejia.com).

## Mantenerlo (un par de días al mes)

Casi todo se edita en **`contenido.js`**:

- `servicios`: agrega un proyecto nuevo copiando un bloque (id, url, nombre, tipo, descripción, etiquetas). Para que el Worker lo revise, agrégalo también a `SERVICIOS` en `src/index.js`.
- `banco`: lo que estás construyendo; `estado` puede ser `idea`, `construyendo` o `pruebas`, y `progreso` va de 0 a 100.
- `bitacora`: agrega arriba lo más nuevo. `nivel`: `ok`, `info`, `aviso` o `deploy`.

Los textos de la interfaz están en `i18n.js`.

## Estructura

```
index.html      Página
styles.css      Estilos (oscuro / claro)
app.js          Interfaz, estado en vivo y terminal
i18n.js         Textos en español e inglés
contenido.js    Proyectos, banco de trabajo y bitácora  ← lo que más vas a editar
favicon.svg     Ícono (lentes de sol + LED)
apple-touch-icon.png  Ícono para iPhone
src/index.js    Worker: /api/estado, /api/evento, /panel, redirección de www y cabeceras de seguridad
src/panel.js    Páginas del panel privado (no son archivos públicos)
src/apps.js     Pestañas del panel: el panel de cada app por su canal NocPanel
src/mapa.js     Contornos de países para el mapa del panel
vendor/         Chart.js (gráficas del panel)
configurar-panel.sh  Configura el acceso con Google al panel (una vez)
wrangler.jsonc  Configuración del Worker (dominios y base D1)
publicar.sh     Probar localmente y publicar en Cloudflare + GitHub
```

## Probar y publicar

```bash
bash ~/Documents/Proyectos_SGMC/selvinmejia/publicar.sh --local   # http://localhost:8787
bash ~/Documents/Proyectos_SGMC/selvinmejia/publicar.sh           # selvinmejia.com + GitHub
```

Antes de publicar la primera vez, libera la raíz: hoy `selvinmejia.com` la usa el proyecto viejo del analizador en Cloudflare Pages.
En Cloudflare → Workers & Pages → (proyecto que tenga selvinmejia.com) → Custom domains, quita `selvinmejia.com` y `www`,
y borra en DNS los registros que apunten a ese proyecto. Si se te olvida, el script te lo recuerda.

## Consumo de planes gratis (NOC)

Arriba del panel: IA de Cloudflare (neuronas, dato oficial), peticiones a Workers, filas leídas y escritas en D1
(hoy, UTC) y minutos de GitHub Actions del mes, con barras y aviso al 80% y al 100%. Código en `src/consumo.js`,
con caché de 10 minutos (el botón "Actualizar" la salta).

Secrets de **solo lectura** (nunca en el repo):
- `CF_TOKEN_LECTURA`: token de Cloudflare con un solo permiso, *Account Analytics: Read* (GraphQL Analytics).
- `GITHUB_TOKEN_LECTURA`: token fine-grained de GitHub con *Actions: Read* y *Plan: Read* (reporte de facturación).

Para revisarlo desde la Mac sin iniciar sesión (solo números de consumo):
`curl -H "Authorization: Bearer $(cat ~/.config/selvinmejia/deploy-token)" https://selvinmejia.com/api/consumo`
