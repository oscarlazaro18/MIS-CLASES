// Texto final de una clase, telegráfico y listo para copiar.
import { normalizar } from './datos/ejercicios.js';
import { DIAS, diaSemana } from './fechas.js';

const ABREVIATURAS = [
  [/\bvoleas? de derecha\b/gi, 'vd'], [/\bvoleas? de rev[eé]s(?!\p{L})/giu, 'vr'],
  [/\bfondo a fondo\b/gi, 'FF'], [/\bfondo[- ]red\b/gi, 'FR'], [/(?<!\p{L})situaci[oó]n(?!\p{L})/giu, 'sit'],
];
export const abreviar = (t) => ABREVIATURAS.reduce((s, [de, a]) => s.replace(de, a), t).replace(/\s*\n\s*/g, ' ').trim();

export function cabecera(grupo, fecha) {
  if (grupo.tipo === 'equipos') return `ENTRENO ${fecha.split('-').reverse().join('/')}`;
  const dia = DIAS[diaSemana(fecha) - 1];
  // "Viernes niños" no debe dar "CLASE VIERNES VIERNES NIÑOS".
  const nombre = grupo.nombre.split(/\s+/).filter((p) => !DIAS.some((d) => normalizar(d) === normalizar(p))).join(' ');
  return `CLASE ${dia} ${nombre}`.trim().toUpperCase() + ':';
}

function linea(b) {
  const texto = abreviar(b.texto);
  const titulo = abreviar(b.titulo);
  const repite = titulo && normalizar(texto).startsWith(normalizar(titulo));
  const material = (b.material ?? []).filter((m) => !normalizar(texto).includes(m.slice(0, 4)));
  const frase = [repite ? '' : titulo, texto].filter(Boolean).join(': ');
  return `- ${frase[0].toUpperCase()}${frase.slice(1)}${material.length ? ` (material: ${material.join(', ')})` : ''}`;
}

export const textoClase = (grupo, { fecha, bloques }) =>
  [cabecera(grupo, fecha), ...bloques.filter((b) => b.texto.trim()).map(linea)].join('\n');
