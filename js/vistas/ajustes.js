import { deshacerImportacion, entrar, estadoNube, estaVinculada, exportarCopia, getAjustes, guardarAjustes, hayImportacion, hayNube, importarCopia, prepararNube, revisarCopia, salir } from '../datos/repositorio.js';
import { hoy } from '../fechas.js';
import { getTema, setTema, TEMAS } from '../tema.js';
import { avisar, descargar, esc, fechaCorta, casillas, titulo } from '../ui.js';

function nube() {
  if (!hayNube()) return '';
  const { estado, correo, error, pendientes } = estadoNube();
  const cambios = pendientes === 1 ? '1 cambio por subir' : `${pendientes} cambios por subir`;
  if (estado === 'fuera') {
    prepararNube().catch(() => {}); // si falla, entrar() lo dirá
    return `<section class="tarjeta"><h3>Todos tus aparatos</h3>
      <p class="mute">${estaVinculada() ? 'La sesión está cerrada. Tus datos siguen aquí, pero los cambios no pasan a los demás aparatos.' : 'Entra con la misma cuenta de Google en el móvil y en los ordenadores para tener lo mismo en todos. Lo que ya hay en cada uno se junta.'}</p>
      <button class="btn grande" data-accion="entrar">Entrar con Google</button></section>`;
  }
  const texto = estado === 'error' ? `<p class="aviso error">${esc(error)}</p>`
    : `<p>${estado === 'conectando' ? `Sin conexión o conectando${pendientes ? `: ${cambios}` : ''}. Puedes seguir trabajando.` : pendientes ? `Subiendo: ${cambios}.` : 'Todo al día.'}</p>`;
  return `<section class="tarjeta"><h3>Todos tus aparatos</h3>${texto}<p class="mute">Cuenta: ${esc(correo)}</p>
    <div class="fila"><button class="btn secundario" data-accion="salir">Cerrar sesión en este aparato</button></div></section>`;
}

export async function vistaAjustes() {
  const { nombre = '', ultimaCopia, incluirDudosos } = await getAjustes();
  return `
    ${titulo('Ajustes')}
    ${nube()}
    <section class="tarjeta"><h3>Copia de seguridad</h3>
      <p class="mute">${estaVinculada() ? 'Tus datos están en tu cuenta. Una copia de vez en cuando te protege si borras algo sin querer.' : 'Tus grupos, clases y objetivos están solo en este navegador. Guarda una copia de vez en cuando, o para pasarlos a otro dispositivo.'}</p>
      <p>Última copia: ${ultimaCopia ? fechaCorta(ultimaCopia) : 'ninguna'}</p>
      <button class="btn grande" data-accion="exportar">Guardar una copia</button>
      <label class="campo">Recuperar una copia (sustituye todo lo que hay ahora)<input type="file" name="copia" accept=".json,application/json"></label>
      ${await hayImportacion() ? '<button class="btn secundario" data-accion="deshacer">Deshacer la última recuperación</button>' : ''}</section>
    <section class="tarjeta"><h3>Ejercicios con dudas</h3>
      <label class="opcion"><input type="checkbox" name="dudosos" ${incluirDudosos ? 'checked' : ''}> <span>Proponer también los que tienen un «?» al final de las notas del Sheet</span></label></section>
    <section class="tarjeta"><h3>Colores</h3>${casillas(TEMAS, getTema(), 'tema')}</section>
    <section class="tarjeta"><h3>Tu nombre</h3>
      <label class="campo">Para el saludo.<input name="nombre" maxlength="30" autocomplete="given-name" value="${esc(nombre)}"></label></section>`;
}

vistaAjustes.clic = async ({ dataset }) => {
  if (dataset.tema) setTema(dataset.tema);
  if (dataset.accion === 'entrar') await entrar();
  if (dataset.accion === 'salir') await salir();
  if (dataset.accion === 'exportar') descargar(`copia-clases-padel-${hoy()}.json`, await exportarCopia(hoy()), 'application/json');
  if (dataset.accion === 'deshacer' && confirm('¿Volver a los datos que había antes de recuperar la copia?')) {
    await deshacerImportacion();
    avisar('Recuperación deshecha');
  }
};

vistaAjustes.cambio = async (campo) => {
  if (campo.name === 'dudosos') { await guardarAjustes({ incluirDudosos: campo.checked }); return false; }
  if (campo.name === 'nombre') { await guardarAjustes({ nombre: campo.value.trim() }); return false; }
  const [archivo] = campo.files;
  if (!archivo) return false;
  const json = await archivo.text();
  campo.value = '';
  const n = await revisarCopia(json);
  if (!confirm(`La copia tiene ${n.grupos} grupos, ${n.sesiones} clases y ${n.objetivos} objetivos. Sustituirá todo lo que hay ${estaVinculada() ? 'en TODOS tus aparatos' : 'en este navegador'}. ¿Recuperarla?`)) return false;
  await importarCopia(json);
  avisar('Copia recuperada');
  return true;
};
