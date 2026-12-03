// Tests de la puerta testsIntactos de verificar.js sobre repos git temporales (node:test, sin red).
// Ejecutar: node --test scripts/verificar.test.mjs
import { describe, it, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';

const { testsIntactos } = createRequire(import.meta.url)('../verificar.js');

const ESTADO = `| Historia | Issue | Épica | Estado | Rama | Siguiente paso | Fecha |
|---|---|---|---|---|---|---|
| US-1 | #1 | E1 | spec-aprobada | us-1-a | /implementar US-1 | — |
| US-2 | #2 | E1 | spec-aprobada | us-2-b | /implementar US-2 | — |
`;

let limpiar = () => {};
afterEach(() => limpiar());

/**
 * main con un test base; rama us-2-b con la spec de US-2; rama us-1-a (la que se verifica) con la spec de US-1.
 * Todo subido a un origin local, así que existen origin/main, origin/us-1-a y origin/us-2-b.
 */
function repo() {
  const raiz = fs.mkdtempSync(path.join(os.tmpdir(), 'verificar-'));
  limpiar = () => fs.rmSync(raiz, { recursive: true, force: true });
  const origen = path.join(raiz, 'origin.git');
  const dir = path.join(raiz, 'trabajo');
  execFileSync('git', ['init', '-q', '--bare', '-b', 'main', origen]);
  execFileSync('git', ['init', '-q', '-b', 'main', dir]);
  const git = (...args) => execFileSync('git', args, { cwd: dir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  git('config', 'user.name', 'test');
  git('config', 'user.email', 'test@example.com');
  git('config', 'core.autocrlf', 'false');
  git('remote', 'add', 'origin', origen);
  const escribir = (f, texto) => {
    fs.mkdirSync(path.dirname(path.join(dir, f)), { recursive: true });
    fs.writeFileSync(path.join(dir, f), texto);
  };
  const commit = (mensaje) => {
    git('add', '-A');
    git('commit', '-q', '-m', mensaje);
  };

  escribir('docs/plan/estado.md', ESTADO);
  escribir('t/base.test.ts', "it('base', () => {});\n");
  commit('base');
  git('push', '-q', 'origin', 'main');

  git('switch', '-q', '-c', 'us-2-b');
  escribir('t/dos.test.ts', "it('[US-2] CA1 dos', () => {});\n");
  commit('spec(US-2): dos');
  git('push', '-q', 'origin', 'us-2-b');

  git('switch', '-q', '-c', 'us-1-a', 'main');
  escribir('t/uno.test.ts', "it('[US-1] CA1 uno', () => {});\n");
  commit('spec(US-1): uno');
  git('push', '-q', 'origin', 'us-1-a');

  return { dir, git, escribir, commit, verificar: () => testsIntactos('US-1', dir) };
}

describe('testsIntactos: lo que llega de fuera sin tocar', () => {
  it('sin cambios desde la spec, pasa', () => {
    const r = repo();
    assert.deepEqual([r.verificar().ok, r.verificar().modificados], [true, []]);
  });

  it('traer la rama de otra historia no cuenta, pero queda a la vista', () => {
    const r = repo();
    r.git('merge', '-q', '--no-ff', '--no-edit', 'origin/us-2-b');
    const v = r.verificar();
    assert.equal(v.ok, true);
    assert.deepEqual(v.heredados, [{ fichero: 't/dos.test.ts', de: 'origin/us-2-b' }]);
  });

  it('un test cambiado en main y traído con un merge no cuenta', () => {
    const r = repo();
    r.git('switch', '-q', 'main');
    r.escribir('t/base.test.ts', "it('base v2', () => {});\n");
    r.commit('cambio en main');
    r.git('push', '-q', 'origin', 'main');
    r.git('switch', '-q', 'us-1-a');
    r.git('merge', '-q', '--no-edit', 'origin/main');
    const v = r.verificar();
    assert.equal(v.ok, true);
    assert.deepEqual(v.heredados, [{ fichero: 't/base.test.ts', de: 'origin/main' }]);
  });
});

describe('testsIntactos: cambios que no se perdonan', () => {
  it('un commit en la rama que toca un test propio', () => {
    const r = repo();
    r.escribir('t/uno.test.ts', "it('[US-1] CA1 uno', () => { /* debilitado */ });\n");
    r.commit('toca su test');
    assert.deepEqual(r.verificar().modificados, ['t/uno.test.ts']);
  });

  it('un commit en la rama que toca el test de otra historia ya traído', () => {
    const r = repo();
    r.git('merge', '-q', '--no-ff', '--no-edit', 'origin/us-2-b');
    r.escribir('t/dos.test.ts', "it('[US-2] CA1 dos', () => { /* debilitado */ });\n");
    r.commit('toca el test de US-2');
    assert.deepEqual(r.verificar().modificados, ['t/dos.test.ts']);
  });

  it('una edición hecha dentro de un merge (agujero 1 de la revisión de #102)', () => {
    const r = repo();
    r.git('merge', '-q', '--no-ff', '--no-commit', 'origin/us-2-b');
    r.escribir('t/base.test.ts', "it('base', () => { /* editado al resolver el merge */ });\n");
    r.git('add', '-A');
    r.git('commit', '-q', '--no-edit');
    assert.deepEqual(r.verificar().modificados, ['t/base.test.ts']);
  });

  it('quitar la etiqueta [US-1] desde la rama de otra historia (agujero 2 de la revisión de #102)', () => {
    const r = repo();
    r.git('switch', '-q', 'us-2-b');
    r.git('merge', '-q', '--no-edit', 'origin/us-1-a');
    r.escribir('t/uno.test.ts', "it('CA1 uno sin etiqueta', () => {});\n");
    r.commit('quita la etiqueta de US-1');
    r.git('push', '-q', 'origin', 'us-2-b');
    r.git('switch', '-q', 'us-1-a');
    r.git('merge', '-q', '--no-ff', '--no-edit', 'origin/us-2-b');
    assert.ok(r.verificar().modificados.includes('t/uno.test.ts'));
  });

  it('renombrar un test propio', () => {
    const r = repo();
    r.git('mv', 't/uno.test.ts', 't/uno-bis.test.ts');
    r.commit('renombra');
    assert.deepEqual(r.verificar().modificados, ['t/uno-bis.test.ts', 't/uno.test.ts']);
  });

  it('borrar un test que no es de esta historia', () => {
    const r = repo();
    r.git('rm', '-q', 't/base.test.ts');
    r.commit('borra el test base');
    assert.deepEqual(r.verificar().modificados, ['t/base.test.ts']);
  });

  it('un cambio sin commitear', () => {
    const r = repo();
    r.escribir('t/base.test.ts', "it('base', () => { /* sin commit */ });\n");
    assert.deepEqual(r.verificar().modificados, ['t/base.test.ts']);
  });

  it('sin commit spec(US-n) no hay ancla y falla', () => {
    const r = repo();
    assert.equal(testsIntactos('US-9', r.dir).ok, false);
  });
});
