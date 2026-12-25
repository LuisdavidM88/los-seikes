// Mapa de la finca: la foto satelital con los potreros encima. Se mueve con el dedo, se acerca con dos dedos o con los botones.
export function montarMapa(el, G, marcas, o = {}) {
  const W = G.w, H = G.h, zonas = Object.entries(G.z);
  el.innerHTML = `<div class="lienzo" style="width:${W}px;height:${H}px"><img src="${G.img}" width="${W}" height="${H}" alt="" draggable="false"><svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" aria-hidden="true">${zonas.map(([k, z]) => `<path d="${z.d}" data-z="${k}"/>`).join('')}</svg>${zonas.map(([k, z]) => `<button class="pin" data-z="${k}" style="left:${z.c[0]}px;top:${z.c[1]}px"></button>`).join('')}</div>`;
  const l = el.firstElementChild, st = { x: 0, y: 0, z: 1 }, dedos = new Map();
  const piezas = (G.t || []).map(t => ({ t })); let ini = null, movio = false, vista = { t: 'todo' }, turno = 0;
  const medio = matchMedia('(prefers-reduced-motion:reduce)');
  // lo que cubre un panel opaco de abajo no hace falta llenarlo con imagen
  const alto = () => el.clientHeight - (o.tapado?.() || 0), zmin = () => Math.max(el.clientWidth / W, alto() / H), zmax = () => Math.max(zmin() * 3.4, 1.05);
  function pon(x, y, z, suave) {
    const w = el.clientWidth, h = alto(); z = Math.min(zmax(), Math.max(zmin(), z));
    st.x = Math.min(0, Math.max(w - W * z, x)); st.y = Math.min(0, Math.max(h - H * z, y)); st.z = z;
    l.classList.toggle('suave', !!suave && !medio.matches); l.style.transform = `translate(${st.x}px,${st.y}px) scale(${z})`; l.style.setProperty('--z', z);
    cancelAnimationFrame(turno); turno = requestAnimationFrame(detalle);
  }
  // Al acercar, se cargan las piezas nítidas de lo que se está viendo.
  function detalle() {
    if (st.z * devicePixelRatio < 1.5) return; const x0 = -st.x / st.z, y0 = -st.y / st.z, x1 = x0 + el.clientWidth / st.z, y1 = y0 + el.clientHeight / st.z;
    for (const p of piezas) {
      const [n, x, y, w, h] = p.t; if (p.i || x > x1 || x + w < x0 || y > y1 || y + h < y0) continue;
      const i = p.i = new Image(); i.alt = ''; i.draggable = false; i.className = 'pieza'; i.style.cssText = `left:${x}px;top:${y}px;width:${w}px;height:${h}px`;
      i.onload = () => i.classList.add('ya'); i.onerror = () => { i.remove(); p.i = null; }; i.src = G.img.replace(/[^/]*$/, `${n}.webp`); l.firstElementChild.after(i);
    }
  }
  // Encuadra una caja de la imagen dentro de lo que dejan libre el título y el panel.
  function encuadrar([x0, y0, x1, y1], suave, tope = Infinity) {
    const m = o.margen?.() || { a: 0, b: 0, l: 0, r: 0 }, w = el.clientWidth - m.l - m.r, h = Math.max(80, el.clientHeight - m.a - m.b);
    const z = Math.min(zmax(), tope, Math.max(zmin(), Math.min(w / (x1 - x0), h / (y1 - y0))));
    pon(m.l + w / 2 - (x0 + x1) / 2 * z, m.a + h / 2 - (y0 + y1) / 2 * z, z, suave);
  }
  const caja = ks => ks.map(k => G.z[k].b).reduce((a, b) => [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])]);
  const crece = ([a, b, c, d], f) => { const x = (c - a) * f, y = (d - b) * f; return [a - x, b - y, c + x, d + y]; };
  const todo = s => { vista = { t: 'todo' }; encuadrar(caja(Object.keys(G.z)), s); };
  const zona = (k, s) => { vista = { t: 'zona', k }; encuadrar(crece(G.z[k].b, .42), s, zmin() * 2.3); };
  function acercar(f, cx = el.clientWidth / 2, cy = el.clientHeight / 2, s = true) { vista = null; const z = Math.min(zmax(), Math.max(zmin(), st.z * f)), k = z / st.z; pon(cx - (cx - st.x) * k, cy - (cy - st.y) * k, z, s); }
  function pinta(m) {
    for (const [k] of zonas) {
      const x = m[k] || {}; l.querySelector(`path[data-z="${k}"]`).setAttribute('class', x.clase || ''); const p = l.querySelector(`.pin[data-z="${k}"]`);
      p.className = `pin ${x.aqui ? 'aqui' : ''} ${x.largo ? 'largo' : ''} ${x.clase || ''} ${x.pin ? '' : 'chico'}`; p.innerHTML = `<span>${x.pin || ''}</span>`; p.setAttribute('aria-label', x.nombre || 'Potrero');
    }
    // la zona elegida y la del ganado van encima de las demás
    for (const c of ['.z-aqui', '.z-sel']) l.querySelectorAll('path' + c).forEach(p => p.parentNode.append(p));
  }
  const pts = () => { const r = el.getBoundingClientRect(), v = [...dedos.values()].map(p => [p[0] - r.left, p[1] - r.top]); return v.length > 1 ? { n: 2, x: (v[0][0] + v[1][0]) / 2, y: (v[0][1] + v[1][1]) / 2, d: Math.hypot(v[0][0] - v[1][0], v[0][1] - v[1][1]) } : { n: 1, x: v[0][0], y: v[0][1], d: 1 }; };
  const marca = () => { ini = dedos.size ? { ...pts(), ...{ sx: st.x, sy: st.y, sz: st.z } } : null; };
  el.addEventListener('pointerdown', e => { if (e.button) return; dedos.set(e.pointerId, [e.clientX, e.clientY]); if (dedos.size === 1) movio = false; else movio = true; marca(); });
  el.addEventListener('pointermove', e => {
    if (!dedos.has(e.pointerId) || !ini) return; dedos.set(e.pointerId, [e.clientX, e.clientY]); const p = pts(); if (p.n !== ini.n) return marca();
    const dx = p.x - ini.x, dy = p.y - ini.y; if (!movio && Math.hypot(dx, dy) < 7) return; if (!movio) { movio = true; try { el.setPointerCapture(e.pointerId); } catch { /* ya soltó */ } }
    vista = null; const z = Math.min(zmax(), Math.max(zmin(), ini.sz * (p.n > 1 ? p.d / ini.d : 1))), k = z / ini.sz; pon(p.x - (ini.x - ini.sx) * k, p.y - (ini.y - ini.sy) * k, z);
  });
  for (const t of ['pointerup', 'pointercancel']) el.addEventListener(t, e => { dedos.delete(e.pointerId); marca(); });
  el.addEventListener('click', e => { if (movio) { e.stopPropagation(); movio = false; return; } const k = e.target.closest('[data-z]')?.dataset.z; if (k) o.toca?.(k); });
  el.addEventListener('wheel', e => { e.preventDefault(); const r = el.getBoundingClientRect(); acercar(Math.exp(-e.deltaY * .0016), e.clientX - r.left, e.clientY - r.top, false); }, { passive: false });
  new ResizeObserver(() => { if (!el.isConnected || !el.clientWidth) return; vista?.t === 'zona' ? zona(vista.k) : vista ? todo() : pon(st.x, st.y, st.z); }).observe(el);
  pinta(marcas); todo();
  return { pinta, todo, zona, acercar };
}
