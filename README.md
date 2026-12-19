# Rattle, explicado

Una página que explica [Rattle](https://github.com/anthropics/rattle), el lenguaje de Anthropic con contratos demostrados, para quien viene de Rust o TypeScript.

La idea central: un test prueba algunos casos, y un contrato demostrado cubre todos. La página lo muestra con tres ejemplos:

1. **La raíz cuadrática:** no hay ejecutable verificado si no demostrás que ninguna operación con floats da NaN, y para eso hace falta `a ≠ 0`.
2. **zlib:** una especificación chica y tres implementaciones que demuestran lo mismo.
3. **Los límites:** lo que "demostrado" no garantiza.

> Proyecto independiente, sin relación con Anthropic. Rattle es una vista previa de investigación.

## Cómo se verifica el contenido

- Cada fragmento de Rattle se copia sin cambios del repo oficial, en un commit fijo. `npm run check:snippets` lo comprueba y corre en CI.
- Los casos de "esto no compila" salen de las pruebas que el propio repo de Rattle corre (`rattle/tests/programs/variants.sh`).
- Los ejemplos en Rust y TypeScript se ejecutan en CI.

Ver [docs/PLAN.md](docs/PLAN.md) para el plan completo y [AGENTS.md](AGENTS.md) para las reglas que siguen los agentes que escriben contenido.

## Diseño

El estilo sale de un diseño hecho en Claude Design: fondo negro, verde ácido para lo demostrado y naranja para lo que falla en ejecución. Las tipografías (Unbounded, Inter y JetBrains Mono) se sirven desde el propio sitio. `public/og.png`, la imagen que muestran LinkedIn y otras redes, se genera con `npm run og`.

## Desarrollo

```powershell
npm install
npm run dev            # http://localhost:4321/Rattle-visual/
npm run check:snippets # fragmentos de Rattle contra el repo oficial
npm run test:ts        # ejemplos de TypeScript
npm run test:rust      # ejemplos de Rust (necesita cargo)
npm run og             # regenera public/og.png
```

## Publicar

1. Hacer público el repo.
2. En Settings > Pages, elegir **GitHub Actions** como fuente.
3. Correr el workflow "Publicar en GitHub Pages", o pushear a `main`. Mientras el repo sea privado, el workflow no hace nada.

## Licencia

Apache 2.0. Los fragmentos de Rattle son de Anthropic PBC, también bajo Apache 2.0; ver [NOTICE](NOTICE).
