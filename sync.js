// Conexión con la hoja de Google: lo registrado se guarda en el celular y se envía cuando hay internet.
export function crearSync({ leer, escribir, alCambiar }) {
  const S = { url: '', clave: '', llave: '', base: null, cola: [], hora: 0, estado: 'inicio', detalle: '' }, fotos = new Map(), vers = {};
  let curso = null, espera = 0;
  const pon = (estado, detalle = '') => { S.estado = estado; S.detalle = detalle; alCambiar('estado'); };
  async function llamar(cuerpo) {
    const t2 = JSON.stringify({ clave: S.clave, ...cuerpo }), c = new AbortController(), t = setTimeout(() => c.abort(), 45000 + t2.length / 8); // con mala señal, una foto necesita más tiempo
    try { const r = await fetch(S.url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: t2, signal: c.signal, redirect: 'follow' }); if (!r.ok) throw new Error('red'); const x = await r.text(); try { return JSON.parse(x); } catch { throw new Error('hoja'); } } finally { clearTimeout(t); }
  }
  const ponLlave = async l => { if (l && l !== S.llave) { S.llave = l; await escribir('llave', l); } };
  // Las fotos de los animales se guardan todas. Las de trabajos, solo las de los últimos; las demás se piden al abrirlos.
  const deTrabajo = k => /^t[^~]*~/.test(k), deCuando = () => new Map((S.base?.trabajos || []).map(t => [t.id, t.fecha]));
  const cerca = (n = 12) => new Set([...(S.base?.trabajos || [])].sort((a, b) => a.fecha < b.fecha ? 1 : -1).slice(0, n).flatMap(t => t.fotos || []));
  async function bajar(ids, todas) {
    for (let i = 0; i < ids.length; i += 4) {
      const r = await llamar({ accion: 'fotos', ids: ids.slice(i, i + 4) }); if (!r.fotos) break;
      for (const [k, u] of Object.entries(r.fotos)) { fotos.set(k, u); vers[k] = todas[k]; await escribir('foto:' + k, u); }
      await escribir('versiones', { ...vers }); alCambiar('fotos');
    }
  }
  async function traerFotos(ids) {
    const c = cerca(), f = deCuando(), viejas = Object.keys(vers).filter(k => deTrabajo(k) && !c.has(k)).sort((a, b) => (f.get(a.split('~')[0]) || '') < (f.get(b.split('~')[0]) || '') ? 1 : -1).slice(60);
    for (const k of Object.keys(vers)) if ((!(k in ids) || viejas.includes(k)) && !S.cola.some(o => o.t === 'foto' && o.id === k)) { delete vers[k]; fotos.delete(k); await escribir('foto:' + k); }
    await bajar(Object.keys(ids).filter(k => vers[k] !== ids[k] && (!deTrabajo(k) || c.has(k))), ids);
  }
  // lo que se envía de una vez: hasta 80 cambios o cerca de medio mega, para que pase aunque la señal sea mala
  function lote() { let p = 0, n = 0; while (n < S.cola.length && n < 80) { p += S.cola[n].url?.length || 300; if (n && p > 520000) break; n++; } return S.cola.slice(0, n); }
  async function pasar() {
    do {
      const l = lote(); if (l.length) pon('enviando');
      const r = await llamar({ ops: l });
      if (r.error) { pon(r.error === 'clave' ? 'clave' : r.error === 'ocupado' ? 'espera' : 'hoja', r.detalle); if (r.error === 'ocupado') setTimeout(sincronizar, 5000); return; }
      S.cola.splice(0, l.length); await ponLlave(r.llave); S.base = r.datos; S.hora = Date.now();
      for (const o of l) { const v = o.t === 'foto' && o.url && r.datos.fotos?.[o.id]; if (v) { vers[o.id] = v; await escribir('foto:' + o.id, o.url); await escribir('versiones', { ...vers }); } } // la foto que salió de aquí no se vuelve a bajar
      await escribir('cola', S.cola); await escribir('estado', { base: S.base, hora: S.hora }); espera = 0; alCambiar('datos');
    } while (S.cola.length);
    pon('listo'); await traerFotos(S.base.fotos || {});
  }
  function sincronizar() {
    if (!S.url || !S.clave) return Promise.resolve(); if (curso) return curso;
    curso = pasar().catch(e => { e.message === 'hoja' ? pon('hoja', 'Google no respondió bien. Se intenta de nuevo en un momento.') : pon('sinred'); espera = Math.min(120000, (espera || 5000) * 2); setTimeout(() => { if (S.cola.length) sincronizar(); }, espera); }).finally(() => { curso = null; });
    return curso;
  }
  return {
    S, fotos, sincronizar, llamar,
    async abrir(url) {
      S.url = url; S.clave = (await leer('clave')) || ''; S.llave = (await leer('llave')) || ''; S.cola = (await leer('cola')) || []; const e = await leer('estado'); if (e) { S.base = e.base; S.hora = e.hora; }
      Object.assign(vers, (await leer('versiones')) || {}); const c = cerca(); for (const k of Object.keys(vers)) { if (deTrabajo(k) && !c.has(k)) continue; const u = await leer('foto:' + k); u ? fotos.set(k, u) : delete vers[k]; } for (const o of S.cola) if (o.t === 'foto' && o.url) fotos.set(o.id, o.url);
    },
    async conClave(c) { S.clave = c.trim(); const r = await llamar({}); if (r.error === 'clave') { S.clave = ''; return false; } if (r.error) throw new Error(r.detalle || r.error); await escribir('clave', S.clave); await ponLlave(r.llave); S.base = r.datos; S.hora = Date.now(); await escribir('estado', { base: S.base, hora: S.hora }); alCambiar('datos'); pon('listo'); traerFotos(S.base.fotos || {}).catch(() => {}); return true; },
    encolar(ops) { S.cola.push(...ops); escribir('cola', S.cola); for (const o of ops) if (o.t === 'foto') o.url ? fotos.set(o.id, o.url) : fotos.delete(o.id); pon(navigator.onLine === false ? 'sinred' : 'enviando'); sincronizar(); },
    // fotos de un trabajo que no están a mano: primero las guardadas en el celular, después las de la nube
    async pedir(ids) { const l = []; let puso = false; for (const k of ids) { if (fotos.has(k)) continue; const u = vers[k] && await leer('foto:' + k); if (u) { fotos.set(k, u); puso = true; } else if (S.base?.fotos?.[k]) l.push(k); } if (puso) alCambiar('fotos'); if (l.length) await bajar(l, S.base.fotos); },
    // el mismo celular pasa de trabajador a familia (o al revés) con otro enlace
    async soltar() { S.clave = ''; S.llave = ''; S.base = null; S.cola = []; for (const k of ['clave', 'llave', 'estado', 'cola']) await escribir(k); },
  };
}
