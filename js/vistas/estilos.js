// Muestrario para revisar colores y componentes de un vistazo. Se puede borrar al terminar la Fase 1.
import { FASES } from '../datos/ejercicios.js';
import { dificultad, etiquetaFase, pildoras, titulo } from '../ui.js';

const color = (c) => `<span class="fila"><i class="muestra" style="--c:var(--${c})"></i>${c}</span>`;
const bloque = (nombre, html) => `<section class="tarjeta"><h3>${nombre}</h3>${html}</section>`;

export async function vistaEstilos() {
  return `
    ${titulo('Muestrario de estilos', 'Para revisar el aspecto y apuntar los retoques juntos.')}
    ${bloque('Botones', '<div class="fila"><button class="btn">Principal</button><button class="btn secundario">Cambiar</button><button class="btn peligro">Borrar</button><button class="btn" disabled>Desactivado</button></div>')}
    ${bloque('Píldoras', `<div class="fila">${pildoras(['Lunes', 'Jueves', 'Viernes'].map((d) => ({ id: d, nombre: d })), 'Jueves', 'muestra')}</div><div class="fila">${pildoras(['Semana', 'Mes', 'Temporada'].map((d) => ({ id: d, nombre: d })), 'Semana', 'muestra')}</div>`)}
    ${bloque('Etiquetas', `<div class="fila">${FASES.map(etiquetaFase).join('')}<span class="etiqueta ninos">Niños</span></div><div class="fila">${[1, 2, 3].map(dificultad).join('')}</div>`)}
    ${bloque('Formulario', '<label class="campo">Nombre del grupo<input placeholder="Texto de ejemplo"></label><label class="campo">Nivel<select><option>●○○</option><option>●●○</option><option>●●●</option></select></label>')}
    ${bloque('Avisos', '<p class="aviso">Aviso normal.</p><p class="aviso error">Error o acción peligrosa.</p>')}
    ${bloque('Colores', `<div class="fila" style="gap:8px 18px">${['azul', 'azul-claro', 'ambar', 'morado', 'rojo', 'turquesa', 'pizarra', 'carmesi', 'verde', 'rosa'].map(color).join('')}</div><p class="mute">Gráficos:</p><div class="fila" style="gap:8px 18px">${['serie-1', 'serie-2'].map(color).join('')}</div>`)}`;
}
