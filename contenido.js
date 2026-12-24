/* ==========================================================================
   CONTENIDO DEL SITIO — este es el único archivo que necesitas tocar
   para mantener selvinmejia.com al día (textos en español e inglés).

   - servicios: tus proyectos publicados. Los datos en vivo (estado, latencia,
     hallazgo del día, capturas analizadas) los pone solo el Worker.
   - banco:     lo que estás construyendo ("En el banco de trabajo").
   - pizarra:   ideas locas sueltas, sin compromiso (debajo del banco).
   - bitacora:  el registro de eventos. Agrega arriba lo más nuevo.
                nivel: 'ok' | 'info' | 'aviso' | 'deploy'
   ========================================================================== */
window.CONTENIDO = {
    lanzamiento: '2026-11-23',
    apoyar: 'https://www.paypal.com/paypalme/crash88s',   // los montos se agregan solos: /3USD, /5USD, /10USD

    // Perfil (sección 04 y comando whoami). Sin datos de contacto ni nombres de empresas, a propósito.
    perfil: {
        rol: { es: 'Ingeniero Senior de Ciberseguridad', en: 'Senior Cybersecurity Engineer' },
        // Líneas del "cat perfil.txt": [etiqueta, valor]
        ficha: {
            es: [
                ['rol', 'Ingeniero Senior de Ciberseguridad'],
                ['base', 'Ciudad de Guatemala'],
                ['en línea', 'desde 2011'],
                ['enfoque', 'Firewalls de nueva generación, SD-WAN y alta disponibilidad'],
                ['formación', 'Lic. en Tecnología y Administración de las Telecomunicaciones'],
                ['estudiando', 'AWS Solutions Architect – Associate (SAA-C03)'],
                ['tiempo libre', 'Creo herramientas web gratuitas y registro las aves de Guatemala con una sonda de audio propia'],
            ],
            en: [
                ['role', 'Senior Cybersecurity Engineer'],
                ['based', 'Guatemala City'],
                ['online', 'since 2011'],
                ['focus', 'Next-generation firewalls, SD-WAN and high availability'],
                ['degree', 'B.S. in Telecommunications Technology and Management'],
                ['studying', 'AWS Solutions Architect – Associate (SAA-C03)'],
                ['free time', 'I build free web tools and log the birds of Guatemala with my own audio probe'],
            ],
        },
        trayectoria: [
            { anios: { es: '2025 — hoy', en: '2025 — now' }, rol: { es: 'Ingeniero Senior de Ciberseguridad', en: 'Senior Cybersecurity Engineer' },
              desc: { es: 'La operación completa de red y seguridad, ahora enfocada en el ecosistema Fortinet: FortiGate, FortiManager y FortiAnalyzer, SD-WAN de alta disponibilidad y ciberseguridad.', en: 'End-to-end network and security operations, now focused on the Fortinet ecosystem: FortiGate, FortiManager and FortiAnalyzer, high-availability SD-WAN and cybersecurity.' } },
            { anios: { es: '2024 — 2025', en: '2024 — 2025' }, rol: { es: 'Coordinador de Infraestructura y Operaciones TI', en: 'IT Infrastructure and Operations Lead' },
              desc: { es: 'Presupuesto y planes de trabajo de infraestructura: servidores, HCI, respaldos, NAC, EDR y el traslado del centro de datos. Disponibilidad de red superior al 99.9 %.', en: 'Infrastructure budget and work plans: servers, HCI, backups, NAC, EDR and the data center move. Network availability above 99.9%.' } },
            { anios: { es: '2016 — 2024', en: '2016 — 2024' }, rol: { es: 'Técnico en Telecomunicaciones', en: 'Telecommunications Technician' },
              desc: { es: 'Redes de plantas, fincas y oficinas en Guatemala y México: segmentación, migración a Fortinet, enlaces de microondas, Wi-Fi y las primeras SD-WAN.', en: 'Networks for plants, farms and offices in Guatemala and Mexico: segmentation, Fortinet migration, microwave links, Wi-Fi and the first SD-WAN rollouts.' } },
            { anios: { es: '2011 — 2016', en: '2011 — 2016' }, rol: { es: 'Seguridad e Infraestructura en Banca', en: 'Security and Infrastructure in Banking' },
              desc: { es: 'Firewall, proxy, IPS y monitoreo con PRTG para servicios a nivel nacional.', en: 'Firewall, proxy, IPS and PRTG monitoring for nationwide services.' } },
        ],
        // Trabajo destacado (sin nombres de empresas ni datos internos)
        destacados: [
            { id: 'segmentacion', titulo: { es: 'Segmentación de red', en: 'Network segmentation' },
              desc: { es: 'Del assessment a la implementación por fases, con switches Cisco y Meraki y pruebas de rutas en cada sede.', en: 'From assessment to phased rollout, with Cisco and Meraki switches and route testing at every site.' } },
            { id: 'firewall', titulo: { es: 'Migración a Fortinet', en: 'Fortinet migration' },
              desc: { es: 'Cambio de firewall, perfiles de navegación, VPN sitio a sitio, servicios publicados y registros en FortiAnalyzer.', en: 'Firewall replacement, web filtering profiles, site-to-site VPN, published services and FortiAnalyzer logging.' } },
            { id: 'rural', titulo: { es: 'Conectividad en el campo', en: 'Rural connectivity' },
              desc: { es: 'Enlaces de microondas Ubiquiti, Starlink y SD-WAN para llevar red a fincas, plantas y campamentos.', en: 'Ubiquiti microwave links, Starlink and SD-WAN to bring the network to farms, plants and camps.' } },
            { id: 'capacidad', titulo: { es: 'Capacidad y redundancia', en: 'Capacity and redundancy' },
              desc: { es: 'Estudios de capacidad mensuales y pruebas de redundancia programadas en cada sede, con PRTG como base.', en: 'Monthly capacity studies and scheduled redundancy tests at every site, built on PRTG.' } },
            { id: 'auditoria', titulo: { es: 'Auditoría y hardening', en: 'Audit and hardening' },
              desc: { es: 'Auditorías de TI, escaneo de vulnerabilidades, remediación de pruebas de ethical hacking, NAC y EDR.', en: 'IT audits, vulnerability scanning, ethical hacking remediation, NAC and EDR rollouts.' } },
            { id: 'datacenter', titulo: { es: 'Centro de datos', en: 'Data center' },
              desc: { es: 'Infraestructura hiperconvergente, respaldos con NetBackup, CMDB y el plan para trasladar el centro de datos.', en: 'Hyperconverged infrastructure, NetBackup backups, a CMDB and the plan to move the data center.' } },
        ],
        stack: [
            { id: 'seguridad', titulo: { es: 'Seguridad', en: 'Security' },
              items: ['FortiGate', 'FortiManager', 'FortiAnalyzer', 'Palo Alto Networks', 'Cisco ASA', 'CrowdStrike', 'Darktrace', 'Forescout NAC'] },
            { id: 'redes', titulo: { es: 'Redes', en: 'Networking' },
              items: ['Cisco IOS', 'Cisco Meraki', { es: 'Switches Dell', en: 'Dell switches' }, 'Fortinet SD-WAN', 'VMware VeloCloud', 'Ubiquiti PtP / PtMP', 'Ubiquiti UniFi · UISP', 'Starlink'] },
            { id: 'infra', titulo: { es: 'Infraestructura', en: 'Infrastructure' },
              items: ['VMware vSphere', { es: 'Hiperconvergencia (HCI)', en: 'Hyperconverged (HCI)' }, 'Veritas NetBackup', 'Active Directory', 'WSUS', 'Cisco Webex Room Kit'] },
            { id: 'monitoreo', titulo: { es: 'Monitoreo', en: 'Monitoring' },
              items: ['PRTG', 'SolarWinds', 'OpManager', 'Wireshark', 'Aranda'] },
            { id: 'certs', titulo: { es: 'Certificaciones', en: 'Certifications' },
              items: ['Cisco CCNA Routing & Switching', 'Cisco CCNA Wireless', 'Fortinet NSE 1 – 4', 'Fortinet FortiOS 6.2', 'Ubiquiti UBWS · UBWA · UEWA',
                      { es: 'AWS SAA-C03 · en curso', en: 'AWS SAA-C03 · in progress', curso: true }] },
        ],
    },

    servicios: [
        {
            id: 'packetlens',
            lema: { es: 'Wireshark explicado en segundos', en: 'Wireshark explained in seconds' },
            color: 'packetlens',
            url: 'https://packetlens.selvinmejia.com',
            nombre: { es: 'PacketLens', en: 'PacketLens' },
            tipo: { es: 'herramienta · redes', en: 'tool · networking' },
            desc: {
                es: 'Sube una captura de Wireshark y obtén un diagnóstico claro: quién habla con quién, qué conexiones fallan, latencias, TLS y seguridad. Todo se procesa en tu navegador.',
                en: 'Upload a Wireshark capture and get a clear diagnosis: who talks to whom, which connections fail, latency, TLS and security. Everything runs in your browser.',
            },
            etiquetas: ['PCAP', 'TCP/IP', 'TLS', 'Workers AI'],
        },
        {
            id: 'netkit',
            lema: { es: '16 herramientas de red, gratis', en: '16 free network tools' },
            color: 'netkit',
            url: 'https://netkit.selvinmejia.com',
            nombre: { es: 'NetKit', en: 'NetKit' },
            tipo: { es: 'herramientas · redes', en: 'tools · networking' },
            desc: {
                es: 'Subredes IPv4/IPv6, DNS, MAC, whois, SPF/DKIM/DMARC y más: 10 herramientas de red gratis.',
                en: 'IPv4/IPv6 subnets, DNS, MAC, whois, SPF/DKIM/DMARC and more: 10 free network tools.',
            },
            etiquetas: ['VLSM', 'DNS', 'OUI', 'RDAP'],
        },
        {
            id: 'aves',
            lema: { es: "Las aves que cantan hoy en Guatemala", en: "Today's birdsong in Guatemala" },
            color: 'aves',
            url: 'https://aves.selvinmejia.com',
            nombre: { es: 'Diario de Aves', en: 'Bird Diary' },
            tipo: { es: 'sensor · bioacústica', en: 'sensor · bioacoustics' },
            desc: {
                es: 'Una sonda escucha día y noche y publica qué aves cantaron.',
                en: 'A probe listens day and night and publishes which birds sang.',
            },
            etiquetas: ['Audio', 'iNaturalist', 'Open-Meteo'],
        },
        {
            id: 'barrilete',
            lema: { es: 'Inglés desde el español, de A1 a C2', en: 'English for Spanish speakers, A1 to C2' },
            color: 'barrilete',
            url: 'https://barrilete.selvinmejia.com',
            soloEs: true, // la app está solo en español
            nombre: { es: 'Barrilete', en: 'Barrilete' },
            tipo: { es: 'app · inglés', en: 'app · English' },
            desc: {
                es: 'Curso gratis con palabras, gramática explicada en español, diálogos, lecturas, audios y repaso. Cada unidad terminada le pega un papelito a tu barrilete.',
                en: 'Free course with vocabulary, grammar explained in Spanish, dialogues, readings, audio and review. Every finished unit adds a piece of paper to your kite.',
            },
            etiquetas: ['Cloudflare Workers', 'D1', 'PWA'],
        },
        {
            id: 'ofertas',
            lema: { es: 'Las mejores ofertas del día en Guatemala', en: 'The best daily deals in Guatemala' },
            color: 'ofertas',
            url: 'https://ofertas.selvinmejia.com',
            soloEs: true, // la app está solo en español
            nombre: { es: 'Ofertas', en: 'Ofertas' },
            tipo: { es: 'app · compras', en: 'app · shopping' },
            desc: {
                es: 'Revisa tiendas de Guatemala y juegos digitales seis veces al día, y junta las mejores ofertas con su precio anterior y su fecha de fin.',
                en: 'Checks Guatemalan stores and digital games six times a day and gathers the best deals with their previous price and end date.',
            },
            etiquetas: ['Node.js', 'Cloudflare Workers', 'KV', 'D1'],
        },
        {
            id: 'crash',
            lema: { es: 'El astronauta que no sabe aterrizar', en: 'The astronaut who cannot land' },
            color: 'crash',
            url: 'https://crash.selvinmejia.com',
            soloEs: true, // el juego está solo en español
            nombre: { es: 'Crash', en: 'Crash' },
            tipo: { es: 'videojuego · plataformas', en: 'video game · platformer' },
            desc: {
                es: 'Salta de planeta en planeta y recupera las piezas de tu nave: 16 niveles, 2 jefes, trajes y modo infinito. Se juega en celular, computadora o tele.',
                en: 'Jump from planet to planet and recover the parts of your ship: 16 levels, 2 bosses, suits and an endless mode. Plays on phone, computer or TV.',
            },
            etiquetas: ['Canvas 2D', 'Web Audio', 'PWA'],
        },
        {
            id: 'gastos',
            lema: { es: 'Tus finanzas personales, por voz', en: 'Your personal finances, by voice' },
            color: 'gastos',
            url: 'https://gastos.selvinmejia.com',
            privado: true,
            beta: true,
            nombre: { es: 'Gastos', en: 'Expenses' },
            tipo: { es: 'privado · finanzas personales', en: 'private · personal finances' },
            desc: {
                es: 'Dices "gasté 18 en un helado" y la IA lo anota sola. Resumen del mes con recomendaciones.',
                en: 'Say "I spent 18 on ice cream" and AI logs it. Monthly summary with tips.',
            },
            etiquetas: ['Cloudflare Workers', 'Workers AI', 'D1', 'Web Push'],
        },
        {
            id: 'berfitness',
            lema: { es: 'El gimnasio de Ber, serie por serie', en: "Ber's gym log, set by set" },
            color: 'berfitness',
            url: 'https://berfitness.selvinmejia.com',
            privado: true,
            beta: true,
            nombre: { es: 'Ber Fitness', en: 'Ber Fitness' },
            tipo: { es: 'privado · entrenamiento', en: 'private · training' },
            desc: {
                es: 'Rutina por día, registro de series y metas que suben solas cuando toca. Cada quien entra con Google y la IA revisa la semana de viernes a domingo.',
                en: 'Daily routine, set logging and targets that go up on their own when it is time. Everyone signs in with Google and AI reviews the week Friday to Sunday.',
            },
            etiquetas: ['Cloudflare Workers', 'Workers AI', 'D1', 'PWA'],
        },
        {
            id: 'mired',
            lema: { es: 'La red de la casa, bajo control', en: 'The home network, under control' },
            color: 'mired',
            url: 'https://mired.selvinmejia.com',
            privado: true,
            nombre: { es: 'Mi Red', en: 'My Network' },
            tipo: { es: 'privado · red de la casa', en: 'private · home network' },
            desc: {
                es: 'El router de la casa, vigilado y sin puertos abiertos.',
                en: 'The home router, monitored, with no open ports.',
            },
            etiquetas: ['Cloudflare Tunnel', 'Cloudflare Access', 'Node.js'],
        },
    ],

    banco: [
        {
            nombre: { es: 'Gastos · beta', en: 'Expenses · beta' },
            desc: {
                es: 'Finanzas por voz: dices "gasté 120 en el súper" y la IA lo anota con su categoría, aprende de las correcciones y resume el mes. En uso diario; falta cerrar el primer mes.',
                en: 'Finances by voice: say "I spent 120 at the supermarket" and AI logs it with its category, learns from corrections and sums up the month. In daily use; next up, closing the first full month.',
            },
            estado: 'beta',
            progreso: 85,
        },
        {
            nombre: { es: 'Ber Fitness · beta', en: 'Ber Fitness · beta' },
            desc: {
                es: 'El gimnasio de Ber: rutina por día, series y metas que suben solas, con IA el fin de semana. Ya en línea; falta pasar los registros de la versión anterior.',
                en: "Ber's gym: daily routine, sets and targets that go up on their own, with AI on weekends. Live now; next up, moving over the records from the old version.",
            },
            estado: 'beta',
            progreso: 70,
        },
        {
            nombre: { es: 'Barrilete', en: 'Barrilete' },
            desc: {
                es: 'Curso gratis de inglés desde el español. Ya están los seis niveles, de A1 a C2, con lecturas y todos los audios grabados.',
                en: 'Free English course for Spanish speakers. All six levels are live, A1 to C2, with readings and every audio recorded.',
            },
            estado: 'beta',
            progreso: 100, // 6 de 6 niveles
        },
        {
            nombre: { es: 'AWS Solutions Architect – Associate', en: 'AWS Solutions Architect – Associate' },
            desc: {
                es: 'Preparándome para el SAA-C03: llevar lo aprendido en redes y seguridad a la nube.',
                en: 'Preparing for the SAA-C03: taking networking and security experience to the cloud.',
            },
            estado: 'estudiando',
            progreso: 15,
        },
    ],

    // Pizarra: ideas sueltas, sin compromiso ni fecha. Se muestra debajo del banco.
    pizarra: [
        {
            es: '¿Y si pongo una trampa para bots? Un honeypot que cuente en vivo, aquí en el NOC, cuántos bots intentan entrar a mis sitios, desde qué país y con qué contraseña ridícula.',
            en: 'What if I set a trap for bots? A honeypot that counts live, right here in the NOC, how many bots try to break into my sites, from which country and with what ridiculous password.',
        },
    ],

    bitacora: [
        {
            fecha: '2026-12-10', nivel: 'deploy', origen: 'berfitness',
            texto: { es: 'Ber Fitness en línea: la app de entrenamiento de Berly, ahora con cuenta de Google, modo oscuro, inglés e IA de fin de semana.', en: "Ber Fitness is live: Berly's training app, now with Google sign-in, dark mode, English and weekend AI." },
        },
        {
            fecha: '2026-12-05', nivel: 'ok', origen: 'netkit',
            texto: { es: 'NetKit sale de beta: 16 herramientas de red estables en español e inglés.', en: 'NetKit is out of beta: 16 stable network tools in Spanish and English.' },
        },
        {
            fecha: '2026-11-30', nivel: 'deploy', origen: 'gastos',
            texto: { es: 'Gastos en línea: las finanzas de la casa se anotan por voz y la IA las ordena.', en: 'Expenses is live: household spending is logged by voice and AI sorts it out.' },
        },
        {
            fecha: '2026-11-26', nivel: 'deploy', origen: 'netkit',
            texto: { es: 'NetKit beta en línea: primera versión con 10 herramientas de red gratis (subredes, DNS, MAC, whois y más).', en: 'NetKit beta is live: first version with 10 free network tools (subnets, DNS, MAC, whois and more).' },
        },
        {
            fecha: '2026-11-23', nivel: 'deploy', origen: 'selvinmejia.com',
            texto: { es: 'Nuevo sitio principal en línea: un NOC personal con todos los proyectos.', en: 'New main site is live: a personal NOC with every project.' },
        },
        {
            fecha: '2026-11-23', nivel: 'deploy', origen: 'packetlens',
            texto: { es: 'PacketLens estrena nombre y dominio: packetlens.selvinmejia.com.', en: 'PacketLens gets a new name and domain: packetlens.selvinmejia.com.' },
        },
        {
            fecha: '2026-11-19', nivel: 'deploy', origen: 'packetlens',
            texto: { es: 'PacketLens v2: diagrama de flujo, seguridad TLS y explicaciones con IA.', en: 'PacketLens v2: flow diagram, TLS security checks and AI explanations.' },
        },
        {
            fecha: '2026-11-10', nivel: 'deploy', origen: 'mired',
            texto: { es: 'Mi Red en línea: el router de la casa ya tiene quien lo vigile.', en: 'My Network is live: the home router finally has someone watching it.' },
        },
    ],
};
