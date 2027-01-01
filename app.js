// Los SeiKes: pantallas. Las reglas del hato están en datos.js y el mapa en mapa.js.
import * as D from './datos.js';
import { montarMapa } from './mapa.js';
import { crearSync } from './sync.js';
import { crearPaquetes } from './paquetes.js';
import { crearAvisos } from './avisos.js';

const E = D.crearEstado();
const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const vista = $('#vista'), capasEl = $('#capas'), avisos = $('#avisos'), nav = $('#nav'), archivo = $('#archivo');
const S = { tab: 'inicio', q: '', cat: 'finca', capas: [], quien: '', leido: false, visto: false, luego: false, zona: '' };
let corte = '', GM = { w: 1500, h: 2400, z: {} };
const TABS_OK = ['inicio', 'hato', 'partos', 'potreros'];
const HOJA = document.documentElement.dataset.hoja || ''; // dirección de la hoja; vacío = versión de prueba
const IPHONE = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1), CELULAR = IPHONE || /Android/.test(navigator.userAgent);
const instalada = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
// En iPhone la app instalada no comparte nada con Safari y se abre sin la clave que iba en el enlace. Lo único que iOS le copia al instalarla son las cookies: la clave va ahí y se borra apenas se usa.
const invita = () => decodeURIComponent((document.cookie.match(/(?:^|; )seikes_invita=([^;]*)/) || [])[1] || ''), ponInvita = c => { document.cookie = `seikes_invita=${encodeURIComponent(c)}; path=${location.pathname.replace(/[^/]*$/, '')}; max-age=${c ? 86400 : 0}; SameSite=Strict${location.protocol === 'https:' ? '; Secure' : ''}`; };

const I = {
  casa: '<path d="M3.500 11 12 4l8.500 7M6 9.500V19a1 1 0 0 0 1 1h3.500v-5.500h3V20H17a1 1 0 0 0 1-1V9.500"/>',
  vaca: '<path d="M8.2 7.6C6.200 8.400 3.600 7.800 2.500 5.600c1.900-.6 4.100-.2 5.300 1M15.800 7.600c2 .8 4.600.2 5.700-2-1.900-.6-4.100-.2-5.300 1"/><path d="M7.800 6.600C8.900 5.300 10.300 4.700 12 4.700s3.100.6 4.200 1.900c.5 3.200-.2 5.400-.9 7.400H8.700c-.7-2-1.400-4.200-.9-7.400z"/><path d="M8.700 14h6.600c1 .6 1.500 1.500 1.500 2.600 0 2-1.900 3.400-4.800 3.400s-4.800-1.400-4.800-3.400c0-1.100.5-2 1.500-2.600zM10.300 17h.01M13.700 17h.01"/>',
  calendario: '<path d="M4 6.500A1.500 1.500 0 0 1 5.500 5h13A1.500 1.500 0 0 1 20 6.500v12a1.500 1.500 0 0 1-1.500 1.500h-13A1.500 1.500 0 0 1 4 18.500zM4 10h16M8 3v4M16 3v4"/>',
  cerca: '<path d="M5 20V7l1.800-2.500L8.600 7v13M15.400 20V7l1.800-2.500L19 7v13M2.500 10.500H5M8.600 10.500h6.800M19 10.500h2.500M2.500 15.500H5M8.600 15.500h6.800M19 15.500h2.500"/>',
  ajustes: '<path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="2.600"/><circle cx="8" cy="17" r="2.600"/>', suma: '<path d="M12 5v14M5 12h14"/>', menos: '<path d="M5 12h14"/>',
  jeringa: '<path d="m17.500 3 3.500 3.500M19.200 4.800 16 8M13 5.500l5.500 5.500M14.500 7l-8 8v2.500H9l8-8M6.500 17.500 3 21M11 10.500l1.500 1.500M8.700 12.800l1.500 1.500"/>',
  huella: '<path d="M11 4.500C7.500 6 6 10 6.400 15c.2 2.700 1.200 4.500 2.500 4.500s2.100-1.800 2.100-4.500zM13 4.500c3.500 1.500 5 5.500 4.600 10.500-.2 2.700-1.200 4.500-2.500 4.500S13 17.700 13 15z"/>',
  monta: '<path d="M12 20S4 15.200 4 9.300A4.300 4.300 0 0 1 12 7a4.300 4.300 0 0 1 8 2.300C20 15.200 12 20 12 20z"/>',
  venta: '<path d="M12 3v18M16.500 7.800C16 6.200 14.300 5.400 12 5.400c-2.600 0-4.400 1.200-4.400 3.100 0 4.500 9 2.300 9 7 0 2-2 3.300-4.600 3.300-2.500 0-4.300-1-4.700-2.900"/>',
  cruz: '<path d="M12 3v18M7 8.500h10"/>', nota: '<path d="m4 20 1-4.500L16.500 4l3.500 3.500L8.500 19zM14 6.500l3.500 3.500"/>', lupa: '<circle cx="11" cy="11" r="6.500"/><path d="m16 16 4.500 4.500"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>', atras: '<path d="m15 5-7 7 7 7"/>', ok: '<path d="m5 12.500 4.500 4.500L19 7.500"/>', mover: '<path d="M4 12h15M13 6l6 6-6 6"/>', sigue: '<path d="m9 5 7 7-7 7"/>',
  pin: '<path d="M12 21s7-6.300 7-11.500A7 7 0 0 0 5 9.500C5 14.700 12 21 12 21z"/><circle cx="12" cy="9.700" r="2.500"/>', encuadre: '<path d="M7 3v14h14M3 7h14v14"/>', camara: '<path d="M4 8.500A1.500 1.500 0 0 1 5.500 7H8l1.500-2.500h5L16 7h2.500A1.500 1.500 0 0 1 20 8.500v9a1.500 1.500 0 0 1-1.500 1.500h-13A1.500 1.500 0 0 1 4 17.500z"/><circle cx="12" cy="12.800" r="3.300"/>',
  compartir: '<path d="M12 14.500V3.500M8 7l4-4 4 4M8.500 10.500H6.500A1.500 1.500 0 0 0 5 12v7a1.500 1.500 0 0 0 1.500 1.500h11A1.500 1.500 0 0 0 19 19v-7a1.500 1.500 0 0 0-1.500-1.500h-2"/>', agregar: '<rect x="3.500" y="3.500" width="17" height="17" rx="4.500"/><path d="M12 8v8M8 12h8"/>', puntos: '<circle cx="12" cy="5.5" r=".700" fill="currentColor"/><circle cx="12" cy="12" r=".700" fill="currentColor"/><circle cx="12" cy="18.5" r=".700" fill="currentColor"/>', puntitos: '<circle cx="5.5" cy="12" r=".700" fill="currentColor"/><circle cx="12" cy="12" r=".700" fill="currentColor"/><circle cx="18.5" cy="12" r=".700" fill="currentColor"/>', rayitas: '<path d="M4 6.500h16M4 12h16M4 17.500h9"/>',
  campana: '<path d="M10.268 21a2 2 0 0 0 3.464 0M3.262 15.326A1 1 0 0 0 4 17h16a1 1 0 0 0 .74-1.673C19.410 13.956 18 12.499 18 8A6 6 0 0 0 6 8c0 4.499-1.411 5.956-2.738 7.326"/>',
  mic: '<path d="M12 19v3M19 10v2a7 7 0 0 1-14 0v-2"/><rect x="9" y="2" width="6" height="13" rx="3"/>', ojo: '<path d="M2.062 12.348a1 1 0 0 1 0-.696 10.750 10.750 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.750 10.750 0 0 1-19.876 0"/><circle cx="12" cy="12" r="3"/>',
  centro: '<circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="1.200"/><path d="M12 2.500V6M12 18v3.500M2.500 12H6M18 12h3.500"/>',
};
I.sincro = '<path d="M3 12a9 9 0 0 1 9-9 9.750 9.750 0 0 1 6.740 2.740L21 8M21 3v5h-5M21 12a9 9 0 0 1-9 9 9.750 9.750 0 0 1-6.740-2.740L3 16M8 16H3v5"/>'; I.libro = '<path d="M12 7v14M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z"/>';
const ico = k => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${I[k]}</svg>`;
const T = { // un trazo por cada cosa que se registra
  tratamiento: '<path d="m18 2 4 4M17 7l3-3M19 9 8.700 19.300c-1 1-2.500 1-3.400 0l-.6-.6c-1-1-1-2.500 0-3.400L15 5M9 11l4 4M5 19l-3 3M14 4l6 6"/>',
  parto: '<path d="M6 20v-7.200L4.400 11.600l-1.700-.2a.9.900 0 0 1-.7-1.300l1.500-3c.4-.8 1.200-1.200 2-1.100l2.100.3c1 .1 1.800.8 2.100 1.700L10.200 9.300h7.300A2.500 2.500 0 0 1 20 11.800V20h-2.800v-4.600H8.800V20zM7.600 6.300c0-1.300.9-2.200 2.500-2.300 0 1.400-.6 2.300-1.700 2.800M20 11.800c1.100.4 1.700 1.300 1.700 2.500v2.200"/>',
  monta: I.monta, venta: '<rect x="2.500" y="6" width="19" height="12" rx="2.200"/><circle cx="12" cy="12" r="2.500"/><path d="M6 12h.01M18 12h.01"/>',
  mover: '<path d="M3 20V6.500l1.500-2 1.500 2V20zM18 20V6.500l1.500-2 1.500 2V20zM9 12.500h6M12.500 10l2.500 2.500-2.500 2.500"/>',
  fumigar: '<path d="M3.500 10A2.500 2.500 0 0 1 6 7.500h4A2.500 2.500 0 0 1 12.500 10v8a2.500 2.500 0 0 1-2.500 2.500H6A2.500 2.500 0 0 1 3.500 18zM6.500 7.500V4.500h3v3M3.500 13h9M12.500 17c4 0 2.500-6 5-9M16 6.500 19 9M20.500 5.500h.01M21.500 9h.01M18.500 3.500h.01"/>',
  animal: '<path d="M6.300 9.700c-1.700.6-3.800.1-4.800-1.700 1.600-.5 3.400-.2 4.500.8M12.700 9.700c1.700.6 3.800.1 4.800-1.700-1.600-.5-3.400-.2-4.500.8M6 8.800c.9-1.100 2.100-1.600 3.500-1.600s2.600.5 3.500 1.600c.5 2.700-.1 4.500-.8 6.200H6.800C6.100 13.300 5.500 11.500 6 8.800zM6.800 15h5.400c.8.500 1.300 1.300 1.300 2.200 0 1.700-1.600 2.800-4 2.800s-4-1.100-4-2.800c0-.9.500-1.700 1.300-2.200zM19.500 2.500v5M17 5h5"/>',
  labor: '<path d="M21.560 4.560a1.500 1.500 0 0 1 0 2.122l-.47.47a3 3 0 0 1-4.212-.03 3 3 0 0 1 0-4.243l.44-.44a1.500 1.500 0 0 1 2.121 0zM3 22a1 1 0 0 1-1-1v-3.586a1 1 0 0 1 .293-.707l3.355-3.355a1.205 1.205 0 0 1 1.704 0l3.296 3.296a1.205 1.205 0 0 1 0 1.704l-3.355 3.355a1 1 0 0 1-.707.293zM9 15l7.879-7.878"/>',
  'Guadañar': '<path d="M4.500 21 13 4.500M7.400 15.400l3 1.500M13 4.500c3.800-1.900 7.600.4 8.500 5.500-2.400-2.700-5.400-3.500-9.600-3.300M9.500 11.300l2.700 1.400"/>',
  'Motosierra': '<path d="M2.500 11.500h7v8h-6a1 1 0 0 1-1-1zM9.500 13.300h9.700a2.200 2.200 0 0 1 0 4.400H9.500M4.300 11.500V9a1.500 1.500 0 0 1 1.500-1.500h3.700v4M12 13.300v-1.400M15 13.300v-1.400M18 13.300v-1.400M12 19.100v-1.400M15 19.100v-1.400M18 19.100v-1.400M5 15.500h2"/>',
  'Cercas': '<path d="M4 3 2 5v15c0 .6.4 1 1 1h2c.6 0 1-.4 1-1V5ZM6 8h4M6 18h4M12 3l-2 2v15c0 .6.4 1 1 1h2c.6 0 1-.4 1-1V5ZM14 8h4M14 18h4M20 3l-2 2v15c0 .6.4 1 1 1h2c.6 0 1-.4 1-1V5Z"/>',
  'Sembrar': '<path d="M14 9.536V7a4 4 0 0 1 4-4h1.500a.5.500 0 0 1 .5.500V5a4 4 0 0 1-4 4 4 4 0 0 0-4 4c0 2 1 3 1 5a5 5 0 0 1-1 3M4 9a5 5 0 0 1 8 4 5 5 0 0 1-8-4M5 21h14"/>',
  pago: '<path d="M11 15h2a2 2 0 1 0 0-4h-3c-.6 0-1.100.2-1.400.6L3 17M7 21l1.600-1.400c.3-.4.8-.6 1.400-.6h4c1.100 0 2.100-.4 2.800-1.200l4.600-4.400a2 2 0 0 0-2.750-2.910l-4.200 3.900M2 16l6 6"/><circle cx="16" cy="9" r="2.900"/><circle cx="6" cy="5" r="3"/>',
  lluvia: '<path d="M4 14.899A7 7 0 1 1 15.710 8h1.790a4.500 4.500 0 0 1 2.500 8.242M16 14v6M8 14v6M12 16v6"/>', tarde: '<path d="M12 9V3M15 6l-3 3-3-3M16 17a4 4 0 0 0-8 0M19.070 9.930l-1.410 1.410M2 17h2M20 17h2M22 21H2M4.930 9.930l1.410 1.410"/>',
  danado: '<path d="M14.700 6.300a1 1 0 0 0 0 1.400l1.600 1.600a1 1 0 0 0 1.400 0l3.106-3.105c.32-.322.863-.22.983.218a6 6 0 0 1-8.259 7.057l-7.910 7.910a1 1 0 0 1-2.999-3l7.910-7.910a6 6 0 0 1 7.057-8.259c.438.12.54.662.219.984z"/>', otroM: '<path d="M2.992 16.342a2 2 0 0 1 .094 1.167l-1.065 3.290a1 1 0 0 0 1.236 1.168l3.413-.998a2 2 0 0 1 1.099.092 10 10 0 1 0-4.777-4.719M8 12h.01M12 12h.01M16 12h.01"/>',
  encargo: '<rect width="8" height="4" x="8" y="2" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2M12 11h4M12 16h4M8 11h.01M8 16h.01"/>',
  ido: '<path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8M3 10a2 2 0 0 1 .709-1.528l7-6a2 2 0 0 1 2.582 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  muerte: '<path d="M10 3.500h4v4.700h4.200v4H14v8.300h-4v-8.300H5.800v-4H10z"/>', nota: '<path d="M13.400 3H6.500a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2v-6.500M2.500 7.500h4M2.500 12h4M2.500 16.500h4M20.900 5.900a1.500 1.500 0 0 0-2.800-2.200L13 8.900l-1 3.600 3.600-1z"/>',
};
const dibujoL = t => dibujo(t === 'Fumigar' ? 'fumigar' : T[t] && D.LABORES.includes(t) ? t : 'labor');
const deFamilia = n => FAMILIA.find(f => f[1] === n);
const dibujo = (k, por) => { const f = por && deFamilia(por); return `<span class="dib d-${k.replace(/\W/g, '')}"><svg class="i" viewBox="0 0 24 24" aria-hidden="true">${T[k]}</svg>${f ? `<span class="quien-r">${cara(f[0])}<span class="sr">Registró ${por}. </span></span>` : ''}</span>`; };
// fondo: fotos de la finca en HD y sin retocar; sale la siguiente cada vez que se abre. [foto, posición en vertical, posición en horizontal]
const FONDOS = [['monte', '80% 50%', '50% 50%'], ['a50', '45% 50%', '50% 30%']], ancha = matchMedia('(orientation:landscape) and (min-width:760px)'); let fondo = 'monte';
function ponerFondo(vale = () => true) {
  const ids = FONDOS.map(f => f[0]); let i; try { i = ids.indexOf(localStorage.getItem('fondo')); } catch { i = Math.floor(Math.random() * ids.length); }
  do i = (i + 1) % ids.length; while (!vale(ids[i])); fondo = ids[i];
  try { localStorage.setItem('fondo', fondo); } catch { /* nada */ } pintarFondo();
}
function pintarFondo() { const f = $('#fondo'), [k, v, h] = FONDOS.find(x => x[0] === fondo); f.onerror = () => { f.onerror = null; f.style.objectPosition = FONDOS[0][ancha.matches ? 2 : 1]; f.src = 'graficos/f-monte.webp'; }; f.style.objectPosition = ancha.matches ? h : v; f.src = `graficos/${ancha.matches ? 'h' : 'f'}-${k}.webp`; }
ancha.addEventListener('change', pintarFondo); ponerFondo();

// ---------- guardado en este dispositivo ----------
const memoria = new Map();
let bd = null;
const abrirBD = () => bd ??= new Promise(r => {
  try { const q = indexedDB.open('seikes', 1); q.onupgradeneeded = () => q.result.createObjectStore('kv'); q.onsuccess = () => r(q.result); q.onerror = q.onblocked = () => r(null); setTimeout(() => r(null), 3000); } catch { r(null); }
});
async function leer(k) { const b = await abrirBD(); if (!b) return memoria.get(k); return new Promise(r => { try { const q = b.transaction('kv').objectStore('kv').get(k); q.onsuccess = () => r(q.result); q.onerror = () => r(memoria.get(k)); } catch { r(memoria.get(k)); } }); }
async function escribir(k, v) { memoria.set(k, v); const b = await abrirBD(); if (!b) return; try { const t = b.transaction('kv', 'readwrite').objectStore('kv'); v === undefined ? t.delete(k) : t.put(v, k); } catch { /* queda en memoria */ } }
let cambios = [], base0;
const sesion = () => ({ tab: S.tab, q: S.q, cat: S.cat, capas: S.capas, quien: S.quien, leido: S.leido, visto: S.visto, luego: S.luego });
let tSesion; const anotarSesion = () => { clearTimeout(tSesion); try { localStorage.setItem('seikes.sesion', JSON.stringify({ t: Date.now(), ...sesion() })); } catch { /* sin espacio */ } };
function recordar() { clearTimeout(tSesion); tSesion = setTimeout(anotarSesion, 300); }
addEventListener('pagehide', () => { if (base0) anotarSesion(); });

const anotar = ops => { if (HOJA) return Y.encolar(ops); cambios.push(...ops); escribir('prueba', cambios); };
function guardar(ops, texto, hasta = 0, sigue) {
  const inversa = D.registrar(E, ops); anotar(ops);
  if (sigue) { while (S.capas.length > hasta) quitar(); pintar(); return abrir(sigue); } // sin soltar el historial: cerrar todo y abrir enseguida confunde al botón Atrás
  cerrarHasta(hasta); pintar(); tostada(texto, inversa);
}
let tTost;
function tostada(texto, inversa) {
  clearTimeout(tTost);
  avisos.innerHTML = `<div class="tostada"><p>${esc(texto)}</p>${inversa?.length ? '<button data-a="deshacer">Deshacer</button>' : ''}</div>`;
  avisos.inversa = inversa; tTost = setTimeout(() => { avisos.innerHTML = ''; }, inversa?.length ? 7000 : 3000);
}

// ---------- piezas ----------
const arete = (a, c = '') => `<span class="arete ${c} ${a.estado !== 'finca' ? 'gris' : ''}">${a.num}</span>`;
const marcoDe = u => { const m = /#m=([\d.]+),([\d.]+),([\d.]+),([\d.]+)$/.exec(u || ''); return m && m.slice(1).map(Number); };
function img(u, v = '') {
  const m = v && marcoDe(u), p = !marcoDe(u) && /^(prueba\/fotos\/\d+)\.webp$/.exec(u);
  return m ? `<img class="enc" style="width:${100 / m[2]}%;left:${-m[0] / m[2] * 100}%;top:${-m[1] / m[2] * 100}%" src="${esc(u)}" alt="" loading="lazy" decoding="async">` : `<img src="${esc(p && v ? `${p[1]}-${v}.webp` : u)}" alt="" loading="lazy" decoding="async">`;
}
const imagen = (a, v = 't') => { const u = a.fotoNueva || E.fotos.get(a.id); return u ? img(u, v) : `<span class="sinfoto">${ico('vaca')}</span>`; };
const marcoFoto = u => marcoDe(u) || base0.marcos?.[/^prueba\/fotos\/(\d+)/.exec(u || '')?.[1]]; // esquina, lado y proporción
const proporcion = a => marcoFoto(E.fotos.get(a.id))?.[3] || 1.33;
const foto = (a, c = '', v = 'c') => `<span class="foto"><span class="m">${imagen(a, v)}</span>${arete(a, c)}</span>`;
const nom = a => esc(D.nombre(E, a));
const ev = (a, tipo) => D.eventosDe(E, a.id).filter(e => e.tipo === tipo).sort((x, y) => x.fecha < y.fecha ? 1 : -1)[0];
const parto1 = a => { const p = D.proximo(E, a); return p && { ...p, faltan: D.dias(D.hoy(), p.fecha) }; };
function linea(a) {
  if (a.estado === 'vendido') { const v = ev(a, 'Venta'); return v?.fecha ? `Se vendió el ${D.fecha(v.fecha)}` : 'Se vendió'; }
  if (a.estado === 'muerto') { const m = ev(a, 'Muerte'); return m?.fecha ? `Murió el ${D.fecha(m.fecha)}` : 'Murió'; }
  const c = D.categoria(E, a), p = D.partosDe(E, a.id).at(-1);
  return p ? `${c}, parió ${D.hace(p.fecha)}` : `${c}, ${D.edad(a.nac)}`;
}
const sinAno = f => D.fecha(f).replace(/ \d{4}$/, '');
const tarjeta = a => { const p = a.estado === 'finca' ? parto1(a) : null; return `<button class="tarjeta" data-a="ficha" data-id="${a.id}"><span class="foto"><span class="m">${imagen(a)}</span></span><span class="t-pie"><span class="t-n">${arete(a)}<b>${nom(a)}</b></span><span class="t-l">${linea(a)}</span>${p && p.faltan <= 30 && p.faltan >= -60 ? `<span class="cinta-p">Parto hacia el ${sinAno(p.fecha)}</span>` : ''}</span></button>`; };
const mini = (a, sub = linea(a)) => `<button data-a="ficha" data-id="${a.id}">${foto(a, 'c')}<b>${nom(a)}</b><span class="sub">${esc(sub)}</span></button>`;
const GRUPOS = [['Vaca', 'Vacas', c => c === 'Vaca'], ['Vacona', 'Vaconas', c => c === 'Vacona'], ['macho', 'Toros y toretes', c => c[0] === 'T' && !c.startsWith('Terner')], ['cria', 'Crías', c => c.startsWith('Terner')]];
const enGrupo = (a, g) => GRUPOS.find(x => x[0] === g)[2](D.categoria(E, a));

// ---------- secciones ----------
const TABS = [['inicio', 'Inicio', 'casa'], ['hato', 'Animales', 'vaca'], null, ['partos', 'Partos', 'calendario'], ['potreros', 'Potreros', 'cerca']];
function pintarNav() {
  nav.innerHTML = TABS.map(t => t ? `<button data-a="tab" data-id="${t[0]}" ${S.tab === t[0] ? 'aria-current="page"' : ''}><span class="ib">${ico(t[2])}</span>${t[1]}</button>` : `<button class="mas-g" data-a="registrar"><span class="ib">${ico('suma')}</span>Registrar</button>`).join('');
}
const cabeza = (titulo, fondo, resto = '', clase = '') => `<header class="cab ${clase}" style="--img:url(graficos/${fondo}.webp)"><div class="cab-in"><h1>${titulo}</h1>${resto}</div></header>`;
let mapaP = null; // el mapa de la pantalla Potreros

// Trabajador: su celular entra con otro enlace. La familia puede ver su pantalla con "Ver cómo lo ve él".
const esTrab = () => !!Y.S.base?.trabajador, trab = () => S.vista || Y.S.base?.trabajador || '';
function pintar() { if (trab()) { document.body.dataset.tab = 'labor'; mapaP = null; vLabores(); return recordar(); } document.body.dataset.tab = S.tab; mapaP = null; pintarNav(); ({ inicio: vInicio, hato: vHato, partos: vPartos, potreros: vPotreros })[S.tab](); recordar(); }

// ---------- conexión con la hoja ----------
const Y = crearSync({ leer, escribir, alCambiar: que => { if (que === 'estado') { const [a, b] = estadoY(); const x = $('#estado-y'), y = $('#estado-l'); if (x) x.innerHTML = a; if (y) y.textContent = b; return; } if (que === 'datos') rehacer(); ponerFotos(); if (!S.capas.length && !document.body.classList.contains('tapada')) { const h = scrollY; pintar(); scrollTo(0, h); } } });
function estadoY() {
  const n = Y.S.cola.length, h = Y.S.hora ? new Date(Y.S.hora).toLocaleTimeString('es-EC', { hour: '2-digit', minute: '2-digit' }) : '';
  return { listo: ['<i class="punto verde"></i>Al día', esTrab() ? 'Todo lo que anotó ya se envió' : `Todo está en la hoja. Última actualización: ${h}`], enviando: ['<i class="punto ambar"></i>Enviando', `Enviando ${D.n(n, 'cambio', 'cambios')} a la hoja…`], sinred: [`<i class="punto rojo"></i>${n ? `${n} por enviar` : 'Sin internet'}`, n ? `${D.n(n, 'cambio guardado', 'cambios guardados')} en este celular. Se enviarán solos cuando haya internet.` : esTrab() ? 'Sin internet. Puede anotar igual y se envía después' : 'Sin internet. Puedes registrar igual; se enviará después.'], espera: ['<i class="punto ambar"></i>Esperando', 'Otro celular está guardando. Se intenta de nuevo en unos segundos.'], hoja: ['<i class="punto rojo"></i>Revisar', `La hoja no se pudo leer. ${Y.S.detalle}`], clave: ['<i class="punto rojo"></i>Clave', esTrab() ? 'Este enlace ya no funciona. Pida uno nuevo a la familia.' : 'La clave de la familia cambió. Vuelve a escribirla.'] }[Y.S.estado] || ['<i class="punto ambar"></i>Abriendo', 'Abriendo los datos…'];
}
const FIJAS = new Map(); // fotos que vienen con la app
const NADA = { animales: [], eventos: [], turnos: [], potreros: [], productos: [], razas: [] };
function rehacer() { if (!Y.S.base) return; const t = S.capas.length; D.cargar(E, { ...NADA, ...Y.S.base }); E.razas = Y.S.base.razas || []; try { D.registrar(E, Y.S.cola); } catch { /* se corrige al volver a leer la hoja */ } ponerFotos(); if (t && !['form', 'elegir', 'ubicar', 'cual'].includes(S.capas.at(-1).tipo)) repintar(); }
function ponerFotos() { if (!HOJA) return; E.fotos = new Map([...FIJAS, ...Y.fotos]); }

// ---------- inicio ----------
const mayus = t => t.charAt(0).toUpperCase() + t.slice(1);
const filaToca = g => `<li><button data-a="toca" data-id="${esc(g.clave)}">${dibujo('tratamiento')}<span><b>${esc(g.que)}</b><span class="sub">${esc(mayus(D.quienes(E, g.ids)))}. ${cuando(g.faltan)}</span></span><time>${sinAno(g.fecha)}<span>${g.fecha.slice(0, 4)}</span></time></button></li>`;
const zonasLibres = () => Object.keys(GM.z).filter(z => !D.potreroEn(E, z));
const vistaPotrero = (p, con) => p?.zona ? `graficos/z-${p.zona}${con ? 1 : 0}.webp` : '';
function vInicio() {
  const F = D.enFinca(E), g = k => F.filter(a => enGrupo(a, k)).length, t = D.turnoActual(E), p = t && pot(t.potrero), d = t && D.dias(t.ingreso, D.hoy());
  const L = F.filter(a => a.sexo === 'H').map(a => ({ a, p: parto1(a) })).filter(x => x.p && x.p.faltan <= 60).sort((x, y) => Math.abs(x.p.faltan) - Math.abs(y.p.faltan));
  const R = D.recientes(E, 5), Y = D.porAno(E)[0], libres = zonasLibres().length, SA = D.sanidad(E), H = D.porHacer(E), W = conDias(), toca = W.some(w => D.tocaPago(E, w)?.ya), dt = W.length ? `<section class="sec"><h2>Días trabajados</h2>${W.map(tarjetaDias).join('')}</section>` : ''; // el día de pago sale arriba
  vista.innerHTML = `<section class="portal"><h1 class="sr">Los SeiKes</h1>${quien() ? `<button class="yo" data-a="perfiles" aria-label="Eres ${esc(S.quien)}. Cambiar de perfil">${cara(quien()[0])}<span>${esc(S.quien)}</span></button>` : '<span></span>'}${HOJA ? `<button class="yo est" id="estado-y" data-a="sincro">${estadoY()[0]}</button>` : ''}<button class="redondo ancho" data-a="mas">Menú</button>${E.animales.get(fondo) ? `<button class="esta" data-a="ficha" data-id="${fondo}">${arete(E.animales.get(fondo), 'c')}<span>${nom(E.animales.get(fondo))}</span></button>` : ''}</section>
  <div class="vidrios" role="group" aria-label="Animales en la finca">${[['finca', 'Total', F.length], ['Vaca', 'Vacas', g('Vaca')], ['Vacona', 'Vaconas', g('Vacona')], ['macho', 'Machos', g('macho')], ['cria', 'Crías', g('cria')]].map(([k, x, c]) => `<button data-a="veren" data-id="${k}"><span>${x}</span><b>${c}</b></button>`).join('')}</div>
  <div class="hoja"><div class="zona">
    ${S.leido || HOJA ? '' : `<div class="nota-prueba"><p>Estás probando con los datos del ${D.fecha(corte)}. Lo que registres aquí todavía no llega a tu hoja de Google.</p><button data-a="leido">Entendido</button></div>`}
    ${libres && libres === Object.keys(GM.z).length ? `<button class="ubica" data-a="ubicar"><span><b>¿Cuál es cada potrero?</b>Elige su nombre en el mapa. Se hace una sola vez.</span>${ico('sigue')}</button>` : ''}
    <section class="donde"><div class="d-img" style="--img:url(${vistaPotrero(p, true) || 'graficos/cab-hato.webp'})"></div><div class="d-pie"><div><p>${t ? 'El ganado está en' : 'El ganado no está asignado a un potrero'}</p>${t ? `<h2>${esc(nomP(p))}</h2><p>${d > D.PASTOREO.rojo ? `<b class="punto rojo">${D.n(d, 'día', 'días')} ahí</b>` : `<b class="punto verde">${d < 1 ? 'Entró hoy' : `${D.n(d, 'día', 'días')} ahí`}</b>`} ${d < 1 ? '' : `<span>desde el ${D.fecha(t.ingreso)}</span>`}</p>` : ''}</div><button class="btn" data-a="form" data-f="mover">Mover</button></div></section>
    ${toca ? dt : ''}
    ${estadoAviso() === 'puede' && !avisoLuego() ? `<div class="avisa"><span class="dib">${ico('campana')}</span><div><b>Avisos en este celular</b><p>Te llegan aunque la app esté cerrada: partos cerca, vacunas y desparasitación.</p><p class="a-b"><button class="btn si" data-a="avisar">Activar avisos</button><button data-a="avisoNo">Ahora no</button></p></div></div>` : ''}
    ${L.length ? `<section class="sec"><div class="sec-t"><h2>Partos por confirmar</h2><button data-a="tab" data-id="partos">Ver todos</button></div><div class="tira">${L.slice(0, 8).map(({ a, p }) => `<button class="aten" data-a="ficha" data-id="${a.id}"><span class="cir">${imagen(a, 'c')}</span>${arete(a, 'c')}<b>${nom(a)}</b><span class="sub">${sinAno(p.fecha)}</span><span class="pil ${p.faltan < 0 ? 'rojo' : 'ambar'}">${p.faltan < 0 ? `${p.faltan === -1 ? 'Pasó' : 'Pasaron'} ${D.n(-p.faltan, 'día', 'días')}` : p.faltan ? `${p.faltan === 1 ? 'Falta' : 'Faltan'} ${D.n(p.faltan, 'día', 'días')}` : 'Es hoy'}</span></button>`).join('')}</div></section>` : ''}
    <section class="sec"><div class="sec-t"><h2>Vacunas y desparasitación</h2>${SA.length > 3 ? '<button data-a="tocas">Ver todas</button>' : ''}</div>${SA.length ? `<ul class="ult toca">${SA.slice(0, 3).map(filaToca).join('')}</ul>` : '<div class="vacio-c"><p>Registra la primera y desde ahí la app lleva la cuenta: aquí saldrá cuándo toca la siguiente.</p><button class="btn" data-a="form" data-f="tratamiento">Registrar</button></div>'}</section>
    ${toca ? '' : dt}
    ${H.length ? `<section class="sec"><div class="sec-t"><h2>Por hacer</h2>${E.trabajadores.length ? '<button data-a="form" data-f="encargo">Encargar</button>' : ''}</div>${listaHacer(H, 4)}</section>` : ''}
    ${E.trabajos.size ? `<section class="sec"><div class="sec-t"><h2>Trabajos</h2><button data-a="trabajos">Ver todos</button></div><ul class="ult toca">${D.trabajosDe(E).slice(0, 3).map(filaTrab).join('')}</ul></section>` : ''}
    <section class="sec"><h2>Lo último que se registró</h2><ul class="ult">${R.map(x => `<li>${dibujo(DIBUJO[x.tipo], x.lista[0].por)}<span><b>${resumen(x)}</b><span class="sub">${[detalleR(x), x.lista[0].por && !deFamilia(x.lista[0].por) && `Registró ${esc(x.lista[0].por)}`].filter(Boolean).join('. ')}</span></span><time>${sinAno(x.fecha)}<span>${x.fecha.slice(0, 4)}</span></time></li>`).join('')}</ul></section>
    ${Y ? `<section class="sec"><div class="sec-t"><h2>${String(Y.ano) === D.hoy().slice(0, 4) ? `Este año, ${Y.ano}` : `En ${Y.ano}`}</h2><button data-a="opcion" data-id="cuentas">Ver cuentas</button></div><div class="tres"><p><b>${Y.nac}</b>${Y.nac === 1 ? 'nacido' : 'nacidos'}</p><p><b>${Y.ven}</b>${Y.ven === 1 ? 'vendido' : 'vendidos'}</p><p><b>${Y.usd ? D.dinero(Y.usd) : '$0'}</b>en ventas</p></div></section>` : ''}
  </div></div>`;
}
const DIBUJO = { Pago: 'pago', Tratamiento: 'tratamiento', Vacuna: 'tratamiento', Parto: 'parto', 'Pérdida': 'muerte', Monta: 'monta', Venta: 'venta', Muerte: 'muerte', Nota: 'nota', Potrero: 'mover', 'Fumigación': 'fumigar' };
function resumen({ tipo, lista: l }) {
  const a = E.animales.get(l[0].animal), k = new Set(l.map(e => e.animal || e.id)).size, uno = a ? nom(a) : '';
  return { Pago: `Se le pagó a ${esc(l[0].quien)}`, Tratamiento: k > 1 ? `Tratamiento a ${k} animales` : `Tratamiento a ${uno}`, Vacuna: k > 1 ? `Vacuna a ${k} animales` : `Vacuna a ${uno}`, Parto: k > 1 ? `${k} partos` : `Parió ${uno}`, 'Pérdida': `${uno} perdió la cría`, Monta: k > 1 ? `${k} montas` : `Monta de ${uno}`, Venta: k > 1 ? `Se vendieron ${k} animales` : `Se vendió ${uno}`, Muerte: k > 1 ? `Murieron ${k} animales` : `Murió ${uno}`, Nota: k > 1 ? `${k} notas` : `Nota de ${uno}`, Potrero: `El ganado pasó a ${esc(nomP(pot(l[0].potrero)))}`, 'Fumigación': `Se fumigó ${esc(nomP(pot(l[0].potrero)))}` }[tipo];
}
function detalleR({ tipo, lista: l }) {
  if (tipo === 'Fumigación') return esc(D.juntar(l[0].quimicos)); if (tipo === 'Pago') return D.cuantosDias((l[0].dias || []).reduce((t, x) => t + x[1], 0));
  if (tipo === 'Venta') { const t = l.reduce((s, e) => s + (Number(e.precio) || 0), 0); return t ? `Por ${D.dinero(t)}` : 'Sin precio anotado'; }
  if (tipo === 'Tratamiento' || tipo === 'Vacuna') return esc([...new Set(l.flatMap(e => e.detalle.split(' + ').map(x => x.replace(/ [\d,]+%| [\d,]+ ml/g, ''))))].slice(0, 3).join(', '));
  if (tipo === 'Parto') return l.map(e => E.animales.get(e.cria)).filter(Boolean).map(c => `${c.sexo === 'H' ? 'Hembra' : 'Macho'}, n.º ${c.num}`).join('; ');
  return esc(l[0].nota || '');
}

// ---------- animales ----------
function vHato() {
  const F = D.enFinca(E), otros = [...E.animales.values()];
  const chips = [['finca', 'En la finca', F.length], ...GRUPOS.map(g => [g[0], g[1], F.filter(a => enGrupo(a, g[0])).length]), ['vendido', 'Vendidos', otros.filter(a => a.estado === 'vendido').length], ['muerto', 'Muertos', otros.filter(a => a.estado === 'muerto').length]];
  vista.innerHTML = cabeza('Animales', 'cab-hato', `<label class="buscar">${ico('lupa')}<span class="sr">Buscar por nombre o número</span><input data-i="q" type="search" placeholder="Nombre o número de arete" autocomplete="off" enterkeyhint="search" value="${esc(S.q)}"></label>
    <div class="chips" role="group" aria-label="Filtrar animales">${chips.map(([k, t, c]) => `<button class="chip" data-a="cat" data-id="${k}" aria-pressed="${S.cat === k}">${t} <b>${c}</b></button>`).join('')}</div>`)
    + '<div class="hoja"><div class="zona"><div class="rejilla" id="rejilla"></div></div></div>';
  rejilla();
}
function rejilla() {
  const todos = [...E.animales.values()];
  const l = S.q.trim() ? todos.filter(a => D.busca(E, a, S.q)).sort((a, b) => (a.estado !== 'finca') - (b.estado !== 'finca') || a.num - b.num)
    : D.porNumero(S.cat === 'finca' ? D.enFinca(E) : S.cat === 'vendido' || S.cat === 'muerto' ? todos.filter(a => a.estado === S.cat) : D.enFinca(E).filter(a => enGrupo(a, S.cat)));
  $('#rejilla').innerHTML = l.map(tarjeta).join('') || `<div class="vacio" style="grid-column:1/-1"><b>${S.q ? 'Ningún animal coincide' : 'No hay animales aquí'}</b>${S.q ? 'Prueba con el número del arete, el nombre o el apodo.' : 'Elige otro grupo arriba.'}</div>`;
}

// ---------- partos ----------
const prueba = t => corte ? t : '';
const pista = p => { const t = Math.max(1, D.dias(p.desde, p.fecha)), v = D.dias(p.desde, D.hoy()); return `<span class="pista ${v > t ? 'tarde' : ''}"><i style="width:${Math.min(100, Math.max(3, v / t * 100))}%"></i></span>`; };
const cuando = d => d < 0 ? `<span class="aviso-r">${d === -1 ? 'Pasó' : 'Pasaron'} ${D.n(-d, 'día', 'días')}</span>` : d === 0 ? '<span class="aviso-a">Es hoy</span>' : `<span class="${d <= 30 ? 'aviso-a' : 'aviso-v'}">${d === 1 ? 'Falta' : 'Faltan'} ${D.n(d, 'día', 'días')}</span>`;
function vPartos() {
  const L = D.enFinca(E).filter(a => a.sexo === 'H').map(a => ({ a, p: parto1(a) })).filter(x => x.p).sort((x, y) => x.p.fecha < y.p.fecha ? -1 : 1);
  const fila = ({ a, p }) => `<li><button class="fila" data-a="ficha" data-id="${a.id}">${foto(a, 'c')}<span><b>${nom(a)}</b><span class="sub">Estimado para el ${D.fecha(p.fecha)}</span>${pista(p)}<span class="sub">${cuando(p.faltan)}</span></span></button></li>`;
  const sec = (t, d, l) => l.length ? `<section class="sec"><h2>${t}</h2>${d ? `<p>${d}</p>` : ''}<ul class="lista cols">${l.map(fila).join('')}</ul></section>` : '';
  const pr = D.primerosPartos(E), edadM = a => D.meses(a.nac, D.hoy());
  const vac = D.enFinca(E).filter(a => a.sexo === 'H' && a.nac && !D.partosDe(E, a.id).length && edadM(a) >= (pr?.min || 24) && !parto1(a)).sort((a, b) => a.nac < b.nac ? -1 : 1);
  const VA = D.enFinca(E).map(a => ({ a, v: a.sexo === 'H' && D.vacia(E, a) })).filter(x => x.v).sort((x, y) => x.v.fecha < y.v.fecha ? -1 : 1);
  const pas = L.filter(x => x.p.faltan < 0).length, pro = L.filter(x => x.p.faltan >= 0 && x.p.faltan <= 60).length;
  vista.innerHTML = cabeza('Partos', 'cab-partos', L.length ? `<p>${pas ? `${pas} con la fecha cumplida` : 'Ninguno atrasado'} y ${pro || 'ninguno'} en los próximos 60 días</p>` : '', 'alta') + `<div class="hoja"><div class="zona">${
    sec('Ya se cumplió la fecha', 'Toca cada una y di si ya parió o si no está preñada.' + prueba(' Con los datos de marzo, casi todas aparecen aquí.'), L.filter(x => x.p.faltan < 0))
    + sec('En los próximos 60 días', '', L.filter(x => x.p.faltan >= 0 && x.p.faltan <= 60)) + sec('Más adelante', '', L.filter(x => x.p.faltan > 60))
    + (VA.length ? `<section class="sec"><h2>No están preñadas</h2><p>Cuando las cubra el toro, registra la monta.</p><ul class="lista cols">${VA.map(({ a, v }) => `<li><button class="fila" data-a="ficha" data-id="${a.id}">${foto(a, 'c')}<span><b>${nom(a)}</b><span class="sub">Desde el ${D.fecha(v.fecha)}</span></span></button></li>`).join('')}</ul></section>` : '')
    + (vac.length ? `<section class="sec"><h2>Vaconas sin primer parto</h2><p>${pr ? `En tu hato, el primer parto ha sido entre los ${pr.min} y los ${pr.max} meses.` : ''}</p><ul class="lista cols">${vac.map(a => `<li><button class="fila" data-a="ficha" data-id="${a.id}">${foto(a, 'c')}<span><b>${nom(a)}</b><span class="sub">Tiene ${edadM(a)} meses${a.nacEst ? ' (edad estimada)' : ''}</span></span></button></li>`).join('')}</ul></section>` : '')
    || '<div class="vacio"><b>Todavía no hay partos que esperar</b>Registra una monta o un parto y aquí aparecerá la fecha estimada.</div>'}</div></div>`;
}

// ---------- potreros ----------
const pot = k => E.potreros.find(p => p.n === k), nomP = p => D.nombrePotrero(E, p);
const sinLugar = p => !p.zona && D.ubicados(E); // los demás ya están en el mapa y este no
const estadoP = p => { const t = D.turnoActual(E); if (t?.potrero === p.n) return { c: 'aqui', t: D.dias(t.ingreso, D.hoy()) < 1 ? 'El ganado entró hoy' : `Con ganado hace ${D.n(D.dias(t.ingreso, D.hoy()), 'día', 'días')}` }; const d = D.descanso(E, p.n), w = D.esperaDe(E, p.n); if (w) return { c: 'espera', d, t: `Fumigado, faltan ${D.n(w.faltan, 'día', 'días')} de espera` }; return { c: D.colorDescanso(d) || 'nada', d, t: d === null ? 'Sin registro de descanso' : d < 1 ? 'El ganado salió hoy' : `Descansa hace ${D.n(d, 'día', 'días')}` }; };
const pines = sel => Object.fromEntries(Object.keys(GM.z).map(z => { const p = D.potreroEn(E, z), e = p && estadoP(p); return [z, p ? { clase: `z-${e.c} ${sel === z ? 'z-sel' : ''}`, pin: e.c === 'aqui' ? `${ico('vaca')}` : String(p.n), aqui: e.c === 'aqui', nombre: `${nomP(p)}. ${e.t}` } : { clase: `z-libre ${sel === z ? 'z-sel' : ''}`, pin: '?', nombre: 'Potrero sin nombre todavía' }]; }));
function vPotreros() {
  const t = D.turnoActual(E), libres = zonasLibres().length, todas = Object.keys(GM.z).length;
  const L = E.potreros.filter(p => p.n !== t?.potrero).map(p => ({ ...p, d: D.descanso(E, p.n) })).sort((a, b) => (b.d ?? 1e9) - (a.d ?? 1e9)), act = t && pot(t.potrero);
  const mini = p => p.zona ? `<img src="graficos/z-${p.zona}${p.n === t?.potrero ? 1 : 0}.webp" alt="" loading="lazy" decoding="async"><i>${p.n}</i>` : `<b>${p.n}</b>`;
  const fila = p => { const e = estadoP(p); return `<li><button class="pot" data-a="potrero" data-id="${p.n}"><span class="mi">${mini(p)}</span><b>${esc(nomP(p))}${sinLugar(p) ? '<small>Sin lugar en el mapa</small>' : ''}</b><span class="d ${{ verde: 'aviso-v', ambar: 'aviso-a', rojo: 'aviso-r', espera: 'aviso-r' }[e.c] || ''}">${e.c === 'aqui' ? 'Con ganado' : e.c === 'espera' ? 'Fumigado' : e.d === null ? 'sin registro' : D.n(e.d, 'día', 'días')}</span><span class="regla">${e.c === 'aqui' ? '<i class="aqui" style="width:100%"></i>' : `<i class="${D.colorDescanso(e.d)}" style="width:${Math.min(100, (e.d ?? 0) / .7)}%"></i><u style="left:14.300%"></u><u style="left:50%"></u>`}</span></button></li>`; };
  vista.innerHTML = `<section class="mapa-caja"><div class="mapa" id="mapa"></div><header class="sobre"><h1>Potreros</h1></header><div class="zoom"><button data-a="zoom" data-v="1.6" aria-label="Acercar">${ico('suma')}</button><button data-a="zoom" data-v="0" aria-label="Ver toda la finca">${ico('centro')}</button><button data-a="zoom" data-v=".625" aria-label="Alejar">${ico('menos')}</button></div><div class="z-info" id="zinfo"></div></section>
  <div class="hoja"><div class="zona">
    ${libres === todas ? `<button class="ubica" data-a="ubicar"><span><b>¿Cuál es cada potrero?</b>Elige su nombre en el mapa. Se hace una sola vez.</span>${ico('sigue')}</button>` : libres ? `<button class="ubica" data-a="ubicar"><span><b>${libres === 1 ? 'Falta el nombre de 1 potrero' : `Faltan los nombres de ${libres} potreros`}</b>${libres === 1 ? 'Es el del signo de pregunta en el mapa.' : 'Sigue donde quedaste.'}</span>${ico('sigue')}</button>` : ''}
    <section class="sec"><h2>Con ganado</h2><ul class="lista">${act ? fila(act) : '<li class="vacio">Ninguno. Registra a cuál entró el ganado.</li>'}</ul></section>
    <section class="sec"><h2>En descanso</h2><p>Los colores son los de tu hoja: verde con más de 35 días, naranja de 10 a 35 y rojo con menos de 10.</p><ul class="lista cols">${L.map(fila).join('')}</ul>
    <p class="pie-n">Según tus notas, la saboya se recupera en 40 a 50 días en época lluviosa y en 50 a 70 en sequía.</p></section></div></div>`;
  if (S.zona && !GM.z[S.zona]) S.zona = '';
  mapaP = montarMapa($('#mapa'), GM, pines(S.zona), { toca: z => { S.zona = S.zona === z ? '' : z; infoZona(); }, margen: () => { const z = $('#zinfo'); return { a: ($('.sobre')?.offsetHeight || 94) - 20, b: z ? z.offsetHeight + parseFloat(getComputedStyle(z).bottom) + 6 : 60, l: 14, r: 14 }; } });
  infoZona(true);
}
function infoZona(primera) {
  const t = D.turnoActual(E), z = S.zona, p = z ? D.potreroEn(E, z) : t && pot(t.potrero), e = p && estadoP(p);
  $('#zinfo').innerHTML = z && !p ? `<p><b>Este potrero no tiene nombre todavía</b></p><button class="btn si" data-a="ubicar" data-id="${z}">Ponerle nombre</button>`
    : p ? `<p><b>${esc(nomP(p))}</b><span class="punto ${e.c}">${e.t}</span></p><button class="btn si" data-a="${e.c === 'aqui' ? 'form' : 'potrero'}" ${e.c === 'aqui' ? 'data-f="mover"' : `data-id="${p.n}"`}>${e.c === 'aqui' ? 'Mover' : 'Ver'}</button>`
      : '<p><b>Toca un potrero en el mapa</b></p>';
  mapaP?.pinta(pines(z)); if (primera) mapaP?.todo(false);
}

// ---------- más ----------
const GUIA = [
  ['Recién nacido', 'Curar el ombligo con solución yodada el mismo día. Se suele aplicar oxitetraciclina para prevenir infecciones, una dosis de vitamina A y la vacuna Neumovac.'],
  ['Después del parto', 'La vaca puede volver a entrar en celo a los 60 días si se alimenta bien antes y después de parir, con sal mineralizada (calcio y fósforo). Lo ideal es lograr un becerro por año.'],
  ['Forraje', 'Saboya para pastoreo de 100 a 140 cm, que es cuando da mayor valor nutricional. Crece en 40 a 50 días en época lluviosa y en 50 a 70 en sequía.'],
  ['Genética para el trópico', 'Jersey con Brahman, y Gyr con Holstein (Girolando).'],
  ['Cercas eléctricas', 'Se mueven con facilidad y ayudan a aprovechar el crecimiento del pasto.'],
];
function textoTrab(c) {
  const L = Y.S.base?.trabajadores || [], n = c?.nuevoT;
  return `<p>Tiene su propio enlace. Con él anota qué hizo, dónde y con fotos. No ve animales, ventas ni cuentas.</p>${L.length ? `<ul class="turnos tr-w">${L.map(w => `<li><b>${esc(w.nombre)}</b><div class="dos-g"><button class="btn si" data-a="tEnviar" data-id="${esc(w.id)}">${ico('compartir')}Enviar su enlace</button><button class="btn" data-a="dias" data-id="${esc(w.nombre)}">${ico('calendario')}Sus días y pagos</button><button class="btn peligro" data-a="tQuitar" data-id="${esc(w.id)}">${c?.quitaT === w.id ? 'Sí, ya no puede entrar' : 'Quitarle el acceso'}</button></div></li>`).join('')}</ul>` : ''}
    ${!HOJA ? '' : n !== undefined ? `<div class="con-b" style="margin-top:12px"><input class="en" id="tnom" data-i="tnom" autocomplete="off" placeholder="¿Cómo se llama?" aria-label="Nombre del trabajador" value="${esc(n)}"><button class="btn si" data-a="tCrear">Crear</button></div>` : `<button class="btn" data-a="tNuevo" style="margin-top:12px">${ico('suma')}Agregar trabajador</button>`}<button class="btn" data-a="tVer" style="margin-top:10px">${ico('ojo')}Ver cómo lo ve él</button>`;
}
const opcionesM = () => {
  const libres = zonasLibres().length, W = E.trabajadores.map(w => w.nombre), e = estadoAviso();
  return [
    ['cuentas', T.venta, 'Cuentas por año', 'Nacidos, vendidos y ventas'], ['trabajador', T.labor, 'Trabajador', W.length ? `${D.juntar(W)}: su enlace y sus días` : 'Agrega a quien trabaja en la finca'],
    ...(HOJA ? [['invitar', I.compartir, 'Invitar a la familia', 'Manda el enlace por WhatsApp']] : []),
    ['avisos', I.campana, 'Avisos al celular', { si: 'Este celular ya los recibe', puede: 'Falta activarlos en este celular', negado: 'Este celular los tiene bloqueados', hoja: 'Falta activarlos en la hoja de Google' }[e] || 'Partos, vacunas y pagos'],
    ['ubicar', I.pin, 'Nombres de los potreros', libres ? `Faltan ${libres} por ubicar en el mapa` : 'Todos tienen su lugar en el mapa'], ['perfiles', '', 'Cambiar de perfil', S.quien ? `Ahora anota ${S.quien}` : 'Elige quién usa este celular'],
    ['guia', I.libro, 'Guía de la finca', 'Recién nacido, parto, forraje y cercas'], ['hoja', I.sincro, HOJA ? 'Conexión con la hoja' : 'Versión de prueba', HOJA ? '' : 'Lo que registras aquí no llega a la hoja'],
  ];
};
const vMas = () => ({ titulo: 'Menú', cuerpo: `<ul class="ult toca m-l">${opcionesM().map(([id, d, t, s]) => `<li><button data-a="${['ubicar', 'perfiles'].includes(id) ? id : 'opcion'}" data-id="${id === 'ubicar' ? '' : id}"><span class="dib">${d ? `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>` : quien() ? cara(quien()[0]) : ico('vaca')}</span><span><b>${t}</b><span class="sub">${id === 'hoja' && HOJA ? estadoY()[0].replace(/<i[^>]*><\/i>/, '') : esc(s)}</span></span>${ico('sigue')}</button></li>`).join('')}</ul>` });
function vOpcion(c) {
  const [, , titulo] = opcionesM().find(o => o[0] === c.id) || ['', '', 'Menú'];
  if (c.id === 'cuentas') { const PA = D.pagadoPorAno(E), Y = D.porAno(E), sp = Y.reduce((s, y) => s + y.sinPrecio, 0), mx = Math.max(1, ...Y.map(y => y.usd)), sinF = [...E.eventos.values()].filter(e => e.tipo === 'Venta' && !e.fecha).length; return { titulo, cuerpo: `<table><thead><tr><th>Año</th><th>Nacidos</th><th>Muertos</th><th>Vendidos</th><th>Ventas</th></tr></thead><tbody>${Y.map(y => `<tr><td>${y.ano}</td><td>${y.nac}</td><td>${y.mue}</td><td>${y.ven}</td><td>${y.usd ? `${D.dinero(y.usd)}<span class="ba" style="width:${y.usd / mx * 100}%"></span>` : y.ven ? 'sin precio' : ''}</td></tr>`).join('')}</tbody></table>
    ${sp + sinF ? `<p class="pie-n">Además hay ${D.n(sinF, 'venta', 'ventas')} sin fecha en la hoja, y ${D.n(sp, 'venta', 'ventas')} con fecha pero sin precio.</p>` : ''}${PA.length ? `<section class="sec"><h2>Pagado por trabajo</h2><ul class="ult">${PA.map(y => `<li>${dibujo('pago')}<span><b>${y.usd ? D.dinero(y.usd) : 'Sin valor anotado'}</b><span class="sub">${mayus(D.cuantosDias(y.dias))} a ${esc(D.juntar(y.quienes))}</span></span><time>${y.ano}</time></li>`).join('')}</ul></section>` : ''}` }; }
  return { titulo, cuerpo: c.id === 'trabajador' ? textoTrab(c) : c.id === 'avisos' ? textoAvisos() : c.id === 'guia' ? `<div class="guia"><p>De la pestaña Guía de tu hoja.</p>${GUIA.map(g => `<details><summary>${g[0]}</summary><p>${g[1]}</p></details>`).join('')}</div>` : c.id === 'invitar' ? `<p>Manda el enlace por WhatsApp. Ya lleva la clave, así que quien lo tenga puede ver y registrar todo. El trabajador tiene su propio enlace, en Menú, Trabajador.</p><button class="btn" data-a="invitar" style="margin-top:12px">${ico('compartir')}Enviar invitación</button>` : HOJA ? `<p id="estado-l">${estadoY()[1]}</p><button class="btn" data-a="sincro" style="margin-top:12px">Actualizar ahora</button><p class="pie-n" id="paq-l">${textoPaq()}</p>` : `<p>Usa los datos de tu hoja al ${D.fecha(corte)}. Lo que registres se queda en este dispositivo y no llega a Google Sheets.</p><claude-share hidden><button class="btn" style="margin-top:14px">Compartir la prueba con la familia</button></claude-share>${cambios.length ? '<button class="btn" data-a="reiniciar" style="margin-top:14px">Borrar lo que registré de prueba</button>' : ''}` };
}

// ---------- avisos al celular ----------
const V = crearAvisos({ leer, escribir, llamar: x => Y.llamar(x), equipo: IPHONE ? 'iPhone' : CELULAR ? 'Android' : 'Computadora', alCambiar: () => { if (['mas', 'opcion'].includes(S.capas.at(-1)?.tipo)) repintar(); else if (!S.capas.length && S.tab === 'inicio' && !document.body.classList.contains('tapada')) { const h = scrollY; pintar(); scrollTo(0, h); } } });
const avisosHoja = () => Y.S.base?.avisos || {}, avisoLuego = () => { try { return !!localStorage.getItem('seikes.avisoNo'); } catch { return false; } };
function estadoAviso() { return !HOJA ? 'prueba' : IPHONE && !instalada() ? 'instalar' : !V.puede() ? 'no' : !avisosHoja().clave ? 'hoja' : V.A.si ? 'si' : Notification.permission === 'denied' ? 'negado' : 'puede'; }
const verAvisos = () => V.revisar(avisosHoja().clave, S.quien);
function textoAvisos() {
  const e = estadoAviso(), q = avisosHoja().quienes || [], que = 'Un mes y una semana antes de cada parto, una semana antes de cada vacuna o desparasitación, cuando el trabajador anota algo y cuando toca pagarle. Llegan en la mañana, entre las 6 y las 7.';
  const t = { prueba: 'En Inicio sale lo que toca. En la app de la familia, además, llegan como notificación al celular.', instalar: 'En iPhone llegan solo si la app está instalada en la pantalla de inicio.', no: 'Este navegador no puede recibirlos. Ábrela en Chrome, o instalada si es iPhone.', hoja: 'En Inicio sale lo que toca. Para que lleguen como notificación falta activarlos una sola vez en la hoja de Google: menú Los SeiKes, Activar los avisos al celular.', negado: 'Este celular tiene bloqueadas las notificaciones de Los SeiKes. Permítelas en sus ajustes y vuelve a entrar.', puede: que, si: `Este celular ya los recibe. ${que}` }[e];
  return `<p>${t}</p>${q.length && ['si', 'puede'].includes(e) ? `<p class="pie-n">Los reciben: ${esc(D.juntar(q.map(x => `${x.q || 'sin nombre'} (${x.d})`)))}.</p>` : ''}${e === 'puede' ? `<button class="btn" data-a="avisar" style="margin-top:12px">${ico('campana')}Activar avisos</button>` : e === 'si' ? '<button class="btn" data-a="avisoFuera" style="margin-top:12px">Apagar en este celular</button>' : ''}`;
}
navigator.serviceWorker?.addEventListener?.('message', e => { if (e.data !== 'inicio' || document.body.classList.contains('tapada') || S.capas.some(c => ['form', 'elegir', 'ubicar'].includes(c.tipo))) return; cerrarHasta(0); S.tab = 'inicio'; pintar(); scrollTo(0, 0); });

// ---------- capas (ficha y formularios) ----------
let foco = [];
// Una sola entrada extra en el historial: así el botón Atrás del celular cierra la capa de arriba.
let guarda = history.state?.seikes === 1, ignora = false;
const ponGuarda = () => { if (guarda) return; try { history.pushState({ seikes: 1 }, ''); guarda = true; } catch { /* sin historial */ } };
const quitaGuarda = () => { if (!guarda) return; guarda = false; ignora = true; setTimeout(() => { ignora = false; }, 400); try { history.back(); } catch { ignora = false; } };
function abrir(c) { avisos.innerHTML = ''; foco.push(document.activeElement); S.capas.push(c); ponGuarda(); pintarCapa(S.capas.length - 1, true); }
function quitar() {
  S.capas.pop(); capasEl.lastElementChild?.remove(); const f = foco.pop();
  document.body.classList.toggle('fija', S.capas.length > 0);
  if (S.capas.length) pintarCapa(S.capas.length - 1); else if (f?.isConnected) f.focus({ preventScroll: true });
  recordar();
}
function cerrarHasta(k) { while (S.capas.length > k) quitar(); if (!S.capas.length) quitaGuarda(); }
const atras = () => cerrarHasta(S.capas.length - 1);
addEventListener('popstate', () => { if (ignora) { ignora = false; return; } guarda = false; if (S.capas.length) { quitar(); if (S.capas.length) ponGuarda(); } });
addEventListener('keydown', e => { if (e.key === 'Escape' && S.capas.length) atras(); });

function pintarCapa(i, nueva) {
  const c = S.capas[i]; let el = capasEl.children[i]; const y = el && $('.p-cuerpo', el)?.scrollTop;
  if (!el) { el = document.createElement('div'); capasEl.append(el); }
  const r = CAPAS[c.tipo](c);
  el.className = `capa ${r.clase || ''} ${nueva ? '' : 'quieta'}`;
  el.innerHTML = `<div class="velo" data-a="atras"></div><section class="panel" role="dialog" aria-modal="true" aria-label="${esc(r.titulo)}"><div class="p-cab"><button class="redondo" data-a="atras" aria-label="${r.clase === 'abajo' ? 'Cerrar' : 'Volver'}">${ico(r.clase === 'abajo' ? 'x' : 'atras')}</button><h2>${esc(r.titulo)}</h2>${r.accion || ''}</div><div class="p-cuerpo">${r.cuerpo}</div>${r.pie !== undefined ? `<div class="p-pie">${r.pie}</div>` : ''}</section>`;
  document.body.classList.add('fija');
  if (y) $('.p-cuerpo', el).scrollTop = y;
  if (nueva) $('.p-cab button', el).focus({ preventScroll: true });
  if (c.tipo === 'form') VIVO[c.f]?.(c.b);
  r.listo?.(el);
  recordar();
}
const cima = () => S.capas.at(-1), repintar = () => pintarCapa(S.capas.length - 1);

const MENU = [['tratamiento', 'Tratamiento o vacuna'], ['parto', 'Parto'], ['monta', 'Monta'], ['venta', 'Venta'], ['mover', 'Cambio de potrero'], ['fumigar', 'Fumigación'], ['animal', 'Animal nuevo'], ['muerte', 'Muerte'], ['nota', 'Nota'], ['labor', 'Trabajo de la finca']];
const CAPAS = {
  registrar: () => ({ clase: 'abajo', titulo: 'Registrar', cuerpo: `<ul class="menu">${[...MENU, ...(E.trabajadores.length ? [['encargo', E.trabajadores.length > 1 ? 'Encargar un trabajo' : `Encargo para ${esc(E.trabajadores[0].nombre)}`]] : [])].map(m => `<li><button data-a="form" data-f="${m[0]}">${dibujo(m[0])}<b>${m[1]}</b></button></li>`).join('')}${conDias().length ? `<li><button data-a="pagar">${dibujo('pago')}<b>Pago al trabajador</b></button></li>` : ''}</ul>` }),
  mas: vMas,
  ficha: vFicha,
  toca: vToca,
  fotoM: c => ({ clase: 'abajo', titulo: `Foto de ${D.nombre(E, E.animales.get(c.id))}`, cuerpo: `<div class="dos-g"><button class="btn" data-a="foto" data-id="${c.id}">${ico('camara')}Tomar o elegir otra</button><button class="btn" data-a="encuadre" data-id="${c.id}">${ico('encuadre')}Acomodar la que está</button></div>` }),
  opcion: vOpcion,
  gente: () => ({ titulo: 'Días trabajados', cuerpo: conDias().map(tarjetaDias).join('') }),
  trabajo: vTrabajo,
  encargo: vEncargo,
  porhacer: () => ({ titulo: 'Por hacer', cuerpo: listaHacer(D.porHacer(E, trab())) || '<p class="vacio"><b>No queda nada por hacer</b></p>', ...(trab() || !E.trabajadores.length ? {} : { pie: `<button class="btn si" data-a="form" data-f="encargo">${ico('suma')}Encargar un trabajo</button>` }) }),
  dias: vDias,
  dia: vDia,
  cual: vCual,
  trabajos: () => {
    const G = new Map(); for (const t of D.trabajosDe(E)) (G.get(t.fecha.slice(0, 7)) ?? G.set(t.fecha.slice(0, 7), []).get(t.fecha.slice(0, 7))).push(t);
    return { titulo: 'Trabajos', cuerpo: [...G].map(([m, l]) => `<section class="sec tr-m"><h2>${mayus(new Date(`${m}-15T12:00`).toLocaleDateString('es-EC', { month: 'long', year: 'numeric' }))}</h2><p>${D.n(l.length, 'trabajo', 'trabajos')} en ${D.n(new Set(l.map(t => t.fecha)).size, 'día', 'días')}</p><ul class="ult toca">${l.map(filaTrab).join('')}</ul></section>`).join('') || '<p class="vacio"><b>Todavía no hay trabajos</b></p>', pie: `<button class="btn si" data-a="form" data-f="labor">${ico('suma')}Registrar un trabajo</button>` };
  },
  tocas: () => ({ titulo: 'Vacunas y desparasitación', cuerpo: `<ul class="ult toca">${D.sanidad(E).map(filaToca).join('')}</ul>` }),
  elegir: vElegir,
  form: c => FORM[c.f](c.b),
  ubicar: vUbicar,
  potrero: c => {
    const p = pot(c.n); if (!p) return { titulo: 'Potrero', cuerpo: '' };
    const e = estadoP(p), T = D.turnosDe(E, c.n), aqui = e.c === 'aqui';
    return {
      clase: p.zona ? 'ficha potr' : 'potr', titulo: `Potrero ${p.n}`, accion: `<button class="redondo ancho" data-a="form" data-f="potrero" data-id="${p.n}">Editar</button>`,
      cuerpo: `${p.zona ? `<div class="f-foto"><img src="${vistaPotrero(p, aqui)}" alt=""></div>` : ''}<div class="${p.zona ? 'f-hoja' : ''}"><div class="f-cab"><span class="num-p">${p.n}</span><div><h2>${esc(nomP(p))}</h2><p><span class="punto ${e.c}">${e.t}</span></p></div></div>
      ${p.zona ? '' : `<button class="ubica" data-a="ubicar" data-n="${p.n}"><span><b>${sinLugar(p) ? 'No tiene lugar en el mapa' : 'Falta su lugar en el mapa'}</b>${sinLugar(p) ? 'Toca aquí para decir dónde está.' : 'Elige cuál es. Se hace una sola vez.'}</span>${ico('sigue')}</button>`}
      <section class="bloque"><div class="sec-t"><h3>Fumigaciones</h3><button data-a="form" data-f="fumigar" data-n="${p.n}">Registrar</button></div>${D.fumigacionesDe(E, p.n).length ? `<ul class="turnos">${D.fumigacionesDe(E, p.n).map(filaFum).join('')}</ul>` : '<p class="ayuda">Todavía no hay ninguna registrada.</p>'}</section>
      <section class="bloque"><h3>Turnos de pastoreo</h3><ul class="turnos">${T.map(t => `<li><b>${D.fecha(t.ingreso)}${t.salida ? ` a ${D.fecha(t.salida)}` : ' hasta hoy'}</b><span>${D.n(D.dias(t.ingreso, t.salida || D.hoy()), 'día', 'días')} de pastoreo</span>${t.nota ? `<span class="sub">${esc(t.nota)}</span>` : ''}</li>`).join('') || '<li>Ninguno todavía.</li>'}</ul></section></div>`,
      pie: aqui ? `<button class="btn si" data-a="form" data-f="mover">${ico('mover')}Mover a otro potrero</button>` : `<button class="btn si" data-a="form" data-f="mover" data-n="${p.n}">${ico('mover')}Mover el ganado aquí</button>`,
    };
  },
};

const filaFum = f => `<li><button data-a="form" data-f="fumigar" data-id="${f.id}"><b>${esc(D.juntar(f.quimicos))}</b><span>${D.fecha(f.fecha)}, ${D.hace(f.fecha)}${f.espera ? `. Espera de ${D.n(f.espera, 'día', 'días')}` : ''}</span>${f.nota ? `<span class="sub">${esc(f.nota)}</span>` : ''}${f.fotos?.length ? `<span class="fotitos">${f.fotos.map(k => E.fotos.get(k) ? `<img src="${esc(E.fotos.get(k))}" alt="Envase usado">` : '').join('')}</span>` : ''}</button></li>`;

// ---------- lo que toca: a quiénes, cuándo y registrar ----------
const grupoToca = c => D.sanidad(E).find(g => g.clave === c.id);
function vToca(c) {
  const g = grupoToca(c); if (!g) return { titulo: 'Vacunas y desparasitación', cuerpo: '<p class="vacio"><b>Este aviso ya está cumplido</b></p>' };
  const L = D.porNumero(g.ids.map(id => E.animales.get(id))), nunca = g.clase === 'desp' ? D.porNumero(D.enFinca(E).filter(a => !D.eventosDe(E, a.id).some(e => D.clasesDe(e).some(x => x.k === 'desp')))) : [];
  return {
    titulo: g.que,
    cuerpo: `<div class="parto-c"><p class="sub">${g.faltan < 0 ? 'Tocaba el' : 'Toca el'}</p><p class="grande">${D.fecha(g.fecha)}</p><p>${cuando(g.faltan)}</p><p class="pie-n">La última fue el ${D.fecha(g.ultima)}${g.clase === 'desp' ? ` con ${esc(D.juntar(g.productos))}` : ''}.</p>
      ${c.edita ? `<div class="campo"><label for="toca-f">Nueva fecha</label><input class="en" id="toca-f" type="date" min="${D.sumar(g.ultima, 1)}" value="${g.fecha}"></div><div class="dos-b"><button class="btn si" data-a="tocaGuarda">Guardar fecha</button><button class="btn" data-a="tocaFecha">Cancelar</button></div>` : '<div class="u-pie"><button data-a="tocaFecha">Cambiar la fecha</button><button data-a="tocaFuera">Ya no avisar</button></div>'}</div>
      <section class="bloque toca-l"><h3>${D.n(L.length, 'animal', 'animales')}</h3><div class="toca-a">${L.map(a => mini(a, D.categoria(E, a))).join('')}</div>${nunca.length ? `<p class="pie-n">${esc(mayus(D.quienes(E, nunca.map(a => a.id))))} no ${nunca.length === 1 ? 'tiene' : 'tienen'} ninguna registrada. Al registrar ${nunca.length === 1 ? 'lo puedes' : 'los puedes'} marcar también.</p>` : ''}</section>`,
    pie: `<button class="btn si" data-a="tocaHecho">${ico('ok')}Registrar que ya se hizo</button>`,
  };
}
function cambiaProx(g, f) { guardar(g.eventos.map(id => { const { prox, ...e } = E.eventos.get(id); return { t: 'evento', v: f ? { ...e, prox: f } : e }; }), f ? `Listo, toca el ${D.fecha(f)}` : 'Listo, de esto ya no avisa', S.capas.length - 1); }

// ---------- trabajos de la finca ----------
const rolFoto = k => k.split('~')[1]?.[0] || 'x', fotoT = t => { const k = t.fotos?.find(x => rolFoto(x) === 'd') || t.fotos?.[0]; return k && E.fotos.get(k); };
const enCola = id => HOJA && Y.S.cola.some(o => (o.v?.id || o.id || '').split('~')[0] === id);
const dondeT = t => { const d = D.dondeFue(E, t); return d ? ` en ${t.potrero ? d : D.baja(d)}` : ''; }, donde = t => esc(dondeT(t));
const filaTrab = t => { const f = fotoT(t), el = trab(); return `<li><button data-a="${el ? 'form' : 'trabajo'}" ${el ? 'data-f="labor"' : ''} data-id="${t.id}">${f ? `<span class="min"><img src="${esc(f)}" alt="" loading="lazy" decoding="async"></span>` : dibujoL(t.tipo)}<span><b>${esc(t.tipo)}${donde(t)}</b><span class="sub">${el ? `${t.quedo ? `${esc(D.comoQuedo(t))}. ` : ''}${enCola(t.id) ? '<span class="aviso-a">Se envía cuando haya internet</span>' : t.visto ? `Lo vio ${esc(t.visto)}` : 'Enviado'}` : `${esc(t.quien || 'Sin nombre')}${!t.visto || t.quedo ? `. <span class="aviso-a">${[!t.visto && 'Nuevo', t.quedo && esc(D.comoQuedo(t))].filter(Boolean).join('. ')}</span>` : ''}`}</span></span><time>${sinAno(t.fecha)}<span>${t.fecha.slice(0, 4)}</span></time></button></li>`; };
function vTrabajo(c) {
  const t = E.trabajos.get(c.id); if (!t) return { titulo: 'Trabajo', cuerpo: '<p class="vacio"><b>Este trabajo ya no está</b></p>' };
  const p = t.potrero && pot(t.potrero), F = t.fotos || [], una = (k, e = '') => `<figure>${E.fotos.get(k) ? `<img src="${esc(E.fotos.get(k))}" alt="${e || 'Foto del trabajo'}">` : '<span class="falta">Buscando la foto…</span>'}${e ? `<figcaption>${e}</figcaption>` : ''}</figure>`, a = F.filter(k => rolFoto(k) === 'a'), d = F.filter(k => rolFoto(k) === 'd'), par = a.length && d.length, mismo = D.trabajosDe(E).filter(x => x.id !== t.id && x.quien === t.quien && x.fecha === t.fecha);
  return {
    titulo: t.tipo, accion: `<button class="redondo ancho" data-a="form" data-f="labor" data-id="${t.id}">Editar</button>`,
    cuerpo: `${par ? `<div class="tr-par">${una(a[0], 'Antes')}${una(d[0], 'Después')}</div>` : ''}<div class="tr-f">${F.filter(k => !par || (k !== a[0] && k !== d[0])).map(k => una(k, { a: 'Antes', d: 'Después' }[rolFoto(k)])).join('')}</div>
      <p class="tr-q"><b>${esc(t.quien || 'Sin nombre')}</b>, ${D.hace(t.fecha)}<span class="sub">${D.fecha(t.fecha)}</span></p>${t.quedo ? `<p class="alerta">${esc(D.porqueQuedo(t))}</p>` : ''}${t.desc ? `<p class="tr-d">${esc(t.desc)}</p>` : ''}
      ${t.quimicos?.length ? `<section class="bloque"><h3>Químicos</h3><p>${esc(D.juntar(t.quimicos))}</p></section>` : ''}
      ${p ? `<section class="bloque"><h3>Dónde</h3><button class="tr-p" data-a="potrero" data-id="${p.n}">${p.zona ? `<img src="graficos/z-${p.zona}0.webp" alt="">` : ''}<b>${esc(nomP(p))}</b></button></section>` : t.lugar ? `<section class="bloque"><h3>Dónde</h3><p>${esc(t.lugar)}</p></section>` : ''}
      ${t.luego === 'otra' && mismo.length ? `<section class="bloque"><h3>Ese mismo día</h3><ul class="ult toca">${mismo.map(filaTrab).join('')}</ul></section>` : ''}`,
  };
}
// Al abrirlo queda como visto, con el nombre de quien lo abrió primero.
function verTrabajo(id) { const t = E.trabajos.get(id); if (!t) return; if (HOJA && t.fotos?.some(k => !Y.fotos.has(k))) Y.pedir(t.fotos).then(() => { if (cima()?.tipo === 'trabajo') repintar(); }).catch(() => {}); if (!t.visto) { const o = [{ t: 'trabajo', v: { ...t, visto: S.quien || 'La familia' } }]; D.registrar(E, o); anotar(o); const h = scrollY; pintar(); scrollTo(0, h); } }

// ---------- días trabajados y pagos ----------
const conDias = () => [...new Set([...E.trabajadores.map(w => w.nombre), ...[...E.trabajos.values()].map(t => t.quien).filter(q => q && !deFamilia(q) && D.porPagar(E, q).length)])].map(n => persona(n)); // si alguien ya no trabaja pero se le debe, sigue saliendo
const persona = n => E.trabajadores.find(w => w.nombre === n) || { nombre: n, pago: null };
const CADA_T = { semana: 'Cada semana', dos: 'Cada 2 semanas', quincena: 'El 15 y fin de mes', mes: 'Cada mes', dias: 'Al completar días' };
const formaPago = c => !c?.cada ? '' : c.cada === 'dias' ? `Al completar ${D.cuantosDias(c.num)}` : CADA_T[c.cada];
const cifra = v => `${v >= 1 || !v ? Math.floor(v) : ''}${v % 1 ? '<small>½</small>' : ''}`; // 5½
function textoToca(w) {
  const t = D.tocaPago(E, w), el = !!trab(); if (!t) return '';
  if (t.fecha === undefined) return t.ya ? `<b class="aviso-r">${el ? 'Ya le toca cobrar' : 'Ya toca pagarle'}</b>` : `Se paga al completar ${D.cuantosDias(t.de)}. <span class="aviso-v">${t.faltan <= 1 ? 'Falta' : 'Faltan'} ${D.cuantosDias(t.faltan)}</span>`;
  if (!t.dias) return `El próximo pago es el ${D.diaCorto(t.fecha)}`;
  const f = t.faltan, c = f < 0 ? `<b class="aviso-r">${f === -1 ? 'Pasó' : 'Pasaron'} ${D.n(-f, 'día', 'días')}</b>` : f === 0 ? '<b class="aviso-r">Es hoy</b>' : `<span class="${f <= 2 ? 'aviso-a' : 'aviso-v'}">${f === 1 ? 'Falta' : 'Faltan'} ${D.n(f, 'día', 'días')}</span>`;
  return `${el ? f < 0 ? 'Le tocaba cobrar' : 'Le toca cobrar' : f < 0 ? 'Tocaba pagarle' : 'Toca pagarle'} el ${D.diaCorto(t.fecha)}. ${c}`;
}
const SEM = ['L', 'M', 'X', 'J', 'V', 'S', 'D'], columna = f => (new Date(`${f}T12:00`).getDay() + 6) % 7; // la semana empieza el lunes
const pintaDia = d => !d || !d.v ? '' : `${d.pago ? 'pag' : 'tra'} ${d.v < 1 ? 'med' : ''}`;
const mapaDias = n => new Map(D.diasDe(E, n).map(d => [d.fecha, d])), dudosos = M => [...M.values()].filter(D.porDecidir); // se fue antes y la familia no ha dicho cómo cuenta
function tarjetaDias(w) {
  const el = !!trab(), M = mapaDias(w.nombre), k = D.sumaDias(D.porPagar(E, w.nombre)), v = !el && w.pago?.valor, hoy = D.hoy(), ini = D.sumar(hoy, -columna(hoy)), t = textoToca(w), dud = el ? 0 : dudosos(M).length;
  return `<button class="jor" data-a="dias" data-id="${esc(w.nombre)}"><span class="j-a"><span class="j-n"><b>${cifra(k)}</b></span><span class="j-t">${el ? '' : `<b>${esc(w.nombre)}</b>`}<span>${k === 1 || k === .5 ? 'día' : 'días'} ${el ? 'por cobrar' : 'por pagar'}${v && k ? `, ${D.dinero(k * v)}` : ''}</span></span>${ico('sigue')}</span>
    <span class="j-s" aria-hidden="true">${SEM.map((l, i) => { const f = D.sumar(ini, i); return `<i class="${pintaDia(M.get(f))} ${f === hoy ? 'hoy' : f > hoy ? 'fut' : ''}">${l}</i>`; }).join('')}</span>${t || !el ? `<span class="j-p">${t || 'Toca aquí para elegir cada cuánto se le paga'}</span>` : ''}${dud ? `<span class="j-p aviso-a">${D.n(dud, 'día', 'días')} por revisar: se fue antes</span>` : ''}</button>`;
}
function calendario(M, mes) {
  const uno = `${mes}-01`, hoy = D.hoy(), k = D.dias(uno, D.sumarMeses(uno, 1)), D1 = Array.from({ length: k }, (_, i) => D.sumar(uno, i)), duda = f => !trab() && D.porDecidir(M.get(f));
  return `<div class="cal"><div class="cal-c"><button class="redondo" data-a="mesV" data-v="-1" aria-label="Mes anterior">${ico('atras')}</button><h3>${mayus(new Date(`${mes}-15T12:00`).toLocaleDateString('es-EC', { month: 'long', year: 'numeric' }))}</h3><button class="redondo" data-a="mesV" data-v="1" aria-label="Mes siguiente" ${mes >= hoy.slice(0, 7) ? 'disabled' : ''}>${ico('sigue')}</button></div>
    <div class="cal-g">${SEM.map(l => `<span>${l}</span>`).join('')}${D1.map((f, i) => { const d = M.get(f), c = pintaDia(d); return `<button data-a="dia" data-id="${f}" ${i ? '' : `style="grid-column:${columna(f) + 1}"`} class="${c} ${f === hoy ? 'hoy' : ''}" ${f > hoy ? 'disabled' : ''} aria-label="${D.diaCorto(f)}${c ? `, ${D.cuantosDias(d.v)}${d.pago ? ', pagado' : ''}${duda(f) ? ', se fue antes' : ''}` : ''}">${i + 1}${d?.v === .5 ? '<small>½</small>' : duda(f) ? '<em></em>' : ''}</button>`; }).join('')}</div>
    <p class="cal-l"><span><i class="tra"></i>${trab() ? 'Por cobrar' : 'Por pagar'}</span><span><i class="tra med"></i>Medio día</span><span><i class="pag"></i>Pagado</span>${D1.some(duda) ? '<span><i class="ant"></i>Se fue antes</span>' : ''}</p></div>`;
}
const quePago = p => { const l = (p.dias || []).map(x => x[0]).sort(); return !l.length ? '' : l.length === 1 ? D.diaCorto(l[0]) : `${sinAno(l[0])} a ${sinAno(l.at(-1))}`; };
const filaPago = p => { const el = !!trab(), k = (p.dias || []).reduce((t, x) => t + x[1], 0), x = `${dibujo('pago', el ? '' : p.por)}<span><b>${mayus(D.cuantosDias(k))}${!el && p.valor ? `, ${D.dinero(p.valor)}` : ''}</b><span class="sub">${quePago(p)}</span></span><time>${sinAno(p.fecha)}<span>${p.fecha.slice(0, 4)}</span></time>`; return el ? `<li>${x}</li>` : `<li><button data-a="form" data-f="pago" data-id="${p.id}">${x}</button></li>`; };
function vDias(c) {
  const w = persona(c.id), el = !!trab(), M = mapaDias(w.nombre), k = D.sumaDias(D.porPagar(E, w.nombre)), v = !el && w.pago?.valor, P = D.pagosDe(E, w.nombre), t = textoToca(w);
  return {
    titulo: el ? 'Sus días' : w.nombre,
    cuerpo: `<div class="j-h"><p class="j-n"><b>${cifra(k)}</b></p><div><p class="j-d">${k === 1 || k === .5 ? 'día' : 'días'} ${el ? 'por cobrar' : 'por pagar'}</p>${v && k ? `<p class="j-u">${D.dinero(k * v)}</p>` : ''}</div>${t ? `<p class="j-p">${t}</p>` : ''}</div>
      ${el || w.pago?.cada || !w.id ? '' : `<div class="alerta v j-e"><b>¿Cada cuánto se le paga?</b><p>Elígelo una vez y la app dice cuándo toca.</p><button class="btn si" data-a="form" data-f="sueldo" data-id="${esc(w.nombre)}">Elegir</button></div>`}
      ${el ? '' : dudosos(M).slice(0, 4).map(d => `<button class="alerta j-r" data-a="dia" data-id="${d.fecha}"><span><b>${mayus(D.diaCorto(d.fecha))}: se fue antes</b>${esc(D.seFue(d).porque || '')}. ¿Cómo cuenta ese día?</span>${ico('sigue')}</button>`).join('')}
      ${calendario(M, c.mes || D.hoy().slice(0, 7))}<p class="pie-n">${el ? 'Cada día en que anota un trabajo cuenta. ¿Le faltó uno? Toque ese día y anótelo.' : `Cuenta cada día en que ${esc(w.nombre)} anotó un trabajo. Toca un día para cambiarlo.`}</p>
      ${P.length ? `<section class="sec"><h2>Pagos</h2><ul class="ult ${el ? '' : 'toca'}">${P.slice(0, c.pagos ? 999 : 6).map(filaPago).join('')}</ul>${P.length > 6 && !c.pagos ? '<button class="btn" data-a="pagosT" style="margin-top:12px">Ver todos</button>' : ''}</section>` : ''}
      ${!el && w.pago?.cada ? `<section class="sec"><div class="sec-t"><h2>Cómo se le paga</h2><button data-a="form" data-f="sueldo" data-id="${esc(w.nombre)}">Cambiar</button></div><p>${formaPago(w.pago)}${w.pago.valor ? `, ${D.dinero(w.pago.valor)} por día` : ''}.</p></section>` : ''}`,
    ...(el ? {} : { pie: `<button class="btn si" data-a="form" data-f="pago" data-id="${esc(w.nombre)}" ${k ? '' : 'disabled'}>${k ? 'Registrar un pago' : 'No hay días por pagar'}</button>` }),
  };
}
const baldosasL = f => `<div class="lab-g chica">${[...D.LABORES, 'Otra labor'].map(t => `<button data-a="form" data-f="labor" data-v="${t}" data-d="${f}">${dibujoL(t)}<b>${t}</b></button>`).join('')}</div>`;
function vDia(c) {
  const el = !!trab(), d = mapaDias(c.id).get(c.f), L = d?.trabajos || [], p = d?.pago && E.pagos.get(d.pago), v = d ? d.v : 0, fue = D.seFue(d), antes = c.sigue && E.trabajos.get(c.sigue);
  if (antes) return { clase: 'abajo', titulo: '¿Qué hizo después?', cuerpo: `<p class="alerta v" style="margin:0 0 18px">Ya quedó guardado: ${esc(antes.tipo)}${donde(antes)}, ${antes.quedo === 'no' ? 'sin empezar' : 'a medias'}.</p>${baldosasL(c.f)}` };
  return {
    clase: 'abajo', titulo: mayus(D.diaCorto(c.f)),
    cuerpo: `${L.length ? `<ul class="ult toca" style="margin-bottom:18px">${L.map(filaTrab).join('')}</ul>` : `<p class="ayuda" style="margin:0 0 18px">${el ? 'No anotó nada este día.' : `${esc(c.id)} no anotó trabajos este día.`}</p>`}
      ${p ? `<p class="alerta v">${v < 1 ? 'Medio día pagado' : 'Pagado'} el ${D.fecha(p.fecha)}.</p>` : el ? d?.j ? `<p class="alerta">${d.j.por ? esc(d.j.por) : 'La familia'} lo puso como ${v === .5 ? 'medio día' : v ? 'día completo' : 'día que no cuenta'}.</p>` : ''
    : `${fue ? `<p class="alerta" style="margin:0 0 18px">Se fue antes${fue.porque ? `: ${esc(D.baja(fue.porque))}` : ''}. ${d.j ? '' : 'Decide si cuenta completo o medio día.'}</p>` : ''}<div class="campo"><span class="et">¿Cómo cuenta?</span><div class="seg" role="group">${[[1, 'Completo'], [.5, 'Medio día'], [0, 'No cuenta']].map(([x, t]) => `<button type="button" data-a="diaP" data-v="${x}" aria-pressed="${v === x && !D.porDecidir(d)}">${t}</button>`).join('')}</div>${d?.j?.por ? `<small>Lo cambió ${esc(d.j.por)}.</small>` : ''}</div>`}
      ${el && !p ? `<p class="et" style="margin:${L.length ? 20 : 6}px 0 10px">${L.length ? '¿Hizo algo más?' : '¿Qué hizo ese día?'}</p>${baldosasL(c.f)}` : ''}`,
  };
}

// Mientras nadie los cambie a mano, el valor y la próxima fecha salen solos de los días y de la fecha del pago.
function cuentaPago(b) {
  const w = persona(b.quien); if (b.solo?.valor) b.valor = w.pago?.valor ? coma(w.pago.valor * D.sumaDias(b.dias.map(x => ({ v: x[1] })))) : '';
  if (b.solo?.prox && w.pago?.cada) b.prox = D.pagoSiguiente(w.pago, D.tocaPago(E, w)?.fecha, b.fecha || D.hoy()); return b;
}

// ---------- la pantalla del trabajador ----------
function vLabores() {
  const n = trab(), L = D.trabajosDe(E).filter(t => t.quien === n), H = D.porHacer(E, n);
  vista.innerHTML = `${S.vista ? `<div class="previa"><p>Así lo ve ${esc(n)}</p><button data-a="tSalir">Salir</button></div>` : ''}<header class="cab lab-c" style="--img:url(graficos/f-monte.webp)"><div class="cab-in"><div class="lab-h"><p>${saludo()}, ${esc(n)}</p>${HOJA && !S.vista ? `<button class="yo est" id="estado-y" data-a="sincro">${estadoY()[0]}</button>` : ''}</div><h1>¿Qué hizo hoy?</h1></div></header>
  <div class="hoja"><div class="zona">${H.length ? `<section class="sec"><h2>Por hacer</h2><p class="ayuda">Cuando haga uno, tóquelo.</p>${listaHacer(H, 3)}</section><section class="sec"><h2>Otro trabajo</h2>` : ''}<div class="lab-g">${[...D.LABORES, 'Otra labor'].map(t => `<button data-a="form" data-f="labor" data-v="${t}">${dibujoL(t)}<b>${t}</b></button>`).join('')}</div>${H.length ? '</section>' : ''}
    <section class="sec"><h2>Sus días</h2>${tarjetaDias(persona(n))}</section>
    <section class="sec"><h2>Sus trabajos</h2>${L.length ? `<ul class="ult toca">${L.slice(0, 30).map(filaTrab).join('')}</ul>` : '<div class="vacio-c"><p>Toque arriba lo que hizo. Aquí irá quedando todo.</p></div>'}</section></div></div>`;
}
const Habla = window.SpeechRecognition || window.webkitSpeechRecognition, dicta = Habla && !(IPHONE && instalada()); let voz = null;
const PAPEL = { a: 'Antes', d: 'Después', x: 'Otra foto' };
const cFotosL = b => `<div class="campo"><span class="et">Fotos</span><div class="fl">${['a', 'd'].map(r => { const i = b.fotos.findIndex(f => f.r === r); return i < 0 ? `<button type="button" class="nueva" data-a="fotoL" data-v="${r}">${ico('camara')}<span>${PAPEL[r]}</span></button>` : fotoPuesta(b, i, PAPEL[r]); }).join('')}${b.fotos.map((f, i) => f.r === 'x' ? fotoPuesta(b, i, '') : '').join('')}${b.fotos.length && b.fotos.length < 8 ? `<button type="button" class="nueva" data-a="fotoL" data-v="x">${ico('suma')}<span>Otra</span></button>` : ''}</div></div>`;
const fotoPuesta = (b, i, t) => `<span><img src="${esc(b.fotos[i].url || '')}" alt="${t || 'Foto'}">${t ? `<em>${t}</em>` : ''}<button type="button" data-a="quitaF" data-n="${i}" aria-label="Quitar la foto">${ico('x')}</button></span>`;
const baldosaP = (p, b, sub = '') => `<button type="button" data-a="pon" data-k="n" data-v="${p.n}" aria-pressed="${String(b.n) === String(p.n)}">${p.zona ? `<img src="graficos/z-${p.zona}0.webp" alt="" loading="lazy" decoding="async">` : `<i>${p.n}</i>`}<b>${esc(nomP(p))}</b>${sub}</button>`;
const cDonde = (b, t = '¿Dónde fue?') => `<div class="campo"><span class="et">${t}</span><div class="pot-g">${[...E.potreros].sort((x, y) => x.n - y.n).map(p => baldosaP(p, b)).join('')}<button type="button" data-a="pon" data-k="n" data-v="otro" aria-pressed="${b.n === 'otro'}"><i>${ico('pin')}</i><b>Otro lugar</b></button></div><input class="en" id="lugar" data-b="lugar" autocomplete="off" placeholder="¿Cuál? La casa, el camino…" aria-label="Otro lugar" value="${esc(b.lugar)}" style="margin-top:10px" ${b.n === 'otro' ? '' : 'hidden'}></div>`;

// ---------- por hacer: lo que se le encarga al trabajador y lo que quedó a medias ----------
const quedoH = e => e.medias ? `Quedó ${D.baja(D.comoQuedo(e.medias))}` : '', deH = id => D.porHacer(E, trab()).find(e => e.id === id);
const vistaH = e => { const p = e.potrero && pot(e.potrero); return p?.zona ? `<span class="h-f"><img src="graficos/z-${p.zona}0.webp" alt="" loading="lazy" decoding="async">${dibujoL(e.tipo)}</span>` : dibujoL(e.tipo); };
const filaHacer = e => { const el = trab(), q = quedoH(e), f = e.medias && e.medias.fecha > e.fecha ? e.medias.fecha : e.fecha; return `<li><button data-a="${el ? 'hacer' : 'encargo'}" data-id="${esc(e.id)}">${vistaH(e)}<span><b>${esc(e.tipo)}${donde(e)}</b>${q ? `<span class="sub aviso-a">${esc(q)}</span>` : ''}${e.nota ? `<span class="sub">${esc(e.nota)}</span>` : ''}${el ? e.por ? `<span class="sub">Lo pidió ${esc(e.por)}</span>` : '' : E.trabajadores.length > 1 && e.para ? `<span class="sub">Para ${esc(e.para)}</span>` : ''}</span>${el ? ico('sigue') : `<time>${sinAno(f)}<span>${f.slice(0, 4)}</span></time>`}</button></li>`; };
const listaHacer = (L, k = 999) => L.length ? `<ul class="ult toca hac ${trab() ? 'gr' : ''}">${L.slice(0, k).map(filaHacer).join('')}</ul>${L.length > k ? `<button class="btn" data-a="porhacer" style="margin-top:12px">Ver los ${L.length}</button>` : ''}` : '';
const recado = e => `${e.para ? `${e.para}, ` : ''}${e.medias ? 'falta terminar' : 'le encargo'} esto: ${D.baja(D.nombreLabor(e.tipo))}${dondeT(e)}.${e.nota ? ` ${e.nota}${/[.!?]$/.test(e.nota) ? '' : '.'}` : ''} Cuando lo haga, anótelo en la app.`;
function vEncargo(c) {
  const e = deH(c.id); if (!e) return { clase: 'abajo', titulo: 'Por hacer', cuerpo: '<p class="ayuda" style="margin:0">Esto ya no está por hacer.</p>' };
  const p = e.potrero && pot(e.potrero), m = e.medias, avisa = `<button class="btn si" data-a="hacerAvisa" data-id="${esc(e.id)}">${ico('compartir')}Avisarle por WhatsApp</button>`;
  return {
    clase: 'abajo', titulo: c.nuevo ? 'Encargo guardado' : `${e.tipo}${dondeT(e)}`, accion: c.nuevo || e.suelto ? '' : `<button class="redondo ancho" data-a="form" data-f="encargo" data-id="${esc(e.id)}">Editar</button>`,
    cuerpo: `<div class="h-v">${p?.zona ? `<img src="graficos/z-${p.zona}0.webp" alt="">` : dibujoL(e.tipo)}<div>${c.nuevo ? `<b>${esc(e.tipo)}${donde(e)}</b>` : ''}${e.nota ? `<p>${esc(e.nota)}</p>` : ''}${c.nuevo ? '' : `<p class="sub">${e.suelto ? `${esc(m.quien || 'Sin nombre')}, ${D.hace(m.fecha)}` : `${e.por ? `Lo pidió ${esc(e.por)}` : 'Se pidió'} ${D.hace(e.fecha)}`}</p>`}</div></div>
      ${m ? `<button class="alerta j-r" data-a="trabajo" data-id="${esc(m.id)}"><span><b>${esc(quedoH(e))}</b>${mayus(D.diaCorto(m.fecha))}</span>${ico('sigue')}</button>` : ''}
      ${c.nuevo ? `<p class="ayuda" style="margin:14px 0 0">A ${esc(e.para || 'él')} le sale en su app, en Por hacer. Si quieres, avísale ahora.</p>` : ''}
      <div class="dos-g" style="margin-top:18px">${avisa}${c.nuevo ? '<button class="btn" data-a="atras">Listo</button>' : `<button class="btn" data-a="hacerYa" data-id="${esc(e.id)}">${ico('ok')}Ya está hecho</button><button class="btn" data-a="hacerNo" data-id="${esc(e.id)}">Ya no hace falta</button>`}</div>`,
  };
}
// Al trabajador, cuando abre algo de Por hacer: lo que le pidieron, y el lugar ya puesto.
const cEnc = b => { const e = b.enc && deH(b.enc), q = e && quedoH(e); return e && (e.nota || q || e.por) ? `<div class="alerta v h-e">${e.por ? `<b>Lo pidió ${esc(e.por)}</b>` : ''}${e.nota ? `<p>${esc(e.nota)}</p>` : ''}${q ? `<p>${mayus(D.diaCorto(e.medias.fecha))}: ${esc(D.baja(q))}.</p>` : ''}</div>` : ''; };
const cSitio = b => { const p = b.n && b.n !== 'otro' && pot(+b.n); return b.enc && b.n && !b.verN ? `<div class="campo"><span class="et">¿Dónde fue?</span><div class="quien h-s">${p?.zona ? `<img src="graficos/z-${p.zona}0.webp" alt="">` : `<span class="dib">${ico('pin')}</span>`}<span><b>${esc(p ? nomP(p) : b.lugar)}</b></span><button type="button" data-a="verN">Cambiar</button></div></div>` : cDonde(b); };

// ¿Lo terminó? Casi siempre sí, y no hay que tocar nada. Si llovió o pasó algo, dice qué fue y si se fue o se puso a hacer otra cosa.
const MOT = { 'Llovió': 'lluvia', 'Se hizo tarde': 'tarde', 'Se dañó la máquina': 'danado', otro: 'otroM' }, sigueD = b => b.quedo !== 'si' && b.porque && b.porque !== 'Se hizo tarde';
function cQuedo(b) {
  const el = !!trab(), M = (k, t, ops) => `<div class="campo"><span class="et">${t}</span><div class="mot" role="group" aria-label="${t}">${ops.map(([v, x, i]) => `<button type="button" data-a="pon" data-k="${k}" data-v="${v}" aria-pressed="${b[k] === v}">${dibujo(i)}<b>${x}</b></button>`).join('')}</div>`;
  return cSeg(b, 'quedo', el ? '¿Lo terminó?' : '¿Se terminó?', [['si', 'Sí'], ['medias', 'A medias'], ['no', el ? 'No empecé' : 'Sin empezar']])
    + (b.quedo === 'si' ? '' : `${M('porque', '¿Qué pasó?', [...D.MOTIVOS.map(m => [m, m, MOT[m]]), ['otro', 'Otra cosa', MOT.otro]])}${b.porque === 'otro' ? `<input class="en" id="porqueT" data-b="porqueT" maxlength="60" autocomplete="off" aria-label="¿Qué pasó?" placeholder="Se acabó la gasolina, faltó alambre…" value="${esc(b.porqueT)}" style="margin-top:10px">` : ''}</div>`)
    + (sigueD(b) ? `${M('luego', '¿Qué hizo después?', [['fue', el ? 'Me fui' : 'Se fue', 'ido'], ['otra', el ? 'Hice otra cosa' : 'Hizo otra cosa', 'labor']])}</div>` : '');
}

// ---------- decir cuál es cada potrero (una sola vez) ----------
let mapaU = null; const lado = matchMedia('(min-width:900px)'); // en computadora el panel va a un lado del mapa
const ZONAS = () => Object.keys(GM.z).sort();
function vUbicar(c) {
  c.r ??= Object.fromEntries(E.potreros.filter(p => p.zona).map(p => [p.zona, p.n]));
  c.z ??= c.pide ? '' : ZONAS().find(z => !c.r[z]) || ZONAS()[0];
  return { clase: 'ubicar', titulo: titU(c), cuerpo: '<div class="mapa" id="mapaU"></div>', pie: pieUbicar(c), listo: el => {
    mapaU = montarMapa($('#mapaU', el), GM, pinesU(c), { toca: z => { c.z = z; c.otro = undefined; c.fin = false; pasoU(c); }, margen: () => { const f = $('.p-pie', el); return lado.matches ? { a: 24, b: 24, l: 24, r: (f?.offsetWidth || 0) + 48 } : { a: ($('.p-cab', el)?.offsetHeight || 96) - 16, b: (f?.offsetHeight || 0) + 18, l: 14, r: 14 }; }, tapado: () => lado.matches ? 0 : Math.max(0, ($('.p-pie', el)?.offsetHeight || 0) - 34) });
    cabU(c); c.intro || !c.z ? mapaU.todo(false) : mapaU.zona(c.z, false);
  } };
}
const nomU = (c, n) => { const p = pot(n) || c.nuevos?.find(x => x.n === n); return p?.nombre || `Potrero ${n}`; };
const pinesU = c => Object.fromEntries(ZONAS().map(z => { const n = c.r[z], sel = !c.intro && !c.fin && z === c.z; return [z, { clase: `${sel ? 'z-sel z-pide' : n ? 'z-verde' : 'z-libre'}`, pin: n ? esc(nomU(c, n)) : sel ? '?' : '', largo: !!n, nombre: n ? nomU(c, n) : 'Potrero sin nombre' }]; }));
function pieUbicar(c) {
  const L = E.potreros.concat(c.nuevos || []), usados = new Set(Object.values(c.r)), Z = ZONAS(), van = Z.filter(z => c.r[z]).length;
  if (c.pide) { // viene de un potrero que no tiene lugar: toca dónde está
    const yo = esc(nomU(c, c.pide)), n = c.z && c.r[c.z], el = n && esc(nomU(c, n));
    return !c.z ? `<p class="u-t">Toca su lugar en el mapa</p><p>Si no aparece, déjalo así. Igual puedes registrar ahí el ganado, las fumigaciones y los trabajos.</p><button class="btn" data-a="atras" style="margin-top:16px;width:100%">Dejarlo así</button>`
      : `<p class="u-t">${n ? `Ahí está ${el}` : 'Ese no tiene nombre todavía'}</p>${n ? `<p>Si pones ${yo}, ${el} se queda sin lugar en el mapa.</p>` : ''}<div class="dos-b"><button class="btn si" data-a="uAqui">Poner ${yo}</button><button class="btn" data-a="atras">Dejarlo así</button></div>`;
  }
  if (c.intro) return `<p class="u-t">Primero, los potreros</p><p>Iremos uno por uno en el mapa para que elijas su nombre. Se hace una sola vez, así que conviene que lo haga quien los conoce.</p><div class="dos-b"><button class="btn si" data-a="uEmpezar">Empezar</button><button class="btn" data-a="atras">Ahora no</button></div>`;
  if (c.fin) return `<p class="u-t">${van === Z.length ? 'Ya están todos' : `Van ${van} de ${Z.length}`}</p><p>Mira el mapa. Si alguno no es, tócalo y elige otro nombre.</p><div class="dos-b"><button class="btn si" data-a="uGuardar">Guardar</button>${van < Z.length ? '<button class="btn" data-a="uSigue">Seguir</button>' : ''}</div>`;
  const n = c.r[c.z];
  return `<p class="u-p"><span>${van} de ${Z.length} listos</span><i><u style="width:${van / Z.length * 100}%"></u></i></p>${c.otro !== undefined ? `<div class="campo u-otro"><label for="uotro">Nombre del potrero</label><div class="con-b"><input class="en" id="uotro" data-i="uotro" autocomplete="off" value="${esc(c.otro)}" placeholder="Escríbelo aquí"><button class="btn si" data-a="uPoner">Poner</button></div></div>`
    : `<div class="nombres" role="group" aria-label="Elige el nombre">${L.map(p => `<button data-a="uNombre" data-id="${p.n}" aria-pressed="${n === p.n}" ${usados.has(p.n) && n !== p.n ? 'class="ya"' : ''}>${esc(p.nombre || `Potrero ${p.n}`)}</button>`).join('')}<button class="otro" data-a="uOtro">Otro nombre</button></div>`}
    <div class="u-pie"><button data-a="uSaltar">No sé, saltar</button>${van ? '<button data-a="uFin">Terminar</button>' : ''}</div>`;
}
const titU = c => c.pide ? `¿Dónde está ${nomU(c, c.pide)}?` : c.intro ? '' : c.fin ? 'Así quedan' : '¿Cuál es este potrero?', cabU = c => { const h = $('.ubicar .p-cab h2'); if (h) h.textContent = titU(c); };
function pasoU(c) { const el = capasEl.lastElementChild; $('.p-pie', el).innerHTML = pieUbicar(c); cabU(c); mapaU.pinta(pinesU(c)); c.intro || c.fin || !c.z ? mapaU.todo(true) : mapaU.zona(c.z, true); recordar(); }
function sigueU(c) { const Z = ZONAS(), i = Z.indexOf(c.z), s = [...Z.slice(i + 1), ...Z.slice(0, i + 1)].find(z => !c.r[z] && z !== c.z); c.otro = undefined; if (s) c.z = s; else c.fin = true; pasoU(c); }
function ponerU(c, n) { for (const z in c.r) if (c.r[z] === n) delete c.r[z]; c.r[c.z] = n; sigueU(c); }

// ---------- ficha ----------
function vFicha(c) {
  const a = E.animales.get(c.id); if (!a) return { titulo: 'Animal', cuerpo: '' };
  const cat = D.categoria(E, a), activo = a.estado === 'finca', m = E.animales.get(a.madre), p = E.animales.get(a.padre), hijos = D.crias(E, a.id), partos = D.partosDe(E, a.id);
  const toca = D.sanidad(E).filter(g => g.ids.includes(a.id)), px = activo ? parto1(a) : null, iv = D.intervalos(E, a.id), max = Math.max(1, ...iv.map(x => x.dias));
  const frase = [`${cat}${a.raza ? ' ' + a.raza : ', raza desconocida'}`, a.caracter && a.caracter.toLowerCase()].filter(Boolean).join(', ') + '.' + (a.alias?.length ? ` También le dicen ${a.alias.join(' o ')}.` : '');
  const acc = activo ? [['tratamiento', 'Tratar'], ...(a.sexo === 'H' && cat !== 'Ternera' ? [['parto', 'Parto'], ['monta', 'Monta']] : []), ['venta', 'Vender'], ['muerte', 'Murió'], ['nota', 'Nota']] : [['nota', 'Nota']];
  const machos = activo && a.sexo === 'H' && cat !== 'Ternera' ? machosEn(D.hoy()) : [];
  const H = D.eventosDe(E, a.id), grupos = {}; H.forEach(e => (grupos[e.fecha ? e.fecha.slice(0, 4) : 'Sin fecha'] ??= []).push(e));
  const TXT = e => { const k = E.animales.get(e.cria); return { Parto: `<b>Parió</b> ${k ? `a ${nom(k)}, n.º ${k.num}` : ''}`, 'Pérdida': '<b>Perdió la cría</b>', Venta: `<b>Venta</b>${e.precio ? ` por ${D.dinero(e.precio)}` : ', sin precio anotado'}`, Muerte: '<b>Murió</b>', Nota: '<b>Nota</b>', Monta: `<b>Monta</b>${k ? ` con ${nom(k)}` : ''}`, Vacuna: `<b>Vacuna</b> ${esc(e.detalle)}`, Tratamiento: esc(e.detalle) }[e.tipo]; };
  const corta = a.nac ? (x => x < 24 ? D.n(x, 'mes', 'meses') : D.n(Math.floor(x / 12), 'año', 'años'))(D.meses(a.nac, D.hoy())) : '';
  const fichas = [corta && [corta, a.nacEst ? 'edad aproximada' : 'de edad'], a.sexo === 'H' && partos.length && [String(partos.length), partos.length === 1 ? 'parto registrado' : 'partos registrados'], partos.length && activo && [D.n(D.dias(partos.at(-1).fecha, D.hoy()), 'día', 'días'), 'desde el último parto'], a.sexo === 'M' && hijos.length && [String(hijos.length), hijos.length === 1 ? 'cría registrada' : 'crías registradas']].filter(Boolean);
  return {
    clase: 'ficha clara', titulo: `N.º ${a.num}`, accion: `<button class="redondo ancho" data-a="form" data-f="animal" data-id="${a.id}">Editar</button>`,
    cuerpo: `<div class="f-foto animal" style="--p:${proporcion(a)}">${imagen(a, '')}<span class="f-b">${E.fotos.get(a.id) ? `<button class="ancho" data-a="fotoM" data-id="${a.id}">${ico('camara')}Foto</button>` : `<button class="ancho" data-a="foto" data-id="${a.id}">${ico('camara')}Poner foto</button>`}</span></div>
    <div class="f-hoja"><div class="f-cab">${arete(a, 'g')}<div><h2>${nom(a)}</h2><p>${esc(frase)}${activo ? '' : ` <b>${linea(a)}.</b>`}</p></div></div>
    ${fichas.length ? `<div class="datos-r">${fichas.map(f => `<p><b>${f[0]}</b>${f[1]}</p>`).join('')}</div>` : ''}
    ${px ? `<section class="parto">${px.faltan <= 30 ? `<div class="cinta"><b>¿Ya parió?</b><span><button data-a="form" data-f="parto" data-id="${a.id}">Sí, registrar</button><button data-a="vacia" data-id="${a.id}">No está preñada</button></span></div>` : ''}<div class="parto-c"><h3>Próximo parto estimado</h3><p class="grande">${D.fecha(px.fecha)}</p><p>${cuando(px.faltan)}</p>${pista(px)}<div class="extremos"><span>${px.base === 'monta' ? 'Monta' : 'Último parto'}: ${D.fecha(px.desde)}</span><span>${px.dias} días</span></div>
      <p class="pie-n">${px.base === 'propio' ? `Calculado con su promedio de ${px.dias} días entre partos (${D.n(px.veces, 'intervalo', 'intervalos')}).` : px.base === 'finca' ? 'Solo tiene un parto registrado, así que uso los 343 días de tu hoja.' : `Contando ${D.GESTACION} días desde la monta.`}</p></div></section>` : activo && D.vacia(E, a) ? `<section class="parto"><div class="parto-c"><p class="grande">No está preñada</p><p>Desde el ${D.fecha(D.vacia(E, a).fecha)}. Cuando la cubra el toro, registra la monta y la app calcula el parto.</p><button class="btn" data-a="form" data-f="monta" data-id="${a.id}" style="margin-top:12px">Registrar monta</button></div></section>` : ''}
    <div class="acc">${acc.map(x => `<button data-a="form" data-f="${x[0]}" data-id="${a.id}">${dibujo(x[0])}${x[1]}</button>`).join('')}</div>
    ${m || p || hijos.length ? `<section class="bloque"><h3>Familia</h3><div class="fam">${m ? mini(m, 'Su madre') : ''}${p ? mini(p, 'Su padre') : ''}${hijos.map(h => mini(h, `${h.sexo === 'H' ? 'Hija' : 'Hijo'}, ${h.nac ? h.nac.slice(0, 4) : ''}`)).join('')}</div></section>` : ''}
    ${toca.length ? `<section class="bloque"><h3>Lo que le toca</h3><ul class="turnos">${toca.map(g => `<li><button data-a="toca" data-id="${esc(g.clave)}"><b>${esc(g.que)}</b><span>${D.fecha(g.fecha)}</span>${cuando(g.faltan)}</button></li>`).join('')}</ul></section>` : ''}
    ${iv.length > 1 ? `<section class="bloque"><h3>Días entre partos</h3><ul class="ints">${iv.map(x => `<li><span>${x.de.slice(0, 4)} a ${x.a.slice(0, 4)}</span><span class="barra" style="width:${x.dias / max * 100}%"></span><span>${x.dias}</span></li>`).join('')}</ul></section>` : ''}
    <section class="bloque"><h3>Datos</h3><dl class="dl"><dt>Edad</dt><dd>${a.nac ? D.edad(a.nac) : 'Desconocida'}${a.nac ? ` <span class="sub">Nació el ${D.fecha(a.nac)}${a.nacEst ? ', fecha estimada' : ''}</span>` : ''}</dd><dt>Origen</dt><dd>${a.origen === 'finca' ? 'Nació en la finca' : 'Llegó de afuera'}${a.llegada ? `, el ${D.fecha(a.llegada)}` : ''}</dd>${m ? '' : `<dt>Madre</dt><dd>No registrada</dd>`}${p ? '' : `<dt>Padre</dt><dd>No registrado</dd>`}${a.nota ? `<dt>Nota</dt><dd>${esc(a.nota)}</dd>` : ''}</dl></section>
    ${machos.length ? `<section class="bloque"><h3>Parentesco con los machos</h3><ul class="turnos">${machos.map(x => { const k = D.parentesco(E, a, x); return `<li><b>${nom(x)}, n.º ${x.num}</b><span>${k ? `<span class="aviso-r">${esc(k)}, evitar</span>` : 'sin parentesco registrado'}</span></li>`; }).join('')}</ul><p class="pie-n">Solo compara lo que está anotado. Mejora si registras el padre en cada parto.</p></section>` : ''}
    <section class="bloque"><h3>Historia</h3><div class="hist">${Object.keys(grupos).sort((x, y) => x === 'Sin fecha' ? 1 : y === 'Sin fecha' ? -1 : y - x).map(g => `<h4>${g}</h4><ul>${grupos[g].sort((x, y) => x.fecha < y.fecha ? 1 : -1).map(e => { const k = e.tipo === 'Parto' && E.animales.get(e.cria), u = k && E.fotos.get(k.id); return `<li><button data-a="form" data-f="evento" data-id="${e.id}"><span class="f">${e.fecha ? sinAno(e.fecha) : ''}</span><span class="t">${TXT(e)}${e.nota ? `<span>${esc(e.nota)}</span>` : ''}</span>${u ? `<span class="foto"><span class="m">${img(u, 'c')}</span></span>` : ''}</button></li>`; }).join('')}</ul>`).join('') || '<p>Todavía no tiene registros.</p>'}</div></section></div>`,
  };
}

// ---------- elegir animales ----------
const VARIOS = ['tratamiento', 'venta'];
const SOLO_H = ['parto', 'monta'];
const TITULO = { tratamiento: '¿A quiénes?', venta: '¿Cuáles se venden?', parto: '¿Quién parió?', monta: '¿Qué vaca?', muerte: '¿Cuál murió?', nota: '¿De qué animal?' };
function candidatos(f) {
  let l = D.enFinca(E);
  if (SOLO_H.includes(f)) l = l.filter(a => a.sexo === 'H' && D.categoria(E, a) !== 'Ternera');
  if (f === 'parto') { const k = a => parto1(a)?.fecha || '9'; return l.sort((a, b) => k(a) < k(b) ? -1 : k(a) > k(b) ? 1 : a.num - b.num); }
  return D.porNumero(l);
}
function vElegir(c) {
  const varios = VARIOS.includes(c.f), l = candidatos(c.f).filter(a => D.busca(E, a, c.q || '')), sel = new Set(c.b.ids);
  const todos = candidatos(c.f), marcados = g => { const x = todos.filter(a => g === 'todos' || enGrupo(a, g)); return x.length && x.every(a => sel.has(a.id)); };
  return {
    titulo: TITULO[c.f],
    cuerpo: `<label class="caja-b">${ico('lupa')}<span class="sr">Buscar</span><input data-i="qe" type="search" placeholder="Nombre o número" autocomplete="off" value="${esc(c.q || '')}"></label>
    ${varios ? `<div class="marcar" role="group" aria-label="Marcar por grupo"><button class="chip" data-a="grupo" data-id="todos" aria-pressed="${marcados('todos')}">Todos <b>${todos.length}</b></button>${GRUPOS.map(g => { const k = todos.filter(a => enGrupo(a, g[0])).length; return k ? `<button class="chip" data-a="grupo" data-id="${g[0]}" aria-pressed="${marcados(g[0])}">${g[1]} <b>${k}</b></button>` : ''; }).join('')}</div>` : ''}
    <div class="elegir" id="elegir">${opciones(l, sel)}</div>`,
    pie: varios ? `<button class="btn si" data-a="seguir" ${sel.size ? '' : 'disabled'}>${sel.size ? `Seguir con ${D.n(sel.size, 'animal', 'animales')}` : 'Marca al menos un animal'}</button>` : '',
  };
}
const opciones = (l, sel) => l.map(a => `<button data-a="marca" data-id="${a.id}" aria-pressed="${sel.has(a.id)}">${foto(a, 'c', 't').replace(/<\/span>$/, `<span class="ok">${ico('ok')}</span></span>`)}<b>${nom(a)}</b><span class="sub">${D.categoria(E, a)}</span></button>`).join('') || '<p class="vacio" style="grid-column:1/-1">Ningún animal coincide con la búsqueda.</p>';

function empezar(f, id, extra = {}) {
  if (S.capas.at(-1)?.tipo === 'registrar') quitar(); // el menú se cambia por el formulario
  const base = S.capas.length;
  const b = { vuelve: base, fecha: D.hoy(), nota: '', ids: id ? [id] : [], ...INICIO[f]?.(id), ...extra };
  if (['animal', 'mover', 'evento', 'potrero', 'fumigar', 'labor', 'encargo'].includes(f) || id) abrir({ tipo: 'form', f, b }); else abrir({ tipo: 'elegir', f, b });
}

// ---------- formularios ----------
const machosEn = f => D.porNumero([...E.animales.values()].filter(a => a.sexo === 'M' && a.nac && D.meses(a.nac, f) >= 10 && (a.estado === 'finca' || [ev(a, 'Venta'), ev(a, 'Muerte')].some(x => x?.fecha >= f))));
const cFecha = (b, t = 'Fecha') => `<div class="campo"><label for="fecha">${t}</label><input class="en" id="fecha" data-b="fecha" type="date" max="${D.hoy()}" value="${b.fecha}"><div id="av-fecha"></div></div>`;
const cNota = (b, t = 'Nota (opcional)') => `<div class="campo"><label for="nota">${t}</label><textarea class="en" id="nota" data-b="nota">${esc(b.nota)}</textarea></div>`;
const cSeg = (b, k, t, ops) => `<div class="campo"><span class="et">${t}</span><div class="seg" role="group" aria-label="${t}">${ops.map(([v, x]) => `<button type="button" data-a="pon" data-k="${k}" data-v="${v}" aria-pressed="${String(b[k]) === v}">${x}</button>`).join('')}</div></div>`;
const cFoto = b => `<div class="campo"><span class="et">Foto (opcional)</span><div class="foto-f">${b.foto ? `<span class="foto"><span class="m">${img(b.foto, 't')}</span></span>` : ''}<button type="button" class="btn" data-a="fotoB">${b.foto ? 'Cambiar foto' : 'Tomar o elegir foto'}</button></div></div>`;
const quienEs = (a, cambia) => `<div class="quien">${foto(a, 'c')}<span><b>${nom(a)}</b><span class="sub">${linea(a)}</span></span>${cambia ? '<button data-a="atras">Cambiar</button>' : ''}</div>`;
const alerta = (t, c = '') => t ? `<p class="alerta ${c}">${t}</p>` : '';
const futura = b => b.fecha > D.hoy();
const puedeCambiar = () => S.capas.at(-2)?.tipo === 'elegir';

const TALLA = { grande: 'Vacas y toros', mediano: 'Vaconas y toretes', cria: 'Crías' };
const grupoT = b => { const g = {}; b.ids.forEach(i => (g[D.talla(E, E.animales.get(i), b.fecha)] ??= []).push(i)); return g; };
// La dosis más repetida de la última vez que se usó ese producto en animales de ese tamaño.
function ultimaDosis(p, talla) {
  const rx = new RegExp(p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?: [\\d,]+%)? ([\\d,]+) ml'), usos = [];
  for (const e of E.eventos.values()) {
    if (e.tipo !== 'Tratamiento' || !e.fecha) continue;
    const a = E.animales.get(e.animal), m = e.detalle.match(rx); if (a && m && D.talla(E, a, e.fecha) === talla) usos.push([e.fecha, m[1]]);
  }
  const f = usos.map(u => u[0]).sort().at(-1), veces = {}; usos.filter(u => u[0] === f).forEach(u => { veces[u[1]] = (veces[u[1]] || 0) + 1; });
  return Object.entries(veces).sort((x, y) => y[1] - x[1])[0]?.[0] || '';
}
const num = v => { const x = parseFloat(String(v).replace(',', '.')); return Number.isFinite(x) ? x : 0; };
const coma = v => String(v).replace('.', ',');
const esVac = D.esVacuna;
// Cada cuánto toca: se elige la primera vez y después viene puesto lo mismo.
const CADA = [[3, '3 meses'], [4, '4 meses'], [6, '6 meses'], [12, '1 año']];
const tocan = b => [...(b.items.some(i => D.esDesparasitante(i.p)) ? [D.DESPARASITACION] : []), ...b.items.filter(i => esVac(i.p)).map(i => D.claseVacuna(i.p))];
const recordado = () => { try { return JSON.parse(localStorage.getItem('seikes.cada')) || {}; } catch { return {}; } };
function cadaDe(b, k) { // {m: meses}, {m: 0} sin aviso, {f: fecha escrita}; null si falta elegir
  b.cada ??= {}; if (b.cada[k] !== undefined) return b.cada[k];
  const u = D.ultimaConAviso(E, k), m = u && CADA.find(c => D.sumarMeses(u.fecha, c[0]) === u.prox);
  return b.cada[k] = m ? { m: m[0] } : u ? { f: D.sumar(b.fecha || D.hoy(), D.dias(u.fecha, u.prox)) } : recordado()[k] === 0 ? { m: 0 } : k === 'desp' ? { m: 6 } : null;
}
const proxDe = (b, k) => { const v = cadaDe(b, k); return !v || !b.fecha ? '' : v.m ? D.sumarMeses(b.fecha, v.m) : v.f || ''; };
const cProx = (b, c, i) => { const v = cadaDe(b, c.k), op = (x, t, si) => `<button type="button" data-a="cada" data-k="${esc(c.k)}" data-v="${x}" aria-pressed="${!!si}">${t}</button>`; return `<div class="campo"><span class="et">${c.k === 'desp' ? '¿Cuándo toca la próxima desparasitación?' : `¿Cuándo toca otra vez la ${esc(c.que.charAt(0).toLowerCase() + c.que.slice(1))}?`}</span><div class="opc" role="group">${CADA.map(([m, t]) => op(m, `En ${t}`, v?.m === m)).join('')}${op('f', 'Otra fecha', v && 'f' in v)}${op(0, 'Sin aviso', v?.m === 0)}</div>${v && 'f' in v ? `<input class="en" style="margin-top:10px" type="date" data-i="cadaf" data-k="${esc(c.k)}" value="${v.f}" min="${D.sumar(b.fecha || D.hoy(), 1)}" aria-label="Fecha en que toca">` : ''}<div id="av-c${i}"></div></div>`; };
const dosisDe = (b, it, id) => b.aj?.[id]?.[it.p] ?? it.d[D.talla(E, E.animales.get(id), b.fecha)] ?? '';
const itemsDe = (b, id) => b.items.map(it => esVac(it.p) ? { p: it.p } : { p: it.p, c: coma(it.c || ''), ml: num(dosisDe(b, it, id)) }).filter(i => esVac(i.p) || i.ml > 0);

const INICIO = {
  pago(id) {
    const p = E.pagos.get(id); if (p) return { ...p, dias: p.dias.map(x => [...x]), valor: p.valor ? coma(p.valor) : '', nota: p.nota || '', prox: p.prox || '', editar: true, ids: [] };
    const b = { quien: id, ids: [], dias: D.porPagar(E, id).map(d => [d.fecha, d.v]), valor: '', prox: '', solo: { valor: true, prox: true } }; return cuentaPago({ fecha: D.hoy(), ...b });
  },
  sueldo(id) { const w = persona(id), c = w.pago || {}; return { quien: id, ids: [], cada: c.cada || '', num: c.cada === 'dias' ? String(c.num) : '', prox: c.cada && c.cada !== 'dias' ? D.tocaPago(E, w)?.fecha || c.prox : '', valor: c.valor ? coma(c.valor) : '' }; },
  tratamiento: () => ({ items: [], aj: {} }), venta: () => ({ precios: {}, comprador: '' }), muerte: () => ({ causa: '' }), monta: () => ({ macho: '' }),
  parto: () => ({ viva: 'si', sexo: '', nombre: '', raza: null, padre: '', foto: '' }),
  mover: () => ({ n: '' }), nota: () => ({}),
  fumigar: id => { const f = id && E.fumigaciones.get(id); return f ? { ...f, n: f.potrero, q: [...f.quimicos], espera: f.espera || '', fotos: (f.fotos || []).map(k => ({ k, url: E.fotos.get(k) })), editar: true, ids: [] } : { n: '', q: [], espera: '', fotos: [], ids: [] }; },
  labor: id => { const t = id && E.trabajos.get(id), L = D.LABORES; return t ? { id, editar: true, ids: [], fecha: t.fecha, tipo: L.includes(t.tipo) ? t.tipo : 'Otra labor', otraT: L.includes(t.tipo) ? '' : t.tipo, n: t.potrero ? String(t.potrero) : t.lugar ? 'otro' : '', lugar: t.lugar || '', quedo: t.quedo || 'si', porque: !t.porque || D.MOTIVOS.includes(t.porque) ? t.porque || '' : 'otro', porqueT: D.MOTIVOS.includes(t.porque) ? '' : t.porque || '', luego: t.luego || '', desc: t.desc || '', q: [...(t.quimicos || [])], quien: t.quien, fotos: (t.fotos || []).map(k => ({ k, r: rolFoto(k), url: E.fotos.get(k) })) } : { ids: [], tipo: '', otraT: '', n: '', lugar: '', quedo: 'si', porque: '', porqueT: '', luego: '', desc: '', q: [], fotos: [], quien: trab() || E.trabajadores[0]?.nombre || S.quien || '' }; },
  encargo: id => { const e = id && E.encargos.get(id), L = D.LABORES; return e ? { id, editar: true, ids: [], fecha: e.fecha, para: e.para, por: e.por, tipo: L.includes(e.tipo) ? e.tipo : 'Otra labor', otraT: L.includes(e.tipo) ? '' : e.tipo, n: e.potrero ? String(e.potrero) : e.lugar ? 'otro' : '', lugar: e.lugar || '', desc: e.nota || '' } : { ids: [], para: E.trabajadores[0]?.nombre || '', tipo: '', otraT: '', n: '', lugar: '', desc: '' }; },
  potrero: id => { const p = pot(+id); return { n: p.n, nombre: p.nombre, zona: p.zona || '', ids: [] }; },
  evento: id => ({ ...E.eventos.get(id), ids: [] }),
  animal: id => id ? { ...E.animales.get(id), alias: (E.animales.get(id).alias || []).join(', '), editar: true, ids: [] } : { num: D.siguienteNumero(E), nombre: '', alias: '', sexo: '', raza: '', nac: '', nacEst: true, madre: '', padre: '', origen: 'afuera', llegada: D.hoy(), caracter: '', estado: 'finca', nota: '', foto: '', ids: [] },
};
function cQuim(b) {
  const info = Object.fromEntries([...D.QUIMICOS, ...D.OTROS_QUIMICOS]), base = D.QUIMICOS.map(q => q[0]), mas = D.OTROS_QUIMICOS.map(q => q[0]).filter(q => b.masq || b.q.includes(q)), L = [...new Set([...base, ...E.quimicos, ...mas, ...b.q])];
  return `<fieldset class="campo checks"><legend>${trab() ? '¿Qué químicos usó?' : '¿Qué químicos se usaron?'}</legend><small>${trab() ? 'Marque varios si los mezcló.' : 'Marca varios si los mezclaron.'}</small>${L.map(q => `<label><input type="checkbox" data-i="quim" data-id="${esc(q)}" ${b.q.includes(q) ? 'checked' : ''}><span>${esc(q)}${info[q] ? `<small>${info[q]}</small>` : ''}</span></label>`).join('')}
        <div class="u-pie">${b.masq ? '<span></span>' : '<button type="button" data-a="masQ">Ver más</button>'}<button type="button" data-a="otroQ">${ico('suma')}Agregar otro químico</button></div>${b.otroq !== undefined ? `<div class="con-b"><input class="en" id="otroq" data-b="otroq" placeholder="Nombre del químico" aria-label="Nombre del químico" autocomplete="off" value="${esc(b.otroq)}"><button type="button" class="btn si" data-a="agregarQ">Agregar</button></div>` : ''}</fieldset>`;
}
// Escoger un animal viendo su foto: si son pocos, en una tira; si son muchos, en una pantalla con buscador.
const baldosa = (a, si, d) => `<button type="button" ${d} data-v="${a.id}" aria-pressed="${si}">${foto(a, 'c', 't').replace(/<\/span>$/, `<span class="ok">${ico('ok')}</span></span>`)}<b>${nom(a)}</b><span class="sub">${a.estado === 'finca' ? D.categoria(E, a) : a.estado === 'vendido' ? 'Vendido' : 'Murió'}</span></button>`;
const ninguno = (t, si, d) => `<button type="button" ${d} data-v="" aria-pressed="${si}"><span class="foto n"><span class="m"><span class="sinfoto">${ico('vaca')}</span></span><span class="ok">${ico('ok')}</span></span><b>${t}</b></button>`;
function cCual(b, k, t, L, vacio, ayuda = '') {
  const a = E.animales.get(b[k]), d = `data-a="pon" data-k="${k}"`;
  return `<div class="campo"><span class="et">${t}</span>${L.length > 8 ? `<div class="quien">${a ? foto(a, 'c') : `<span class="foto"><span class="m"><span class="sinfoto">${ico('vaca')}</span></span></span>`}<span><b>${a ? nom(a) : vacio}</b>${a ? `<span class="sub">${linea(a)}</span>` : ''}</span><button type="button" data-a="cual" data-k="${k}">${a ? 'Cambiar' : 'Elegir'}</button></div>` : `<div class="elegir pocos" role="group" aria-label="${t}">${ninguno(vacio, !a, d)}${L.map(x => baldosa(x, x.id === b[k], d)).join('')}</div>`}${ayuda}</div>`;
}
const bDe = c => c.b || S.capas[S.capas.indexOf(c) - 1].b;
const deSexo = c => D.porNumero([...E.animales.values()].filter(a => a.id !== bDe(c).id && a.sexo === (c.k === 'madre' ? 'H' : 'M'))).sort((x, y) => (x.estado !== 'finca') - (y.estado !== 'finca'));
const opcionesC = c => (c.q ? '' : ninguno(c.k === 'madre' ? 'No registrada' : 'No registrado', !bDe(c)[c.k], 'data-a="cualP"')) + (deSexo(c).filter(a => D.busca(E, a, c.q || '')).map(a => baldosa(a, a.id === bDe(c)[c.k], 'data-a="cualP"')).join('') || (c.q ? '<p class="vacio" style="grid-column:1/-1">Ningún animal coincide con la búsqueda.</p>' : ''));
function vCual(c) { return { titulo: c.k === 'madre' ? '¿Quién es la madre?' : '¿Quién es el padre?', cuerpo: `<label class="caja-b">${ico('lupa')}<span class="sr">Buscar</span><input data-i="qc" type="search" placeholder="Nombre o número" autocomplete="off" value="${esc(c.q || '')}"></label><div class="elegir" id="cuales">${opcionesC(c)}</div>` }; }

const FORM = {
  pago(b) {
    const w = persona(b.quien), P = D.diasDe(E, b.quien).filter(d => d.v > 0 && (!d.pago || d.pago === b.id)), si = new Set(b.dias.map(x => x[0]));
    return {
      titulo: b.editar ? `Pago a ${b.quien}` : `Pagar a ${b.quien}`,
      cuerpo: cFecha(b, '¿Cuándo se le pagó?') + `<div class="campo"><span class="et">¿Qué días cubre?</span>${P.length > 9 && !b.verD ? `<p class="j-c">${mayus(D.cuantosDias(D.sumaDias(b.dias.map(x => ({ v: x[1] })))))}, ${quePago(b)} <button type="button" data-a="verD">Cambiar</button></p>` : `<div class="opc" role="group">${P.map(d => `<button type="button" data-a="diaE" data-v="${d.fecha}" aria-pressed="${si.has(d.fecha)}">${D.diaCorto(d.fecha)}${d.v < 1 ? ' ½' : D.porDecidir(d) ? ', se fue antes' : ''}</button>`).join('')}</div><small>${b.editar ? 'En amarillo, los días de este pago.' : 'Están todos los que se le deben. Toca uno si no entra en este pago.'}</small>`}</div>
        <div class="campo"><label for="valor">¿Cuánto se le pagó? (opcional)</label><span class="con-u ancho"><span>$</span><input class="en" id="valor" data-i="solo" data-k="valor" inputmode="decimal" autocomplete="off" value="${esc(b.valor)}"></span><small>${esc(b.quien)} no ve este valor.</small></div>
        ${w.pago?.cada && w.pago.cada !== 'dias' ? `<div class="campo"><label for="prox">¿Cuándo toca el próximo pago?</label><input class="en" id="prox" data-i="solo" data-k="prox" type="date" value="${b.prox}"><div id="prox-t"></div></div>` : ''}` + cNota(b),
      pie: `${b.editar && b.por ? `<p class="por">Lo registró ${esc(b.por)}</p>` : ''}<button class="btn si" data-a="guardar" id="g"></button>${b.editar ? '<button class="btn peligro" data-a="borrarP">Borrar este pago</button>' : ''}`,
    };
  },
  sueldo(b) {
    return {
      titulo: `Cómo se le paga a ${b.quien}`,
      cuerpo: `<div class="campo"><span class="et">¿Cada cuánto?</span><div class="opc" role="group">${Object.entries(CADA_T).map(([k, t]) => `<button type="button" data-a="cadaP" data-v="${k}" aria-pressed="${b.cada === k}">${t}</button>`).join('')}</div></div>
        ${b.cada === 'dias' ? `<div class="campo"><label for="num">¿Cuántos días tiene que completar?</label><input class="en" id="num" data-b="num" inputmode="numeric" autocomplete="off" value="${esc(b.num)}"></div>` : b.cada ? `<div class="campo"><label for="prox">¿Cuándo toca el próximo pago?</label><input class="en" id="prox" data-b="prox" type="date" min="${D.hoy()}" value="${b.prox}"><div id="prox-t"></div></div>` : ''}
        <div class="campo"><label for="valor">¿Cuánto se le paga por día? (opcional)</label><span class="con-u ancho"><span>$</span><input class="en" id="valor" data-b="valor" inputmode="decimal" autocomplete="off" value="${esc(b.valor)}"></span><small>Así la app calcula cuánto se le debe. ${esc(b.quien)} no ve los valores.</small></div>`,
      pie: '<button class="btn si" data-a="sueldoG" id="g"></button>',
    };
  },
  labor(b) {
    const el = !!trab(), tipos = [...D.LABORES, 'Otra labor'], gente = [...new Set([...E.trabajadores.map(w => w.nombre), ...FAMILIA.map(f => f[1]), b.quien].filter(Boolean))], visto = b.editar && E.trabajos.get(b.id)?.visto;
    return {
      titulo: b.editar ? 'Editar trabajo' : el ? (b.enc && b.otraT) || b.tipo : 'Trabajo de la finca',
      cuerpo: (el ? cEnc(b) : '') + (el && !b.editar ? '' : `<div class="campo"><span class="et">¿Qué se hizo?</span><div class="opc">${tipos.map(t => `<button type="button" data-a="tipoL" data-v="${t}" aria-pressed="${b.tipo === t}">${t}</button>`).join('')}</div></div>`)
        + (b.tipo === 'Otra labor' && !(el && b.enc) ? `<div class="campo"><label for="otraT">¿Qué labor fue?</label><input class="en" id="otraT" data-b="otraT" autocomplete="off" placeholder="Arreglar el corral, limpiar…" value="${esc(b.otraT)}"></div>` : '')
        + (el ? '' : `<div class="campo"><span class="et">¿Quién lo hizo?</span><div class="opc">${gente.map(g => `<button type="button" data-a="pon" data-k="quien" data-v="${esc(g)}" aria-pressed="${b.quien === g}">${esc(g)}</button>`).join('')}</div></div>`)
        + cQuedo(b) + cSitio(b) + (b.tipo === 'Fumigar' && b.quedo !== 'no' ? cQuim(b) : '') + cFotosL(b)
        + `<div class="campo"><label for="desc">${el ? 'Cuente cómo le fue' : 'Descripción'} (opcional)</label><div class="dic"><textarea class="en" id="desc" data-b="desc">${esc(b.desc)}</textarea>${dicta ? `<button type="button" data-a="dictar" aria-label="Dictar con la voz">${ico('mic')}</button>` : ''}</div>${dicta ? '' : `<small>${el ? 'Puede' : 'Puedes'} dictarla con el micrófono del teclado.</small>`}</div>` + cFecha(b, '¿Cuándo fue?'),
      pie: `<button class="btn si" data-a="guardar" id="g"></button>${b.editar && !(el && visto) ? '<button class="btn peligro" data-a="borrarL">Borrar este trabajo</button>' : ''}`,
    };
  },
  encargo(b) {
    const W = E.trabajadores.map(w => w.nombre), P = [...new Set([...W, b.para].filter(Boolean))];
    return {
      titulo: b.editar ? 'Editar encargo' : P.length === 1 ? `Encargo para ${P[0]}` : 'Encargar un trabajo',
      cuerpo: `<div class="campo"><span class="et">¿Qué hay que hacer?</span><div class="lab-g chica">${[...D.LABORES, 'Otra labor'].map(t => `<button type="button" data-a="tipoL" data-v="${t}" aria-pressed="${b.tipo === t}">${dibujoL(t)}<b>${t}</b></button>`).join('')}</div></div>`
        + (b.tipo === 'Otra labor' ? `<div class="campo"><label for="otraT">¿Qué labor?</label><input class="en" id="otraT" data-b="otraT" autocomplete="off" placeholder="Arreglar el corral, limpiar…" value="${esc(b.otraT)}"></div>` : '')
        + (P.length > 1 ? `<div class="campo"><span class="et">¿Para quién?</span><div class="opc">${P.map(g => `<button type="button" data-a="pon" data-k="para" data-v="${esc(g)}" aria-pressed="${b.para === g}">${esc(g)}</button>`).join('')}</div></div>` : '')
        + cDonde(b, `¿Dónde?${b.tipo === 'Otra labor' ? ' (opcional)' : ''}`)
        + `<div class="campo"><label for="desc">Detalle (opcional)</label><div class="dic"><textarea class="en" id="desc" data-b="desc" placeholder="Hasta dónde, qué llevar…">${esc(b.desc)}</textarea>${dicta ? `<button type="button" data-a="dictar" aria-label="Dictar con la voz">${ico('mic')}</button>` : ''}</div>${dicta ? '' : '<small>Puedes dictarlo con el micrófono del teclado.</small>'}</div>`,
      pie: '<button class="btn si" data-a="guardar" id="g"></button>',
    };
  },
  tratamiento(b) {
    const g = grupoT(b), usados = new Set(b.items.map(i => i.p));
    const paso = (i, t) => `<div class="paso"><span>${TALLA[t]}<small>${D.n(g[t].length, 'animal', 'animales')}</small></span><span class="st"><button type="button" data-a="ml" data-n="${i}" data-t="${t}" data-v="-1" aria-label="Menos">${ico('menos')}</button><input data-i="dosis" data-n="${i}" data-t="${t}" inputmode="decimal" aria-label="Mililitros para ${TALLA[t].toLowerCase()}" value="${esc(coma(b.items[i].d[t] ?? ''))}" placeholder="ml"><button type="button" data-a="ml" data-n="${i}" data-t="${t}" data-v="1" aria-label="Más">${ico('suma')}</button></span></div>`;
    const conMl = b.items.filter(i => !esVac(i.p));
    return {
      titulo: 'Tratamiento o vacuna',
      cuerpo: (b.ids.length === 1 ? quienEs(E.animales.get(b.ids[0]), puedeCambiar()) : `<p class="ayuda" style="margin:0 0 16px">${D.n(b.ids.length, 'animal marcado', 'animales marcados')}. Vuelve atrás para cambiar la lista.</p>`) + cFecha(b)
        + `<div class="campo"><span class="et">¿Qué se aplicó?</span><div class="opc">${E.productos.filter((p, i) => b.todos || i < 8 || usados.has(p)).map(p => `<button type="button" data-a="prod" data-id="${esc(p)}" aria-pressed="${usados.has(p)}">${esc(p)}</button>`).join('')}${b.todos ? '<button type="button" data-a="otro">Otro…</button>' : '<button type="button" data-a="todos">Ver más</button>'}</div>
        ${b.otro !== undefined ? b.queEs ? `<div class="alerta v"><b>¿Qué es ${esc(b.otro.trim())}?</b><div class="opc" style="margin-top:10px">${[['vac', 'Vacuna'], ['desp', 'Desparasitante'], ['no', 'Otra cosa']].map(([k, t]) => `<button type="button" data-a="queEs" data-v="${k}">${t}</button>`).join('')}</div></div>` : `<div class="dos" style="margin-top:10px;grid-template-columns:minmax(0,1fr) auto"><input class="en" data-b="otro" id="otro" placeholder="Nombre del producto" aria-label="Nombre del producto" value="${esc(b.otro)}"><button type="button" class="btn" data-a="agregar">Agregar</button></div>` : ''}</div>
        ${b.items.length ? `<div class="campo"><span class="et">Dosis en ml</span><small style="margin:0 0 4px">Aparece la última que usaste en cada tamaño. Deja en 0 a los que no se les puso.</small>${b.items.map((it, i) => `<div class="dosis"><div class="t"><b>${esc(it.p)}</b>${D.esDesparasitante(it.p) ? `<label><span>al</span><input data-i="conc" data-n="${i}" inputmode="decimal" value="${esc(coma(it.c || ''))}" aria-label="Concentración de ${esc(it.p)}">%</label>` : ''}<button type="button" data-a="prod" data-id="${esc(it.p)}" aria-label="Quitar ${esc(it.p)}">${ico('x')}</button></div>${esVac(it.p) ? '<p class="ayuda">Una dosis a cada animal.</p>' : ['grande', 'mediano', 'cria'].filter(t => g[t]).map(t => paso(i, t)).join('')}</div>`).join('')}
        ${conMl.length && b.ids.length > 1 ? `<details class="uno" ${b.uno ? 'open' : ''} data-t="uno"><summary>Cambiar la dosis de alguno</summary><ul>${b.ids.map(id => { const a = E.animales.get(id); return `<li>${arete(a, 'c')}<span>${nom(a)}</span><span class="ds">${conMl.map(it => `<label><span>${esc(it.p)}</span><input data-i="aj" data-id="${id}" data-p="${esc(it.p)}" inputmode="decimal" value="${esc(coma(dosisDe(b, it, id)))}"></label>`).join('')}</span></li>`; }).join('')}</ul></details>` : ''}</div>` : ''}<div id="av-dup"></div>` + tocan(b).map((c, i) => cProx(b, c, i)).join('') + cNota(b),
      pie: '<button class="btn si" data-a="guardar" id="g"></button>',
    };
  },
  parto(b) {
    const m = E.animales.get(b.ids[0]), concep = D.sumar(b.fecha || D.hoy(), -D.GESTACION), P = machosEn(concep);
    if (b.raza === null) b.raza = D.razaCria(m, E.animales.get(b.padre));
    return {
      titulo: 'Parto',
      cuerpo: quienEs(m, puedeCambiar()) + cFecha(b, 'Fecha del parto') + cSeg(b, 'viva', '¿Cómo nació?', [['si', 'Viva'], ['no', 'No vivió']])
        + (b.viva === 'si' ? cSeg(b, 'sexo', 'Sexo de la cría', [['H', 'Hembra'], ['M', 'Macho']])
          + `<div class="campo"><label for="nombre">Nombre (opcional)</label><input class="en" id="nombre" data-b="nombre" autocomplete="off" value="${esc(b.nombre)}"><small>Será el n.º ${D.siguienteNumero(E)}. Si no le pones nombre, aparece como cría de ${nom(m)}.</small></div>
          ${cCual(b, 'padre', '¿Quién es el padre?', P, 'No se sabe', `<small>Machos que estaban en la finca hacia el ${D.fecha(concep)}, cuando se habría cruzado.</small><div id="av-padre"></div>`)}
          <div class="campo"><label for="raza">Raza</label><input class="en" id="raza" data-b="raza" autocomplete="off" value="${esc(b.raza)}"></div>` + cFoto(b) : '') + cNota(b),
      pie: '<button class="btn si" data-a="guardar" id="g"></button>',
    };
  },
  monta(b) {
    const h = E.animales.get(b.ids[0]), P = machosEn(b.fecha || D.hoy());
    return {
      titulo: 'Monta', cuerpo: quienEs(h, puedeCambiar()) + cFecha(b, 'Fecha de la monta')
        + cCual(b, 'macho', '¿Con qué toro?', P, 'No se sabe', '<div id="av-padre"></div>') + cNota(b, 'Nota (opcional; por ejemplo, inseminación)'),
      pie: '<button class="btn si" data-a="guardar">Guardar monta</button>',
    };
  },
  venta(b) {
    return {
      titulo: 'Venta', cuerpo: cFecha(b, 'Fecha de la venta') + `<div class="campo"><span class="et">Precio de cada uno, en dólares</span><ul class="ven">${b.ids.map(id => { const a = E.animales.get(id), u = D.ultimoAntiparasito(E, id, b.fecha || D.hoy()); return `<li>${foto(a, 'c')}<span><b>${nom(a)}</b><span class="sub">${D.categoria(E, a)}</span></span><span class="con-u"><span>$</span><input class="en" data-i="precio" data-id="${id}" inputmode="decimal" aria-label="Precio de ${nom(a)}" value="${esc(b.precios[id] ?? '')}"></span>${u && u.dias <= 120 ? `<p class="aviso-a">${u.producto} ${D.hace(u.fecha, b.fecha)}. Si va para carne, revisa el tiempo de retiro en el envase.</p>` : ''}</li>`; }).join('')}</ul></div>
        <div class="campo"><label for="comprador">Comprador (opcional)</label><input class="en" id="comprador" data-b="comprador" autocomplete="off" value="${esc(b.comprador)}"></div>` + cNota(b),
      pie: '<button class="btn si" data-a="guardar" id="g"></button>',
    };
  },
  muerte(b) {
    return { titulo: 'Muerte', cuerpo: quienEs(E.animales.get(b.ids[0]), puedeCambiar()) + cFecha(b) + `<div class="campo"><span class="et">Causa</span><div class="opc">${['Enfermedad', 'Accidente', 'Ataque de un animal', 'Consumo familiar', 'No se sabe'].map(x => `<button type="button" data-a="pon" data-k="causa" data-v="${x}" aria-pressed="${b.causa === x}">${x}</button>`).join('')}</div></div>` + cNota(b, 'Qué pasó (opcional)'), pie: '<button class="btn si" data-a="guardar">Guardar muerte</button>' };
  },
  nota(b) { return { titulo: 'Nota', cuerpo: quienEs(E.animales.get(b.ids[0]), puedeCambiar()) + cFecha(b) + cNota(b, 'Qué quieres anotar'), pie: '<button class="btn si" data-a="guardar">Guardar nota</button>' }; },
  mover(b) {
    const t = D.turnoActual(E), L = E.potreros.filter(p => p.n !== t?.potrero).map(p => ({ ...p, d: D.descanso(E, p.n) })).sort((x, y) => (y.d ?? 1e9) - (x.d ?? 1e9));
    return { titulo: 'Mover el ganado', cuerpo: (t ? `<p style="margin-bottom:18px">Sale de ${esc(nomP(pot(t.potrero)))}, donde entró el ${D.fecha(t.ingreso)}.</p>` : '') + `<div class="campo"><span class="et">¿A cuál entra?</span><div class="pot-g">${L.map(p => baldosaP(p, b, `<small>${D.esperaDe(E, p.n) ? '<b class="aviso-r">Fumigado</b>' : p.d === null ? 'Descanso sin registro' : `${D.n(p.d, 'día', 'días')} de descanso`}</small>`)).join('')}</div><small>Primero los que más han descansado.</small><div id="av-pot"></div></div>` + cFecha(b, '¿Cuándo?') + cNota(b), pie: '<button class="btn si" data-a="guardar" id="g"></button>' };
  },
  animal(b) {
    return {
      titulo: b.editar ? `Editar n.º ${b.num}` : `Animal nuevo, n.º ${b.num}`,
      cuerpo: cSeg(b, 'sexo', 'Sexo', [['H', 'Hembra'], ['M', 'Macho']]) + `<div class="campo"><label for="nombre">Nombre</label><input class="en" id="nombre" data-b="nombre" autocomplete="off" value="${esc(b.nombre)}"></div>
      ${b.editar ? `<div class="campo"><label for="alias">Otros nombres</label><input class="en" id="alias" data-b="alias" autocomplete="off" value="${esc(b.alias)}"><small>Separados con comas. También sirven para buscarlo.</small></div>` : cFoto(b)}
      <div class="campo"><label for="raza">Raza</label><input class="en" id="raza" data-b="raza" list="razas" autocomplete="off" value="${esc(b.raza)}"><datalist id="razas">${E.razas.map(r => `<option value="${esc(r)}">`).join('')}</datalist></div>
      <div class="campo"><label for="nac">Fecha de nacimiento</label><input class="en" id="nac" data-b="nac" type="date" max="${D.hoy()}" value="${b.nac}"></div>` + cSeg(b, 'nacEst', '¿Es exacta?', [['false', 'Exacta'], ['true', 'Aproximada']])
      + (b.origen === 'afuera' ? `<div class="campo"><label for="llegada">Llegó a la finca</label><input class="en" id="llegada" data-b="llegada" type="date" max="${D.hoy()}" value="${b.llegada}"></div>` : '')
      + (b.editar ? cCual(b, 'madre', 'Madre', deSexo({ k: 'madre', b }), 'No registrada') + cCual(b, 'padre', 'Padre', deSexo({ k: 'padre', b }), 'No registrado') : '')
      + cSeg(b, 'caracter', 'Carácter', [['Dócil', 'Dócil'], ['Rebelde', 'Rebelde']]) + cNota(b),
      pie: `<button class="btn si" data-a="guardar" id="g"></button>${b.editar && sinUso(b.id) && !partoDe(b.id) ? '<button class="btn peligro" data-a="borrarA">Borrar este animal</button>' : ''}`,
    };
  },
  fumigar(b) {
    return {
      titulo: b.editar ? 'Editar fumigación' : 'Fumigación',
      cuerpo: `<div class="campo"><span class="et">¿Qué potrero se fumigó?</span><div class="pot-g">${[...E.potreros].sort((x, y) => x.n - y.n).map(p => baldosaP(p, b)).join('')}</div></div>` + cFecha(b, '¿Cuándo se fumigó?')
        + `${cQuim(b)}
        <div class="campo"><label for="espera">Días de espera (opcional)</label><input class="en" id="espera" data-b="espera" inputmode="numeric" value="${esc(b.espera)}" placeholder="Lo dice el envase"><small>Si lo anotas, la app avisa cuando quieran meter el ganado antes de tiempo.</small></div>
        <div class="campo"><span class="et">Fotos de los envases (opcional)</span><div class="fotos-q">${b.fotos.map((f, i) => `<span><img src="${esc(f.url || '')}" alt="Envase ${i + 1}"><button type="button" data-a="quitaF" data-n="${i}" aria-label="Quitar la foto ${i + 1}">${ico('x')}</button></span>`).join('')}<button type="button" class="mas-f" data-a="fotoQ">${ico('camara')}<span>Agregar foto</span></button></div></div>` + cNota(b, 'Nota (dosis, quién fumigó…)'),
      pie: `${b.editar && b.por ? `<p class="por">Lo registró ${esc(b.por)}</p>` : ''}<button class="btn si" data-a="guardar" id="g"></button>${b.editar ? '<button class="btn peligro" data-a="borrarF">Borrar esta fumigación</button>' : ''}`,
    };
  },
  potrero(b) {
    return { titulo: `Editar potrero ${b.n}`, cuerpo: `<div class="campo"><label for="nombre">Nombre</label><input class="en" id="nombre" data-b="nombre" autocomplete="off" value="${esc(b.nombre)}"><small>Al guardarlo cambia en toda la app. Sus turnos de pastoreo se conservan.</small></div>
      <div class="campo"><span class="et">Lugar en el mapa</span>${b.zona ? `<div class="lugar"><img src="graficos/z-${b.zona}0.webp" alt=""><span>Ya está ubicado</span></div>` : '<p class="ayuda">Todavía no está ubicado.</p>'}<button type="button" class="btn" data-a="ubicar" data-n="${b.n}" style="margin-top:10px">${ico('pin')}${b.zona ? 'Cambiar de lugar' : 'Ubicarlo en el mapa'}</button></div>`, pie: `<button class="btn si" data-a="guardar" id="g"></button>${!b.zona && D.turnoActual(E)?.potrero !== b.n ? '<button class="btn peligro" data-a="borrarU">Quitar este potrero</button>' : ''}` };
  },
  evento(b) {
    const a = E.animales.get(b.animal), dt = ['Tratamiento', 'Vacuna'].includes(b.tipo);
    return { titulo: b.tipo, cuerpo: quienEs(a) + cFecha(b) + (dt ? `<div class="campo"><label for="detalle">Producto y dosis</label><textarea class="en" id="detalle" data-b="detalle">${esc(b.detalle)}</textarea></div><div class="campo"><label for="prox">Próxima vez (opcional)</label><input class="en" id="prox" data-b="prox" type="date" value="${b.prox || ''}"><small>La app avisa una semana antes. Vacío, no avisa.</small></div>` : '') + (b.tipo === 'Venta' ? `<div class="campo"><label for="precio">Precio en dólares</label><input class="en" id="precio" data-b="precio" inputmode="decimal" value="${esc(b.precio ?? '')}"></div>` : '') + (b.tipo === 'Monta' ? cCual(b, 'cria', '¿Con qué toro?', machosEn(b.fecha), 'No se sabe') : '') + cNota(b), pie: `${b.por ? `<p class="por">Lo registró ${esc(b.por)}</p>` : ''}<button class="btn si" data-a="guardar">Guardar cambios</button><button class="btn peligro" data-a="borrar">${b.tipo === 'Parto' && b.cria && sinUso(b.cria) ? `Borrar este parto y su cría, n.º ${E.animales.get(b.cria)?.num}` : 'Borrar este registro'}</button>` };
  },
};

// Lo que cambia mientras se escribe, sin repintar el formulario.
const pon = (s, h) => { const x = $(s, capasEl.lastElementChild); if (x) x.innerHTML = h; };
const boton = (t, off) => { const x = $('#g', capasEl.lastElementChild); if (x) { x.innerHTML = t; x.disabled = !!off; } };
const avisoPariente = (h, id) => { const m = E.animales.get(id), k = m && D.parentesco(E, h, m); return k ? alerta(`Ojo: ${/^(son|comparten) /.test(k) ? `${nom(h)} y ` : ''}${nom(m)} ${esc(k)}. Hay riesgo de consanguinidad.`, 'r') : ''; };
const caeEn = f => `<small>Cae en ${new Date(`${f}T12:00`).toLocaleDateString('es-EC', { weekday: 'long' })}.</small>`;
const VIVO = {
  animal(b) { boton(!b.sexo ? 'Elige hembra o macho' : b.editar ? 'Guardar cambios' : `Guardar animal n.º ${b.num}`, !b.sexo); },
  pago(b) {
    const k = D.sumaDias(b.dias.map(x => ({ v: x[1] }))), v = num(b.valor), mal = b.prox && b.fecha && b.prox <= b.fecha; pon('#av-fecha', futura(b) ? alerta('La fecha todavía no llega.', 'r') : ''); pon('#prox-t', mal ? alerta('Tiene que ser después de este pago.', 'r') : b.prox ? caeEn(b.prox) : '');
    boton(!k ? 'Marca al menos un día' : b.editar ? 'Guardar cambios' : `Guardar pago de ${D.cuantosDias(k)}${v ? ` por ${D.dinero(v)}` : ''}`, !k || !b.fecha || futura(b) || mal);
  },
  sueldo(b) { const falta = !b.cada ? 'Elige cada cuánto' : b.cada === 'dias' ? !(Math.round(num(b.num)) > 0) && 'Escribe cuántos días' : !b.prox && 'Elige la fecha'; pon('#prox-t', b.prox && b.cada !== 'dias' ? caeEn(b.prox) : ''); boton(falta || 'Guardar', !!falta); },
  encargo(b) { const l = $('#lugar'); if (l) l.hidden = b.n !== 'otro'; const falta = !b.tipo ? 'Elige qué hay que hacer' : b.tipo === 'Otra labor' && !b.otraT.trim() ? 'Escribe qué hay que hacer' : b.n === 'otro' && !b.lugar.trim() ? 'Escribe en qué lugar' : !b.n && b.tipo !== 'Otra labor' ? 'Elige dónde' : ''; boton(falta || (b.editar ? 'Guardar cambios' : 'Guardar encargo'), falta); },
  labor(b) { const l = $('#lugar'); if (l) l.hidden = b.n !== 'otro'; pon('#av-fecha', futura(b) ? alerta('La fecha todavía no llega.', 'r') : ''); const di = (tu, ud) => trab() ? ud : tu, falta = !b.tipo ? di('Elige', 'Elija') + ' qué se hizo' : b.tipo === 'Otra labor' && !b.otraT.trim() ? di('Escribe', 'Escriba') + ' qué labor fue' : b.quedo !== 'si' && !b.porque ? di('Di', 'Diga') + ' qué pasó' : b.quedo !== 'si' && b.porque === 'otro' && !b.porqueT.trim() ? di('Escribe', 'Escriba') + ' qué pasó' : sigueD(b) && !b.luego ? di('Di', 'Diga') + ' qué hizo después' : !b.n || (b.n === 'otro' && !b.lugar.trim()) ? di('Elige', 'Elija') + ' dónde fue' : b.tipo === 'Fumigar' && b.quedo !== 'no' && !b.q.length ? di('Marca', 'Marque') + ' al menos un químico' : ''; boton(falta || (b.editar ? 'Guardar cambios' : 'Guardar trabajo'), falta || !b.fecha || futura(b)); },
  tratamiento(b) {
    const van = b.ids.filter(id => itemsDe(b, id).length);
    const dup = b.items.map(it => [it.p, b.ids.filter(id => D.eventosDe(E, id).some(e => e.fecha === b.fecha && e.detalle.includes(it.p)))]).filter(x => x[1].length);
    pon('#av-dup', dup.map(([p, l]) => alerta(`${D.n(l.length, 'animal ya tiene', 'animales ya tienen')} ${esc(p)} registrado ese día: ${l.slice(0, 4).map(i => nom(E.animales.get(i))).join(', ')}${l.length > 4 ? ' y otros' : ''}.`)).join(''));
    pon('#av-fecha', futura(b) ? alerta('La fecha todavía no llega.', 'r') : '');
    let falta = false; tocan(b).forEach((c, i) => { const v = cadaDe(b, c.k), x = proxDe(b, c.k), mal = x && b.fecha && x <= b.fecha; if (!v || ('f' in v && (!v.f || mal))) falta = true; pon(`#av-c${i}`, !v ? '<small>Si no sabes, mira la caja o pregunta al veterinario. La app lo recuerda para la próxima.</small>' : v.m === 0 ? '<small>La app no avisará.</small>' : !x ? '<small>Escribe la fecha.</small>' : mal ? alerta('Tiene que ser después de la fecha en que se aplicó.', 'r') : x <= D.hoy() ? alerta(`Sería el ${D.fecha(x)}, que ya pasó. Quedará como pendiente.`) : `<small>Toca el ${D.fecha(x)}. La app avisa una semana antes.${c.k === 'desp' && !D.ultimaConAviso(E, 'desp') ? ' Si el veterinario les dice otra cosa, cámbialo aquí.' : ''}</small>`); });
    boton(!b.items.length ? 'Elige al menos un producto' : !van.length ? 'Falta la dosis' : falta ? 'Elige cuándo toca la próxima' : `Guardar en ${D.n(van.length, 'animal', 'animales')}`, !van.length || falta || !b.fecha || futura(b));
  },
  parto(b) {
    const m = E.animales.get(b.ids[0]), u = D.partosDe(E, m.id).filter(e => e.fecha < b.fecha || e.fecha === b.fecha).at(-1)?.fecha, d = u && b.fecha ? D.dias(u, b.fecha) : null;
    pon('#av-fecha', !b.fecha ? '' : futura(b) ? alerta('La fecha todavía no llega.', 'r') : d === null ? `<small>Es su primer parto registrado${m.nac ? `, a los ${D.meses(m.nac, b.fecha)} meses` : ''}.</small>` : d < 270 ? alerta(`Solo pasaron ${D.n(d, 'día', 'días')} desde su último parto (${D.fecha(u)}). Revisa la fecha o la vaca.`, 'r') : `<small>${D.n(d, 'día', 'días')} después de su último parto.</small>`);
    pon('#av-padre', avisoPariente(m, b.padre));
    boton(b.viva === 'no' ? 'Guardar pérdida' : b.sexo ? `Guardar parto y crear el n.º ${D.siguienteNumero(E)}` : 'Falta el sexo de la cría', !b.fecha || futura(b) || (b.viva === 'si' && !b.sexo));
  },
  monta(b) {
    pon('#av-fecha', b.fecha ? futura(b) ? alerta('La fecha todavía no llega.', 'r') : `<small>El parto sería hacia el ${D.fecha(D.sumar(b.fecha, D.GESTACION))}.</small>` : ''); pon('#av-padre', avisoPariente(E.animales.get(b.ids[0]), b.macho));
  },
  venta(b) { const t = b.ids.reduce((s, id) => s + num(b.precios[id]), 0); pon('#av-fecha', futura(b) ? alerta('La fecha todavía no llega.', 'r') : ''); boton(`Guardar venta de ${D.n(b.ids.length, 'animal', 'animales')}${t ? ` por ${D.dinero(t)}` : ''}`, !b.fecha || futura(b)); },
  fumigar(b) { pon('#av-fecha', futura(b) ? alerta('La fecha todavía no llega.', 'r') : ''); boton(!b.n ? 'Elige el potrero' : !b.q.length ? 'Marca al menos un químico' : b.editar ? 'Guardar cambios' : 'Guardar fumigación', !b.n || !b.q.length || !b.fecha || futura(b)); },
  potrero(b) { boton(b.nombre.trim() ? 'Guardar cambios' : 'Escribe el nombre', !b.nombre.trim()); },
  mover(b) { const t = D.turnoActual(E), mal = t && b.fecha && b.fecha < t.ingreso, w = b.n && b.fecha && D.esperaDe(E, +b.n, b.fecha), fu = b.n && b.fecha && D.fumigacionesDe(E, +b.n).find(f => f.fecha <= b.fecha && D.dias(f.fecha, b.fecha) <= 45); pon('#av-pot', w ? alerta(`Se fumigó con ${esc(D.juntar(w.f.quimicos))} el ${D.fecha(w.f.fecha)}. Según lo que anotaron del envase, el ganado puede entrar desde el ${D.fecha(w.hasta)}.`, 'r') : fu && !fu.espera ? alerta(`Se fumigó con ${esc(D.juntar(fu.quimicos))} ${D.hace(fu.fecha, b.fecha)}. Revisa en el envase cuántos días hay que esperar.`) : ''); pon('#av-fecha', mal ? alerta(`El ganado entró al potrero actual el ${D.fecha(t.ingreso)}. La salida no puede ser antes.`, 'r') : t && b.fecha ? `<small>${D.n(D.dias(t.ingreso, b.fecha), 'día', 'días')} de pastoreo.</small>` : ''); boton(b.n ? `Mover a ${esc(nomP(pot(+b.n)))}` : 'Elige un potrero', !b.n || mal || !b.fecha || futura(b)); },
};

const partoDe = id => [...E.eventos.values()].find(e => e.tipo === 'Parto' && e.cria === id);
const sinUso = id => !D.eventosDe(E, id).length && !D.crias(E, id).length;
const autor = () => S.quien ? { por: S.quien } : {};
const evn = (b, animal, tipo, k = {}) => ({ t: 'evento', v: { id: D.nuevoId('e'), fecha: b.fecha, animal, tipo, detalle: '', cria: '', precio: null, nota: b.nota.trim(), ...autor(), ...k } });
const GUARDA = {
  pago(b) {
    const k = D.sumaDias(b.dias.map(x => ({ v: x[1] })));
    return [[{ t: 'pago', v: { id: b.editar ? b.id : D.nuevoId('g'), fecha: b.fecha, quien: b.quien, dias: [...b.dias].sort((x, y) => x[0] < y[0] ? -1 : 1), valor: num(b.valor) || null, prox: b.prox || '', nota: b.nota.trim(), ...(b.editar && b.por ? { por: b.por } : autor()) } }], b.editar ? 'Cambios guardados' : `Pago guardado, ${D.cuantosDias(k)}${b.prox ? `. El próximo es el ${D.diaCorto(b.prox)}` : ''}`];
  },
  labor(b) {
    const id = b.editar ? b.id : D.nuevoId('t'), antes = b.editar && E.trabajos.get(id), F = b.fotos.map(f => f.k ? f : { ...f, nueva: true, k: `${id}~${f.r}${D.nuevoId('')}` }), otro = b.n === 'otro';
    const v = { id, fecha: b.fecha, quien: trab() || b.quien || S.quien || '', tipo: b.tipo === 'Otra labor' ? b.otraT.trim() : b.tipo, potrero: otro ? '' : +b.n, lugar: otro ? b.lugar.trim() : '', quedo: b.quedo === 'si' ? '' : b.quedo, porque: b.quedo === 'si' ? '' : b.porque === 'otro' ? b.porqueT.trim() : b.porque, luego: sigueD(b) ? b.luego : '', desc: b.desc.trim(), quimicos: b.tipo === 'Fumigar' && b.quedo !== 'no' ? b.q : [], visto: antes ? antes.visto || '' : trab() ? '' : S.quien || 'La familia', fotos: F.map(f => f.k) };
    return [[{ t: 'trabajo', v }, ...F.filter(f => f.nueva).map(f => ({ t: 'foto', id: f.k, url: f.url })), ...(antes?.fotos || []).filter(k => !v.fotos.includes(k)).map(k => ({ t: 'foto', id: k, url: '' }))], b.editar ? 'Cambios guardados' : 'Trabajo guardado',
      // si el trabajador dijo que se puso a hacer otra cosa, se le pregunta cuál de una vez
      trab() && v.luego === 'otra' && !(b.editar && D.trabajosDe(E).some(t => t.id !== id && t.quien === v.quien && t.fecha === v.fecha)) && { tipo: 'dia', id: v.quien, f: v.fecha, sigue: id }];
  },
  encargo(b) {
    const otro = b.n === 'otro', v = { id: b.editar ? b.id : D.nuevoId('n'), fecha: b.fecha, para: b.para, tipo: b.tipo === 'Otra labor' ? b.otraT.trim() : b.tipo, potrero: otro || !b.n ? '' : +b.n, lugar: otro ? b.lugar.trim() : '', nota: b.desc.trim(), por: b.editar ? b.por || '' : S.quien || '', hecho: '', con: '' };
    return [[{ t: 'encargo', v }], b.editar ? 'Cambios guardados' : 'Encargo guardado', !b.editar && { tipo: 'encargo', id: v.id, nuevo: true }];
  },
  tratamiento(b) {
    const ops = []; let k = 0;
    for (const id of b.ids) {
      const it = itemsDe(b, id); if (!it.length) continue; k++;
      const t = it.filter(i => !esVac(i.p)), px = c => { const x = proxDe(b, c); return x ? { prox: x } : {}; }; // cada vacuna va en su fila, porque cada una tiene su propia fecha
      for (const i of it) if (esVac(i.p)) ops.push(evn(b, id, 'Vacuna', { detalle: i.p, ...px(D.claseVacuna(i.p).k) })); if (t.length) ops.push(evn(b, id, 'Tratamiento', { detalle: D.dosisTexto(t), ...(t.some(i => D.esDesparasitante(i.p)) ? px('desp') : {}) }));
    }
    const cs = tocan(b), f = [...new Set(cs.map(c => proxDe(b, c.k)).filter(Boolean))]; try { localStorage.setItem('seikes.cada', JSON.stringify({ ...recordado(), ...Object.fromEntries(cs.map(c => [c.k, cadaDe(b, c.k)?.m ?? 1])) })); } catch { /* nada */ }
    return [ops, `Guardado en ${D.n(k, 'animal', 'animales')}${f.length === 1 ? `. Toca otra vez el ${D.fecha(f[0])}` : ''}`];
  },
  parto(b) {
    const m = b.ids[0]; if (b.viva === 'no') return [[evn(b, m, 'Pérdida')], 'Pérdida guardada'];
    const id = D.nuevoId('a'), n = D.siguienteNumero(E);
    const a = { id, num: n, nombre: b.nombre.trim(), alias: [], sexo: b.sexo, raza: b.raza.trim(), nac: b.fecha, nacEst: false, madre: m, padre: b.padre, origen: 'finca', llegada: '', caracter: '', estado: 'finca', nota: '' };
    return [[{ t: 'animal', v: a }, evn(b, m, 'Parto', { cria: id }), ...(b.foto ? [{ t: 'foto', id, url: b.foto }] : [])], `Parto guardado. La cría es el n.º ${n}. Cura el ombligo con yodo hoy.`];
  },
  monta: b => [[evn(b, b.ids[0], 'Monta', { cria: b.macho })], `Monta guardada. Parto hacia el ${D.fecha(D.sumar(b.fecha, D.GESTACION))}`],
  venta: b => [b.ids.flatMap(id => [evn(b, id, 'Venta', { precio: num(b.precios[id]) || null, nota: [b.comprador.trim() && `Comprador: ${b.comprador.trim()}`, b.nota.trim()].filter(Boolean).join('. ') }), { t: 'animal', v: { ...E.animales.get(id), estado: 'vendido' } }]), `Venta de ${D.n(b.ids.length, 'animal', 'animales')} guardada`],
  muerte: b => [[evn(b, b.ids[0], 'Muerte', { nota: [b.causa, b.nota.trim()].filter(Boolean).join(': ') }), { t: 'animal', v: { ...E.animales.get(b.ids[0]), estado: 'muerto' } }], 'Muerte guardada'],
  nota: b => b.nota.trim() ? [[evn(b, b.ids[0], 'Nota')], 'Nota guardada'] : null,
  mover(b) { const t = D.turnoActual(E); return [[...(t ? [{ t: 'turno', v: { ...t, salida: b.fecha } }] : []), { t: 'turno', v: { id: D.nuevoId('p'), potrero: +b.n, ingreso: b.fecha, salida: '', nota: b.nota.trim(), ...autor() } }], `El ganado pasó a ${nomP(pot(+b.n))}`]; },
  fumigar(b) {
    const id = b.editar ? b.id : D.nuevoId('f'), nuevas = b.fotos.filter(f => !f.k).map(f => ({ ...f, k: `${id}~${D.nuevoId('')}` })), fotos = [...b.fotos.filter(f => f.k), ...nuevas].map(f => f.k), antes = b.editar && E.fumigaciones.get(id);
    return [[...nuevas.map(f => ({ t: 'foto', id: f.k, url: f.url })), { t: 'fumigacion', v: { id, potrero: +b.n, fecha: b.fecha, quimicos: b.q, espera: Math.round(num(b.espera)) || null, nota: b.nota.trim(), fotos, ...(antes?.por ? { por: antes.por } : autor()) } }], b.editar ? 'Cambios guardados' : `Fumigación guardada en ${nomP(pot(+b.n))}`];
  },
  potrero: b => [[{ t: 'potrero', v: { ...pot(b.n), nombre: b.nombre.trim(), editado: true } }], 'Nombre del potrero guardado'],
  animal(b) {
    if (!b.sexo) { tostada('Falta indicar si es hembra o macho'); return null; }
    const { vuelve, ids, editar, foto: f, fecha, ...a } = b; a.id ||= D.nuevoId('a'); a.nacEst = String(b.nacEst) === 'true'; a.alias = String(b.alias || '').split(',').map(x => x.trim()).filter(Boolean); a.nombre = a.nombre.trim();
    const viejo = E.animales.get(a.id), pa = viejo && partoDe(a.id);
    return [[{ t: 'animal', v: a }, ...(pa && pa.fecha === viejo.nac && a.nac !== viejo.nac ? [{ t: 'evento', v: { ...pa, fecha: a.nac } }] : []), ...(f ? [{ t: 'foto', id: a.id, url: f }] : [])], editar ? 'Cambios guardados' : `Animal n.º ${a.num} guardado`];
  },
  evento(b) {
    const { vuelve, ids, ...e } = b, antes = E.eventos.get(e.id), k = e.tipo === 'Parto' && E.animales.get(e.cria); if (e.tipo === 'Venta') e.precio = num(e.precio) || null; if (!e.prox) delete e.prox;
    return [[{ t: 'evento', v: e }, ...(k && k.nac === antes.fecha ? [{ t: 'animal', v: { ...k, nac: e.fecha } }] : [])], k && e.fecha !== antes.fecha ? 'Cambié la fecha en la madre y en la cría' : 'Cambios guardados'];
  },
};

// ---------- fotos ----------
async function reducir(f, max = 1000, tope = 170000) {
  const u = URL.createObjectURL(f);
  try { const im = new Image(); im.src = u; await im.decode(); const k = Math.min(1, max / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas'); c.width = Math.round(im.naturalWidth * k); c.height = Math.round(im.naturalHeight * k); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); let q = .8, d; do { d = c.toDataURL('image/jpeg', q); q -= .07; } while (d.length > tope && q > .35); return d; } finally { URL.revokeObjectURL(u); }
}
function pedirFoto(fn, ...t) {
  archivo.value = ''; archivo.onchange = async () => { const f = archivo.files[0]; if (!f) return; try { fn(await reducir(f, ...t)); } catch { tostada('No se pudo leer esa foto. Prueba con otra.'); } }; archivo.click();
}

// el animal se acomoda dentro de un cuadro: así sale completo en las tarjetas y en los círculos
function encuadrar(u) {
  return new Promise(res => {
    const [url] = u.split('#m='), ini = marcoFoto(u), antes = document.activeElement, d = document.createElement('div'); d.className = 'enc-c'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); d.setAttribute('aria-label', 'Encuadrar la foto');
    d.innerHTML = `<div class="enc-d"><h2>Acomoda la foto</h2><p>Muévela y acércala hasta que se vea bien el animal, con la cabeza dentro del cuadro.</p><div class="enc-v" tabindex="0" role="img" aria-label="Foto. Muévela con el dedo o con las flechas"><img alt="" draggable="false"></div><label class="enc-z"><span>Acercar</span><input type="range" min="0" max="100" value="0"></label><div class="dos-b"><button class="btn sec-b" data-x="no">Cancelar</button><button class="btn si" data-x="si">Listo</button></div></div>`;
    document.body.append(d); const v = $('.enc-v', d), im = $('img', v), z = $('input', d), P = new Map(); let r = 1, m = { x: 0, y: 0, s: 1 }, max = 1, min = .2, g = null;
    const pinta = () => { m.s = Math.min(max, Math.max(min, m.s)); m.x = Math.min(1 - m.s, Math.max(0, m.x)); m.y = Math.min(1 / r - m.s, Math.max(0, m.y)); im.style.cssText = `width:${100 / m.s}%;left:${-m.x / m.s * 100}%;top:${-m.y / m.s * 100}%`; z.value = 100 * Math.log(max / m.s) / Math.log(max / min); };
    const escala = (s, cx = .5, cy = .5) => { s = Math.min(max, Math.max(min, s)); m.x += (m.s - s) * cx; m.y += (m.s - s) * cy; m.s = s; pinta(); };
    const fin = x => { d.remove(); antes?.focus?.({ preventScroll: true }); res(x); };
    im.onload = () => { r = im.naturalWidth / im.naturalHeight; max = Math.min(1, 1 / r); min = max / 5; const [x, y, s] = ini || [(1 - max) / 2, (1 / r - max) / 2, max]; m = { x, y, s }; pinta(); v.focus({ preventScroll: true }); }; im.onerror = () => fin(null); im.src = url;
    const medio = () => { const l = [...P.values()], c = v.getBoundingClientRect(), a = l[0], b = l[1] || a; return { x: ((a.x + b.x) / 2 - c.left) / c.width, y: ((a.y + b.y) / 2 - c.top) / c.height, d: Math.hypot(a.x - b.x, a.y - b.y) }; };
    v.onpointerdown = e => { v.setPointerCapture(e.pointerId); P.set(e.pointerId, { x: e.clientX, y: e.clientY }); g = medio(); };
    v.onpointermove = e => { if (!P.has(e.pointerId)) return; P.set(e.pointerId, { x: e.clientX, y: e.clientY }); const n = medio(); m.x -= (n.x - g.x) * m.s; m.y -= (n.y - g.y) * m.s; if (g.d && n.d) escala(m.s * g.d / n.d, n.x, n.y); else pinta(); g = n; };
    v.onpointerup = v.onpointercancel = e => { P.delete(e.pointerId); if (P.size) g = medio(); };
    v.addEventListener('wheel', e => { e.preventDefault(); const c = v.getBoundingClientRect(); escala(m.s * Math.exp(e.deltaY / 600), (e.clientX - c.left) / c.width, (e.clientY - c.top) / c.height); }, { passive: false });
    z.oninput = () => escala(max * (min / max) ** (z.value / 100));
    d.onkeydown = e => { const k = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; e.stopPropagation(); if (e.key === 'Escape') return fin(null); if (k && e.target === v) { e.preventDefault(); m.x += k[0] * m.s * .04; m.y += k[1] * m.s * .04; pinta(); } if (e.key === 'Tab') { const l = [...d.querySelectorAll('.enc-v,input,button')], i = l.indexOf(document.activeElement), j = i + (e.shiftKey ? -1 : 1); if (j < 0 || j >= l.length) { e.preventDefault(); l[(j + l.length) % l.length].focus(); } } };
    d.onclick = e => { const x = e.target.closest('[data-x]')?.dataset.x; if (x) fin(x === 'si' ? `${url}#m=${[m.x, m.y, m.s, r].map(n => +n.toFixed(4)).join(',')}` : null); };
  });
}

async function compartir(url, text) { try { if (navigator.share) return await navigator.share(url ? { text, url } : { text }); await navigator.clipboard.writeText(url ? `${text} ${url}` : text); tostada(`${url ? 'Invitación copiada. Pégala' : 'Mensaje copiado. Pégalo'} en WhatsApp`); } catch (e) { if (e.name !== 'AbortError') tostada('No se pudo compartir en este dispositivo'); } }

// ---------- acciones ----------
const A = {
  soltar: () => { avisos.innerHTML = ''; cerrarHasta(0); },   tab: t => { S.tab = t.dataset.id; pintar(); scrollTo(0, 0); }, mas: () => abrir({ tipo: 'mas' }), opcion: t => abrir({ tipo: 'opcion', id: t.dataset.id }),
  pagar() { const W = conDias(); if (W.length > 1) { quitar(); return abrir({ tipo: 'gente' }); } if (D.porPagar(E, W[0].nombre).length) return empezar('pago', W[0].nombre); quitar(); abrir({ tipo: 'dias', id: W[0].nombre }); },
  vacia(t) { const a = E.animales.get(t.dataset.id); guardar([evn({ fecha: D.hoy(), nota: D.NO_PRENADA }, a.id, 'Nota')], `${D.nombre(E, a)} ya no sale en partos por confirmar`, S.capas.length); repintar(); }, veren: t => { S.cat = t.dataset.id; S.q = ''; S.tab = 'hato'; pintar(); scrollTo(0, 0); },
  entrar, perfiles: () => pasoPortada('perfil'), sincro: () => { if (Y.S.estado === 'clave' && !esTrab()) return pasoPortada('clave'); tostada('Actualizando…'); Y.sincronizar().then(() => tostada(estadoY()[1])); }, async conectar() { const e = $('#clave').value, enl = e.match(/[#&](?:clave|trabajo)=([^&\s]+)/), c = enl ? decodeURIComponent(enl[1]) : e, b = $('.p-clave .btn'); if (!c.trim()) return; b.disabled = true; b.textContent = 'Conectando…'; let m = ''; try { if (await Y.conClave(c)) return seguir(); m = 'Esa clave no es. Son cuatro palabras, revisa que estén bien escritas.'; } catch { m = 'No se pudo conectar. Revisa el internet e intenta otra vez.'; } b.disabled = false; b.textContent = 'Conectar'; $('#clave-m').textContent = m; }, soy(t) { // salta el que entra, los demás se agachan, y la app se abre detrás
    const f = FAMILIA.find(x => x[0] === t.dataset.id), c = $('.prado'); if (c.classList.contains('ya')) return; S.quien = f[1]; t.classList.add('yo-soy'); c.classList.add('ya'); $('h2', c).innerHTML = `<small>${saludo()},</small> ${f[1]}`; try { navigator.vibrate?.(14); } catch { /* nada */ }
    pintar(); setTimeout(() => { entrar(); verAvisos(); }, matchMedia('(prefers-reduced-motion:reduce)').matches ? 500 : 1150);
  },
  async instalar() { if (!pideInstalar) return; const p = pideInstalar; pideInstalar = null; p.prompt(); const r = await p.userChoice; if (r.outcome !== 'accepted') { pideInstalar = p; } }, navegador() { try { localStorage.setItem('seikes.navegador', '1'); } catch { /* nada */ } seguir(); }, reintentar: () => bajarPrimero(),
  invitar: () => compartir(`${location.origin}${location.pathname}#clave=${Y.S.clave}`, 'Te invito a Los SeiKes, la app de nuestra finca. Abre este enlace en tu celular y toca Instalar:'),
  zoom(t) { const v = +t.dataset.v; v ? mapaP?.acercar(v) : mapaP?.todo(true); },
  ubicar(t) { const p = t.dataset.n && pot(+t.dataset.n); abrir({ tipo: 'ubicar', ...(t.dataset.id ? { z: t.dataset.id } : p?.zona ? { z: p.zona } : p && sinLugar(p) ? { pide: p.n } : {}) }); },
  uAqui() { const c = cima(); c.r[c.z] = c.pide; A.uGuardar(); },
  uEmpezar() { const c = cima(); c.intro = false; c.z = ZONAS().find(z => !c.r[z]) || c.z; pasoU(c); }, uNombre(t) { ponerU(cima(), +t.dataset.id); }, uOtro() { const c = cima(); c.otro = ''; pasoU(c); $('#uotro')?.focus(); }, uSaltar: () => sigueU(cima()), uFin() { const c = cima(); c.fin = true; c.otro = undefined; pasoU(c); }, uSigue() { const c = cima(); c.fin = false; c.z = ZONAS().find(z => !c.r[z]) || c.z; pasoU(c); },
  uPoner() { const c = cima(), v = (c.otro || '').trim(); if (!v) return; const ya = E.potreros.concat(c.nuevos || []).find(p => p.nombre?.toLowerCase() === v.toLowerCase()); if (ya) return ponerU(c, ya.n); const n = Math.max(D.siguientePotrero(E), ...(c.nuevos || []).map(p => p.n + 1)); (c.nuevos ??= []).push({ n, nombre: v }); ponerU(c, n); },
  uGuardar() {
    const c = cima(), de = Object.fromEntries(Object.entries(c.r).map(([z, n]) => [n, z])), ops = [];
    for (const p of E.potreros.concat((c.nuevos || []).filter(x => de[x.n]))) { const z = de[p.n] || ''; if ((p.zona || '') !== z || !pot(p.n)) ops.push({ t: 'potrero', v: { ...p, zona: z } }); }
    if (ops.length) guardar(ops, c.pide ? `${nomU(c, c.pide)} ya está en el mapa` : Object.keys(c.r).length === ZONAS().length ? 'Listo, los potreros quedaron con su nombre' : 'Guardado. Puedes seguir después', Math.max(0, S.capas.length - 1)); else atras();
  }, cat: t => { S.cat = t.dataset.id; S.q = ''; const x = $('.chips').scrollLeft; vHato(); $('.chips').scrollLeft = x; recordar(); }, leido: () => { S.leido = true; pintar(); },
  registrar: () => abrir({ tipo: 'registrar' }), ficha: t => abrir({ tipo: 'ficha', id: t.dataset.id }), potrero: t => abrir({ tipo: 'potrero', n: +t.dataset.id }), atras,
  form: t => empezar(t.dataset.f, t.dataset.id, t.dataset.d ? { tipo: t.dataset.v, fecha: t.dataset.d, vuelve: S.capas.length - 1 } : t.dataset.v ? { tipo: t.dataset.v } : t.dataset.n ? { n: t.dataset.n, ...(t.dataset.f === 'mover' ? { vuelve: 0 } : {}) } : {}),
  marca(t) {
    const c = cima(), id = t.dataset.id; if (!VARIOS.includes(c.f)) { c.b.ids = [id]; if (c.f === 'parto') { c.b.raza = null; c.b.padre = ''; } abrir({ tipo: 'form', f: c.f, b: c.b }); return; }
    c.b.ids = c.b.ids.includes(id) ? c.b.ids.filter(x => x !== id) : [...c.b.ids, id]; repintarSel(c);
  },
  grupo(t) { const c = cima(), g = t.dataset.id, x = candidatos(c.f).filter(a => g === 'todos' || enGrupo(a, g)).map(a => a.id); c.b.ids = x.every(i => c.b.ids.includes(i)) ? c.b.ids.filter(i => !x.includes(i)) : [...new Set([...c.b.ids, ...x])]; repintarSel(c); },
  seguir: () => { const c = cima(); c.b.ids.sort((x, y) => E.animales.get(x).num - E.animales.get(y).num); abrir({ tipo: 'form', f: c.f, b: c.b }); },
  dias: t => abrir({ tipo: 'dias', id: t.dataset.id }), dia: t => abrir({ tipo: 'dia', id: cima().id, f: t.dataset.id }), pagosT() { cima().pagos = true; repintar(); },
  mesV(t) { const c = cima(); c.mes = D.sumarMeses(`${c.mes || D.hoy().slice(0, 7)}-01`, +t.dataset.v).slice(0, 7); repintar(); capasEl.lastElementChild.querySelector(`[data-a=mesV][data-v="${t.dataset.v}"]:not(:disabled)`)?.focus({ preventScroll: true }); },
  diaP(t) { // lo que coincide con lo que él anotó no se guarda como cambio
    const c = cima(), v = +t.dataset.v, d = mapaDias(c.id).get(c.f), id = D.idJornada(c.id, c.f), solo = d?.trabajos.length ? 1 : 0; if ((d ? d.v : 0) === v && !D.porDecidir(d)) return atras();
    guardar([v === solo && !D.seFue(d) ? { t: 'borra', tabla: 'jornadas', id } : { t: 'jornada', v: { id, fecha: c.f, quien: c.id, valor: v, ...autor() } }], `${mayus(D.diaCorto(c.f))}: ${v === 1 ? 'día completo' : v ? 'medio día' : 'no cuenta'}`, S.capas.length - 1);
  },
  verD() { cima().b.verD = true; repintar(); }, diaE(t) { const b = cima().b, f = t.dataset.v, d = mapaDias(b.quien).get(f); b.dias = b.dias.some(x => x[0] === f) ? b.dias.filter(x => x[0] !== f) : [...b.dias, [f, d.v]]; cuentaPago(b); repintar(); },
  borrarP() { const b = cima().b; guardar([{ t: 'borra', tabla: 'pagos', id: b.id }], 'Pago borrado. Esos días vuelven a salir por pagar', b.vuelve); }, cadaP(t) { const b = cima().b; b.cada = t.dataset.v; b.prox = D.primerPago(b.cada); repintar(); },
  async sueldoG(t) {
    const b = cima().b, w = persona(b.quien), dia = b.cada === 'dias', pago = { cada: b.cada, num: dia ? Math.round(num(b.num)) : b.cada === 'mes' ? +b.prox.slice(8) : 0, prox: dia ? '' : b.prox, tras: D.pagosDe(E, b.quien)[0]?.id || '', valor: num(b.valor) || null }; t.disabled = true;
    try { if (HOJA) { const r = await Y.llamar({ accion: 'trabajador', id: w.id, pago }); if (!r.ok) throw 0; Y.S.base.trabajadores = r.trabajadores; Y.sincronizar(); } else { pagoPrueba = pago; escribir('pruebaPago', pago); } } catch { t.disabled = false; return tostada(navigator.onLine === false ? 'Para esto hace falta internet' : 'No se pudo guardar. Intenta otra vez'); }
    E.trabajadores = E.trabajadores.map(x => x.nombre === b.quien ? { ...x, pago } : x); cerrarHasta(b.vuelve); pintar(); tostada(dia ? `Listo. Se le paga al completar ${D.cuantosDias(pago.num)}` : `Listo. El próximo pago es el ${D.diaCorto(b.prox)}`);
  },
  cual: t => abrir({ tipo: 'cual', k: t.dataset.k }), cualP(t) { const c = cima(); bDe(c)[c.k] = t.dataset.v; atras(); },
  pon(t) { const b = cima().b; b[t.dataset.k] = t.dataset.v; if (['viva', 'quedo', 'porque'].includes(t.dataset.k)) return repintar(); if (t.dataset.k === 'padre' && cima().f === 'parto') $('#raza').value = b.raza = D.razaCria(E.animales.get(b.ids[0]), E.animales.get(b.padre)); t.parentElement.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === t)); vivo(); },
  prod(t) { const b = cima().b, p = t.dataset.id; b.items = b.items.some(i => i.p === p) ? b.items.filter(i => i.p !== p) : [...b.items, nuevoItem(p)]; repintar(); },
  cada(t) { const b = cima().b, k = t.dataset.k, v = t.dataset.v; b.cada[k] = v === 'f' ? { f: proxDe(b, k) } : { m: +v }; repintar(); },
  toca: t => abrir({ tipo: 'toca', id: t.dataset.id }), tocas: () => abrir({ tipo: 'tocas' }), tocaFecha() { const c = cima(); c.edita = !c.edita; repintar(); }, tocaFuera: () => cambiaProx(grupoToca(cima()), ''),
  tocaGuarda() { const g = grupoToca(cima()), f = $('#toca-f').value; if (!f || f <= g.ultima) return tostada(`Tiene que ser después del ${D.fecha(g.ultima)}`); cambiaProx(g, f); },
  tocaHecho() { const g = grupoToca(cima()), ids = [...g.ids]; empezar('tratamiento', ids.length === 1 ? ids[0] : '', { ids, items: g.productos.map(nuevoItem), vuelve: S.capas.length - 1 }); },
  async avisar(t) { t.disabled = true; try { const p = await V.activar(avisosHoja().clave, S.quien); tostada(p === 'granted' ? 'Listo, este celular recibe los avisos' : p === 'denied' ? 'El celular no dio permiso. Se cambia en sus ajustes, en Notificaciones' : 'Sin permiso no pueden llegar'); if (p === 'granted') Y.sincronizar(); } catch { tostada('No se pudo activar. Revisa el internet e intenta otra vez'); } t.disabled = false; },
  avisoNo() { try { localStorage.setItem('seikes.avisoNo', '1'); } catch { /* nada */ } pintar(); tostada('Cuando quieras, están en Menú, Avisos al celular'); }, async avisoFuera(t) { t.disabled = true; await V.apagar().catch(() => {}); tostada('Este celular ya no recibe avisos'); Y.sincronizar(); },
  porhacer: () => abrir({ tipo: 'porhacer' }), encargo: t => abrir({ tipo: 'encargo', id: t.dataset.id }), verN() { cima().b.verN = true; repintar(); }, hacerAvisa(t) { const e = deH(t.dataset.id); if (e) compartir('', recado(e)); },
  hacer(t, extra = {}) { const e = deH(t.dataset.id); if (!e) return pintar(); const si = D.LABORES.includes(e.tipo); empezar('labor', undefined, { enc: e.id, tipo: si ? e.tipo : 'Otra labor', otraT: si ? '' : e.tipo, n: e.potrero ? String(e.potrero) : e.lugar ? 'otro' : '', lugar: e.lugar || '', ...(cima()?.tipo === 'porhacer' ? { vuelve: S.capas.length - 1 } : {}), ...extra }); },
  hacerYa(t) { const e = deH(t.dataset.id); if (e) A.hacer(t, { vuelve: S.capas.length - 1, ...(e.para ? { quien: e.para } : {}) }); else atras(); }, // ya se hizo y no lo anotó: se registra el trabajo, y así también cuenta el día
  hacerNo(t) {
    const e = deH(t.dataset.id), m = e?.medias; if (!e) return atras();
    guardar([...(e.suelto ? [] : [{ t: 'borra', tabla: 'encargos', id: e.id }]), ...(m ? [{ t: 'encargo', v: { id: `x${m.id}`, fecha: D.hoy(), para: m.quien || '', tipo: m.tipo, potrero: m.potrero, lugar: m.lugar || '', nota: 'Ya no hace falta terminarlo', por: S.quien || '', hecho: '', con: '' } }] : [])], 'Listo, ya no sale en Por hacer', S.capas.length - 1);
  },
  trabajo(t) { verTrabajo(t.dataset.id); abrir({ tipo: 'trabajo', id: t.dataset.id }); }, trabajos: () => abrir({ tipo: 'trabajos' }), tipoL(t) { cima().b.tipo = t.dataset.v; repintar(); },
  fotoL: t => pedirFoto(u => { cima().b.fotos.push({ url: u, r: t.dataset.v }); repintar(); }, 1280, 210000), borrarL() { const b = cima().b; guardar([{ t: 'borra', tabla: 'trabajos', id: b.id }], 'Trabajo borrado', Math.max(0, S.capas.findIndex(c => c.tipo === 'trabajo') < 0 ? b.vuelve : S.capas.findIndex(c => c.tipo === 'trabajo'))); },
  dictar(t) {
    if (voz) return voz.stop(); try { voz = new Habla(); } catch { return tostada('Usa el micrófono del teclado'); } voz.lang = 'es-EC'; voz.continuous = true;
    voz.onresult = e => { const x = [...e.results].slice(e.resultIndex).filter(r => r.isFinal).map(r => r[0].transcript).join(' ').trim(), b = cima()?.b, d = $('#desc'); if (!x || !b || !d) return; b.desc = `${b.desc.trim()} ${x}`.trim(); d.value = b.desc; recordar(); };
    voz.onerror = e => { if (e.error !== 'aborted' && e.error !== 'no-speech') tostada(e.error === 'network' ? 'Para dictar hace falta internet. Usa el teclado' : 'No se pudo usar el micrófono'); }; voz.onend = () => { voz = null; $('.dic button')?.classList.remove('si'); }; t.classList.add('si'); voz.start();
  },
  tNuevo() { cima().nuevoT = ''; repintar(); $('#tnom').focus(); }, async tCrear(t) {
    const c = cima(), n = (c.nuevoT || '').trim(); if (!n) return; if (FAMILIA.some(f => f[1].toLowerCase() === n.toLowerCase())) return tostada(`Ya hay alguien de la familia que se llama ${n}. Ponle también el apellido`); t.disabled = true;
    try { const r = await Y.llamar({ accion: 'trabajador', nombre: n }); if (!r.ok) { t.disabled = false; return tostada({ repetido: 'Ya hay un trabajador con ese nombre', muchos: 'Ya hay ocho trabajadores' }[r.error] || 'No se pudo crear. Intenta otra vez'); } Y.S.base.trabajadores = r.trabajadores; delete c.nuevoT; repintar(); tostada('Listo. Ahora mándale su enlace'); } catch { t.disabled = false; tostada('Para esto hace falta internet'); }
  },
  async tEnviar(t) { const w = Y.S.base.trabajadores.find(x => x.id === t.dataset.id); compartir(`${location.origin}${location.pathname}#trabajo=${w.clave}`, `${w.nombre}, aquí puede anotar sus trabajos de la finca. Abra este enlace en su celular y toque Instalar:`); },
  async tQuitar(t) { const c = cima(); if (c.quitaT !== t.dataset.id) { c.quitaT = t.dataset.id; return repintar(); } delete c.quitaT; t.disabled = true; try { const r = await Y.llamar({ accion: 'trabajador', quita: t.dataset.id }); if (r.ok) Y.S.base.trabajadores = r.trabajadores; repintar(); tostada('Ya no puede entrar. Sus trabajos quedan guardados'); } catch { repintar(); tostada('Para esto hace falta internet'); } },
  tVer() { cerrarHasta(0); S.vista = E.trabajadores[0]?.nombre || 'Trabajador'; pintar(); scrollTo(0, 0); }, tSalir() { S.vista = ''; pintar(); scrollTo(0, 0); },
  todos: () => { cima().b.todos = true; repintar(); }, otro: () => { cima().b.otro = ''; repintar(); $('#otro').focus(); },
  queEs(t) { const b = cima().b, p = b.otro.trim(), v = t.dataset.v, m = p.charAt(0).toLowerCase() + p.slice(1); b.otro = v === 'vac' ? `Vacuna ${m}` : v === 'desp' ? `Desparasitante ${m}` : p; delete b.queEs; A.agregar(true); },
  agregar(ya) { const b = cima().b, p = (b.otro || '').trim(); if (!p) return; if (ya !== true && !E.productos.includes(p) && !esVac(p) && !D.esDesparasitante(p)) { b.queEs = true; repintar(); return $('.capa:last-child .alerta.v')?.scrollIntoView({ block: 'center' }); } if (!E.productos.includes(p)) { D.registrar(E, [{ t: 'producto', v: p }]); anotar([{ t: 'producto', v: p }]); } if (!b.items.some(i => i.p === p)) b.items.push(nuevoItem(p)); delete b.otro; repintar(); },
  ml(t) { const b = cima().b, d = b.items[+t.dataset.n].d, k = t.dataset.t, x = num(d[k]), s = +t.dataset.v, p = x + s > 3 || (x > 3 && s < 0) ? 1 : .5; d[k] = String(Math.max(0, Math.round((x + s * p) * 2) / 2)); t.parentElement.querySelector('input').value = coma(d[k]); sincAj(b); vivo(); },
  guardar() { const c = cima(), r = GUARDA[c.f](c.b); if (r) guardar(r[0], r[1], c.b.vuelve, r[2]); },
  borrar() { const b = cima().b, e = E.eventos.get(b.id), a = E.animales.get(e.animal), ops = [{ t: 'borra', tabla: 'eventos', id: b.id }]; if (e.tipo === 'Parto' && e.cria && sinUso(e.cria)) ops.push({ t: 'borra', tabla: 'animales', id: e.cria }); if (['Venta', 'Muerte'].includes(e.tipo) && !D.eventosDe(E, a.id).some(x => x.id !== e.id && ['Venta', 'Muerte'].includes(x.tipo))) ops.push({ t: 'animal', v: { ...a, estado: 'finca' } }); guardar(ops, 'Registro borrado', b.vuelve); },
  borrarU() { const n = cima().b.n; guardar([{ t: 'potreroFuera', n }], `${nomP(pot(n))} ya no sale en la app`, Math.max(0, S.capas.findIndex(c => c.tipo === 'potrero'))); },
  borrarA() { guardar([{ t: 'borra', tabla: 'animales', id: cima().b.id }], 'Animal borrado'); },
  masQ: () => { cima().b.masq = true; repintar(); }, otroQ: () => { cima().b.otroq = ''; repintar(); $('#otroq').focus(); },
  agregarQ() { const b = cima().b, q = (b.otroq || '').trim(); if (!q) return; const ya = [...D.QUIMICOS, ...D.OTROS_QUIMICOS].map(x => x[0]).concat(E.quimicos).find(x => x.toLowerCase() === q.toLowerCase()), v = ya || q; if (!ya) { D.registrar(E, [{ t: 'quimico', v }]); anotar([{ t: 'quimico', v }]); } if (!b.q.includes(v)) b.q.push(v); delete b.otroq; repintar(); },
  fotoQ: () => pedirFoto(u => { cima().b.fotos.push({ url: u }); repintar(); }), quitaF: t => { cima().b.fotos.splice(+t.dataset.n, 1); repintar(); },
  borrarF() { const b = cima().b; guardar([{ t: 'borra', tabla: 'fumigaciones', id: b.id }], 'Fumigación borrada', b.vuelve); },
  fotoM: t => abrir({ tipo: 'fotoM', id: t.dataset.id }),
  foto: t => pedirFoto(async u => { const m = await encuadrar(u); if (m) { if (cima()?.tipo === 'fotoM') quitar(); guardar([{ t: 'foto', id: t.dataset.id, url: m }], 'Foto guardada', S.capas.length); repintar(); } }),
  async encuadre(t) { const id = t.dataset.id, u = E.fotos.get(id), m = await encuadrar(u); if (cima()?.tipo === 'fotoM') quitar(); if (m && m !== u) { guardar([{ t: 'foto', id, url: m }], 'Encuadre guardado', S.capas.length); repintar(); } },
  fotoB: () => pedirFoto(async u => { const m = await encuadrar(u); if (m) { cima().b.foto = m; repintar(); } }),
  deshacer() { const inv = avisos.inversa; avisos.innerHTML = ''; D.registrar(E, inv); anotar(inv); pintar(); if (S.capas.length) repintar(); tostada('Listo, se deshizo'); },
  reiniciar() { cambios = []; pagoPrueba = null; escribir('prueba', undefined); escribir('pruebaPago', undefined); cargarBase(base0); S.luego = false; cerrarHasta(0); pintar(); tostada('Volviste a los datos originales'); },
};
const nuevoItem = p => ({ p, c: '', d: { grande: ultimaDosis(p, 'grande'), mediano: ultimaDosis(p, 'mediano'), cria: ultimaDosis(p, 'cria') } });
const vivo = () => { const c = cima(); VIVO[c?.f]?.(c.b); recordar(); };
function repintarSel(c) { const el = capasEl.lastElementChild, sel = new Set(c.b.ids), r = vElegir(c); el.querySelectorAll('#elegir>button').forEach(x => x.setAttribute('aria-pressed', sel.has(x.dataset.id))); const t = document.createElement('div'); t.innerHTML = r.cuerpo; el.querySelectorAll('.marcar button').forEach((x, i) => x.setAttribute('aria-pressed', t.querySelectorAll('.marcar button')[i].getAttribute('aria-pressed'))); $('.p-pie', el).innerHTML = r.pie; recordar(); }
function sincAj(b) { capasEl.lastElementChild.querySelectorAll('[data-i=aj]').forEach(x => { if (b.aj?.[x.dataset.id]?.[x.dataset.p] === undefined) x.value = coma(dosisDe(b, b.items.find(i => i.p === x.dataset.p), x.dataset.id)); }); }
const ENT = {
  solo: t => { const b = cima().b, k = t.dataset.k; b[k] = t.value; if (b.solo) b.solo[k] = false; vivo(); }, qc: t => { const c = cima(); c.q = t.value; $('#cuales').innerHTML = opcionesC(c); },
  quim: t => { const b = cima().b, q = t.dataset.id; b.q = t.checked ? [...b.q, q] : b.q.filter(x => x !== q); vivo(); },
  q: t => { S.q = t.value; rejilla(); recordar(); }, uotro: t => { cima().otro = t.value; },
  qe: t => { const c = cima(); c.q = t.value; $('#elegir').innerHTML = opciones(candidatos(c.f).filter(a => D.busca(E, a, c.q)), new Set(c.b.ids)); },
  tnom: t => { cima().nuevoT = t.value; }, cadaf: t => { cima().b.cada[t.dataset.k] = { f: t.value }; vivo(); },
  dosis: t => { const b = cima().b; b.items[+t.dataset.n].d[t.dataset.t] = t.value; sincAj(b); vivo(); }, conc: t => { cima().b.items[+t.dataset.n].c = t.value; },
  aj: t => { ((cima().b.aj ??= {})[t.dataset.id] ??= {})[t.dataset.p] = t.value; vivo(); }, precio: t => { cima().b.precios[t.dataset.id] = t.value; vivo(); },
};
document.addEventListener('click', e => { const t = e.target.closest('[data-a]'); if (t && !t.disabled) A[t.dataset.a]?.(t); });
document.addEventListener('input', e => { const t = e.target; if (t.dataset.i) ENT[t.dataset.i](t); else if (t.dataset.b) { cima().b[t.dataset.b] = t.value; vivo(); } });
document.addEventListener('change', e => { const t = e.target, c = cima(); if (t.dataset.b === 'fecha' && ['parto', 'monta', 'venta', 'tratamiento'].includes(c.f)) repintar(); if (t.dataset.b === 'fecha' && c.f === 'pago') { if (!c.b.editar) c.b.dias = D.porPagar(E, c.b.quien, c.b.fecha || D.hoy()).map(d => [d.fecha, d.v]); cuentaPago(c.b); repintar(); } });
document.addEventListener('keydown', e => { if (e.key !== 'Enter') return; ({ uotro: A.uPoner, otroq: A.agregarQ, otro: A.agregar })[e.target.id]?.(); });
document.addEventListener('toggle', e => { if (e.target.dataset?.t === 'uno') cima().b.uno = e.target.open; }, true);

// ---------- portada y perfiles ----------
// [id, nombre, cuánto baja su retrato para que el pasto le llegue al cuello]
const FAMILIA = [['luis', 'Luis', -.01], ['jenny', 'Jenny', .02], ['adriana', 'Adriana', .07], ['david', 'David', -.015], ['byron', 'Byron', -.02], ['mathews', 'Mathews', .01]];
const cara = id => `<img src="graficos/p-${id}-c.webp" alt="" width="192" height="192" decoding="async">`;
const deLado = matchMedia('(orientation:landscape)');
// ¿Quién eres?: la familia asoma del pasto de la foto de la finca. Vertical, tres surcos de dos; horizontal, uno de seis.
function vQuien(q) {
  const k = deLado.matches ? 6 : 2, filas = Array.from({ length: 6 / k }, (_, i) => FAMILIA.slice(i * k, i * k + k));
  return `<div class="prado ${k === 6 ? 'ancho' : ''}"><div class="c-t"><h2 aria-live="polite">¿Quién eres?</h2><p>Toca tu retrato para entrar</p></div>${filas.map((f, i) => `<div class="surco">${f.map(([id, n, y], j) => `<button data-a="soy" data-id="${id}" aria-label="${n}" style="--y:${y};--o:${i * k + j}" ${q?.[0] === id ? 'aria-current="true"' : ''}><i><img src="graficos/p-${id}.webp" alt="" width="720" height="720" decoding="async"></i></button>`).join('')}<div class="pasto" style="--x:${[4, 52, 98][i]}%"></div>${f.map(([, n], j) => `<span class="c-n" aria-hidden="true" style="left:${(j + .5) / k * 100}%;--o:${i * k + j}">${n}</span>`).join('')}</div>`).join('')}</div>`;
}
const saludo = () => { const h = new Date().getHours(); return h < 5 || h >= 19 ? 'Buenas noches' : h < 12 ? 'Buenos días' : 'Buenas tardes'; };
deLado.addEventListener('change', () => { if (portada.dataset.paso === 'perfil' && !$('.prado.ya')) pasoPortada('perfil'); });
const portada = $('#portada'), quien = () => FAMILIA.find(f => f[1] === S.quien);
function pasoPortada(p) {
  const q = quien(); portada.dataset.paso = p; document.body.classList.add('tapada'); portada.hidden = false;
  portada.innerHTML = p === 'instalar' ? vInstalar() : p === 'malo' ? '<div class="p-abajo p-clave"><p class="p-finca">Este enlace ya no funciona. Pida uno nuevo a la familia.</p></div>' : p === 'bajando' ? `<div class="p-abajo p-baja"><p class="p-finca">Guardando las fotos y el mapa en este ${CELULAR ? 'celular' : 'equipo'}. Solo se hace una vez.</p><div class="barra-b" role="progressbar" aria-label="Avance"><i></i></div><p id="baja-t" role="status">Empezando…</p></div>` : p === 'clave' ? `<div class="p-abajo p-clave"><p class="p-finca">${Y.S.estado === 'clave' ? 'La clave de la familia cambió. Escribe la nueva.' : 'Escribe la clave, son cuatro palabras, o pega el enlace que te mandaron. Se pide una sola vez.'}</p><input class="en" id="clave" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" aria-label="Clave de la familia" placeholder="palabra-palabra-palabra-palabra"><p id="clave-m" role="alert"></p><button class="btn entrar" data-a="conectar">Conectar</button></div>` : p === 'perfil' ? vQuien(q)
    : `<div class="p-abajo p-marca"><h1 class="marca"><span class="arete g">${ico('vaca')}</span><span>Los<br>SeiKes</span></h1><p class="p-finca">Finca Familia Morales Loor</p>${q ? `<button class="btn entrar con-c" data-a="entrar"><span class="e-c">${cara(q[0])}</span>Entrar como ${q[1]}</button><button class="p-otro" data-a="perfiles">Cambiar de perfil</button>` : '<button class="btn entrar" data-a="perfiles">Entrar</button>'}</div>`;
}
// ---------- instalar en el celular ----------
let pideInstalar = null;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); pideInstalar = e; if (portada.dataset.paso === 'instalar') pasoPortada('instalar'); });
addEventListener('appinstalled', () => { pideInstalar = null; if (portada.dataset.paso === 'instalar') portada.innerHTML = '<div class="p-abajo p-inst"><h2>Ya está instalada</h2><p class="p-finca">Búscala en la pantalla de inicio de tu celular y ábrela desde ahí.</p></div>'; });
const porInstalar = () => { let nav = false; try { nav = !!localStorage.getItem('seikes.navegador'); } catch { /* nada */ } return CELULAR && !instalada() && !nav; };
// Safari cambió dos veces de lugar el botón Compartir del iPhone: en el 26 quedó en los tres puntos y desde el 27 en las tres rayitas de la dirección.
const SAFARI = /iPhone/.test(navigator.userAgent) ? +(/Version\/(\d+)/.exec(navigator.userAgent)?.[1] || 0) : 0;
// Al trabajador la app le habla de usted.
const USTED = [['Instala la', 'Instale la'], [' tu ', ' su '], ['Toca', 'Toque'], ['toca', 'toque'], ['Baja', 'Baje'], ['elige', 'elija'], ['Elige', 'Elija'], ['Abre', 'Abra'], ['¿Ya ves', '¿Ya ve']], conUsted = () => !!trab() || /[#&]trabajo=/.test(location.hash);
const vInstalar = () => conUsted() ? USTED.reduce((t, [a, b]) => t.replaceAll(a, b), pasosI()) : pasosI();
const pasosI = () => `<div class="p-abajo p-inst"><h2>Instala la app en tu ${IPHONE ? 'iPhone' : 'celular'}</h2>${IPHONE
  ? `<ol><li>${SAFARI >= 27 ? `${ico('rayitas')}<span>Toca las <b>tres rayitas</b>, a la izquierda de la dirección, y luego <b>Compartir</b>.</span>` : SAFARI === 26 ? `${ico('puntitos')}<span>Toca los <b>tres puntos</b>, junto a la dirección, y luego <b>Compartir</b>.</span>` : `${ico('compartir')}<span>Toca <b>Compartir</b> en Safari.</span>`}</li><li>${ico('agregar')}<span>Baja, elige <b>Agregar a Inicio</b> y toca <b>Agregar</b>.${SAFARI >= 26 ? ' Si no sale, toca antes <b>Ver más</b>.' : ''}</span></li><li>${ico('vaca')}<span>Abre <b>Los SeiKes</b> desde tu pantalla de inicio.</span></li></ol>${SAFARI >= 26 ? '<p class="p-nota">¿Ya ves el botón Compartir, un cuadrito con una flecha hacia arriba? Toca ese.</p>' : ''}`
  : pideInstalar ? '<p class="p-finca">Queda en tu pantalla de inicio y funciona sin señal.</p><button class="btn entrar" data-a="instalar">Instalar</button>'
    : `<ol><li>${ico('puntos')}<span>Toca los <b>tres puntos</b> del navegador.</span></li><li>${ico('agregar')}<span>Elige <b>Instalar app</b> o <b>Agregar a la pantalla principal</b>.</span></li><li>${ico('vaca')}<span>Abre <b>Los SeiKes</b> desde tu pantalla de inicio.</span></li></ol>`}<button class="p-otro" data-a="navegador">Seguir sin instalar</button></div>`;

// ---------- fotos y mapa guardados en el celular ----------
const Q = crearPaquetes({ leer, escribir, alCambiar: () => { const t = $('#baja-t'), i = $('.barra-b i'), l = $('#paq-l'); if (i && Q.P.de) i.style.width = `${Math.min(100, Q.P.va / Q.P.de * 100)}%`; if (t && Q.P.de) t.textContent = `${coma1(Q.P.va)} de ${coma1(Q.P.de)} MB`; if (l) l.textContent = textoPaq(); } });
const coma1 = b => (b / 1048576).toLocaleString('es-EC', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const textoPaq = () => !HOJA ? '' : Q.listo() ? 'Todas las fotos y el mapa están guardados aquí. La app funciona completa sin señal.' : `Faltan ${coma1(Q.mb() * 1048576)} MB de fotos por guardar. Se bajan solas cuando hay internet.`;
// Deja la app guardada en el celular (service worker). Si se corta el internet a la mitad, falla para poder reintentar en vez de quedarse esperando.
function ponerSW() {
  return navigator.serviceWorker.register('sw.js').then(r => r.active || new Promise((si, no) => {
    const s = r.installing || r.waiting; if (!s) return no(new Error('sw')); const ve = () => { if (s.state === 'activated') si(r); else if (s.state === 'redundant') no(new Error('sw')); }; s.addEventListener('statechange', ve); ve(); setTimeout(() => no(new Error('sw')), 90000);
  }), () => { throw new Error('sw'); });
}
async function mandaSW() { // las imágenes guardadas las entrega el service worker: hay que esperar a que esté a cargo
  const w = navigator.serviceWorker; if (!w) throw new Error('navegador');
  try { await ponerSW(); } catch (e) { if (!await fetch('sw.js', { cache: 'no-store' }).then(r => r.ok, () => false)) throw e; await ponerSW().catch(() => { throw new Error('navegador'); }); } // con internet y falla dos veces: es el navegador
  if (!w.controller) await new Promise(r => { w.addEventListener('controllerchange', r, { once: true }); setTimeout(r, 8000); });
}
async function bajarPrimero() {
  pasoPortada('bajando');
  try { await mandaSW(); if (!Y.S.llave) { await Y.sincronizar(); if (!Y.S.llave) throw new Error('red'); } await Q.bajar(Y.S.llave, 0); seguir(); } catch (e) {
    if (portada.dataset.paso !== 'bajando') return; $('.p-baja').innerHTML = e.message === 'navegador' ? `<p class="p-finca">No se pudo guardar la app en este navegador. Si vuelve a pasar, abre el enlace en ${IPHONE ? 'Safari' : 'Chrome'}.</p><button class="btn entrar" data-a="reintentar">Volver a intentar</button>` : '<p class="p-finca">Se cortó el internet. Lo que ya se guardó no se pierde.</p><button class="btn entrar" data-a="reintentar">Seguir bajando</button>'; addEventListener('online', () => { if (portada.dataset.paso === 'bajando') bajarPrimero(); }, { once: true });
  }
}
async function bajarResto() { if (Q.listo() || !Y.S.llave || navigator.onLine === false) return; const cambio = Q.viejos().length; try { if (await Q.bajar(Y.S.llave) && Q.listo()) { pintarFondo(); if (!S.capas.length && !document.body.classList.contains('tapada')) { const h = scrollY; pintar(); scrollTo(0, h); tostada(cambio ? 'La app se actualizó' : 'Listo, la app ya funciona completa sin señal'); } } } catch { /* sigue cuando vuelva el internet */ } }
// si la foto grande todavía no se ha guardado, se muestra la chica
addEventListener('error', e => { const t = e.target, m = t.tagName === 'IMG' && /^(.*prueba\/fotos\/\d+)\.webp$/.exec(t.src); if (m) t.src = `${m[1]}-t.webp`; else if (t.tagName === 'IMG' && /graficos\/z-/.test(t.src)) t.style.visibility = 'hidden'; }, true); // la vista de un potrero nuevo que todavía no baja

function entrar() {
  document.body.classList.remove('tapada'); portada.classList.add('sale'); setTimeout(() => { portada.hidden = true; portada.classList.remove('sale'); portada.innerHTML = ''; }, 420);
  S.visto = true; recordar(); $('#vista').focus({ preventScroll: true });
  if (!trab() && zonasLibres().length === Object.keys(GM.z).length && !S.luego && !S.capas.length) { S.luego = true; abrir({ tipo: 'ubicar', intro: true }); }
}

// ---------- arranque ----------
let pagoPrueba = null; // en la versión de prueba, cómo se le paga al trabajador de muestra
function cargarBase(d) { D.cargar(E, { ...d, trabajadores: [{ id: 'prueba', nombre: 'Don Tito', pago: pagoPrueba }] }); E.fotos = new Map(d.fotos.map(k => [`a${k}`, `prueba/fotos/${k}.webp`])); corte = d.corte; }
async function arrancar(previo) {
  try { const [r, m] = await Promise.all([fetch('prueba/datos.json'), fetch('graficos/mapa.json')]); if (!r.ok || !m.ok) throw 0; base0 = await r.json(); GM = { img: 'graficos/mapa.webp', ...await m.json() }; } catch { $('.cargando').textContent = 'No se pudieron abrir los datos. Revisa la conexión y vuelve a cargar la página.'; return; }
  if (HOJA) {
    corte = ''; base0.fotos.forEach(k => FIJAS.set(`a${k}`, `prueba/fotos/${k}.webp`)); await Y.abrir(HOJA); await Q.abrir(); vigilarVersion(); rehacer(); ponerFotos();
    const h = new URLSearchParams(location.hash.slice(1)), suyo = h.get('trabajo'), suya = h.get('clave') || suyo, c = suya || invita() || await leer('clavePorProbar');
    if (IPHONE && suya && porInstalar()) { const deja = () => { if (porInstalar()) ponInvita(suya); }; deja(); addEventListener('pageshow', deja); document.addEventListener('visibilitychange', deja); }
    if (suyo && esTrab() && suyo !== Y.S.clave) { const antes = Y.S.clave; try { if (!await Y.conClave(suyo)) Y.S.clave = antes; } catch { Y.S.clave = antes; } } // le mandaron otro enlace: entra con ese y lo que faltaba por enviar se envía
    if (h.get('clave') && esTrab()) await Y.soltar(); else if (suyo && Y.S.clave && !esTrab()) setTimeout(() => tostada('Ese enlace es para el celular del trabajador. Tú puedes ver su pantalla en Menú, Trabajador'), 1200);
    if (c && !Y.S.clave && !(IPHONE && porInstalar())) try { if (await Y.conClave(c)) await escribir('clavePorProbar', undefined); ponInvita(''); } catch { await escribir('clavePorProbar', c); }
    if (suyo && !Y.S.clave && navigator.onLine && !porInstalar()) return pasoPortada('malo');
    return seguir(previo);
  }
  pagoPrueba = (await leer('pruebaPago')) || null; cargarBase(base0); cambios = (await leer('prueba')) || []; try { D.registrar(E, cambios); } catch { cambios = []; cargarBase(base0); }
  seguir(previo);
}
let enlazado = false;
// Cuando hay una versión nueva, la app se actualiza sola: la busca al abrir, al volver a ella y cada rato, y la pone apenas nadie la está tocando. Si hay algo a medio anotar, espera.
function vigilarVersion() {
  const w = navigator.serviceWorker; if (!w) return; let tuvo = !!w.controller, nueva = false, reg = null, vez = Date.now(), toque = Date.now();
  const busca = () => { if (!reg || document.hidden || navigator.onLine === false || Date.now() - vez < 6e4) return; vez = Date.now(); reg.update().catch(() => {}); };
  const pone = () => {
    if (!nueva || S.capas.some(c => ['form', 'elegir', 'ubicar'].includes(c.tipo)) || portada.dataset.paso === 'bajando' && !portada.hidden) return;
    if (!document.hidden) { if (S.capas.length || Date.now() - toque < 2500 || Y.S.estado === 'enviando' || document.activeElement?.matches('input,textarea')) return; try { sessionStorage.setItem('seikes.nueva', portada.hidden ? String(scrollY) : 'p'); } catch { /* nada */ } }
    nueva = false; anotarSesion(); location.reload();
  };
  for (const t of ['pointerdown', 'touchmove', 'wheel', 'keydown']) addEventListener(t, () => { toque = Date.now(); }, { passive: true, capture: true });
  w.register('sw.js').then(r => { reg = r; }).catch(() => {}); w.addEventListener('controllerchange', () => { nueva = tuvo; tuvo = true; }); // la primera vez no es un cambio, es la instalación
 
  document.addEventListener('visibilitychange', () => { toque = Date.now(); document.hidden ? pone() : busca(); }); addEventListener('online', busca); setInterval(busca, 6e5); setInterval(pone, 1000); navigator.storage?.persist?.().catch(() => {});
}
function seguir(previo) {
  let s = previo?.tab ? previo : null; if (!s) { try { s = JSON.parse(localStorage.getItem('seikes.sesion')); } catch { /* sin sesión */ } }
  const fresca = s && (previo?.tab || Date.now() - s.t < 18e5);
  if (s) { S.quien = FAMILIA.some(f => f[1] === s.quien) ? s.quien : ''; S.leido = !!s.leido; S.visto = !!s.visto; S.luego = !!s.luego; if (fresca) { S.tab = TABS_OK.includes(s.tab) ? s.tab : 'inicio'; S.cat = s.cat || 'finca'; S.q = s.q || ''; } }
  const viva = k => !/^a\d/.test(k) || E.animales.get(k)?.estado === 'finca'; if (E.animales.size && !viva(fondo)) ponerFondo(viva); // un animal vendido o muerto ya no sale de fondo
  Q.P.soloT = esTrab();
  if (HOJA) { if (porInstalar()) return pasoPortada('instalar'); if (!Y.S.clave) return pasoPortada('clave'); if (!Q.entra()) return bajarPrimero(); }
  if (HOJA && !enlazado) { enlazado = true; Y.sincronizar().then(bajarResto).then(verAvisos); addEventListener('online', () => Y.sincronizar().then(bajarResto).then(verAvisos)); document.addEventListener('visibilitychange', () => { if (!document.hidden) Y.sincronizar(); }); setInterval(() => { if (!document.hidden) Y.sincronizar(); }, 60000); }
  pintar();
  const pend = fresca ? s.capas || [] : [];
  for (const c of pend) { if (!CAPAS[c.tipo] || (c.id && c.tipo === 'ficha' && !E.animales.has(c.id)) || c.b?.ids?.some(i => !E.animales.has(i))) break; const p = S.capas.at(-1); if (c.b && p?.b && c.tipo === 'form' && p.tipo === 'elegir') c.b = p.b = c.b; abrir(c); }
  if (S.capas.some(c => ['form', 'elegir'].includes(c.tipo)) && !previo?.tab) avisos.innerHTML = '<div class="tostada"><p>Quedó abierto lo que estabas anotando.</p><button data-a="soltar">Cerrar</button></div>', tTost = setTimeout(() => { avisos.innerHTML = ''; }, 9000);
  let seguia = null; try { seguia = sessionStorage.getItem('seikes.nueva'); sessionStorage.removeItem('seikes.nueva'); } catch { /* nada */ } const igual = seguia !== null && seguia !== 'p' && fresca && (!!S.quien || esTrab());
  if (S.capas.length || previo?.tab || igual || esTrab()) { portada.hidden = true; document.body.classList.remove('tapada'); } else pasoPortada('portada');
  if (igual) { scrollTo(0, +seguia || 0); if (!Q.viejos().length) tostada('La app se actualizó'); }
}
const hot = globalThis.claude?.hot; hot?.snapshot?.(sesion); hot?.ready ? hot.ready(arrancar) : arrancar(hot?.data ?? {});
