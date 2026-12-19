# Ideas que no están en la página

La página tiene un alcance fijo: una página y tres ejemplos (ver `AGENTS.md`). Lo que no entra queda anotado acá.

## Para entender mejor

- **Salidas reales del compilador.** Compilar Rattle (camino B de `docs/PLAN.md`) y guardar en `docs/outputs/` lo que imprime el build cuando queda una meta abierta. Hoy la página muestra las doce metas de `root` leyendo el registro de `proofs/Root.antt`; con una salida real se podría mostrar también "lo que se sabe en ese punto", que el build imprime junto a cada meta (`GUIDE.md`, línea 147).
- **Tu primer contrato.** Un ejercicio guiado con el ejemplo `max` de la guía: completar el `ensures` y ver qué metas quedan. Necesita salidas reales del compilador para no inventar nada.
- **El dialecto Rust.** Mostrar un programa sin contratos al que Rattle le demuestra seguridad de memoria (`rattle/tests/dialect`). Sería un cuarto ejemplo.
- **Enteros.** La raíz usa floats. Un ejemplo con `overflow_add` o `nonzero_div` mostraría las metas de enteros, que son las que más se cruza quien viene de Rust.
- **El modelo de la máquina por dentro.** Qué supone exactamente de x86 y de Linux (`THREAT_MODEL.md`, líneas 31 a 41), con un caso concreto de algo que el modelo no cubre.

## Para compartir

- **Un link por elemento.** Hoy solo el paso a paso de la raíz guarda su estado en la URL (`?a=&b=&c=`). El laboratorio de bytes y el juego de variantes podrían hacer lo mismo.
- **Imágenes por sección** para redes, además de `public/og.png`.
- **Versión en inglés.**

## Técnicas

- **Chequeo de tipos en CI** (`astro check` o `tsc`). Hoy nada chequea tipos al construir: ni los scripts de los componentes ni `src/lib/`. Sumarlo pide agregar `typescript` y `@astrojs/check` a las dependencias. Con eso la página podría volver a decir que el ejemplo de TypeScript "compila sin advertencias" con un test que lo muestre.
- **Tests de navegador** (Playwright) para los elementos interactivos: teclado, celular y movimiento reducido. La lógica ya tiene tests unitarios en `src/lib/` y `src/data/`.
