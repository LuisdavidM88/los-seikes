// Fotos, mapa y caras: llegan cifrados en paquetes. Se abren con la llave de la familia y quedan guardados en el celular para usarse sin señal.
// Los paquetes marcados con t (las vistas de los potreros) van con otra llave, que sale de la de la familia: es la única que recibe el trabajador.
const CAJA = 'seikes-fotos';
export function crearPaquetes({ leer, escribir, alCambiar }) {
  const P = { lista: [], puestos: {}, va: 0, de: 0, soloT: false }, grande = matchMedia('(orientation:landscape) and (min-width:760px)'); let curso = null;
  const faltan = (pri = 9) => P.lista.filter(p => p.pri <= pri && (!p.pc || grande.matches) && (!P.soloT || p.t) && !P.puestos[p.n]);
  const listo = (pri = 9) => P.lista.length > 0 && !faltan(pri).length;
  const mb = l => l.reduce((s, p) => s + p.b, 0);
  // los que el celular guardó con una versión anterior y en esta ya cambiaron
  const viejos = () => { const hoy = new Set(P.lista.map(p => p.n)); return Object.keys(P.puestos).filter(n => !hoy.has(n)); };
  // ¿Alcanza para entrar? Si la app ya estaba completa y solo cambió algo, entra con lo que tiene aunque no haya señal: lo nuevo baja solo después.
  const entra = () => P.lista.length > 0 && faltan(0).length <= viejos().length;
  async function poner(p, llave) {
    // si pasan 45 segundos sin recibir nada, se corta: con señal débil es mejor reintentar que quedarse esperando
    const corte = new AbortController(), partes = [], base = P.va; let k = 0, reloj; const vivo = () => { clearTimeout(reloj); reloj = setTimeout(() => corte.abort(), 45000); }; vivo();
    try {
      const r = await fetch(`paq/${p.n}.bin`, { cache: 'no-store', signal: corte.signal }); if (!r.ok || !r.body) throw new Error('red'); const rd = r.body.getReader();
      for (;;) { const { done, value } = await rd.read(); if (done) break; vivo(); partes.push(value); k += value.length; P.va = base + k; alCambiar('avance'); }
    } finally { clearTimeout(reloj); }
    const b = new Uint8Array(await new Blob(partes).arrayBuffer()); if (b.length !== p.b) throw new Error('red');
    const claro = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.subarray(0, 12) }, llave, b.subarray(12)), n = new DataView(claro).getUint32(0), cab = JSON.parse(new TextDecoder().decode(new Uint8Array(claro, 4, n))), C = await caches.open(CAJA); let o = 4 + n;
    for (const [ruta, largo] of cab) { await C.put(new URL(ruta, document.baseURI).href, new Response(claro.slice(o, o + largo), { headers: { 'Content-Type': 'image/webp', 'Content-Length': String(largo) } })); o += largo; }
    P.puestos[p.n] = cab.map(x => x[0]); await escribir('paquetes', P.puestos);
  }
  // lo que quedó de una versión anterior y ya no se usa
  async function limpiar() {
    const sobran = viejos(); if (!sobran.length || faltan().length) return;
    const usan = new Set(P.lista.flatMap(p => P.puestos[p.n] || [])), C = await caches.open(CAJA); for (const n of sobran) { for (const r of P.puestos[n]) if (!usan.has(r)) await C.delete(new URL(r, document.baseURI).href); delete P.puestos[n]; } await escribir('paquetes', P.puestos);
  }
  return {
    P, faltan, listo, entra, viejos, mb: pri => mb(faltan(pri)) / 1048576,
    async abrir() {
      P.puestos = (await leer('paquetes')) || {}; try { P.lista = await (await fetch('paq/lista.json')).json(); } catch { P.lista = []; }
      if (Object.keys(P.puestos).length) try { if (!await caches.has(CAJA)) { P.puestos = {}; await escribir('paquetes', undefined); } } catch { /* el navegador no deja guardar */ }
    },
    bajar(llaveHex, pri = 9) {
      if (curso) return curso.then(() => this.bajar(llaveHex, pri)); if (!faltan(pri).length) return Promise.resolve(false);
      curso = (async () => {
        const abre = b => crypto.subtle.importKey('raw', b, 'AES-GCM', false, ['decrypt']), cruda = Uint8Array.from(llaveHex.match(/../g), x => parseInt(x, 16)), llave = await abre(cruda), l = faltan(pri);
        const llaveT = P.soloT ? llave : await abre(await crypto.subtle.sign('HMAC', await crypto.subtle.importKey('raw', cruda, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']), new TextEncoder().encode('trabajo'))); P.va = 0; P.de = mb(l); alCambiar('avance');
        for (const p of l) { const va = P.va; await poner(p, p.t ? llaveT : llave); P.va = va + p.b; alCambiar('paquete'); } await limpiar(); return true;
      })().finally(() => { curso = null; });
      return curso;
    },
  };
}
