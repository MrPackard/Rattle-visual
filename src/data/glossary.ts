// Las palabras que la página no da por sabidas. Cada una se puede tocar en el texto
// y abre su definición. Lo que es propio de Rattle lleva la fuente oficial; el resto
// es vocabulario general de programación. El texto entre `acentos graves` se muestra como código.
import { rattleSource } from '../lib/sources';

export interface GlossarySource {
  label: string;
  href: string;
}

export interface GlossaryEntry {
  id: string;
  term: string;
  text: string;
  /** Las fuentes oficiales de lo que la definición dice de Rattle. Sin fuentes, es vocabulario general. */
  sources?: readonly GlossarySource[];
}

const guide = (from: number, to?: number): GlossarySource => ({
  label: 'guía de Rattle',
  href: rattleSource('rattle/docs/GUIDE.md', from, to),
});
const readme = (line: number): GlossarySource => ({ label: 'README de Rattle', href: rattleSource('README.md', line) });
const rattleReadme = (line: number): GlossarySource => ({ label: 'README de rattle/', href: rattleSource('rattle/README.md', line) });
const threat = (line: number): GlossarySource => ({
  label: 'modelo de amenazas',
  href: rattleSource('rattle/docs/THREAT_MODEL.md', line),
});
const details = (line: number): GlossarySource => ({
  label: 'detalles del modelo de amenazas',
  href: rattleSource('rattle/docs/THREAT_MODEL_DETAILS.md', line),
});
/** La misma fuente con otro nombre, para cuando una palabra cita dos lugares del mismo documento. */
const named = (source: GlossarySource, label: string): GlossarySource => ({ ...source, label });

export const GLOSSARY: readonly GlossaryEntry[] = [
  {
    id: 'float',
    term: 'Float (f64)',
    text: 'La forma en que la computadora guarda números con decimales: 64 bits, unos 16 dígitos de precisión y un rango enorme, hasta cerca de 1,8 × 10³⁰⁸. Es `f64` en Rust y en Rattle, y `number` en TypeScript. No es exacto: muchas cuentas se redondean.',
  },
  {
    id: 'nan',
    term: 'NaN',
    text: 'Sigla de "not a number". Un valor especial de los floats que significa "esta cuenta no tiene respuesta", como 0 ÷ 0 o ∞ − ∞. Se contagia: sumar, restar, multiplicar o dividir con un NaN da NaN. Y preguntar si un NaN es menor, mayor o igual a algo da falso.',
  },
  {
    id: 'infinito',
    term: 'Infinito (∞)',
    text: 'Otro valor especial de los floats. Aparece cuando un resultado se pasa del número más grande que entra en un `f64`, o al dividir por cero algo que no es cero. Es un valor válido para el lenguaje, pero casi nunca es lo que querías.',
  },
  {
    id: 'ieee754',
    term: 'IEEE 754',
    text: 'La norma que define cómo se guardan y cómo se redondean los floats. Gracias a ella, la misma suma da el mismo resultado en casi todos los lenguajes y procesadores.',
  },
  {
    id: 'overflow',
    term: 'Overflow',
    text: 'Desborde: el resultado no entra en el tipo. Con enteros, 255 + 1 no existe en un `u8`. Con floats, el resultado pasa a ser infinito.',
  },
  {
    id: 'panico',
    term: 'Pánico',
    text: 'En Rust y en Rattle, la forma en que un programa se frena de golpe ante un error que no sabe manejar. En Rust pasa, por ejemplo, al leer una posición que no existe. En Rattle, un índice fuera de rango o un overflow no esperan a la ejecución: hay que demostrar antes que no pasan. Pero una función sin #[never_panics] ni #[total] igual puede entrar en pánico (con panic! o unwrap, por ejemplo), y en Rattle un pánico mata el proceso sin correr destructores.',
    sources: [guide(199, 206), named(guide(37), 'guía: el dialecto Rust')],
  },
  {
    id: 'contrato',
    term: 'Contrato',
    text: 'Lo que una función declara entre su firma y su cuerpo: qué exige y qué garantiza. En Rattle no es un comentario. Si no está demostrado, el build no da un ejecutable verificado.',
    sources: [guide(52)],
  },
  {
    id: 'requires',
    term: 'requires',
    text: 'La parte del contrato que dice qué tiene que ser cierto antes de llamar a la función. Lo demuestra quien llama. Nada lo chequea mientras el programa corre.',
    sources: [guide(91)],
  },
  {
    id: 'ensures',
    term: 'ensures',
    text: 'La parte del contrato que dice qué vale cuando la función devuelve. Si la función no devuelve nunca, no promete nada.',
    sources: [guide(92)],
  },
  {
    id: 'total',
    term: '#[total]',
    text: 'Una marca que agrega dos promesas: la función no entra en pánico y termina, siempre que ningún hilo se quede sin tiempo de procesador. Como una llamada al sistema puede quedar esperando, el código total no hace entrada ni salida.',
    sources: [guide(94)],
  },
  {
    id: 'demostracion',
    term: 'Demostración',
    text: 'Un razonamiento paso a paso, escrito en un lenguaje que una máquina puede revisar, de que algo vale en todos los casos. No se obtiene corriendo el programa. Cubre solo lo que se afirma: de lo que el contrato no menciona, no dice nada.',
  },
  {
    id: 'antt',
    term: 'AnTT',
    text: 'El asistente de demostraciones de Anthropic. En su lenguaje se escriben los contratos y las demostraciones de Rattle, y su verificador las chequea. Se parece a Agda o a Lean.',
    sources: [guide(5)],
  },
  {
    id: 'verificador',
    term: 'Verificador',
    text: 'El programa que revisa, paso por paso, que una demostración sea válida. Revisar no es buscar: chequea la que le dan. En Rattle lo hace AnTT, y por eso se confía en su núcleo, su elaborador y su cache.',
    sources: [threat(21)],
  },
  {
    id: 'meta',
    term: 'Meta',
    text: 'En inglés, goal. Cada cosa puntual que hay que demostrar. El compilador de Rattle arma la lista de cada función y el build muestra las que quedan abiertas.',
    sources: [guide(147)],
  },
  {
    id: 'tactica',
    term: 'Táctica',
    text: 'Un programa que busca una demostración solo. La guía usa una, `grind_qf`, que busca con igualdades y aritmética. Un crate puede poner una táctica por defecto, que intenta cada meta que nadie demostró a mano. Lo que no resuelve queda para demostrar a mano.',
    sources: [guide(162, 165)],
  },
  {
    id: 'specs',
    term: 'specs/',
    text: 'La carpeta donde un crate define, en AnTT, las palabras que usan sus contratos. Un contrato no puede llamar a una función de Rattle: habla con estas definiciones.',
    sources: [guide(67)],
  },
  {
    id: 'crate',
    term: 'Crate',
    text: 'Un paquete de código, igual que en Rust: una biblioteca o un programa. En Rattle trae además sus especificaciones y sus demostraciones, en carpetas separadas.',
    sources: [guide(9, 17)],
  },
  {
    id: 'mir',
    term: 'MIR',
    text: 'Representación intermedia: la versión simplificada del programa que el compilador arma por dentro, a mitad de camino entre tu código y las instrucciones del procesador. Las demostraciones de Rattle hablan del MIR.',
    sources: [readme(38)],
  },
  {
    id: 'frontend',
    term: 'Front end',
    text: 'La parte del compilador que traduce el código que escribís al MIR. No está demostrado que traduzca bien: en eso se confía.',
    sources: [threat(22)],
  },
  {
    id: 'backend',
    term: 'Backend',
    text: 'La parte del compilador que traduce el MIR a instrucciones del procesador. El de Rattle está verificado: tiene que demostrar que el ejecutable conserva el comportamiento del programa.',
    sources: [readme(38)],
  },
  {
    id: 'x86',
    term: 'x86-64',
    text: 'La familia de procesadores de la mayoría de las PC y servidores. Por ahora Rattle solo genera ejecutables para x86-64 con Linux.',
    sources: [rattleReadme(25)],
  },
  {
    id: 'ejecutable',
    term: 'Ejecutable',
    text: 'El archivo final con instrucciones del procesador, el que el sistema operativo corre. Es lo que de verdad se ejecuta, no tu código fuente.',
  },
  {
    id: 'test-propiedades',
    term: 'Test por propiedades',
    text: 'En vez de escribir casos a mano, das una regla, como "nunca devuelve NaN", y una herramienta la prueba con cientos de entradas al azar, incluidos valores extremos. fast-check en TypeScript y proptest en Rust hacen eso.',
  },
  {
    id: 'zlib',
    term: 'zlib',
    text: 'Un formato de compresión muy usado, por ejemplo en las imágenes PNG. Un flujo zlib tiene 2 bytes de encabezado, los datos comprimidos con el método DEFLATE y 4 bytes finales de control.',
  },
  {
    id: 'checksum',
    term: 'Checksum',
    text: 'Un número corto que se calcula a partir de los datos. Si al descomprimir el número no coincide con el que venía en el flujo, algo se rompió en el camino. El de zlib se llama Adler-32.',
  },
  {
    id: 'buffer',
    term: 'Buffer',
    text: 'Un bloque de memoria de tamaño fijo donde se escriben datos. Si lo que hay que escribir no entra, hay que avisar o conseguir uno más grande.',
  },
  {
    id: 'ensamblador',
    term: 'Ensamblador',
    text: 'Código escrito instrucción por instrucción del procesador. AVX-512 es un grupo de instrucciones que procesan muchos datos a la vez. Puede ser más rápido, y es muy fácil de escribir mal.',
  },
  {
    id: 'codigo-foraneo',
    term: 'Código foráneo',
    text: 'Código en otro lenguaje, como C, que el programa llama. Rattle no puede demostrar nada sobre él: toma su contrato como un axioma.',
    sources: [threat(45)],
  },
  {
    id: 'axioma',
    term: 'Axioma',
    text: 'Algo que se acepta como cierto sin demostrarlo. Si un axioma es falso, todo lo que se apoya en él deja de valer.',
    sources: [guide(187)],
  },
  {
    id: 'twin',
    term: 'Gemelo (twin)',
    text: 'La copia en AnTT de una función de Rattle. Como los contratos no pueden llamar a funciones de Rattle, nombran a su gemelo. No hace falta confiar en él: si no coincidiera con la función, no se podría demostrar.',
    sources: [{ label: 'README de zlib', href: rattleSource('rattle/examples/zlib/README.md', 244, 260) }],
  },
  {
    id: 'bazel',
    term: 'Bazel',
    text: 'La herramienta de build que usan los proyectos de Rattle: armar un crate también lo verifica. Cada crate tiene un archivo `BUILD.bazel` que dice qué es y de qué depende.',
    sources: [guide(17, 30)],
  },
  {
    id: 'borrow-checker',
    term: 'Borrow checker',
    text: 'La parte del compilador que controla quién puede leer o escribir cada dato y hasta cuándo. La regla es la de Rust: cada valor tiene un solo dueño, que lo presta a muchos lectores o a un solo escritor. En Rattle, el compilador usa lo que sabe el borrow checker para resolver las obligaciones de rutina, y no hace falta confiar en él: lo que produce lo chequea AnTT.',
    sources: [named(guide(3), 'guía: dueños y préstamos'), rattleReadme(7), threat(29)],
  },
  {
    id: 'comportamiento-indefinido',
    term: 'Comportamiento indefinido',
    text: 'Operaciones para las que el lenguaje no define qué pasa; en C, por ejemplo, leer memoria que ya se liberó. El programa puede hacer cualquier cosa, y es un origen clásico de fallas de seguridad. En Rattle, "sin comportamiento indefinido" habla del MIR. Los errores de memoria del heap, como ese, los descartan los contratos de la biblioteca estándar, y en esos contratos se confía.',
    sources: [threat(23), details(19)],
  },
];

const ids = new Set(GLOSSARY.map((entry) => entry.id));

export function hasTerm(id: string): boolean {
  return ids.has(id);
}
