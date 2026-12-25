// Piezas de interfaz compartidas por las vistas.

const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ESCAPES[c]);

const TRAZOS = {
  hoy: '<path d="M4 6h16v14H4zM4 10h16M8 3v4M16 3v4"/>',
  grupos: '<circle cx="9" cy="8" r="4"/><path d="M2 21a7 7 0 0 1 14 0M16 4a4 4 0 0 1 0 8M18 15a7 7 0 0 1 4 6"/>',
  objetivo: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/>',
  historial: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l4 2"/>',
  base: '<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v14c0 1.700 3.600 3 8 3s8-1.300 8-3V5M4 12c0 1.700 3.600 3 8 3s8-1.300 8-3"/>',
  ajustes: '<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>',
  mas: '<path d="M5 7h14M5 12h14M5 17h14"/>',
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

/** Casillas rectangulares para elegir. ancho = mínimo en píxeles de cada una. */
export const casillas = (opciones, activa, atributo, ancho = 130) =>
  `<div class="casillas" style="--ancho:${ancho}px">${opciones.map(({ id, nombre, extra }) =>
    `<button class="casilla" data-${atributo}="${esc(id)}" aria-pressed="${id === activa}">${esc(nombre)}${extra === undefined ? '' : ` (${esc(extra)})`}</button>`).join('')}</div>`;

/** <option> de un select a partir de [{ id, nombre }]. */
export const opciones = (lista, activa) =>
  lista.map(({ id, nombre }) => `<option value="${esc(id)}"${String(id) === String(activa) ? ' selected' : ''}>${esc(nombre)}</option>`).join('');

export const NIVELES = [
  { id: 1, nombre: 'Iniciación', texto: 'Están empezando.' },
  { id: 2, nombre: 'Intermedio', texto: 'Mantienen el peloteo y juegan partidos.' },
  { id: 3, nombre: 'Avanzado', texto: 'Dominan casi todos los golpes.' },
];
/** Nivel de personas y grupos, con palabras. Los puntos (dificultad) son para los ejercicios. */
export const nivel = (n) => NIVELES[n - 1]?.nombre ?? '';

/** Casillas para marcar quién viene. */
export const casillasAsistencia = (asistencia) => `<div class="casillas" style="--ancho:110px">${asistencia.map((a) =>
  `<button class="casilla" data-alumno="${a.n}" aria-pressed="${Boolean(a.vino)}" ><b>Alumno ${a.n}</b><br>${nivel(a.nivel)}</button>`).join('')}</div>`;

export const filaSesion = (s, nombre = '') => `
  <a class="linea sesion" href="#/sesion/${esc(s.id)}"><span class="hora">${esc(fechaCorta(s.fecha).slice(0, 5))}<small>${esc(s.fecha.slice(0, 4))}</small></span>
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
