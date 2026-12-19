// Comprimir con el zlib que ya trae el navegador (y Node), para el modo "Comprimir" del
// laboratorio de bytes de la sección 02. Decodificar no pasa por acá: lo hace
// zlib-decode.ts, la traducción del decodificador de referencia.

/** Si la plataforma trae lo que usa el laboratorio para comprimir. */
export function canCompress(): boolean {
  return typeof CompressionStream === 'function';
}

/** Un flujo zlib completo: encabezado, datos comprimidos con DEFLATE y Adler-32. */
export async function deflate(data: Uint8Array): Promise<Uint8Array> {
  const stream = new Blob([data as BlobPart]).stream().pipeThrough(new CompressionStream('deflate'));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}
