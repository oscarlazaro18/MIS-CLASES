// Todo lo que hace falta para preparar una clase: proponerla, repetir otra y guardarla. Lo usan varias pantallas.
// La propuesta sale siempre de proponer(): es el único sitio que habría que cambiar para usar otro generador.
import { borrarBorrador, getAjustes, getEjercicios, getObjetivos, getSesiones, guardarBorrador, guardarSesion } from './datos/repositorio.js';
import { nivelClase, todosVienen } from './alumnos.js';
import { esFecha, lunesDe } from './fechas.js';
import { bloqueDe, generarBloques } from './generador.js';
import { repartir } from './tiempos.js';

export const objetivoDe = async (fecha) =>
  (esFecha(fecha) ? (await getObjetivos()).find((o) => o.semana === lunesDe(fecha))?.texto : '') ?? '';

/** Lo que necesita el generador para esta clase. */
export async function contexto(grupo, borrador) {
  const [sesiones, ejercicios, ajustes] = await Promise.all([getSesiones(grupo.id), getEjercicios(), getAjustes()]);
  return {
    // La clase se prepara para el nivel más común entre los que vienen.
    grupo: { ...grupo, nivel: borrador.nivel ?? grupo.nivel }, ejercicios, objetivo: borrador.objetivo, incluirDudosos: Boolean(ajustes.incluirDudosos),
    sesiones: sesiones.filter((s) => s.fecha <= borrador.fecha),
    semilla: `${grupo.id}|${borrador.fecha}|${borrador.objetivo}|${borrador.vuelta}`,
  };
}

/** Crea y guarda el borrador de una clase. */
export async function proponer(grupo, { fecha, objetivo, asistencia = todosVienen(grupo), vuelta = 1 }) {
  const borrador = { fecha, objetivo, vuelta, asistencia, nivel: nivelClase(grupo, asistencia) };
  borrador.bloques = generarBloques(await contexto(grupo, borrador));
  await guardarBorrador(grupo.id, borrador);
  return borrador;
}

/** Borrador para un grupo con los mismos ejercicios que una clase guardada. */
export async function repetir(sesion, grupo, fecha) {
  const ejercicios = await getEjercicios();
  const asistencia = todosVienen(grupo);
  const borrador = { fecha, objetivo: sesion.objetivo, vuelta: 1, asistencia, nivel: nivelClase(grupo, asistencia), bloques: sesion.bloques.map((b) => bloqueDe(b, ejercicios)) };
  await guardarBorrador(grupo.id, borrador);
  return borrador;
}

/** Pasa el borrador a clase guardada y lo quita. */
export async function guardarClase(grupo, borrador) {
  const bloques = borrador.bloques.filter((b) => b.texto.trim());
  if (!bloques.length) throw new Error('La clase está vacía.');
  const minutos = repartir(bloques, grupo.duracion);
  const sesion = await guardarSesion({
    grupoId: grupo.id, fecha: borrador.fecha, objetivo: borrador.objetivo, nivel: borrador.nivel ?? grupo.nivel, asistencia: borrador.asistencia ?? [],
    bloques: bloques.map(({ titulo, texto, ejercicioId, ejercicioIdTexto, pestana, fase, dificultad, golpes, material }, i) =>
      ({ titulo, texto, ejercicioId, ejercicioIdTexto, pestana, fase, dificultad, golpes, material, minutos: minutos[i] })),
  });
  await borrarBorrador(grupo.id);
  return sesion;
}
