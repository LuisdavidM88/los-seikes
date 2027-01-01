// Los SeiKes: reglas del hato. Sin pantalla ni red, para poder probarlas solas.

export const INTERVALO_FINCA = 343; // días entre partos que ya usaba la hoja cuando no hay historial
export const GESTACION = 283;       // días de monta a parto
export const DESCANSO = { rojo: 10, verde: 35 };  // colores de la hoja Pastoreo
export const PASTOREO = { verde: 4, rojo: 10 };
export const VACUNAS = ['Fiebre aftosa', 'Mal bobo', 'Neumovac'];
export const ANTIPARASITOS = ['Ivermectina', 'Doramectina'];
const DESPARASITA = /ivermectina|doramectina|abamectina|moxidectina|eprinomectina|bendazol|levamisol|closantel|nitroxinil|praziquantel|desparasitante|antiparasitario|ivomec|dectomax|cydectin|panacur|valbazen/i;
// Un producto nuevo se guarda como "Vacuna triple" o "Desparasitante X" cuando su nombre no dice qué es.
export const esVacuna = p => VACUNAS.includes(p) || /^vacuna\s/i.test(p);
export const esDesparasitante = p => DESPARASITA.test(p);
// Químicos para fumigar potreros: nombre con que se conoce y qué contiene.
export const QUIMICOS = [['Glifosato', 'Seca también el pasto'], ['Amina 720', '2,4-D'], ['Malban', 'Metsulfurón-metil'], ['Tordon', 'Picloram con 2,4-D']];
export const OTROS_QUIMICOS = [['Picloram', 'Solo, sin 2,4-D'], ['Fluroxipir', ''], ['Glufosinato de amonio', '']];

// ---------- fechas (siempre texto AAAA-MM-DD, sin zonas horarias) ----------
const p2 = n => String(n).padStart(2, '0');
const utc = iso => { const [y, m, d] = iso.split('-').map(Number); return Date.UTC(y, m - 1, d); };
export const isoLocal = d => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
export const hoy = () => isoLocal(new Date());
export const dias = (a, b) => Math.round((utc(b) - utc(a)) / 864e5);
export const sumar = (iso, n) => new Date(utc(iso) + n * 864e5).toISOString().slice(0, 10);
export function sumarMeses(iso, k) { // el 31 de agosto más seis meses es el último de febrero
  const [y, m, d] = iso.split('-').map(Number), t = m - 1 + k, a = y + Math.floor(t / 12), b = ((t % 12) + 12) % 12;
  return `${a}-${p2(b + 1)}-${p2(Math.min(d, new Date(Date.UTC(a, b + 1, 0)).getUTCDate()))}`;
}
export function meses(a, b) {
  const [y1, m1, d1] = a.split('-').map(Number), [y2, m2, d2] = b.split('-').map(Number);
  return (y2 - y1) * 12 + (m2 - m1) - (d2 < d1 ? 1 : 0);
}
const MES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
export const fecha = iso => { if (!iso) return 'sin fecha'; const [y, m, d] = iso.split('-').map(Number); return `${d} ${MES[m - 1]} ${y}`; };
export const n = (k, uno, varios) => `${k.toLocaleString('es-EC')} ${k === 1 ? uno : varios}`;
export function edad(nac, ref = hoy()) {
  if (!nac) return 'edad desconocida';
  const m = meses(nac, ref);
  if (m < 1) return n(Math.max(0, dias(nac, ref)), 'día', 'días');
  if (m < 24) return n(m, 'mes', 'meses');
  const r = m % 12;
  return n(Math.floor(m / 12), 'año', 'años') + (r ? ` y ${n(r, 'mes', 'meses')}` : '');
}
export function hace(iso, ref = hoy()) {
  const d = dias(iso, ref);
  if (d === 0) return 'hoy'; if (d === 1 && ref === hoy()) return 'ayer';
  if (d < 0) return `en ${n(-d, 'día', 'días')}`;
  return `hace ${n(d, 'día', 'días')}`;
}
export const dinero = v => '$' + Number(v).toLocaleString('es-EC', { minimumFractionDigits: Number.isInteger(Number(v)) ? 0 : 2, maximumFractionDigits: 2 });

// ---------- estado ----------
export const crearEstado = () => ({ animales: new Map(), eventos: new Map(), turnos: new Map(), fumigaciones: new Map(), trabajos: new Map(), jornadas: new Map(), pagos: new Map(), encargos: new Map(), trabajadores: [], potreros: [], quimicos: [], productos: [], razas: [], fotos: new Map() });
export function cargar(E, d) {
  E.animales = new Map(d.animales.map(a => [a.id, { ...a }]));
  E.eventos = new Map(d.eventos.map(e => [e.id, { ...e }]));
  E.turnos = new Map(d.turnos.map(t => [t.id, { ...t }]));
  E.fumigaciones = new Map((d.fumigaciones || []).map(f => [f.id, { ...f }])); E.trabajos = new Map((d.trabajos || []).map(t => [t.id, { ...t }]));
  E.jornadas = new Map((d.jornadas || []).map(j => [j.id, { ...j }])); E.pagos = new Map((d.pagos || []).map(p => [p.id, { ...p }])); E.encargos = new Map((d.encargos || []).map(e => [e.id, { ...e }])); E.trabajadores = (d.trabajadores || []).map(w => ({ ...w })); E.quimicos = [...(d.quimicos || [])];
  E.potreros = d.potreros.map(p => ({ ...p })); E.productos = [...d.productos]; E.razas = [...d.razas];
  return E;
}
export const volcar = E => ({ animales: [...E.animales.values()], eventos: [...E.eventos.values()], turnos: [...E.turnos.values()], fumigaciones: [...E.fumigaciones.values()], trabajos: [...E.trabajos.values()], jornadas: [...E.jornadas.values()], pagos: [...E.pagos.values()], encargos: [...E.encargos.values()], trabajadores: E.trabajadores, quimicos: E.quimicos, potreros: E.potreros, productos: E.productos, razas: E.razas });

let cuenta = 0;
export const nuevoId = pre => pre + Date.now().toString(36) + (cuenta++).toString(36) + Math.random().toString(36).slice(2, 6);

const TABLA = { animal: 'animales', evento: 'eventos', turno: 'turnos', fumigacion: 'fumigaciones', trabajo: 'trabajos', jornada: 'jornadas', pago: 'pagos', encargo: 'encargos' };
// Un trabajo de fumigar también deja marcado el potrero, igual que lo hace la hoja.
function fumigado(E, t, id) { if (t && t.tipo === 'Fumigar' && t.quedo !== 'no' && t.potrero && (t.quimicos || []).length) E.fumigaciones.set('f' + id, { ...E.fumigaciones.get('f' + id), id: 'f' + id, potrero: t.potrero, fecha: t.fecha, quimicos: [...t.quimicos], nota: [comoQuedo(t), t.desc].filter(Boolean).join('. '), fotos: [], por: t.quien, trabajo: id }); else E.fumigaciones.delete('f' + id); }
// La hoja cierra un encargo cuando ve el trabajo hecho. Si ese trabajo se borra o pasa a estar a medias, vuelve a quedar por hacer.
function reabre(E, id) { const t = E.trabajos.get(id); if (!t || t.quedo) for (const e of [...E.encargos.values()]) if (e.con === id) E.encargos.set(e.id, { ...e, hecho: '', con: '' }); }
// Aplica un cambio y devuelve el cambio contrario, que sirve para deshacer.
export function aplicar(E, op) {
  if (op.t === 'borra') {
    const T = E[op.tabla], v = T.get(op.id); T.delete(op.id); if (op.tabla === 'trabajos') { fumigado(E, null, op.id); reabre(E, op.id); }
    return v ? { t: Object.keys(TABLA).find(k => TABLA[k] === op.tabla), v } : null;
  }
  if (op.t === 'foto') { const antes = E.fotos.get(op.id) || ''; op.url ? E.fotos.set(op.id, op.url) : E.fotos.delete(op.id); return { t: 'foto', id: op.id, url: antes }; }
  if (op.t === 'potrero') { const i = E.potreros.findIndex(p => p.n === op.v.n), antes = E.potreros[i]; if (i < 0) E.potreros.push({ ...op.v }); else E.potreros[i] = { ...op.v }; return antes ? { t: 'potrero', v: antes } : { t: 'potreroFuera', n: op.v.n }; }
  if (op.t === 'potreroFuera') { const antes = E.potreros.find(p => p.n === op.n); E.potreros = E.potreros.filter(p => p.n !== op.n); return antes ? { t: 'potrero', v: antes } : null; }
  if (op.t === 'quimico') { if (!E.quimicos.includes(op.v)) E.quimicos.push(op.v); return null; }
  if (op.t === 'producto') { if (!E.productos.includes(op.v)) E.productos.push(op.v); return null; }
  const tabla = TABLA[op.t], T = E[tabla], antes = T.get(op.v.id);
  T.set(op.v.id, { ...op.v }); if (op.t === 'trabajo') { fumigado(E, op.v, op.v.id); reabre(E, op.v.id); }
  return antes ? { t: op.t, v: antes } : { t: 'borra', tabla, id: op.v.id };
}
export function registrar(E, ops) { return ops.map(o => aplicar(E, o)).filter(Boolean).reverse(); }

// ---------- animales ----------
export const enFinca = E => [...E.animales.values()].filter(a => a.estado === 'finca');
export const porNumero = l => l.sort((a, b) => a.num - b.num);
export const siguienteNumero = E => Math.max(0, ...[...E.animales.values()].map(a => a.num)) + 1;
export const eventosDe = (E, id) => [...E.eventos.values()].filter(e => e.animal === id);
export const crias = (E, id) => porNumero([...E.animales.values()].filter(a => a.madre === id || a.padre === id));
export const partosDe = (E, id) => eventosDe(E, id).filter(e => (e.tipo === 'Parto' || e.tipo === 'Pérdida') && e.fecha).sort((a, b) => a.fecha < b.fecha ? -1 : 1);

export function categoria(E, a, ref = hoy()) {
  const m = a.nac ? meses(a.nac, ref) : null;
  if (a.sexo === 'H') return partosDe(E, a.id).length || m === null ? 'Vaca' : m < 12 ? 'Ternera' : 'Vacona';
  return m === null || m >= 24 ? 'Toro' : m < 12 ? 'Ternero' : 'Torete';
}
// Tres tamaños, que es como se reparte la dosis.
export const talla = (E, a, ref = hoy()) => ({ Vaca: 'grande', Toro: 'grande', Vacona: 'mediano', Torete: 'mediano', Ternera: 'cria', Ternero: 'cria' })[categoria(E, a, ref)];
export function nombre(E, a) {
  if (!a) return 'Desconocido';
  if (a.nombre) return a.nombre;
  const m = E.animales.get(a.madre);
  return m ? `${a.sexo === 'H' ? 'Hija' : 'Hijo'} de ${m.nombre || 'n.º ' + m.num}` : `N.º ${a.num}`;
}
const plano = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
export function busca(E, a, q) {
  q = plano(q).trim(); if (!q) return true;
  if (/^\d+$/.test(q)) return String(a.num).startsWith(q);
  return [nombre(E, a), ...(a.alias || []), a.raza].some(t => plano(t).includes(q));
}

// ---------- partos ----------
export function intervalos(E, id) {
  const p = partosDe(E, id);
  return p.slice(1).map((e, i) => ({ de: p[i].fecha, a: e.fecha, dias: dias(p[i].fecha, e.fecha) }));
}
// "No está preñada" es una nota: desde ahí ya no se espera un parto, hasta que se anote otra monta (o el parto).
export const NO_PRENADA = 'No está preñada';
export function vacia(E, a) {
  const H = eventosDe(E, a.id).filter(e => e.fecha), u = H.filter(e => e.tipo === 'Parto' || e.tipo === 'Pérdida' || e.tipo === 'Monta').reduce((m, e) => e.fecha > m ? e.fecha : m, '');
  return H.filter(e => e.tipo === 'Nota' && e.fecha > u && /^(no esta prenada|esta vacia|vacia$)/.test(plano(e.nota).trim())).sort((x, y) => x.fecha < y.fecha ? -1 : 1)[0] || null;
}
export function proximo(E, a) {
  if (a.sexo !== 'H' || vacia(E, a)) return null;
  const p = partosDe(E, a.id), ult = p.length ? p[p.length - 1].fecha : '';
  const monta = eventosDe(E, a.id).filter(e => e.tipo === 'Monta' && e.fecha && e.fecha > ult).sort((x, y) => x.fecha < y.fecha ? 1 : -1)[0];
  if (monta) return { fecha: sumar(monta.fecha, GESTACION), base: 'monta', desde: monta.fecha, dias: GESTACION, ultimo: ult };
  if (!ult) return null;
  const iv = intervalos(E, a.id), prom = iv.length ? Math.round(iv.reduce((s, x) => s + x.dias, 0) / iv.length) : INTERVALO_FINCA;
  return { fecha: sumar(ult, prom), base: iv.length ? 'propio' : 'finca', desde: ult, dias: prom, veces: iv.length, ultimo: ult };
}
export function primerosPartos(E) {
  const m = [...E.animales.values()].filter(a => a.sexo === 'H' && a.nac && a.origen + a.nac).map(a => { const p = partosDe(E, a.id)[0]; return p ? meses(a.nac, p.fecha) : null; }).filter(x => x !== null);
  return m.length ? { min: Math.min(...m), max: Math.max(...m) } : null;
}

// ---------- parentesco ----------
function ascendientes(E, id, prof = 3) {
  const r = new Map(); let nivel = [id];
  for (let g = 1; g <= prof; g++) {
    nivel = nivel.flatMap(x => { const a = E.animales.get(x); return a ? [a.madre, a.padre].filter(Boolean) : []; });
    nivel.forEach(x => { if (!r.has(x)) r.set(x, g); });
  }
  return r;
}
export function parentesco(E, h, m) {
  if (!h || !m || h.id === m.id) return null;
  const A = ascendientes(E, h.id), B = ascendientes(E, m.id);
  if (B.get(h.id) === 1) return 'es su hijo';
  if (A.get(m.id) === 1) return 'es su padre';
  if (B.has(h.id)) return 'es su nieto';
  if (A.has(m.id)) return 'es su abuelo';
  if (h.madre && h.madre === m.madre) return h.padre && h.padre === m.padre ? 'son hermanos' : 'son hermanos de madre';
  if (h.padre && h.padre === m.padre) return 'son hermanos de padre';
  let mejor = null;
  for (const [x, g] of A) if (B.has(x)) { const s = g + B.get(x); if (!mejor || s < mejor.s) mejor = { s, x, g, k: B.get(x) }; }
  if (!mejor) return null;
  if (mejor.g === 1) return 'es su sobrino';
  if (mejor.k === 1) return 'es su tío';
  return `comparten a ${nombre(E, E.animales.get(mejor.x))} como abuela`.replace('abuela', E.animales.get(mejor.x).sexo === 'H' ? 'abuela' : 'abuelo');
}
export const razaCria = (madre, padre) => [...new Set([padre?.raza, madre?.raza].filter(Boolean).flatMap(r => r.split(' / ')))].slice(0, 3).join(' / ');

// ---------- tratamientos ----------
export const dosisTexto = items => items.filter(i => i.ml !== 0).map(i => i.p + (i.c ? ` ${i.c}%` : '') + (i.ml ? ` ${String(i.ml).replace('.', ',')} ml` : '')).join(' + ');
// Lo aplicado sin concentración ni mililitros: "Ivermectina 1% 10 ml + Vigantol 5 ml" son Ivermectina y Vigantol.
export const productosDe = d => String(d || '').split(' + ').map(x => x.replace(/ [\d.,]+ ?%| [\d.,]+ ml/g, '').trim()).filter(Boolean);
export function ultimoAntiparasito(E, id, ref = hoy()) {
  const e = eventosDe(E, id).filter(x => x.tipo === 'Tratamiento' && x.fecha && x.fecha <= ref && ANTIPARASITOS.some(p => x.detalle.includes(p))).sort((a, b) => a.fecha < b.fecha ? 1 : -1)[0];
  return e ? { fecha: e.fecha, dias: dias(e.fecha, ref), producto: ANTIPARASITOS.find(p => e.detalle.includes(p)) } : null;
}

// ---------- lo que toca: desparasitación, vacunas y partos ----------
// Estas mismas reglas las usa el programa de la hoja para mandar los avisos (conexion/armar.mjs las copia).
export const AVISA = { parto: [30, 7, 0, -7], sanidad: [7, 0, -7] }; // con cuántos días de anticipación se avisa; negativo es después
export const claseVacuna = p => ({ k: 'vac:' + plano(p), que: /^vacuna\s/i.test(p) ? p : `Vacuna ${p}` });
export const DESPARASITACION = { k: 'desp', que: 'Desparasitación' };
export function clasesDe(e) {
  const P = productosDe(e.detalle);
  if (e.tipo === 'Vacuna') return P.map(claseVacuna);
  if (e.tipo !== 'Tratamiento' || !P.length) return [];
  return P.some(esDesparasitante) ? [DESPARASITACION] : [{ k: 'otro:' + plano(P.join(' + ')), que: P.join(' + ') }];
}
// Por cada animal cuenta solo la última vez: si ya se le volvió a poner, el aviso anterior queda cumplido.
export function sanidad(E, ref = hoy()) {
  const U = new Map(), G = new Map();
  for (const e of E.eventos.values()) {
    if (!e.fecha || (e.tipo !== 'Vacuna' && e.tipo !== 'Tratamiento')) continue;
    const a = E.animales.get(e.animal); if (!a || a.estado !== 'finca') continue;
    for (const c of clasesDe(e)) { const k = `${c.k}|${e.animal}`, v = U.get(k); if (!v || e.fecha > v.e.fecha || (e.fecha === v.e.fecha && (e.prox || !v.e.prox))) U.set(k, { c, e }); }
  }
  for (const { c, e } of U.values()) {
    if (!e.prox || e.prox <= e.fecha) continue;
    const clave = `${c.k}:${e.prox}`, g = G.get(clave) || { tipo: 'sanidad', clase: c.k, que: c.que, clave, fecha: e.prox, faltan: dias(ref, e.prox), ids: [], eventos: [], ultima: e.fecha, productos: [] };
    g.ids.push(e.animal); g.eventos.push(e.id); if (e.fecha > g.ultima) g.ultima = e.fecha;
    for (const p of productosDe(e.detalle)) if (!g.productos.includes(p) && (c.k !== 'desp' || esDesparasitante(p)) && (c.k.slice(0, 4) !== 'vac:' || claseVacuna(p).k === c.k)) g.productos.push(p);
    G.set(clave, g);
  }
  return [...G.values()].sort((x, y) => x.fecha < y.fecha ? -1 : x.fecha > y.fecha ? 1 : y.ids.length - x.ids.length);
}
export const ultimaConAviso = (E, k) => { let r = null; for (const e of E.eventos.values()) if (e.prox && e.fecha && e.prox > e.fecha && (!r || e.fecha >= r.fecha) && clasesDe(e).some(c => c.k === k)) r = e; return r; };
export function pendientes(E, ref = hoy()) {
  const P = enFinca(E).map(a => ({ a, p: proximo(E, a) })).filter(x => x.p).map(({ a, p }) => ({ tipo: 'parto', clave: `parto:${a.id}:${p.desde}`, fecha: p.fecha, faltan: dias(ref, p.fecha), ids: [a.id] }));
  return [...P, ...sanidad(E, ref)].sort((x, y) => x.fecha < y.fecha ? -1 : x.fecha > y.fecha ? 1 : 0);
}
const dd = k => `${k} ${k === 1 ? 'día' : 'días'}`, corta = iso => fecha(iso).replace(/ \d{4}$/, '');
const leDicen = a => a.nombre || `${a.sexo === 'H' ? 'la' : 'el'} n.º ${a.num}`;
export const quienes = (E, ids) => ids.length > 3 ? `${ids.length} animales` : juntar(ids.map(id => leDicen(E.animales.get(id))));
export function textoAviso(E, p) {
  const q = quienes(E, p.ids), f = p.faltan, el = corta(p.fecha);
  if (p.tipo === 'parto') return f > 0 ? `A ${q} le ${f === 1 ? 'falta' : 'faltan'} ${dd(f)} para parir, hacia el ${el}.` : f === 0 ? `Hoy se cumple la fecha de parto de ${q}.` : f > -7 ? `Ya se cumplió la fecha de parto de ${q}, el ${el}.` : `Pasaron ${dd(-f)} de la fecha de parto de ${q}. Si ya nació la cría, regístrala.`;
  const que = p.clase === 'desp' ? `desparasitar a ${q}` : `${p.clase.slice(0, 4) === 'vac:' ? 'la ' + p.que.charAt(0).toLowerCase() + p.que.slice(1) : p.que} para ${q}`;
  return f > 0 ? `En ${dd(f)} toca ${que}.` : f === 0 ? `Hoy toca ${que}.` : `Falta ${que}. Tocaba el ${el}.`;
}
// ---------- trabajos de la finca ----------
export const LABORES = ['Guadañar', 'Fumigar', 'Motosierra', 'Cercas', 'Sembrar'];
export const nombreLabor = t => ({ 'Motosierra': 'Trabajo con motosierra', 'Cercas': 'Arreglo de cercas' })[t] || t;
export const dondeFue = (E, t) => t.potrero ? nombrePotrero(E, E.potreros.find(p => p.n === t.potrero) || { n: t.potrero }) : t.lugar || '';
// Si no lo terminó: quedo es 'medias' o 'no' (ni lo empezó), porque es lo que pasó y luego es 'fue' (se fue) u 'otra' (se puso a hacer otra cosa).
export const MOTIVOS = ['Llovió', 'Se hizo tarde', 'Se dañó la máquina'];
export const baja = s => s.charAt(0).toLowerCase() + s.slice(1);
export const comoQuedo = t => !t.quedo ? '' : (t.quedo === 'no' ? 'Sin empezar' : 'A medias') + (t.porque ? `, ${baja(t.porque)}` : '');
export const porqueQuedo = t => !t.quedo ? '' : `${t.quedo === 'no' ? 'No se empezó' : 'Quedó a medias'}${!t.porque ? '' : MOTIVOS.includes(t.porque) ? ` porque ${baja(t.porque)}` : `: ${baja(t.porque)}`}.${t.luego === 'fue' ? ' Después se fue.' : t.luego === 'otra' ? ' Después hizo otra cosa.' : ''}`;
export const textoTrabajo = (E, t) => nombreLabor(t.tipo) + (dondeFue(E, t) ? ` en ${dondeFue(E, t)}` : '') + (t.quedo ? `. ${comoQuedo(t)}` : '') + (t.desc ? `. ${t.desc.length > 90 ? t.desc.slice(0, 88).trim() + '…' : t.desc}` : '');
export const trabajosDe = E => [...E.trabajos.values()].sort((a, b) => a.fecha < b.fecha ? 1 : a.fecha > b.fecha ? -1 : a.id < b.id ? 1 : -1);

// ---------- por hacer: lo que la familia encarga y lo que quedó a medias ----------
const limpio = s => plano(s).replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, ''), sitio = t => t.potrero ? `p${t.potrero}` : limpio(t.lugar);
const igualT = (a, b) => limpio(a.tipo) === limpio(b.tipo) && sitio(a) === sitio(b), sirve = (t, e) => limpio(t.tipo) === limpio(e.tipo) && (!sitio(e) || sitio(t) === sitio(e)); // a un encargo sin lugar le sirve en cualquier parte
const horaId = id => { const x = parseInt(String(id).slice(1, 9), 36); return x > 15e11 && x < 3e12 ? x : 0; }; // cada código lleva la hora en que se creó
const masNuevo = (a, b) => a.fecha !== b.fecha ? a.fecha > b.fecha : a.id > b.id;
const cubre = (t, e) => sirve(t, e) && (t.fecha > e.fecha || (t.fecha === e.fecha && (!horaId(t.id) || !horaId(e.id) || horaId(t.id) > horaId(e.id)))); // es el mismo trabajo, y de después del encargo
const tocado = e => e.medias && e.medias.fecha > e.fecha ? e.medias.fecha : e.fecha;
// Un encargo sale hasta que haya un trabajo igual ya terminado. Un trabajo a medias sale hasta que se anote otro igual después, o hasta que digan que ya no hace falta (queda como un encargo con el código x + el del trabajo).
export function porHacer(E, quien, ref = hoy()) {
  const T = [...E.trabajos.values()], X = [...E.encargos.values()], dejados = new Set(X.filter(e => e.id[0] === 'x').map(e => e.id.slice(1)));
  const L = X.filter(e => e.id[0] !== 'x' && !e.hecho && (!quien || !e.para || e.para === quien) && !T.some(t => !t.quedo && cubre(t, e))).map(e => ({ ...e, medias: T.filter(t => t.quedo && cubre(t, e)).sort((a, b) => masNuevo(a, b) ? -1 : 1)[0] || null }));
  const M = T.filter(t => t.quedo && (!quien || t.quien === quien) && !dejados.has(t.id) && dias(t.fecha, ref) <= 45 && !T.some(x => x.id !== t.id && igualT(x, t) && masNuevo(x, t)) && !L.some(e => sirve(t, e))).map(t => ({ id: `x${t.id}`, fecha: t.fecha, para: t.quien, tipo: t.tipo, potrero: t.potrero, lugar: t.lugar, nota: '', por: '', hecho: '', con: '', medias: t, suelto: true }));
  return [...L, ...M].sort((a, b) => tocado(a) !== tocado(b) ? tocado(a) < tocado(b) ? 1 : -1 : a.id < b.id ? 1 : -1);
}

// ---------- días trabajados y pagos ----------
// Cada día con algún trabajo anotado cuenta como un día completo. La familia puede cambiarlo a medio (0.5), quitarlo (0) o agregar uno sin trabajo anotado.
export const idJornada = (quien, f) => `j${f}~${limpio(quien)}`;
export const sumaDias = l => l.reduce((s, d) => s + d.v, 0);
export const cuantosDias = v => { const e = Math.floor(v); return v === .5 ? 'medio día' : n(e, 'día', 'días') + (e === v ? '' : ' y medio'); };
export const diaCorto = f => `${['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'][new Date(utc(f)).getUTCDay()]} ${corta(f)}`;
export const pagosDe = (E, quien) => [...E.pagos.values()].filter(p => p.quien === quien).sort((a, b) => a.fecha < b.fecha ? 1 : a.fecha > b.fecha ? -1 : a.id < b.id ? 1 : -1);
export function diasDe(E, quien) {
  const M = new Map(), pon = f => M.get(f) ?? M.set(f, { fecha: f, v: 1, trabajos: [], pago: '' }).get(f);
  for (const t of E.trabajos.values()) if (t.quien === quien && t.fecha) pon(t.fecha).trabajos.push(t);
  for (const j of E.jornadas.values()) if (j.quien === quien && j.fecha) Object.assign(pon(j.fecha), { v: Number(j.valor) || 0, j });
  for (const p of E.pagos.values()) if (p.quien === quien) for (const [f, v] of p.dias || []) Object.assign(pon(f), { v, pago: p.id });
  return [...M.values()].sort((a, b) => a.fecha < b.fecha ? -1 : 1);
}
// Un día en que se fue sin terminar cuenta completo, pero queda marcado hasta que la familia diga cómo cuenta.
export const seFue = d => (d?.trabajos || []).find(t => t.quedo && t.luego === 'fue');
export const porDecidir = d => !!d && d.v === 1 && !d.j && !d.pago && !!seFue(d);
export const porPagar = (E, quien, ref = hoy()) => diasDe(E, quien).filter(d => !d.pago && d.v > 0 && d.fecha <= ref);
export const CADA_PAGO = { semana: 7, dos: 14 };
const finDeMes = f => sumar(sumarMeses(`${f.slice(0, 8)}01`, 1), -1), quincena = f => f.slice(8) <= '15' ? `${f.slice(0, 8)}15` : finDeMes(f); // el 15 o el último del mes, desde ese día en adelante
export const primerPago = (cada, ref = hoy()) => cada === 'quincena' ? quincena(ref) : cada === 'mes' ? finDeMes(ref) : cada === 'dias' ? '' : sumar(ref, (6 - new Date(utc(ref)).getUTCDay() + 7) % 7); // lo más común: el sábado
// La siguiente fecha de pago después de la que tocaba, siempre posterior al día en que se pagó. Si es cada mes, un pago del 31 vuelve al 31 aunque febrero termine antes.
export function pagoSiguiente(c, toca, pagado) {
  if (!c?.cada || c.cada === 'dias') return ''; const desde = toca || pagado; if (c.cada === 'quincena') return quincena(sumar(desde > pagado ? desde : pagado, 1));
  for (let k = 1; ; k++) { const x = c.cada === 'mes' ? sumarMeses(c.num > 28 && sumar(desde, 1).slice(8) === '01' ? `${desde.slice(0, 8)}${p2(c.num)}` : desde, k) : sumar(desde, k * CADA_PAGO[c.cada]); if (x > pagado) return x; }
}
// Cuándo toca pagarle: por fecha, o al completar cierto número de días.
export function tocaPago(E, w, ref = hoy()) {
  const c = w?.pago, d = sumaDias(porPagar(E, w?.nombre, ref)); if (!c?.cada) return null;
  if (c.cada === 'dias') return { dias: d, de: c.num, faltan: Math.max(0, c.num - d), ya: d >= c.num };
  const u = pagosDe(E, w.nombre)[0]; let f = (u && u.id !== c.tras && u.prox) || c.prox; if (!f) return null;
  if (!d && f < ref) f = pagoSiguiente(c, f, sumar(ref, -1)); // si no ha trabajado, no hay nada atrasado
  return { dias: d, fecha: f, faltan: dias(ref, f), ya: d > 0 && f <= ref };
}
const avisoPago = (w, t) => t.fecha === undefined ? `${w.nombre} ya completó ${cuantosDias(t.dias)}. Toca pagarle.` : t.faltan === 0 ? `Hoy toca pagarle a ${w.nombre}: ${cuantosDias(t.dias)}.` : `Falta pagarle a ${w.nombre}: ${cuantosDias(t.dias)}. Tocaba el ${corta(t.fecha)}.`;

// Lo que hay que avisar hoy y todavía no se había avisado. Lo ya avisado se anota para no repetirlo.
export function avisosNuevos(E, ref, avisado) {
  const nuevo = {}, salen = [];
  for (const p of pendientes(E, ref)) {
    const etapa = AVISA[p.tipo].filter(x => p.faltan <= x).length, antes = avisado[p.clave] || 0; if (!etapa) continue;
    if (etapa > antes) salen.push(p); nuevo[p.clave] = Math.max(etapa, antes);
  }
  for (const t of trabajosDe(E)) if (!t.visto) { const k = `trab:${t.id}`; if (!avisado[k]) salen.push({ tipo: 'trabajo', t }); nuevo[k] = 1; }
  for (const w of E.trabajadores) { // el día en que toca pagar, y otra vez si pasan tres días
    const t = tocaPago(E, w, ref); if (!t?.ya) continue; const k = `pago:${w.nombre}:${t.fecha || pagosDe(E, w.nombre)[0]?.id || 'primero'}`, etapa = t.fecha && t.faltan <= -3 ? 2 : 1, antes = avisado[k] || 0; if (etapa > antes) salen.push({ tipo: 'pago', w, t }); nuevo[k] = Math.max(etapa, antes);
  }
  const uno = salen.length === 1 && salen[0], linea = p => p.tipo === 'pago' ? avisoPago(p.w, p.t) : p.tipo === 'trabajo' ? `${p.t.quien}: ${textoTrabajo(E, p.t)}` : textoAviso(E, p);
  return { avisado: nuevo, salen, mensaje: !salen.length ? null : { t: uno ? { parto: 'Parto', trabajo: 'Trabajo de la finca', pago: 'Pago' }[uno.tipo] || uno.que : `${salen.length} avisos de la finca`, b: salen.map(linea).join('\n') } };
}

// ---------- potreros ----------
// Los nombres solo se muestran cuando la familia ya empezó a decir cuál es cada uno (en el mapa o escribiéndolo). Desde ahí salen todos, también los que no tienen lugar en el mapa.
export const ubicados = E => E.potreros.some(p => p.zona || p.editado);
export const nombrePotrero = (E, p) => !p ? '' : p.nombre && ubicados(E) ? p.nombre : `Potrero ${p.n}`;
export const potreroEn = (E, zona) => E.potreros.find(p => p.zona === zona) || null;
export const siguientePotrero = E => Math.max(0, ...E.potreros.map(p => p.n), ...[E.turnos, E.fumigaciones, E.trabajos, E.encargos].flatMap(M => [...M.values()].map(x => +x.potrero || 0))) + 1; // nunca repite el número de uno que se quitó y dejó registros
export const turnosDe = (E, k) => [...E.turnos.values()].filter(t => t.potrero === k).sort((a, b) => a.ingreso < b.ingreso ? 1 : -1);
export const turnoActual = E => [...E.turnos.values()].filter(t => !t.salida).sort((a, b) => a.ingreso < b.ingreso ? 1 : -1)[0] || null;
export function descanso(E, k, ref = hoy()) {
  const s = turnosDe(E, k).map(t => t.salida).filter(Boolean).sort().at(-1);
  return s ? dias(s, ref) : null;
}
export const colorDescanso = d => d === null ? '' : d < DESCANSO.rojo ? 'rojo' : d <= DESCANSO.verde ? 'ambar' : 'verde';
export const colorPastoreo = d => d <= PASTOREO.verde ? 'verde' : d <= PASTOREO.rojo ? 'ambar' : 'rojo';

// ---------- fumigaciones ----------
export const fumigacionesDe = (E, n) => [...E.fumigaciones.values()].filter(f => f.potrero === n).sort((a, b) => a.fecha < b.fecha ? 1 : -1);
// Si todavía corren los días de espera que alguien anotó del envase, devuelve hasta cuándo.
export function esperaDe(E, n, ref = hoy()) {
  const l = fumigacionesDe(E, n).filter(f => f.espera && f.fecha <= ref).map(f => ({ f, hasta: sumar(f.fecha, f.espera) })).filter(x => x.hasta > ref).sort((a, b) => a.hasta < b.hasta ? 1 : -1)[0];
  return l ? { ...l, faltan: dias(ref, l.hasta) } : null;
}
export const juntar = l => l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' y ' + l[l.length - 1];

// ---------- resumen ----------
// Lo último que pasó, juntando lo del mismo día y del mismo tipo en una sola línea.
export function recientes(E, cuantos = 5) {
  const G = new Map(); const mete = (k, f, tipo, x) => (G.get(k) ?? G.set(k, { fecha: f, tipo, lista: [] }).get(k)).lista.push(x);
  for (const e of E.eventos.values()) if (e.fecha) mete(e.fecha + e.tipo, e.fecha, e.tipo, e);
  for (const f of E.fumigaciones.values()) mete(f.fecha + 'Fumigación' + f.id, f.fecha, 'Fumigación', f);
  for (const t of E.turnos.values()) mete(t.ingreso + 'Potrero' + t.id, t.ingreso, 'Potrero', t);
  for (const p of E.pagos.values()) mete(p.fecha + 'Pago' + p.id, p.fecha, 'Pago', p);
  return [...G.values()].sort((a, b) => a.fecha < b.fecha ? 1 : a.fecha > b.fecha ? -1 : 0).slice(0, cuantos);
}
export function pagadoPorAno(E) { // lo que se le ha pagado a los trabajadores cada año
  const Y = {}; for (const p of E.pagos.values()) { if (!p.fecha) continue; const r = Y[p.fecha.slice(0, 4)] ??= { usd: 0, dias: 0, quienes: [] }; r.usd += Number(p.valor) || 0; r.dias += (p.dias || []).reduce((t, x) => t + x[1], 0); if (p.quien && !r.quienes.includes(p.quien)) r.quienes.push(p.quien); }
  return Object.entries(Y).sort((a, b) => b[0] - a[0]).map(([ano, r]) => ({ ano, ...r }));
}
export function porAno(E) {
  const Y = {}; const y = f => (Y[f.slice(0, 4)] ??= { nac: 0, ven: 0, usd: 0, sinPrecio: 0, mue: 0 });
  for (const e of E.eventos.values()) {
    if (!e.fecha) continue;
    if (e.tipo === 'Parto') y(e.fecha).nac++;
    if (e.tipo === 'Venta') { const r = y(e.fecha); r.ven++; e.precio ? r.usd += Number(e.precio) : r.sinPrecio++; }
    if (e.tipo === 'Muerte') y(e.fecha).mue++;
  }
  return Object.entries(Y).sort((a, b) => b[0] - a[0]).map(([ano, r]) => ({ ano, ...r }));
}
