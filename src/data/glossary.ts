// Las palabras que la página no da por sabidas. Cada una se puede tocar en el texto
// y abre su definición. Lo que es propio de Rattle lleva la fuente oficial; el resto
// es vocabulario general de programación. El texto entre `acentos graves` se muestra como código.
import type { Localized } from '../lib/locale';
import { rattleSource } from '../lib/sources';

export interface GlossarySource {
  label: Localized;
  href: string;
}

export interface GlossaryEntry {
  id: string;
  term: Localized;
  text: Localized;
  /** Las fuentes oficiales de lo que la definición dice de Rattle. Sin fuentes, es vocabulario general. */
  sources?: readonly GlossarySource[];
}

const guide = (from: number, to?: number): GlossarySource => ({
  label: { es: 'guía de Rattle', en: 'Rattle guide' },
  href: rattleSource('rattle/docs/GUIDE.md', from, to),
});
const readme = (line: number): GlossarySource => ({ label: { es: 'README de Rattle', en: "Rattle's README" }, href: rattleSource('README.md', line) });
const rattleReadme = (line: number): GlossarySource => ({ label: { es: 'README de rattle/', en: 'rattle/ README' }, href: rattleSource('rattle/README.md', line) });
const threat = (line: number): GlossarySource => ({
  label: { es: 'modelo de amenazas', en: 'threat model' },
  href: rattleSource('rattle/docs/THREAT_MODEL.md', line),
});
const details = (line: number): GlossarySource => ({
  label: { es: 'detalles del modelo de amenazas', en: 'threat model details' },
  href: rattleSource('rattle/docs/THREAT_MODEL_DETAILS.md', line),
});
/** La misma fuente con otro nombre, para cuando una palabra cita dos lugares del mismo documento. */
const named = (source: GlossarySource, label: Localized): GlossarySource => ({ ...source, label });

export const GLOSSARY: readonly GlossaryEntry[] = [
  {
    id: 'float',
    term: { es: 'Float (f64)', en: 'Float (f64)' },
    text: { es: 'La forma en que la computadora guarda números con decimales: 64 bits, unos 16 dígitos de precisión y un rango enorme, hasta cerca de 1,8 × 10³⁰⁸. Es `f64` en Rust y en Rattle, y `number` en TypeScript. No es exacto: muchas cuentas se redondean.', en: "How a computer stores numbers with decimals: 64 bits, about 16 digits of precision and a huge range, up to about 1.8 × 10³⁰⁸. It's `f64` in Rust and Rattle, and `number` in TypeScript. It isn't exact: many operations round." },
  },
  {
    id: 'nan',
    term: { es: 'NaN', en: 'NaN' },
    text: { es: 'Sigla de "not a number". Un valor especial de los floats que significa "esta cuenta no tiene respuesta", como 0 ÷ 0 o ∞ − ∞. Se contagia: sumar, restar, multiplicar o dividir con un NaN da NaN. Y preguntar si un NaN es menor, mayor o igual a algo da falso.', en: 'Short for "not a number". A special float value that means "this operation has no answer", like 0 ÷ 0 or ∞ − ∞. It spreads: adding, subtracting, multiplying or dividing with a NaN gives NaN. And asking whether a NaN is less than, greater than or equal to anything gives false.' },
  },
  {
    id: 'infinito',
    term: { es: 'Infinito (∞)', en: 'Infinity (∞)' },
    text: { es: 'Otro valor especial de los floats. Aparece cuando un resultado se pasa del número más grande que entra en un `f64`, o al dividir por cero algo que no es cero. Es un valor válido para el lenguaje, pero casi nunca es lo que querías.', en: "Another special float value. It appears when a result is larger than the largest number an `f64` can hold, or when something other than zero is divided by zero. It's a valid value to the language, but almost never what you wanted." },
  },
  {
    id: 'ieee754',
    term: { es: 'IEEE 754', en: 'IEEE 754' },
    text: { es: 'La norma que define cómo se guardan y cómo se redondean los floats. Gracias a ella, la misma suma da el mismo resultado en casi todos los lenguajes y procesadores.', en: 'The standard that defines how floats are stored and rounded. Thanks to it, the same sum gives the same result in almost every language and processor.' },
  },
  {
    id: 'overflow',
    term: { es: 'Overflow', en: 'Overflow' },
    text: { es: 'Desborde: el resultado no entra en el tipo. Con enteros, 255 + 1 no existe en un `u8`. Con floats, el resultado pasa a ser infinito.', en: "The result doesn't fit in the type. With integers, 255 + 1 doesn't exist in a `u8`. With floats, the result becomes infinity." },
  },
  {
    id: 'panico',
    term: { es: 'Pánico', en: 'Panic' },
    text: { es: 'En Rust y en Rattle, la forma en que un programa se frena de golpe ante un error que no sabe manejar. En Rust pasa, por ejemplo, al leer una posición que no existe. En Rattle, un índice fuera de rango o un overflow no esperan a la ejecución: hay que demostrar antes que no pasan. Pero una función sin #[never_panics] ni #[total] igual puede entrar en pánico (con panic! o unwrap, por ejemplo), y en Rattle un pánico mata el proceso sin correr destructores.', en: "In Rust and in Rattle, how a program stops dead at an error it can't handle. In Rust it happens, for example, when reading a position that doesn't exist. In Rattle, an out-of-bounds index or an overflow doesn't wait until run time: you have to prove beforehand that it can't happen. But a function without #[never_panics] or #[total] can still panic (with panic! or unwrap, for example), and in Rattle a panic kills the process without running destructors." },
    sources: [
      guide(199, 206),
      named(guide(90, 94), { es: 'guía: qué promete cada marca', en: 'guide: what each attribute promises' }),
      named(guide(236), { es: 'guía: un pánico mata el proceso', en: 'guide: a panic kills the process' }),
      named(guide(37), { es: 'guía: el dialecto Rust', en: 'guide: the Rust dialect' })],
  },
  {
    id: 'contrato',
    term: { es: 'Contrato', en: 'Contract' },
    text: { es: 'Lo que una función declara entre su firma y su cuerpo: qué exige y qué garantiza. En Rattle no es un comentario. Si no está demostrado, el build no da un ejecutable verificado.', en: "What a function declares between its signature and its body: what it requires and what it guarantees. In Rattle it isn't a comment. If it isn't proven, the build doesn't give you a verified executable." },
    sources: [guide(52)],
  },
  {
    id: 'requires',
    term: { es: 'requires', en: 'requires' },
    text: { es: 'La parte del contrato que dice qué tiene que ser cierto antes de llamar a la función. Lo demuestra quien llama. Nada lo chequea mientras el programa corre.', en: 'The part of the contract that says what must be true before the function is called. The caller proves it. Nothing checks it while the program runs.' },
    sources: [guide(91)],
  },
  {
    id: 'ensures',
    term: { es: 'ensures', en: 'ensures' },
    text: { es: 'La parte del contrato que dice qué vale cuando la función devuelve. Si la función no devuelve nunca, no promete nada.', en: 'The part of the contract that says what holds when the function returns. If the function never returns, it promises nothing.' },
    sources: [guide(92)],
  },
  {
    id: 'total',
    term: { es: '#[total]', en: '#[total]' },
    text: { es: 'Una marca que agrega dos promesas: la función no entra en pánico y termina, siempre que ningún hilo se quede sin tiempo de procesador. Como una llamada al sistema puede quedar esperando, el código total no hace entrada ni salida.', en: "An attribute that adds two promises: the function doesn't panic, and it terminates as long as no thread is starved of processor time. Since a system call may block, total code does no input or output." },
    sources: [guide(94)],
  },
  {
    id: 'demostracion',
    term: { es: 'Demostración', en: 'Proof' },
    text: { es: 'Un razonamiento paso a paso, escrito en un lenguaje que una máquina puede revisar, de que algo vale en todos los casos. No se obtiene corriendo el programa. Cubre solo lo que se afirma: de lo que el contrato no menciona, no dice nada.', en: "Step-by-step reasoning, written in a language a machine can check, that something holds in every case. You don't get it by running the program. It only covers what is stated: about anything the contract doesn't mention, it says nothing." },
  },
  {
    id: 'antt',
    term: { es: 'AnTT', en: 'AnTT' },
    text: { es: 'El asistente de demostraciones de Anthropic. En su lenguaje se escriben los contratos y las demostraciones de Rattle, y su verificador las chequea. Se parece a Agda o a Lean.', en: "Anthropic's proof assistant. Rattle's contracts and proofs are written in its language, and its checker checks them. It is similar to Agda or Lean." },
    sources: [guide(5)],
  },
  {
    id: 'verificador',
    term: { es: 'Verificador', en: 'Checker' },
    text: { es: 'El programa que revisa, paso por paso, que una demostración sea válida. Revisar no es buscar: chequea la que le dan. En Rattle lo hace AnTT, y por eso se confía en su núcleo, su elaborador y su cache.', en: "The program that goes over a proof, step by step, to see that it's valid. Checking isn't searching: it checks the proof it is given. In Rattle that's AnTT, which is why its kernel, elaborator and cache are trusted." },
    sources: [threat(21)],
  },
  {
    id: 'meta',
    term: { es: 'Meta', en: 'Goal' },
    text: { es: 'En inglés, goal. Cada cosa puntual que hay que demostrar. El compilador de Rattle arma la lista de cada función y el build muestra las que quedan abiertas.', en: "Each specific thing that has to be proven. Rattle's compiler builds the list for each function, and the build prints the ones that are still open." },
    sources: [guide(147)],
  },
  {
    id: 'tactica',
    term: { es: 'Táctica', en: 'Tactic' },
    text: { es: 'Un programa que busca una demostración solo. La guía usa una, `grind_qf`, que busca con igualdades y aritmética. Un crate puede poner una táctica por defecto, que intenta cada meta que nadie demostró a mano. Lo que no resuelve queda para demostrar a mano.', en: "A program that searches for a proof on its own. The guide uses one, `grind_qf`, which searches using equalities and arithmetic. A crate can set a default tactic, which tries every goal that nobody has proven by hand. What it can't solve is left to prove by hand." },
    sources: [guide(162, 165)],
  },
  {
    id: 'specs',
    term: { es: 'specs/', en: 'specs/' },
    text: { es: 'La carpeta donde un crate define, en AnTT, las palabras que usan sus contratos. Un contrato no puede llamar a una función de Rattle: habla con estas definiciones.', en: "The folder where a crate defines, in AnTT, the words its contracts use. A contract can't call a Rattle function: it talks in terms of these definitions." },
    sources: [guide(67)],
  },
  {
    id: 'crate',
    term: { es: 'Crate', en: 'Crate' },
    text: { es: 'Un paquete de código, igual que en Rust: una biblioteca o un programa. En Rattle trae además sus especificaciones y sus demostraciones, en carpetas separadas.', en: 'A package of code, as in Rust: a library or a program. In Rattle it also holds its specifications and its proofs, in separate folders.' },
    sources: [guide(9, 17)],
  },
  {
    id: 'mir',
    term: { es: 'MIR', en: 'MIR' },
    text: { es: 'Representación intermedia: la versión simplificada del programa que el compilador arma por dentro, a mitad de camino entre tu código y las instrucciones del procesador. Las demostraciones de Rattle hablan del MIR.', en: "Intermediate representation: the simplified version of the program that the compiler builds internally, halfway between your code and the processor's instructions. Rattle's proofs are about MIR." },
    sources: [readme(38)],
  },
  {
    id: 'frontend',
    term: { es: 'Front end', en: 'Front end' },
    text: { es: 'La parte del compilador que traduce el código que escribís al MIR. No está demostrado que traduzca bien: en eso se confía.', en: "The part of the compiler that translates the code you write into MIR. It isn't proven to translate correctly: that is trusted." },
    sources: [threat(22)],
  },
  {
    id: 'backend',
    term: { es: 'Backend', en: 'Backend' },
    text: { es: 'La parte del compilador que traduce el MIR a instrucciones del procesador. El de Rattle está verificado: tiene que demostrar que el ejecutable conserva el comportamiento del programa.', en: "The part of the compiler that translates MIR into processor instructions. Rattle's is verified: it has to prove that the executable preserves the program's behavior." },
    sources: [readme(38)],
  },
  {
    id: 'x86',
    term: { es: 'x86-64', en: 'x86-64' },
    text: { es: 'La familia de procesadores de la mayoría de las PC y servidores. Por ahora Rattle solo genera ejecutables para x86-64 con Linux.', en: 'The processor family in most PCs and servers. For now, Rattle only generates executables for x86-64 Linux.' },
    sources: [rattleReadme(25)],
  },
  {
    id: 'ejecutable',
    term: { es: 'Ejecutable', en: 'Executable' },
    text: { es: 'El archivo final con instrucciones del procesador, el que el sistema operativo corre. Es lo que de verdad se ejecuta, no tu código fuente.', en: 'The final file of processor instructions, the one the operating system runs. It is what actually runs, not your source code.' },
  },
  {
    id: 'test-propiedades',
    term: { es: 'Test por propiedades', en: 'Property-based test' },
    text: { es: 'En vez de escribir casos a mano, das una regla, como "nunca devuelve NaN", y una herramienta la prueba con cientos de entradas al azar, incluidos valores extremos. fast-check en TypeScript y proptest en Rust hacen eso.', en: 'Instead of writing cases by hand, you give a rule, such as "it never returns NaN", and a tool tries it on hundreds of random inputs, including extreme values. fast-check in TypeScript and proptest in Rust do this.' },
  },
  {
    id: 'zlib',
    term: { es: 'zlib', en: 'zlib' },
    text: { es: 'Un formato de compresión muy usado, por ejemplo en las imágenes PNG. Un flujo zlib tiene 2 bytes de encabezado, los datos comprimidos con el método DEFLATE y 4 bytes finales de control.', en: 'A widely used compression format, found in PNG images, for example. A zlib stream has a 2-byte header, the data compressed with the DEFLATE method, and 4 final check bytes.' },
  },
  {
    id: 'checksum',
    term: { es: 'Checksum', en: 'Checksum' },
    text: { es: 'Un número corto que se calcula a partir de los datos. Si al descomprimir el número no coincide con el que venía en el flujo, algo se rompió en el camino. El de zlib se llama Adler-32.', en: "A short number computed from the data. If the number doesn't match the one in the stream after decompressing, something broke along the way. zlib's is called Adler-32." },
  },
  {
    id: 'buffer',
    term: { es: 'Buffer', en: 'Buffer' },
    text: { es: 'Un bloque de memoria de tamaño fijo donde se escriben datos. Si lo que hay que escribir no entra, hay que avisar o conseguir uno más grande.', en: "A fixed-size block of memory where data is written. If what has to be written doesn't fit, you have to report it or get a bigger one." },
  },
  {
    id: 'ensamblador',
    term: { es: 'Ensamblador', en: 'Assembly' },
    text: { es: 'Código escrito instrucción por instrucción del procesador. AVX-512 es un grupo de instrucciones que procesan muchos datos a la vez. Puede ser más rápido, y es muy fácil de escribir mal.', en: 'Code written one processor instruction at a time. AVX-512 is a set of instructions that process a lot of data at once. It can be faster, and it is very easy to get wrong.' },
  },
  {
    id: 'codigo-foraneo',
    term: { es: 'Código foráneo', en: 'Foreign code' },
    text: { es: 'Código en otro lenguaje, como C, que el programa llama. Rattle no puede demostrar nada sobre él: toma su contrato como un axioma.', en: "Code in another language, such as C, that the program calls. Rattle can't prove anything about it: it takes its contract as an axiom." },
    sources: [threat(45)],
  },
  {
    id: 'axioma',
    term: { es: 'Axioma', en: 'Axiom' },
    text: { es: 'Algo que se acepta como cierto sin demostrarlo. Si un axioma es falso, todo lo que se apoya en él deja de valer.', en: 'Something accepted as true without a proof. If an axiom is false, everything that rests on it stops holding.' },
    sources: [guide(187)],
  },
  {
    id: 'twin',
    term: { es: 'Gemelo (twin)', en: 'Twin' },
    text: { es: 'La copia en AnTT de una función de Rattle. Como los contratos no pueden llamar a funciones de Rattle, nombran a su gemelo. No hace falta confiar en él: si no coincidiera con la función, no se podría demostrar.', en: "The copy in AnTT of a Rattle function. Since contracts can't call Rattle functions, they refer to its twin. You don't have to trust it: if it didn't match the function, the proof wouldn't go through." },
    sources: [{ label: { es: 'README de zlib', en: 'zlib README' }, href: rattleSource('rattle/examples/zlib/README.md', 244, 260) }],
  },
  {
    id: 'bazel',
    term: { es: 'Bazel', en: 'Bazel' },
    text: { es: 'La herramienta de build que usan los proyectos de Rattle: armar un crate también lo verifica. Cada crate tiene un archivo `BUILD.bazel` que dice qué es y de qué depende.', en: 'The build tool that Rattle projects use: building a crate also verifies it. Each crate has a `BUILD.bazel` file that says what it is and what it depends on.' },
    sources: [guide(17, 30)],
  },
  {
    id: 'borrow-checker',
    term: { es: 'Borrow checker', en: 'Borrow checker' },
    text: { es: 'La parte del compilador que controla quién puede leer o escribir cada dato y hasta cuándo. La regla es la de Rust: cada valor tiene un solo dueño, que lo presta a muchos lectores o a un solo escritor. En Rattle, el compilador usa lo que sabe el borrow checker para resolver las obligaciones de rutina, y no hace falta confiar en él: lo que produce lo chequea AnTT.', en: "The part of the compiler that tracks who can read or write each piece of data, and for how long. The rule is Rust's: each value has a single owner, who lends it to many readers or to one writer. In Rattle, the compiler uses what the borrow checker knows to discharge the routine obligations, and you don't have to trust it: AnTT checks what it produces." },
    sources: [named(guide(3), { es: 'guía: dueños y préstamos', en: 'guide: owners and borrows' }), rattleReadme(7), threat(29)],
  },
  {
    id: 'comportamiento-indefinido',
    term: { es: 'Comportamiento indefinido', en: 'Undefined behavior' },
    text: { es: 'Operaciones para las que el lenguaje no define qué pasa; en C, por ejemplo, leer memoria que ya se liberó. El programa puede hacer cualquier cosa, y es un origen clásico de fallas de seguridad. En Rattle, "sin comportamiento indefinido" habla del MIR. Los errores de memoria del heap, como ese, los descartan los contratos de la biblioteca estándar, y en esos contratos se confía.', en: 'Operations whose outcome the language doesn\'t define; in C, for example, reading memory that was already freed. The program can do anything, and it is a classic source of security flaws. In Rattle, "no undefined behavior" is about MIR. Heap memory errors, like that one, are ruled out by the standard library\'s contracts, and those contracts are trusted.' },
    sources: [threat(23), details(19)],
  },
];

const ids = new Set(GLOSSARY.map((entry) => entry.id));

export function hasTerm(id: string): boolean {
  return ids.has(id);
}
