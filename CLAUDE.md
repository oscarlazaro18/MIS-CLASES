# Clases de pádel

Web para que un entrenador de pádel prepare sus clases: lee una base de ejercicios, organiza grupos por día y hora, genera clases sin repetir ejercicios y guarda el historial. Se usa sobre todo en el móvil, en pista.

## Estado: Fase 1. Hecho: 1a. Siguiente: 1b
- Fase 1 (local): 1a datos · 1b estilos · 1c grupos y días · 1d objetivo semanal · 1e generador · 1f historial, exportar y copia JSON · 1g móvil y GitHub Pages
- Fase 2: alumnos sin nombre (nivel, niño/adulto), asistencia y niveles mezclados
- Fase 3: nube y cuentas (Firebase o Supabase) · Fase 4: diseño final y otros entrenadores

## Forma de trabajo
- Un paso por sesión; al acabar: actualizar este archivo, commit y parar. No adelantar pasos.
- Gastar pocos tokens: cambios pequeños, no releer todo el repo. Preguntar antes de decisiones grandes.

## Estructura
- `data/`: un CSV por pestaña + `indice.json` (lista de pestañas y fecha de la base)
- `js/datos/`: `repositorio.js` (única puerta a los datos), `ejercicios.js` y `csv.js` (cargador), `almacen.js` (localStorage)
- `tests/`: `node --test tests/*.test.mjs`

## Código
- HTML + CSS + módulos ES, sin compilación ni dependencias. Todo en castellano (textos y nombres).
- Las vistas solo usan `repositorio.js` (funciones asíncronas), nunca fetch ni localStorage.
- Escapar con `esc()` todo texto que venga de datos.

## Decisiones
- Los ejercicios se editan solo en el Google Sheet; la web los lee. No depender de su contenido exacto.
- Actualizar la base: reemplazar los CSV y cambiar `actualizado` en `indice.json`. Pestaña nueva = una línea más ahí.
- `id` = columna ID si existe; si no, hash de pestaña + texto. `idTexto` es siempre el hash. Las sesiones guardan ambos y una copia del texto; comparar por cualquiera de los dos.
- Nunca guardar nombres de alumnos. Generador sin IA ni APIs.
- Pendiente: columna ID, hex del azul del club, repo público o privado (recordar que el CSV quedaría visible).
