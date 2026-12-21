// Qué idioma ve quien llega a la raíz del sitio. GitHub Pages sirve archivos fijos, así
// que lo decide el navegador antes de dibujar la página (ver src/layouts/Base.astro).

/** La clave de localStorage con el idioma que la persona eligió. */
export const CHOICE_KEY = 'rattle-visual:lang';
/** El parámetro que pide un idioma en la URL: `?lang=es` deja la página en español. */
export const CHOICE_PARAM = 'lang';

export interface Visitor {
  /** El idioma pedido en la URL, si hay uno. */
  asked: string | null;
  /** El idioma que eligió en una visita anterior, si hay uno. */
  saved: string | null;
  /** Los idiomas del navegador, en orden de preferencia (`navigator.languages`). */
  languages: readonly string[];
  userAgent: string;
}

/**
 * Si quien llega a la página en español tiene que pasar a la versión en inglés.
 * Manda lo que pidió en la URL, después lo que eligió antes y después su navegador: gana el
 * primero de sus idiomas que la página tiene, y si no tiene ninguno, inglés.
 * Los buscadores se quedan, porque si no la versión en español no se podría encontrar.
 *
 * Tiene que ser autocontenida: Base.astro copia su código adentro del HTML.
 */
export function shouldShowEnglish(visitor: Visitor): boolean {
  if (/bot|crawl|spider|slurp/i.test(visitor.userAgent)) return false;
  for (const choice of [visitor.asked, visitor.saved]) {
    if (choice === 'es' || choice === 'en') return choice === 'en';
  }
  const known = visitor.languages.map((tag) => tag.toLowerCase().split('-')[0]).find((tag) => tag === 'es' || tag === 'en');
  return known !== 'es';
}
