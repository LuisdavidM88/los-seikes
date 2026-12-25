// Conexión con la hoja de Google: lo registrado se guarda en el celular y se envía cuando hay internet.
export function crearSync({ leer, escribir, alCambiar }) {
  const S = { url: '', clave: '', llave: '', base: null, cola: [], hora: 0, estado: 'inicio', detalle: '' }, fotos = new Map(), vers = {};
  let curso = null, espera = 0;
  const pon = (estado, detalle = '') => { S.estado = estado; S.detalle = detalle; alCambiar('estado'); };
  async function llamar(cuerpo) {
    const c = new AbortController(), t = setTimeout(() => c.abort(), 45000);
    try { const r = await fetch(S.url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ clave: S.clave, ...cuerpo }), signal: c.signal, redirect: 'follow' }); if (!r.ok) throw new Error('red'); const t2 = await r.text(); try { return JSON.parse(t2); } catch { throw new Error('hoja'); } } finally { clearTimeout(t); }
  }
  const ponLlave = async l => { if (l && l !== S.llave) { S.llave = l; await escribir('llave', l); } };
  async function traerFotos(ids) {
    const faltan = Object.keys(ids).filter(k => vers[k] !== ids[k]);
    for (const k of Object.keys(vers)) if (!(k in ids) && !S.cola.some(o => o.t === 'foto' && o.id === k)) { delete vers[k]; fotos.delete(k); await escribir('foto:' + k); }
    for (let i = 0; i < faltan.length; i += 4) {
      const r = await llamar({ accion: 'fotos', ids: faltan.slice(i, i + 4) }); if (!r.fotos) break;
      for (const [k, u] of Object.entries(r.fotos)) { fotos.set(k, u); vers[k] = ids[k]; await escribir('foto:' + k, u); }
      await escribir('versiones', { ...vers }); alCambiar('fotos');
    }
  }
  async function pasar() {
    do {
      const lote = S.cola.slice(0, 80); if (lote.length) pon('enviando');
      const r = await llamar({ ops: lote });
      if (r.error) { pon(r.error === 'clave' ? 'clave' : r.error === 'ocupado' ? 'espera' : 'hoja', r.detalle); if (r.error === 'ocupado') setTimeout(sincronizar, 5000); return; }
      S.cola.splice(0, lote.length); await ponLlave(r.llave); S.base = r.datos; S.hora = Date.now(); await escribir('cola', S.cola); await escribir('estado', { base: S.base, hora: S.hora }); espera = 0; alCambiar('datos');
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
    async abrir(url) { S.url = url; S.clave = (await leer('clave')) || ''; S.llave = (await leer('llave')) || ''; S.cola = (await leer('cola')) || []; const e = await leer('estado'); if (e) { S.base = e.base; S.hora = e.hora; } Object.assign(vers, (await leer('versiones')) || {}); for (const k of Object.keys(vers)) { const u = await leer('foto:' + k); u ? fotos.set(k, u) : delete vers[k]; } for (const o of S.cola) if (o.t === 'foto' && o.url) fotos.set(o.id, o.url); },
    async conClave(c) { S.clave = c.trim(); const r = await llamar({}); if (r.error === 'clave') { S.clave = ''; return false; } if (r.error) throw new Error(r.detalle || r.error); await escribir('clave', S.clave); await ponLlave(r.llave); S.base = r.datos; S.hora = Date.now(); await escribir('estado', { base: S.base, hora: S.hora }); alCambiar('datos'); pon('listo'); traerFotos(S.base.fotos || {}).catch(() => {}); return true; },
    encolar(ops) { S.cola.push(...ops); escribir('cola', S.cola); for (const o of ops) if (o.t === 'foto' && o.url) fotos.set(o.id, o.url); pon(navigator.onLine === false ? 'sinred' : 'enviando'); sincronizar(); },
  };
}
