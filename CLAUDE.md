# Clases de pádel

Web para que un entrenador de pádel prepare sus clases: lee una base de ejercicios, organiza grupos por día y hora, genera clases sin repetir ejercicios y guarda el historial. Se usa sobre todo en el móvil, en pista.

## Estado: Fases 1 y 2 hechas. Fase 3 encendida (proyecto Firebase en `nube-config.js`), entrada con Google y dominio ya activados. FALTA en la consola: 1) crear Firestore (Standard, `(default)`, `eur3`, modo producción), 2) pegar `firebase/firestore.rules` con el correo, 3) entrar y probar en los tres aparatos. Diseño "Pista" aplicado. Siguiente: ajustar el generador con la base definitiva
- Hecho: datos, grupos, objetivo, generador, historial, copia JSON, asistencia, uso sin conexión, sincronización, tiempos, buscador, repetir y preparar la semana
- Fase 3: nube y cuentas (Firebase o Supabase) · Fase 4: otros entrenadores

## Forma de trabajo
- Un paso por sesión; al acabar: actualizar este archivo, commit y parar. No adelantar pasos. Gastar pocos tokens: cambios pequeños, no releer todo el repo. Preguntar antes de decisiones grandes.

## Estructura
- `data/`: un CSV por pestaña + `indice.json` (lista de pestañas y fecha de la base)
- `js/datos/`: `repositorio.js` (única puerta a los datos), `ejercicios.js` y `csv.js` (cargador), `almacen.js` (localStorage), `sincronia.js` (marcas y mezcla), `nube.js` (Firebase)
- `css/tema.css` (TODOS los colores) y `css/base.css` (componentes) · `fonts/` (Barlow y Barlow Condensed)
- `js/app.js` (menú y rutas `#/…`), `js/vistas/` (una por sección), `js/ui.js` (piezas comunes), `js/tema.js`
- `js/generador.js` (reglas), `js/objetivos.js` (texto → golpes y fases), `js/plantillas.js` (estructuras), `js/texto-clase.js` (formato final), `js/fechas.js`, `js/agenda.js` (qué clases tocan), `js/preparar.js` (proponer, repetir y guardar clases; único punto que cambiar para usar otro generador, p. ej. IA), `js/tiempos.js` (minutos por parte), `js/buscador.js`
- Pruebas: `node --test tests/*.test.mjs` · Ver la web: `python -m http.server` y abrir http://localhost:8000

## Código
- HTML + CSS + módulos ES, sin compilación ni dependencias. Todo en castellano (textos y nombres).
- Las vistas solo usan `repositorio.js` (funciones asíncronas), nunca fetch ni localStorage.
- Escapar con `esc()` todo texto que venga de datos.

## Decisiones
- Los ejercicios se editan solo en el Google Sheet; la web los lee. No depender de su contenido exacto.
- Actualizar la base: reemplazar los CSV y cambiar `actualizado` en `indice.json`. Pestaña nueva = una línea más ahí.
- `id` = columna ID si existe; si no, hash de pestaña + texto. `idTexto` es siempre el hash. Las sesiones guardan ambos y una copia del texto; comparar por cualquiera de los dos.
- Nunca guardar nombres de alumnos. Generador sin IA ni APIs.
- Estilo "Pista": azul de pista, líneas blancas y amarillo de pelota, esquinas rectas, sin tarjetas ni píldoras (`casillas`). Menú abajo en móvil y lateral desde 860 px. Temas Azul y Noche. NO debe parecerse a su web de mecanografía.
- `#/pista/ID`: clase a pantalla completa; se tacha cada parte, con reloj, y la pantalla no se apaga. `#/semana`: todos los grupos de una vez. `#/repetir/ID`: copia una clase.
- Nube: los datos viven en el aparato y Firebase los iguala; gana el cambio más reciente. Se guarda siempre con `guardarDatos`. SDK propio en `js/vendor/` (no editar). Reglas en `firebase/firestore.rules`; el correo autorizado solo en la consola. Preparado para añadir `clubes/{id}`.
- Se escribe para un monitor que no conoce la web: palabras de pista, nada técnico («plantilla», «generar», «bloque»). Grupo = a quién das clase (una vez, en 3 pasos); clase = una por semana. Niveles de personas con palabras (`nivel()`); los puntos solo para ejercicios.
- Generador: primero filtros (`apto`), luego puntos (`puntuar`, `encaje`) y azar con semilla. Nunca sube del nivel del grupo. Chiquita y "muy avanzado", solo nivel ●●●. Si nada encaja, lo dice.
- Borrador de clase separado del historial; solo "Guardar en el historial" crea la sesión.
- Alumnos (`js/alumnos.js`): plazas `{ n, nivel, nino }` sin nombre. La clase va al nivel más común de los que vienen (empate: el bajo) y avisa si alguien está por debajo.
- Copia JSON (`js/datos/copia.js`): se valida entera antes de importar; importar sustituye todo y se puede deshacer.
- `sw.js`: sin conexión, red primero. Archivo nuevo de la web = añadirlo a su lista (hay un test).
- Publicada en GitHub Pages desde `main`: cada push se publica solo.
- Pendiente: columna ID, hex del azul del club, «¿Cómo ha ido?» al acabar la clase, IA opcional. El repo es público: nada personal.
