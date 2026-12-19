//! Ida y vuelta con zlib en Rust (flate2). Un test por propiedades prueba muchas
//! entradas al azar; ninguna cantidad de casos equivale a "todas las entradas".

use flate2::read::{ZlibDecoder, ZlibEncoder};
use flate2::Compression;
use proptest::prelude::*;
use std::io::Read;

fn compress(data: &[u8]) -> Vec<u8> {
    let mut out = Vec::new();
    ZlibEncoder::new(data, Compression::default()).read_to_end(&mut out).unwrap();
    out
}

fn decompress(stream: &[u8]) -> std::io::Result<Vec<u8>> {
    let mut out = Vec::new();
    ZlibDecoder::new(stream).read_to_end(&mut out)?;
    Ok(out)
}

proptest! {
    #![proptest_config(ProptestConfig::with_cases(1000))]

    /// Mil entradas al azar, de hasta 4 KiB cada una: todas vuelven iguales.
    #[test]
    fn mil_entradas_vuelven_iguales(data in prop::collection::vec(any::<u8>(), 0..4096)) {
        prop_assert_eq!(decompress(&compress(&data)).unwrap(), data);
    }
}

/// Basura no es un flujo zlib: la biblioteca lo rechaza con un error.
#[test]
fn la_basura_se_rechaza() {
    assert!(decompress(b"esto no es zlib").is_err());
}
