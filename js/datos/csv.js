// Lector de CSV: comillas, comillas dobles escapadas, saltos de línea dentro de celda, BOM y separador , o ;

function detectarSeparador(texto) {
  const primera = texto.split(/\r?\n/).find((l) => l.trim()) ?? '';
  return primera.split(';').length > primera.split(',').length ? ';' : ',';
}

/** Devuelve una lista de filas; cada fila es una lista de textos. */
export function leerCSV(textoOriginal) {
  const texto = textoOriginal.replace(/^\uFEFF/, '');
  const sep = detectarSeparador(texto);
  const filas = [];
  let fila = [];
  let celda = '';
  let entreComillas = false;

  const cerrarCelda = () => { fila.push(celda); celda = ''; };
  const cerrarFila = () => { cerrarCelda(); filas.push(fila); fila = []; };

  for (let i = 0; i < texto.length; i++) {
    const c = texto[i];
    if (entreComillas) {
      if (c !== '"') celda += c;
      else if (texto[i + 1] === '"') { celda += '"'; i++; }
      else entreComillas = false;
    } else if (c === '"' && celda.trim() === '') { entreComillas = true; celda = ''; }
    else if (c === sep) cerrarCelda();
    else if (c === '\n') cerrarFila();
    else if (c !== '\r') celda += c;
  }
  if (celda !== '' || fila.length) cerrarFila();
  return filas;
}
