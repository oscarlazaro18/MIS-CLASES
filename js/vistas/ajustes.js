import { getAjustes, guardarAjustes } from '../datos/repositorio.js';
import { getTema, setTema, TEMAS } from '../tema.js';
import { esc, pildoras, titulo } from '../ui.js';

export async function vistaAjustes() {
  const { nombre = '' } = await getAjustes();
  return `
    ${titulo('Ajustes')}
    <section class="tarjeta"><h3>Tema</h3><div class="fila">${pildoras(TEMAS, getTema(), 'tema')}</div></section>
    <section class="tarjeta"><h3>Tu nombre</h3>
      <label class="campo">Para el saludo. Se guarda solo en este navegador.<input name="nombre" maxlength="30" autocomplete="given-name" value="${esc(nombre)}"></label></section>
    <section class="tarjeta"><h3>Copia de seguridad</h3><p class="mute">Exportar e importar llegará en el paso 1f.</p></section>
    <p><a href="#/estilos">Ver muestrario de estilos</a></p>`;
}

vistaAjustes.clic = (boton) => { if (boton.dataset.tema) setTema(boton.dataset.tema); };
vistaAjustes.cambio = (campo) => guardarAjustes({ [campo.name]: campo.value.trim() });
