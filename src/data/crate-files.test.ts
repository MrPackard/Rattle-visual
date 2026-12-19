import { describe, expect, it } from 'vitest';
import manifest from '../../snippets/manifest.json';
import { CRATE_FILES, totalLines } from './crate-files';

describe('los archivos del crate roots', () => {
  it('son los siete del manifiesto', () => {
    expect(CRATE_FILES).toHaveLength(manifest.files.length);
    expect(CRATE_FILES.map((f) => f.path)).toEqual([
      'BUILD.bazel',
      'src/lib.rt',
      'specs/Lib.antt',
      'proofs/Lib.antt',
      'proofs/Root.antt',
      'proofs/NoNan.antt',
      'proofs/Values.antt',
    ]);
  });

  it('lo que se lee es mucho menos que lo que chequea la máquina', () => {
    expect(totalLines('you')).toBe(96);
    expect(totalLines('machine')).toBe(324);
  });

  it('cada vista previa es un fragmento registrado', () => {
    const ids = new Set(manifest.snippets.map((s) => s.id));
    for (const f of CRATE_FILES) if (f.snippet) expect(ids.has(f.snippet), f.path).toBe(true);
  });

  it('cada archivo linkea al commit fijado', () => {
    for (const f of CRATE_FILES) expect(f.href).toContain(`/blob/${manifest.commit}/rattle/tests/programs/quadratic/roots/`);
  });
});
