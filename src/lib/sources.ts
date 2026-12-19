import manifest from '../../snippets/manifest.json';

/** Link a un archivo del repo oficial de Rattle, en el commit fijado. */
export function rattleSource(path: string, from?: number, to?: number): string {
  const lines = from ? `#L${from}${to ? `-L${to}` : ''}` : '';
  return `https://github.com/${manifest.repo}/blob/${manifest.commit}/${path}${lines}`;
}

/** Link a un fragmento registrado en snippets/manifest.json. */
export function snippetSource(id: string): string {
  const s = manifest.snippets.find((x) => x.id === id);
  if (!s) throw new Error(`Fragmento desconocido: ${id}`);
  return rattleSource(s.source, s.lines[0], s.lines[1]);
}
