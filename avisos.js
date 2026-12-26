// Avisos al celular aunque la app esté cerrada: pide permiso, suscribe este celular y se lo dice a la hoja.
const bytes = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const mismos = (a, b) => { const x = new Uint8Array(a || 0); return x.length === b.length && x.every((v, i) => v === b[i]); };
export function crearAvisos({ leer, escribir, llamar, equipo, alCambiar }) {
  const A = { si: false }, puede = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
  const suscrito = async () => (await navigator.serviceWorker.ready).pushManager.getSubscription();
  async function contar(s, quien) {
    const g = await leer('aviso'), r = await llamar({ accion: 'celular', sub: s.toJSON(), quien, equipo, ...(g?.e && g.e !== s.endpoint ? { antes: g.e } : {}) });
    if (!r.ok) throw new Error(r.error || 'hoja'); await escribir('aviso', { e: s.endpoint, q: quien, h: Date.now() });
  }
  async function suscribir(clave, quien) {
    const r = await navigator.serviceWorker.ready, k = bytes(clave); let s = await r.pushManager.getSubscription(); if (s && !mismos(s.options.applicationServerKey, k)) { await s.unsubscribe(); s = null; }
    s ||= await r.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: k }); await contar(s, quien); A.si = true;
  }
  return {
    A, puede,
    // al abrir la app: si este celular ya los tenía, revisa que siga suscrito y renueva lo que haya cambiado
    async revisar(clave, quien) {
      if (!puede()) return; const g = await leer('aviso'), antes = A.si; if (!g || !clave || Notification.permission !== 'granted') A.si = false;
      else try { const s = await suscrito(); A.si = !!s && mismos(s.options.applicationServerKey, bytes(clave)); if (!A.si) await suscribir(clave, quien); else if (s.endpoint !== g.e || g.q !== quien || Date.now() - g.h > 6048e5) await contar(s, quien); } catch { /* se intenta la próxima vez */ }
      if (antes !== A.si) alCambiar();
    },
    async activar(clave, quien) {
      const p = await Notification.requestPermission(); if (p !== 'granted') return p; await suscribir(clave, quien); alCambiar();
      (await navigator.serviceWorker.ready).showNotification('Listo, aquí llegan los avisos', { body: 'Partos cerca, vacunas y desparasitación.', icon: 'graficos/icono-192.png', badge: 'graficos/aviso.png', tag: 'seikes-listo', lang: 'es' }).catch(() => {}); return p;
    },
    async apagar() { const s = await suscrito(); if (s) { await llamar({ accion: 'celular', sub: s.toJSON(), quita: true }).catch(() => {}); await s.unsubscribe(); } await escribir('aviso'); A.si = false; alCambiar(); },
  };
}
