import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseHistorias } from './publicar.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const NUEVA = `## [US-9] Historia nueva

**Historia.** Como **USUARIO** quiero algo.

**Estimación:** S

---
`;

describe('parseHistorias', () => {
  it('separa las historias por cabecera y descarta el separador final', () => {
    const hs = parseHistorias(`${NUEVA}\n## [US-10] Otra\n\ncuerpo\n\n---\n\n## Cobertura\n\nfuera\n`);
    assert.deepEqual(hs.map((h) => h.n), [9, 10]);
    assert.ok(hs.every((h) => !h.modifica));
    assert.ok(!hs[0].cuerpo.endsWith('---'));
    assert.ok(!hs[1].cuerpo.includes('fuera'), 'lo que hay tras otra sección no es de la historia');
  });

  it('«Modifica: US-n» ANTES del encabezado marca la historia siguiente y no ensucia la anterior', () => {
    const hs = parseHistorias(`${NUEVA}\nModifica: US-1\n\n## [US-1] Existente\n\ncriterios añadidos\n`);
    assert.deepEqual(hs.map((h) => [h.n, h.modifica]), [[9, false], [1, true]]);
    assert.ok(!hs[0].cuerpo.includes('Modifica'), 'la línea no se pega al cuerpo de la historia anterior');
  });

  it('«Modifica: US-n» DESPUÉS del encabezado también marca la historia (LEC-004)', () => {
    const hs = parseHistorias(`${NUEVA}\n## [US-1] Existente\n\nModifica: US-1\n\ncriterios añadidos\n`);
    assert.deepEqual(hs.map((h) => [h.n, h.modifica]), [[9, false], [1, true]]);
    assert.ok(!hs[1].cuerpo.includes('Modifica:'), 'la marca no se queda en el cuerpo del issue');
    assert.ok(hs[1].cuerpo.includes('criterios añadidos'));
  });

  it('una historia normal no se marca como modificada', () => {
    const hs = parseHistorias(`## [US-3] Normal\n\nTexto con la palabra Modifica en medio\n`);
    assert.equal(hs[0].modifica, false);
  });

  it('los borradores reales de E1, E2, E3, E4 y los CR se leen sin basura en los cuerpos', () => {
    for (const f of fs.readdirSync(path.join(ROOT, 'docs', 'historias')).filter((x) => x.endsWith('.md'))) {
      const hs = parseHistorias(fs.readFileSync(path.join(ROOT, 'docs', 'historias', f), 'utf8'));
      assert.ok(hs.length > 0, `${f}: sin historias`);
      for (const h of hs) {
        // Solo la marca exacta («Modifica: US-n» sola en su línea); E3 usa «Modifica: US-7 (nota…)» como nota
        // informativa en historias nuevas, y eso sí puede estar en el cuerpo.
        assert.ok(!/^Modifica:\s*US-\d+\s*$/m.test(h.cuerpo), `${f} US-${h.n}: marca «Modifica:» en el cuerpo`);
        assert.ok(!/^---\s*$/m.test(h.cuerpo.split('\n').slice(-1)[0]), `${f} US-${h.n}: separador al final`);
      }
    }
  });
});
