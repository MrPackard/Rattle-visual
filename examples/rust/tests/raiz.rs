use ejemplos::root;

/// El caso feliz: x² - 5x + 6 tiene raíz 3. Es el mismo caso que usa el `main` de Rattle.
#[test]
fn el_caso_feliz_pasa() {
    assert_eq!(root(1.0, -5.0, 6.0), Some(3.0));
}

/// Sin discriminante real, devuelve None: esto sí lo maneja el código.
#[test]
fn sin_raiz_real_devuelve_none() {
    assert_eq!(root(1.0, 0.0, 1.0), None);
}

/// Con a = 0 divide por cero. Rust no paniquea con floats: devuelve NaN.
#[test]
fn con_a_cero_devuelve_nan() {
    assert!(root(0.0, 2.0, 1.0).unwrap().is_nan());
}

/// Con a = 0 y otro b, el resultado es infinito.
#[test]
fn con_a_cero_puede_dar_infinito() {
    assert_eq!(root(0.0, -2.0, 1.0), Some(f64::INFINITY));
}

/// Con números enormes, b·b y 4·a·c se van a infinito, y ∞ - ∞ es NaN.
/// La comparación NaN < 0 da falso, así que el código no lo ve venir.
#[test]
fn con_numeros_enormes_devuelve_nan() {
    assert!(root(1e200, 1e200, 1e200).unwrap().is_nan());
}

/// El contraejemplo que fast-check encuentra en TypeScript: 4·a se va a -∞, y -∞ · 0 es NaN.
#[test]
fn el_contraejemplo_de_fast_check_devuelve_nan() {
    assert!(root(-4.49423283715579e307, 0.0, 0.0).unwrap().is_nan());
}

/// Estas entradas cumplen el `requires` de Rattle (a, b y c no pasan de 2^500 y a no es 0).
/// Con un a diminuto y un b grande, la división se va a infinito, que no es NaN.
#[test]
fn con_a_diminuto_y_b_grande_devuelve_infinito() {
    assert_eq!(root(1e-300, -1e150, 1.0), Some(f64::INFINITY));
}

/// También cumplen el `requires`. La fórmula con cada paso redondeado da 0,
/// que no es una raíz de x² + 1e9·x + 1.
#[test]
fn con_b_enorme_devuelve_cero() {
    assert_eq!(root(1.0, 1e9, 1.0), Some(0.0));
}
