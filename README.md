# Rattle, explicado

Una página interactiva que explica [Rattle](https://github.com/anthropics/rattle), el lenguaje de Anthropic con contratos demostrados. Está pensada para quien programa, aunque no sepa nada de bajo nivel ni de demostraciones formales.

**La página es el producto: no hace falta clonar ni instalar nada para leerla.** Cuando esté publicada va a estar en https://mrpackard.github.io/Rattle-visual/ (ver [Publicar](#publicar)). Este repo es el taller: el código de la página y la evidencia de lo que afirma.

> Proyecto independiente, sin relación con Anthropic. Rattle es una vista previa de investigación.

## Qué hay en la página

La idea central: un test prueba algunos casos, y un contrato demostrado cubre todos. Tres ejemplos, cada uno con cosas para tocar:

0. **Cómo funciona:** el camino del código a tu máquina, con lo que está demostrado y lo que se confía en cada tramo.
1. **La raíz cuadrática:** un mapa de entradas reales que muestra dónde aparece NaN, la fórmula paso a paso con tus números, el contrato traducido cláusula por cláusula, las doce metas que deja el código, los archivos del ejemplo y un juego con los cambios que el repo de Rattle usa para romper su propio código.
2. **zlib:** una especificación chica y tres implementaciones que demuestran lo mismo, con un laboratorio para armar un flujo, romperle un byte y ver en qué paso lo rechaza el decodificador.
3. **Los límites:** lo que "demostrado" no garantiza, con una tabla de lo que permite el contrato de `decompress`.

Las palabras técnicas se pueden tocar y abren su definición. Todas están en el glosario del final.

## Para qué sirve este repo

Nadie tiene que bajarlo para leer la página. Sirve para tres cosas:

- **Revisar que la página no inventa nada.** Rattle es nuevo y los modelos no lo conocen de memoria. Cada fragmento de Rattle está copiado del repo oficial en un commit fijo, cada afirmación técnica lleva un link al archivo y la línea, y CI lo comprueba.
- **Correr las comparaciones.** Lo que la página dice de Rust y de TypeScript sale de tests que están en `examples/` y corren en CI.
- **Cambiarla o reusarla.** Apache 2.0.

## Cómo se verifica el contenido

- Cada fragmento de Rattle se copia sin cambios del repo oficial, en un commit fijo. `npm run check:snippets` lo comprueba y corre en CI. También comprueba la cantidad de líneas de los archivos que la página cuenta.
- Los casos de "esto no demuestra" salen de las pruebas que el propio repo de Rattle corre (`rattle/tests/programs/variants.sh`). La página los lee de ese script al compilar.
- Los ejemplos en Rust y TypeScript se ejecutan en CI.
- Rattle no corre en la página. Las cuentas de los elementos interactivos las hace el navegador con TypeScript, y esa lógica está en `src/lib/` y `src/data/` con tests que corren en CI (`npm run test:site`). La página aclara en cada caso qué calcula el navegador y qué sale de leer el repo de Rattle.

Ver [docs/PLAN.md](docs/PLAN.md) para el plan, [AGENTS.md](AGENTS.md) para las reglas que siguen los agentes que escriben contenido y [docs/IDEAS.md](docs/IDEAS.md) para lo que quedó afuera.

## Diseño

El estilo sale de un diseño hecho en Claude Design: fondo negro, verde ácido para lo demostrado y naranja para lo que falla en ejecución. Las tipografías (Unbounded, Inter y JetBrains Mono) se sirven desde el propio sitio. `public/og.png`, la imagen que muestran LinkedIn y otras redes, se genera con `npm run og`.

## Desarrollo

```powershell
npm install
npm run dev            # http://localhost:4321/Rattle-visual/
npm run check:snippets # fragmentos de Rattle contra el repo oficial
npm run test:ts        # ejemplos de TypeScript
npm run test:site      # lógica de los elementos interactivos
npm run test:rust      # ejemplos de Rust (necesita cargo)
npm run og             # regenera public/og.png
```

## Publicar

1. Hacer público el repo.
2. En Settings > Pages, elegir **GitHub Actions** como fuente.
3. Correr el workflow "Publicar en GitHub Pages", o pushear a `main`. Mientras el repo sea privado, el workflow no hace nada.
4. En la portada del repo, en About, poner la dirección de la página como sitio web. Quien llegue al repo va primero a la página.

## Licencia

Apache 2.0. Los fragmentos de Rattle son de Anthropic PBC, también bajo Apache 2.0; ver [NOTICE](NOTICE).
