# Reglas para agentes que escriben en este repo

Rattle salió el 18/12/2026 y ningún modelo lo conoce de memoria. Todo lo que diga la página sobre Rattle tiene que salir del repo oficial.

- **Fuente única:** https://github.com/anthropics/rattle en el commit de `snippets/manifest.json`. Docs útiles: `README.md`, `rattle/docs/GUIDE.md`, `rattle/docs/THREAT_MODEL.md`, `rattle/examples/zlib/README.md`, `rattle/tests/programs/README.md`, `rattle/tests/programs/variants.sh`.
- **Nunca inventes sintaxis de Rattle.** Todo fragmento va en `snippets/rattle/`, registrado en `snippets/manifest.json` con archivo y líneas, y copiado sin cambios. `npm run check:snippets` tiene que pasar.
- **Cada afirmación técnica lleva fuente:** un link al archivo y las líneas del repo en el commit fijado. Si no encontrás la fuente, no lo escribas.
- **"No compila" solo con evidencia:** un caso en `variants.sh` (`fails ...`) o una salida real del compilador guardada en `docs/outputs/`.
- **Rust y TypeScript se ejecutan:** cada ejemplo comparativo tiene un test que corre en CI y muestra lo que la página dice que pasa.
- **Lo interactivo no simula Rattle:** Rattle no corre en la página. Lo que un elemento interactivo calcula en el navegador vive en `src/lib/` o `src/data/` con un test que corre en CI (`npm run test:site`), y la página dice qué calcula el navegador y qué sale de leer el repo. Las líneas de Rattle que muestra salen de los fragmentos registrados, no se reescriben.
- **Comparar ideas, no código línea a línea.** Mostrar dónde aparece el error en cada lenguaje: en ejecución, en un test, o antes de compilar.
- **Dos idiomas:** todo texto va en español y en inglés, uno al lado del otro: `t('…', '…')` en los componentes, `{ es, en }` en `src/data/`, o las dos ramas de `locale === 'en'` si lleva links o palabras del glosario. El inglés usa las palabras de los docs oficiales (goal, twin, foreign code). `npm run build && npm run check:locales` tiene que pasar. Un cambio en `README.md` va también en `README.es.md`.
- **Tono:** español rioplatense e inglés simple, claro, sin vender la verificación como magia. Incluir siempre lo que no garantiza.
- **Alcance:** una página, en dos idiomas, y tres ejemplos. Ideas nuevas van a `docs/IDEAS.md`, no a la página.
