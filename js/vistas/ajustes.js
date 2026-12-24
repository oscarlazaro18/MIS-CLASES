import { deshacerImportacion, exportarCopia, getAjustes, guardarAjustes, hayImportacion, importarCopia, revisarCopia } from '../datos/repositorio.js';
import { hoy } from '../fechas.js';
import { getTema, setTema, TEMAS } from '../tema.js';
import { avisar, descargar, esc, fechaCorta, pildoras, titulo } from '../ui.js';

export async function vistaAjustes() {
  const { nombre = '', ultimaCopia } = await getAjustes();
  return `
    ${titulo('Ajustes')}
    <section class="tarjeta"><h3>Copia de seguridad</h3>
      <p class="mute">Tus grupos, clases y objetivos están solo en este navegador. Guarda una copia de vez en cuando, o para pasarlos a otro dispositivo.</p>
      <p>Última copia: ${ultimaCopia ? fechaCorta(ultimaCopia) : 'ninguna'}</p>
      <button class="btn grande" data-accion="exportar">Exportar copia</button>
      <label class="campo">Importar una copia (sustituye lo que haya aquí)<input type="file" name="copia" accept=".json,application/json"></label>
      ${await hayImportacion() ? '<button class="btn secundario" data-accion="deshacer">Deshacer la última importación</button>' : ''}</section>
    <section class="tarjeta"><h3>Tema</h3><div class="fila">${pildoras(TEMAS, getTema(), 'tema')}</div></section>
    <section class="tarjeta"><h3>Tu nombre</h3>
      <label class="campo">Para el saludo. Se guarda solo en este navegador.<input name="nombre" maxlength="30" autocomplete="given-name" value="${esc(nombre)}"></label></section>
    <p><a href="#/estilos">Ver muestrario de estilos</a></p>`;
}

vistaAjustes.clic = async ({ dataset }) => {
  if (dataset.tema) setTema(dataset.tema);
  if (dataset.accion === 'exportar') descargar(`copia-clases-padel-${hoy()}.json`, await exportarCopia(hoy()), 'application/json');
  if (dataset.accion === 'deshacer' && confirm('¿Volver a los datos que había antes de importar?')) {
    await deshacerImportacion();
    avisar('Importación deshecha');
  }
};

vistaAjustes.cambio = async (campo) => {
  if (campo.name === 'nombre') { await guardarAjustes({ nombre: campo.value.trim() }); return false; }
  const [archivo] = campo.files;
  if (!archivo) return false;
  const json = await archivo.text();
  campo.value = '';
  const n = await revisarCopia(json);
  if (!confirm(`La copia tiene ${n.grupos} grupos, ${n.sesiones} clases y ${n.objetivos} objetivos. Sustituirá todo lo que hay en este navegador. ¿Importar?`)) return false;
  await importarCopia(json);
  avisar('Copia importada');
  return true;
};
