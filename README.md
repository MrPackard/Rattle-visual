# Rattle, explicado

Una página que explica [Rattle](https://github.com/anthropics/rattle), el lenguaje de Anthropic con contratos demostrados, para quien viene de Rust o TypeScript.

La idea central: un test prueba algunos casos, y un contrato demostrado cubre todos. La página lo muestra con tres ejemplos:

1. **La raíz cuadrática:** Rattle no compila si no probás que no dividís por cero.
2. **zlib:** una especificación chica y tres implementaciones que demuestran lo mismo.
3. **Los límites:** lo que "demostrado" no garantiza.

> Proyecto independiente, sin relación con Anthropic. Rattle es una vista previa de investigación.

## Cómo se verifica el contenido

- Cada fragmento de Rattle se copia sin cambios del repo oficial, en un commit fijo. `npm run check:snippets` lo comprueba y corre en CI.
- Los casos de "esto no compila" salen de las pruebas que el propio repo de Rattle corre (`rattle/tests/programs/variants.sh`).
- Los ejemplos en Rust y TypeScript se ejecutan en CI.

Ver [docs/PLAN.md](docs/PLAN.md) para el plan completo y [AGENTS.md](AGENTS.md) para las reglas que siguen los agentes que escriben contenido.

## Desarrollo

```powershell
npm install
npm run dev            # http://localhost:4321/rattle-visual/
npm run check:snippets
```

## Licencia

Apache 2.0. Los fragmentos de Rattle son de Anthropic PBC, también bajo Apache 2.0; ver [NOTICE](NOTICE).
