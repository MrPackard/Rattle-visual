// La misma raíz que `roots::root` de Rattle, en TypeScript. Los tipos dicen
// `number`, y NaN e Infinity también son `number`, así que el compilador no avisa nada.
export function root(a: number, b: number, c: number): number | undefined {
  const discriminant = b * b - 4 * a * c;
  if (discriminant < 0) {
    return undefined;
  }
  return (Math.sqrt(discriminant) - b) / (2 * a);
}
