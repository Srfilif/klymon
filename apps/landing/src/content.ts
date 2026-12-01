export interface Feature {
  icon: string;
  title: string;
  body: string;
}

export interface Faq {
  q: string;
  a: string;
}

export interface Platform {
  id: 'windows' | 'macos' | 'linux';
  name: string;
  formats: string;
  note: string;
}

export interface Stat {
  value: string;
  label: string;
}

export interface Showcase {
  index: string;
  kicker: string;
  title: string;
  body: string;
  bullets: readonly string[];
  visual: 'hud' | 'launcher' | 'content';
}

export interface CompareRow {
  label: string;
  klymon: boolean;
  clients: boolean | 'some';
  launchers: boolean | 'some';
}

export const STATS: readonly Stat[] = [
  { value: '1', label: 'descarga: launcher + cliente con todo incluido' },
  { value: '15', label: 'addons de HUD y PvP integrados y configurables' },
  { value: '16', label: 'mods de rendimiento incluidos (Sodium, Iris…)' },
  { value: '28', label: 'cosméticos locales en 10 ranuras y 5 rarezas' },
];

export const FEATURES: readonly Feature[] = [
  {
    icon: 'bolt',
    title: 'Juega en minutos',
    body: 'El perfil Klymon Client instala Minecraft 1.21.1, Fabric, Java y 16 mods con un clic. Sin tutoriales ni carpetas misteriosas.',
  },
  {
    icon: 'layers',
    title: 'Instancias aisladas',
    body: 'Cada perfil vive en su propia carpeta con su memoria, mods y loader: prueba modpacks sin romper tu survival.',
  },
  {
    icon: 'puzzle',
    title: 'Todos los loaders',
    body: 'Fabric, Quilt, LegacyFabric, Forge y NeoForge integrados, más guía para OptiFine. Desde la 1.5.2 hasta la última release.',
  },
  {
    icon: 'shield',
    title: 'Sin cuenta obligatoria',
    body: 'Juega offline o con Microsoft. Tus tokens se cifran en tu equipo y el juego nunca se bloquea por falta de conexión.',
  },
  {
    icon: 'wrench',
    title: 'Crashes que se explican',
    body: 'Diagnóstico automático con la causa probable, pistas accionables y reparación en un clic: memoria, mods o reintento.',
  },
  {
    icon: 'code',
    title: 'Abierto de verdad',
    body: 'Licencia MIT: el launcher, el cliente y la API son código abierto. Sin telemetría oculta ni cuentas cautivas.',
  },
];

export const SHOWCASES: readonly Showcase[] = [
  {
    index: '01',
    kicker: 'Klymon Client',
    title: 'Un HUD digno de torneo, sin configurar nada',
    body: 'El cliente integrado añade un menú propio con Right Shift, editor visual del HUD y perfiles. Todo funciona sin conexión.',
    bullets: [
      '15 addons: FPS, CPS, ping, coordenadas, keystrokes, armadura, pociones, combo, mira…',
      'Ajustes en juego: escala, esquina, color de acento, toggle sprint, fullbright',
      'Capas, alas, sombreros, mascotas y partículas visibles en tu partida',
    ],
    visual: 'hud',
  },
  {
    index: '02',
    kicker: 'Launcher completo',
    title: 'Versiones, mods y Java, resueltos por ti',
    body: 'Klymon descarga el runtime oficial de Mojang según cada versión, evalúa las reglas de librerías y verifica cada archivo por hash.',
    bullets: [
      'Explora e instala desde Modrinth y CurseForge, o importa tus .jar',
      'Modpacks .mrpack: instala y exporta con un par de clics',
      '13 secciones: juego, skins 3D, música local, noticias, ajustes…',
    ],
    visual: 'launcher',
  },
  {
    index: '03',
    kicker: 'Progresión local',
    title: 'Sube de nivel jugando, gratis y en privado',
    body: 'Niveles, misiones diarias y semanales, logros y tienda de cosméticos con moneda virtual. Tus datos se quedan en tu equipo.',
    bullets: [
      'Puntos por tiempo de juego, sesiones y misiones, con topes anti-farmer',
      'Racha de recompensas diarias de 7 días y 13 logros permanentes',
      'Identidad [K] con niveles y títulos en el launcher y en el juego',
    ],
    visual: 'content',
  },
];

export const COMPARE_ROWS: readonly CompareRow[] = [
  { label: 'Launcher + cliente en una sola descarga', klymon: true, clients: false, launchers: false },
  { label: 'Código abierto (MIT)', klymon: true, clients: false, launchers: 'some' },
  { label: 'Sin cuenta obligatoria para jugar', klymon: true, clients: false, launchers: true },
  { label: 'Funciona sin conexión', klymon: true, clients: false, launchers: true },
  { label: 'Mods de Modrinth y CurseForge', klymon: true, clients: false, launchers: true },
  { label: 'Reproductor de música integrado', klymon: true, clients: false, launchers: 'some' },
  { label: 'Progresión, misiones y cosméticos gratis', klymon: true, clients: 'some', launchers: false },
  { label: 'Diagnóstico de crashes con reparación', klymon: true, clients: false, launchers: false },
  { label: 'Windows, macOS y Linux', klymon: true, clients: true, launchers: true },
];

export const PLATFORMS: readonly Platform[] = [
  { id: 'windows', name: 'Windows', formats: 'Instalador · x64', note: 'Windows 10 y 11. Versión portable disponible.' },
  { id: 'linux', name: 'Linux', formats: 'AppImage · deb · rpm', note: 'Probado en distribuciones basadas en Debian y Fedora.' },
  { id: 'macos', name: 'macOS', formats: 'dmg · x64 y arm64', note: 'Binarios nativos para Intel y Apple Silicon.' },
];

export const FAQS: readonly Faq[] = [
  { q: '¿Necesito cuenta de Microsoft?', a: 'Solo para jugar online en servidores premium. Klymon también soporta perfiles offline para un jugador y pruebas locales.' },
  { q: '¿Qué Java necesito?', a: 'Ninguno instalado a mano: el launcher descarga el runtime oficial de Mojang según tu versión de Minecraft.' },
  { q: '¿Es gratis? ¿Es de código abierto?', a: 'Sí a ambas: Klymon tiene licencia MIT. La progresión y los cosméticos son locales y gratuitos, sin tienda de pago.' },
  { q: '¿Funciona sin internet?', a: 'El juego y el cliente sí, una vez instalado todo. La API de cuentas es opcional y nunca bloquea el juego.' },
  { q: '¿Puedo usar mis mods y modpacks?', a: 'Sí: instala desde Modrinth y CurseForge, importa archivos .jar/.zip o instala y exporta modpacks .mrpack.' },
  { q: '¿Dónde reporto un error?', a: 'En los Issues del repositorio de GitHub, con el bloque de diagnóstico que copia el diálogo de crash.' },
];

export const NAV_LINKS: ReadonlyArray<{ href: string; label: string }> = [
  { href: '#features', label: 'Características' },
  { href: '#client', label: 'Cliente' },
  { href: '#compare', label: 'Comparativa' },
  { href: '#download', label: 'Descargar' },
  { href: '#faq', label: 'FAQ' },
];
