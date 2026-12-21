// Los dos idiomas de la página. El español vive en la raíz del sitio y el inglés en /en/.
// Cada texto se escribe con sus dos versiones juntas, para que no se pueda cambiar una
// y olvidar la otra.

export type Locale = 'es' | 'en';

/** Un texto de una lista de datos, en los dos idiomas. */
export type Localized = Readonly<Record<Locale, string>>;

/** Elige entre la versión en español y la versión en inglés. */
export type Translate = <T>(es: T, en: T) => T;

/** El idioma de la página: `Astro.currentLocale` al compilar, `document.documentElement.lang` en el navegador. */
export function toLocale(value: string | undefined): Locale {
  if (value === 'es' || value === 'en') return value;
  throw new Error(`Idioma desconocido: ${value}`);
}

export function translator(locale: Locale): Translate {
  toLocale(locale); // sin chequeo de tipos al construir, un idioma que falta tiene que frenar acá
  return (es, en) => (locale === 'en' ? en : es);
}
