// Piezas de interfaz compartidas por las vistas.

const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ESCAPES[c]);

const TRAZOS = {
  pala: '<path d="M12 2a6 6 0 0 0-6 6c0 4 3 5 4 8h4c1-3 4-4 4-8a6 6 0 0 0-6-6zM12 16v6M10 7h.01M14 7h.01M12 10h.01"/>',
  grupos: '<circle cx="9" cy="8" r="4"/><path d="M2 21a7 7 0 0 1 14 0M16 4a4 4 0 0 1 0 8M18 15a7 7 0 0 1 4 6"/>',
  generar: '<path d="M12 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2zM19 17v4M17 19h4"/>',
  objetivo: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
  historial: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  base: '<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v14c0 1.7 3.6 3 8 3s8-1.300 8-3V5M4 12c0 1.700 3.600 3 8 3s8-1.300 8-3"/>',
  resumen: '<path d="M4 21V11M10 21V4M16 21v-7M22 21H2"/>',
  copia: '<path d="M12 3v12M7 10l5 5 5-5M4 21h16"/>',
  ajustes: '<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>',
  alumnos: '<path d="M9 11l3 3 8-9M20 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h9"/>',
  nube: '<path d="M7 19a5 5 0 0 1-.5-10A6 6 0 0 1 18 10a4.500 4.500 0 0 1 0 9z"/>',
  llama: '<path d="M12 2c1 4 6 6 6 12a6 6 0 0 1-12 0c0-3 2-4 2-7 2 1 3 2 3 4 1-2 2-5 1-9z"/>',
  oscuro: '<path d="M20 14A8.500 8.500 0 0 1 10 4a8.500 8.500 0 1 0 10 10z"/>',
  claro: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.500 1.500M17.500 17.500L19 19M5 19l1.500-1.500M17.500 6.500L19 5"/>',
  auto: '<circle cx="12" cy="12" r="9"/><path d="M12 3v18a9 9 0 0 0 0-18z" fill="currentColor"/>',
};
export const icono = (nombre) => `<svg class="icono" viewBox="0 0 24 24" aria-hidden="true">${TRAZOS[nombre]}</svg>`;

/** 'aaaa-mm-dd' → 'dd/mm/aaaa' */
export const fechaCorta = (f) => String(f ?? '').split('-').reverse().join('/');

export const titulo = (texto, sub = '') =>
  `<header class="titulo"><h1>${esc(texto)}</h1>${sub && `<p class="mute">${esc(sub)}</p>`}</header>`;

export const etiquetaFase = (fase) =>
  (fase ? `<span class="etiqueta ${fase.toLowerCase()}">${fase}</span>` : '');

export const dificultad = (n) =>
  (n ? `<span class="dificultad" role="img" aria-label="Dificultad ${n} de 3">${'●'.repeat(n)}${'○'.repeat(3 - n)}</span>` : '');

export const pildoras = (opciones, activa, atributo) =>
  opciones.map(({ id, nombre, extra }) =>
    `<button class="pildora" data-${atributo}="${esc(id)}" aria-pressed="${id === activa}">${esc(nombre)}${extra === undefined ? '' : ` <span class="mono">${esc(extra)}</span>`}</button>`).join('');

/** <option> de un select a partir de [{ id, nombre }]. */
export const opciones = (lista, activa) =>
  lista.map(({ id, nombre }) => `<option value="${esc(id)}"${String(id) === String(activa) ? ' selected' : ''}>${esc(nombre)}</option>`).join('');

export const NIVELES = [
  { id: 1, nombre: '●○○ Iniciación' },
  { id: 2, nombre: '●●○ Intermedio' },
  { id: 3, nombre: '●●● Avanzado' },
];

/** Píldoras para marcar quién viene. */
export const pildorasAsistencia = (asistencia) => asistencia.map((a) =>
  `<button class="pildora" data-alumno="${a.n}" aria-pressed="${Boolean(a.vino)}" aria-label="Alumno ${a.n}, nivel ${a.nivel} de 3">${a.n} · ${'●'.repeat(a.nivel)}${'○'.repeat(3 - a.nivel)}${a.nino ? ' · niño' : ''}</button>`).join('');

export const filaSesion = (s, nombre = '') => `
  <a class="franja sesion" href="#/sesion/${esc(s.id)}"><span class="hora">${esc(fechaCorta(s.fecha).slice(0, 5))}<small>${esc(s.fecha.slice(0, 4))}</small></span>
    <span class="titulo">${nombre ? `<b>${esc(nombre)}</b>` : ''}<span${nombre ? ' class="mute"' : ''}>${esc(s.objetivo || 'Sin objetivo')}</span></span></a>`;

let reloj;
/** Mensaje breve abajo de la pantalla. */
export function avisar(texto) {
  const caja = document.getElementById('mensaje');
  caja.textContent = texto;
  caja.classList.add('visible');
  clearTimeout(reloj);
  reloj = setTimeout(() => caja.classList.remove('visible'), 2500);
}

export async function copiar(texto) {
  try { await navigator.clipboard.writeText(texto); } catch {
    // Navegadores sin permiso de portapapeles
    const t = document.createElement('textarea');
    t.value = texto;
    t.style.cssText = 'position:fixed;top:0;opacity:0';
    document.body.append(t);
    t.select();
    const hecho = document.execCommand('copy');
    t.remove();
    if (!hecho) throw new Error('No se ha podido copiar. Selecciona el texto y cópialo a mano.');
  }
  avisar('Copiado');
}

export function descargar(nombre, contenido, tipo = 'text/plain') {
  const enlace = document.createElement('a');
  enlace.href = URL.createObjectURL(new Blob([contenido], { type: `${tipo};charset=utf-8` }));
  enlace.download = nombre;
  enlace.click();
  setTimeout(() => URL.revokeObjectURL(enlace.href), 10000);
}

/** Abre el diálogo de impresión, desde el que se guarda como PDF con ese nombre. */
export function imprimir(nombre) {
  const antes = document.title;
  document.title = nombre;
  addEventListener('afterprint', () => { document.title = antes; }, { once: true });
  print();
}

/** Texto apto para nombre de archivo. */
export const nombreArchivo = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\w-]+/g, '-').replace(/^-+|-+$/g, '').toLowerCase();
