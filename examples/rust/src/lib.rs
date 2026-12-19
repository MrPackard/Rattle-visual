//! La misma raíz que `roots::root` de Rattle, escrita en Rust sin contrato.
//! Compila sin advertencias, y los tests de `tests/raiz.rs` muestran qué devuelve
//! con las entradas que Rattle no deja pasar.

pub fn root(a: f64, b: f64, c: f64) -> Option<f64> {
    let discriminant = b * b - 4.0 * a * c;
    if discriminant < 0.0 {
        return None;
    }
    Some((discriminant.sqrt() - b) / (2.0 * a))
}
