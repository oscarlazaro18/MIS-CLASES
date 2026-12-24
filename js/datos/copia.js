// Comprueba una copia de seguridad antes de importarla. Función pura: devuelve los datos limpios o lanza un Error.
import { esFecha } from '../fechas.js';

export const VERSION = 1;
const NO_VALE = 'El archivo no es una copia de seguridad válida de esta web.';

const objeto = (x) => x !== null && typeof x === 'object' && !Array.isArray(x);
const texto = (x) => typeof x === 'string';
const cada = (lista, vale) => {
  if (lista === undefined) return [];
  if (!Array.isArray(lista) || !lista.every((x) => objeto(x) && vale(x))) throw new Error(NO_VALE);
  return lista;
};

const plazasValen = (p = []) => Array.isArray(p) && p.every((x) => objeto(x) && Number.isInteger(x.n) && [1, 2, 3].includes(x.nivel));
const grupoVale = (g) => texto(g.id) && texto(g.nombre) && texto(g.tipo) && g.dia >= 1 && g.dia <= 7 && [1, 2, 3].includes(g.nivel)
  && /^\d\d:\d\d$/.test(g.hora) && g.duracion > 0 && Array.isArray(g.estructura) && g.estructura.every((b) => objeto(b) && Array.isArray(b.pestanas))
  && plazasValen(g.plazas);
const claseVale = (s) => esFecha(s.fecha) && plazasValen(s.asistencia) && Array.isArray(s.bloques) && s.bloques.every((b) => objeto(b) && texto(b.texto) && texto(b.titulo));

export function validarCopia(json) {
  let copia;
  try { copia = JSON.parse(json); } catch { throw new Error(NO_VALE); }
  if (!objeto(copia) || copia.app !== 'clases-padel' || !objeto(copia.datos)) throw new Error(NO_VALE);
  if (copia.version > VERSION) throw new Error('Esta copia es de una versión más nueva de la web. Recarga la página e inténtalo otra vez.');
  const { grupos, sesiones, objetivos, ajustes = {}, borradores = {} } = copia.datos;
  if (!objeto(ajustes) || !objeto(borradores)) throw new Error(NO_VALE);
  return {
    grupos: cada(grupos, grupoVale),
    sesiones: cada(sesiones, (s) => texto(s.id) && texto(s.grupoId) && claseVale(s)),
    objetivos: cada(objetivos, (o) => texto(o.id) && esFecha(o.semana) && texto(o.texto)),
    ajustes,
    // Un borrador dañado no debe impedir recuperar lo importante.
    borradores: Object.fromEntries(Object.entries(borradores).filter(([, b]) => objeto(b) && claseVale(b))),
  };
}
