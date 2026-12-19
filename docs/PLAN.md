# Plan

## Objetivo

Una página publicable que explique Rattle a devs de Rust y TypeScript, y que le sirva a su autor para entenderlo. La teoría la redactan agentes a partir del repo oficial, con fuente en cada afirmación.

## Alcance

Una página, tres ejemplos, en español:

1. **Raíz cuadrática** (`rattle/tests/programs/quadratic`). Rattle exige probar `a ≠ 0` y que el resultado no sea NaN. Si se quita el chequeo, la prueba falla con "asks for `IsNonzero a`" (`variants.sh`). En Rust el mismo código compila y da `NaN` o `inf` en ejecución; en TypeScript, igual.
2. **zlib** (`rattle/examples/zlib`). La especificación es un decodificador de referencia de unas 500 líneas, y tres implementaciones demuestran el mismo contrato. La ida y vuelta sale de los contratos, sin prueba a mano. Comparación: tests por propiedades con fast-check (TypeScript) y proptest o tests en Rust.
3. **Límites.** El contrato de `decompress` permite `TooSmall` para cualquier flujo corrupto. El front end y el modelo de x86 y Linux se confían, no se demuestran (`rattle/docs/THREAT_MODEL.md`).

Antes de los ejemplos, un gráfico de niveles de garantía: dialecto Rust (solo seguridad), contratos, `#[total]`, y la cadena hasta el ejecutable x86.

## Quién hace qué

- **Fable:** redacción de las explicaciones, leyendo solo el repo oficial (ver `AGENTS.md`).
- **Claude Design:** lo visual (diagramas, gráfico de garantías, imagen para LinkedIn).
- **Claude Code:** implementación, ejemplos ejecutables y verificación.

## Verificación

### Camino A (base, sin compilar Rattle)

- Fragmentos de Rattle copiados sin cambios de un commit fijo; `npm run check:snippets` en CI.
- Casos que no compilan tomados de `variants.sh`.
- Ejemplos de Rust y TypeScript ejecutados en CI.

El sitio se publica con este camino.

### Camino B (opcional, en la PC del autor)

Sirve para mostrar salidas reales del compilador. No hay binario de Rattle ya armado: hay que armarlo desde el código.

Requisitos (README de Rattle): Linux x86-64 con AVX2, 32 GiB de memoria, unos 10 GB de disco, rustup, gcc, Bazelisk como `bazel`, Bash 4.4 o más. Tarda de 4 a 6 horas con 12 núcleos.

En Windows:

1. Instalar WSL2 con Ubuntu: `wsl --install -d Ubuntu`.
2. WSL2 usa la mitad de la RAM por defecto. Crear `%UserProfile%\.wslconfig`:
   ```ini
   [wsl2]
   memory=28GB
   swap=16GB
   processors=<todos tus núcleos lógicos>
   ```
   y reiniciar con `wsl --shutdown`. Ojo: 28 GB quedan por debajo de los 32 GiB que pide el bootstrap; el swap puede compensar, pero ninguna fuente lo garantiza.
3. Trabajar dentro del sistema de archivos de Linux (`~/`), no en `/mnt/c`, que es mucho más lento.
4. Dentro de Ubuntu: instalar rustup, gcc y Bazelisk; clonar `anthropics/rattle`; en `rattle/`, correr `(cd ../antt && rustup target add x86_64-unknown-linux-musl)` y `./bootstrap.sh`.
5. Primer objetivo: `bazel build //examples/exprc/cli` y `echo '1 2 add 7 mul neg' | bazel-bin/examples/exprc/cli/cli > program && chmod +x program && ./program`, que tiene que imprimir `-21`.
6. Después: compilar `//tests/programs/quadratic` y su variante sin el chequeo de `a`, y guardar las salidas en `docs/outputs/`.

## Criterio de "publicable"

- Los tres ejemplos completos, cada afirmación con fuente.
- CI en verde: fragmentos, build y ejemplos de Rust y TypeScript.
- Aviso de proyecto independiente y NOTICE de Apache 2.0.
- Se ve bien en celular. Imagen para compartir en LinkedIn.
- Hacer público el repo y activar GitHub Pages: decisión del autor, al final.

## PRs

1. Base del sitio, verificación de fragmentos y CI.
2. Ejemplo 1.
3. Ejemplo 2.
4. Ejemplo 3 y gráfico de niveles.
5. Cierre: README, imagen para LinkedIn, revisión final.
