#!/usr/bin/env node
// Uso: npm run pitch   (después de npm run evidencias)
// Genera docs/pitch/presentacion.html: una sola página HTML, sin dependencias ni conexión, para proyectar en el pitch.
// Sin modelo: 0 tokens.
//
// Las cifras NO se escriben a mano: salen del repo en el momento de generar.
//   docs/evidencias/generados/cifras.md          → diapositiva de cifras
//   docs/evidencias/coste-<nombre>.md             → cuántos informes de coste hay (si faltan, el coste sale como parcial)
//   docs/evidencias/diagrama_agentes_final.drawio → diagrama (se convierte a SVG aquí mismo)
//   docs/qa/seguridad-E*.md                       → veredicto de cada auditoría
//   docs/plan/cambios-log.md                      → horas de los CR
//   openspec/changes/archive/                     → changes archivados
//   docs/pitch/capturas/*.png                     → capturas de respaldo (se incrustan en base64)
//
// Navegación: ← → o espacio · F pantalla completa · N notas del orador · Inicio/Fin.

import { readFileSync, writeFileSync, existsSync, readdirSync } from 'node:fs';
import path from 'node:path';

const SALIDA = 'docs/pitch/presentacion.html';
const DIAGRAMA = 'docs/evidencias/diagrama_agentes_final.drawio';
const MIEMBROS = ['nacho', 'marcos', 'brad', 'javier', 'hector'];

const avisos = [];
const aviso = (m) => { avisos.push(m); console.warn(`Aviso: ${m}`); };
const leer = (f) => (existsSync(f) ? readFileSync(f, 'utf8') : (aviso(`no existe ${f}`), ''));
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// ---------------------------------------------------------------------------------------------------------------
// 1. Datos del repo

function tablaClaveValor(texto) {
  const datos = {};
  for (const l of texto.split('\n')) {
    const m = l.match(/^\|\s*([^|]+?)\s*\|\s*([^|]+?)\s*\|$/);
    if (m && !/^-+$/.test(m[1]) && m[1] !== 'Cifra') datos[m[1]] = m[2];
  }
  return datos;
}

const cifras = tablaClaveValor(leer('docs/evidencias/generados/cifras.md'));
const cifra = (k) => cifras[k] ?? (aviso(`cifras.md no tiene «${k}»`), '—');

const informesCoste = existsSync('docs/evidencias')
  ? readdirSync('docs/evidencias').filter((n) => /^coste-.+\.md$/.test(n)).map((n) => n.replace(/^coste-|\.md$/g, ''))
  : [];
const faltanCoste = MIEMBROS.filter((m) => !informesCoste.includes(m));
const costeCompleto = faltanCoste.length === 0;
if (!costeCompleto) aviso(`faltan informes de coste: ${faltanCoste.join(', ')} (el coste sale como parcial)`);

const auditorias = ['E1', 'E2', 'E3', 'E4'].map((e) => {
  const t = leer(`docs/qa/seguridad-${e}.md`);
  const m = t.match(/VEREDICTO:\s*([A-ZÁÉÍÓÚ]+)/);
  return { epica: e, veredicto: m ? m[1] : 'SIN INFORME' };
});

const changesArchivados = existsSync('openspec/changes/archive')
  ? readdirSync('openspec/changes/archive').filter((n) => !n.startsWith('.')).length
  : 0;

const filasCR = leer('docs/plan/cambios-log.md')
  .split('\n')
  .filter((l) => /^\|\s*CR\d/.test(l))
  .map((l) => l.split('|').slice(1, -1).map((c) => c.trim()));
const hora = (s) => (s.match(/\d{1,2}:\d{2}/) || ['—'])[0];
const horas = (s) => s.match(/\d{1,2}:\d{2}/g) || [];
const crs = Object.fromEntries(filasCR.map((f) => [f[0], { descarga: hora(f[1]), entrada: horas(f[2]), change: f[3], historias: f[4] }]));

function capturas() {
  const dir = 'docs/pitch/capturas';
  if (!existsSync(dir)) return (aviso('no hay docs/pitch/capturas'), []);
  return readdirSync(dir)
    .filter((n) => n.endsWith('.png'))
    .sort()
    .map((n) => ({ nombre: n, src: `data:image/png;base64,${readFileSync(path.join(dir, n)).toString('base64')}` }));
}

// ---------------------------------------------------------------------------------------------------------------
// 2. drawio → SVG (subconjunto que usa el diagrama: rectángulos, elipses, texto y flechas ortogonales)

const desXml = (s) =>
  s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#xa;/g, '<br>').replace(/&amp;/g, '&');

function atributos(s) {
  const a = {};
  for (const m of s.matchAll(/([\w:]+)="([^"]*)"/g)) a[m[1]] = m[2];
  return a;
}

function estilo(s = '') {
  const e = {};
  for (const parte of s.split(';').filter(Boolean)) {
    const [k, v] = parte.split('=');
    e[k] = v === undefined ? true : v;
  }
  return e;
}

function drawioASvg(xml) {
  const celdas = [];
  for (const m of xml.matchAll(/<mxCell\b([^>]*?)(?:\/>|>([\s\S]*?)<\/mxCell>)/g)) {
    const a = atributos(m[1]);
    const cuerpo = m[2] || '';
    const g = cuerpo.match(/<mxGeometry\b([^>]*)/);
    const geo = g ? atributos(g[1]) : {};
    const puntos = [...cuerpo.matchAll(/<mxPoint\b([^>]*)\/>/g)].map((p) => atributos(p[1]));
    celdas.push({
      id: a.id,
      valor: desXml(a.value || ''),
      e: estilo(desXml(a.style || '')),
      vertice: a.vertex === '1',
      arista: a.edge === '1',
      origen: a.source,
      destino: a.target,
      x: +geo.x || 0, y: +geo.y || 0, w: +geo.width || 0, h: +geo.height || 0,
      inicio: puntos.find((p) => p.as === 'sourcePoint'),
      ruta: puntos.filter((p) => !p.as).map((p) => ({ x: +p.x, y: +p.y })),
    });
  }
  const porId = Object.fromEntries(celdas.map((c) => [c.id, c]));
  const vertices = celdas.filter((c) => c.vertice);
  const aristas = celdas.filter((c) => c.arista);

  const minX = Math.min(...vertices.map((v) => v.x)) - 20;
  const minY = Math.min(...vertices.map((v) => v.y)) - 10;
  const maxX = Math.max(...vertices.map((v) => v.x + v.w), ...aristas.flatMap((a) => a.ruta.map((p) => p.x))) + 30;
  const maxY = Math.max(...vertices.map((v) => v.y + v.h)) + 10;

  const out = [];
  const colores = new Set();

  for (const v of vertices) {
    const { e } = v;
    const relleno = e.fillColor && e.fillColor !== 'none' ? e.fillColor : 'none';
    const trazo = e.strokeColor || '#333333';
    const grosor = e.strokeWidth || 1;
    const discontinua = e.dashed === '1' ? ' stroke-dasharray="6 4"' : '';
    if (e.ellipse) {
      out.push(`<ellipse cx="${v.x + v.w / 2}" cy="${v.y + v.h / 2}" rx="${v.w / 2}" ry="${v.h / 2}" fill="${relleno}" stroke="${trazo}" stroke-width="${grosor}"${discontinua}/>`);
    } else if (!e.text) {
      const r = e.rounded === '1' ? Math.min(10, v.h * 0.15) : 0;
      out.push(`<rect x="${v.x}" y="${v.y}" width="${v.w}" height="${v.h}" rx="${r}" fill="${relleno}" stroke="${trazo}" stroke-width="${grosor}"${discontinua}/>`);
    }
    const color = e.fontColor || '#1a1a1a';
    const tam = e.fontSize || 12;
    out.push(
      `<foreignObject x="${v.x}" y="${v.y}" width="${v.w}" height="${v.h}"><div xmlns="http://www.w3.org/1999/xhtml" class="dio-txt" style="color:${color};font-size:${tam}px"><div>${v.valor}</div></div></foreignObject>`,
    );
  }

  const centro = (v) => ({ x: v.x + v.w / 2, y: v.y + v.h / 2 });
  const punto = (v, fx, fy) => ({ x: v.x + v.w * fx, y: v.y + v.h * fy });

  for (const a of aristas) {
    const { e } = a;
    const o = porId[a.origen];
    const d = porId[a.destino];
    if (!d) continue;
    let p0;
    let p1;
    if (e.exitX !== undefined && o) p0 = punto(o, +e.exitX, +e.exitY);
    if (e.entryX !== undefined) p1 = punto(d, +e.entryX, +e.entryY);
    if (!p0 && a.inicio) p0 = { x: +a.inicio.x, y: +a.inicio.y };
    if (!p0 || !p1) {
      const co = o ? centro(o) : p0;
      const cd = centro(d);
      if (cd.y > co.y + (o ? o.h / 2 : 0)) {
        p0 ??= o ? punto(o, 0.5, 1) : co;
        p1 ??= punto(d, 0.5, 0);
      } else if (cd.x > co.x) {
        p0 ??= o ? punto(o, 1, 0.5) : co;
        p1 ??= punto(d, 0, 0.5);
      } else {
        p0 ??= o ? punto(o, 0, 0.5) : co;
        p1 ??= punto(d, 1, 0.5);
      }
    }
    let pts = [p0, ...a.ruta, p1];
    // Flecha ortogonal sin puntos intermedios: un codo según el lado por el que sale.
    if (e.edgeStyle === 'orthogonalEdgeStyle' && a.ruta.length === 0 && p0.x !== p1.x && p0.y !== p1.y) {
      const sale = e.exitX === '0' || e.exitX === '1' ? 'h' : 'v';
      pts = [p0, sale === 'h' ? { x: p1.x, y: p0.y } : { x: p0.x, y: p1.y }, p1];
    }
    const trazo = e.strokeColor || '#333333';
    colores.add(trazo);
    const flecha = e.endArrow === 'none' ? '' : ` marker-end="url(#fl-${trazo.slice(1)})"`;
    const discontinua = e.dashed === '1' ? ' stroke-dasharray="6 4"' : '';
    out.push(`<polyline points="${pts.map((p) => `${p.x},${p.y}`).join(' ')}" fill="none" stroke="${trazo}" stroke-width="1.3"${discontinua}${flecha}/>`);

    if (a.valor) {
      // Etiqueta en el punto medio del recorrido, como hace drawio.
      const tramos = pts.slice(1).map((p, i) => ({ a: pts[i], b: p, l: Math.hypot(p.x - pts[i].x, p.y - pts[i].y) }));
      let resto = tramos.reduce((s, t) => s + t.l, 0) / 2;
      let m = pts[0];
      for (const t of tramos) {
        if (resto <= t.l) { m = { x: t.a.x + ((t.b.x - t.a.x) * resto) / (t.l || 1), y: t.a.y + ((t.b.y - t.a.y) * resto) / (t.l || 1) }; break; }
        resto -= t.l;
      }
      const w = 130;
      const h = 30;
      out.push(
        `<foreignObject x="${m.x - w / 2}" y="${m.y - h / 2}" width="${w}" height="${h}"><div xmlns="http://www.w3.org/1999/xhtml" class="dio-txt"><span class="dio-etq" style="color:${e.fontColor || '#333'};font-size:${e.fontSize || 11}px">${a.valor}</span></div></foreignObject>`,
      );
    }
  }

  const marcadores = [...colores]
    .map((c) => `<marker id="fl-${c.slice(1)}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="${c}"/></marker>`)
    .join('');
  return `<svg class="dio" viewBox="${minX} ${minY} ${maxX - minX} ${maxY - minY}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Diagrama del flujo /ciclo"><defs>${marcadores}</defs>${out.join('')}</svg>`;
}

const diagrama = existsSync(DIAGRAMA) ? drawioASvg(readFileSync(DIAGRAMA, 'utf8')) : (aviso(`no existe ${DIAGRAMA}`), '<p>Sin diagrama</p>');

// ---------------------------------------------------------------------------------------------------------------
// 3. Diapositivas. Cada una: { tag (criterio de la rúbrica), html, notas (orador y tiempo) }

const coma = (v) => String(v).replace('.', ',');
const costeTotal = coma(cifra('coste total ($)'));
const costeHist = coma(cifra('coste por historia ($)'));
const etiquetaCoste = costeCompleto ? '' : `<span class="parcial">parcial: faltan ${faltanCoste.length} de ${MIEMBROS.length} informes</span>`;
const imgs = capturas();

const diapositivas = [
  {
    tag: '',
    clase: 'portada',
    html: `
      <div class="evento">NTT DATA × UPV · Agentic Engineering Hackathon</div>
      <h1>BiciCampus</h1>
      <p class="lema">Un sistema de agentes que construye la app con <b>Spec-Driven Development</b>:<br>el modelo solo donde hace falta criterio.</p>
      <div class="equipo">Nacho · Marcos · Brad · Javier · Héctor</div>
      <div class="pie-portada">La app no contiene IA. La IA está en cómo la construimos.</div>`,
    notas: 'Tramo 1 · 30 s · Nacho. Problema: BiciCampus tiene reservas, desbloqueos, tarifas, incidencias y rebalanceo; las reglas de negocio son lo que se evalúa. Idea: cada regla tiene criterio, spec y test antes de tocar código.',
  },
  {
    tag: 'A · Diseño del sistema',
    clase: 'diagrama',
    html: `
      <h2>El flujo <code>/ciclo</code>: una épica de principio a fin</h2>
      <div class="dio-marco">${diagrama}</div>
      <p class="fuente">Fuente: <code>docs/evidencias/diagrama_agentes_final.drawio</code> (renderizado desde el fichero del repo)</p>`,
    notas: 'Nacho. Recorrer de arriba abajo: verde = script (0 $), azul = IA, rojo = persona. Dos puertas humanas: la spec y el merge. La puerta 1 la quitamos por feedback del stakeholder (ADR-010). Las flechas rojas discontinuas son las vueltas atrás, todas con tope: si se agota, para y decide una persona.',
  },
  {
    tag: 'A · Diseño del sistema',
    html: `
      <h2>Cada tarea, a la pieza más barata que la haga bien</h2>
      <div class="cols3">
        <div class="col verde"><div class="col-tit">Scripts <span>0 $</span></div><div class="big">${esc(cifra('scripts (scripts/)'))}</div>
          <p>Todo lo determinista: descargar épicas, publicar issues, comprobar la puerta 2, verificar tests, índices, impacto de un CR, evidencias.</p></div>
        <div class="col azul"><div class="col-tit">Skills <span>sesión</span></div><div class="big">${esc(cifra('skills (.claude/skills)'))}</div>
          <p><code>/spec</code>, <code>/implementar</code>, <code>/cambio</code>, <code>/aprobar</code>, <code>gherkin</code>, <code>reglas-dominio</code>, <code>memoria</code> y las de OpenSpec.</p></div>
        <div class="col morado"><div class="col-tit">Subagentes <span>aislados</span></div><div class="big">${esc(cifra('agentes (.claude/agents)'))}</div>
          <p><code>analista</code> (Sonnet), <code>revisor</code> (Sonnet, solo lectura) y <code>auditor-seguridad</code> (Opus, solo lectura). Solo donde hace falta aislar contexto o independencia.</p></div>
      </div>
      <ul class="claves">
        <li><b>Contratos por ruta, nunca por contenido:</b> el analista recibe <code>docs/epicas/E2.md</code> y devuelve una línea.</li>
        <li><b>Estado en fichero:</b> <code>/ciclo</code> retoma desde <code>docs/plan/estado.md</code>; cualquiera continúa donde otro lo dejó.</li>
        <li><b>Memoria compartida:</b> <code>.claude/memory/INDEX.md</code>, una línea por ADR, convención o lección; se abre solo la entrada necesaria.</li>
      </ul>`,
    notas: 'Nacho. Principio script > skill > subagente. /ciclo es un comando y no un subagente porque un subagente no lanza subagentes. Los revisores no tienen Edit ni Write: devuelven el informe y quien los invoca lo guarda.',
  },
  {
    tag: 'A · Contratos de entrada y salida',
    html: `
      <h2>Contratos: qué entra y qué sale de cada paso</h2>
      <table class="tabla">
        <tr><th>Paso</th><th>Pieza</th><th>Entrada</th><th>Salida</th></tr>
        <tr><td>1</td><td class="s">epica.mjs</td><td>id de épica o CR</td><td><code>docs/epicas/Ex.md</code></td></tr>
        <tr><td>2</td><td class="a">analista + gherkin</td><td>ruta de la épica</td><td><code>docs/historias/Ex.md</code></td></tr>
        <tr><td>3</td><td class="s">publicar.mjs</td><td>historias</td><td>issues <code>[US-n]</code> + filas en <code>estado.md</code></td></tr>
        <tr><td>4</td><td class="a">/spec US-n</td><td>issue</td><td>change OpenSpec + tests en rojo <code>[US-n] CAk</code></td></tr>
        <tr class="puerta"><td>P2</td><td>/aprobar + persona</td><td>PR de la spec</td><td>Approve de <b>otra</b> persona</td></tr>
        <tr><td>5</td><td class="a">/implementar US-n</td><td>change + tests</td><td>código en verde, sin tocar tests (máx. 3 vueltas)</td></tr>
        <tr><td>6</td><td class="s">verificar.js</td><td>US-n</td><td><code>docs/qa/us-n.json</code></td></tr>
        <tr><td>7</td><td class="a">revisor</td><td>US-n + informe</td><td><code>docs/qa/us-n.md</code> con VEREDICTO</td></tr>
        <tr class="puerta"><td>P3</td><td>persona</td><td>PR con CI en verde</td><td>fusión a <code>main</code></td></tr>
        <tr><td>9</td><td class="a">auditor-seguridad</td><td>épica cerrada</td><td><code>docs/qa/seguridad-Ex.md</code></td></tr>
      </table>`,
    notas: 'Nacho. Lo importante: cada salida es un fichero con formato fijo que lee el siguiente paso. Por eso el sistema se puede retomar y auditar.',
  },
  {
    tag: 'B · SDD real',
    html: `
      <h2>Trazabilidad: de la épica al commit</h2>
      <p class="sub">Una regla real, seguida hasta el código. Mismo recorrido para las ${esc(cifra('reglas en el índice'))} reglas de <code>docs/indice-reglas.md</code> (generado por script).</p>
      <div class="cadena">
        <div class="eslabon"><span>Épica</span><b>E2 R5</b><small>patinete con batería ≥ 20 %<br><code>BATERIA_INSUFICIENTE</code></small></div>
        <div class="eslabon"><span>Historia</span><b>US-6 · issue #20</b><small>desbloquear un vehículo disponible</small></div>
        <div class="eslabon"><span>Criterio</span><b>CA7</b><small>P-018 con 19 % → 409<br><code>docs/historias/E2.md:177</code></small></div>
        <div class="eslabon"><span>Spec</span><b>desbloqueo-vehiculos</b><small><code>openspec/specs/…/spec.md:62</code></small></div>
        <div class="eslabon"><span>Test</span><b>[US-6] CA7</b><small><code>http/desbloqueo.test.ts:113</code></small></div>
        <div class="eslabon"><span>Commit</span><b>3760efb</b><small>dominio <code>validarDesbloqueo</code><br>PR #58 · revisor APROBADO</small></div>
      </div>
      <div class="cols2 mt">
        <div><div class="big">${esc(cifra('tests con [US-n]'))}</div><p>tests con el id de su historia en el nombre</p></div>
        <div><div class="big">${changesArchivados}</div><p>changes de OpenSpec archivados en <code>openspec/specs/</code>, la fuente de verdad</p></div>
      </div>`,
    notas: 'Brad o Nacho. La spec va antes que el código: /spec deja los tests en rojo y /implementar no puede tocarlos. verificar.js comprueba que cada CA tiene su test y que ningún test cambió desde la spec.',
  },
  {
    tag: 'C · Guardarraíles y calidad',
    html: `
      <h2>Nadie aprueba su propio trabajo</h2>
      <div class="cols2">
        <ul class="checks">
          <li><b>2 puertas humanas:</b> la spec (otra persona aprueba) y el merge (otra persona fusiona).</li>
          <li><b>Tests intactos:</b> <code>verificar.js</code> compara árboles spec↔HEAD; un test tocado bloquea la historia.</li>
          <li><b>Revisor independiente:</b> subagente solo lectura; quien escribe el código no lo valida (ADR-005).</li>
          <li><b>Topes de reintento:</b> 2 al refinar, 3 al implementar, 2 tras un rechazo. Después, decide una persona.</li>
          <li><b>Permisos y presupuesto:</b> reglas <code>deny</code> en <code>settings.json</code>; el hook <code>budget.js</code> avisa al 70&nbsp;% y pide confirmación al 90&nbsp;% antes de lanzar subagentes.</li>
        </ul>
        <div>
          <div class="col-tit">Auditoría de seguridad por épica <span>Opus</span></div>
          <div class="auditorias">${auditorias.map((a) => `<div class="aud ${a.veredicto === 'APROBADO' ? 'ok' : 'ko'}"><b>${a.epica}</b>${esc(a.veredicto)}</div>`).join('')}</div>
          <p class="nota">Sus hallazgos se corrigieron con tests nuevos y tres ADR (014–016), sin editar ningún test existente.</p>
        </div>
      </div>`,
    notas: 'Javier. Cómo se verifica la seguridad: un subagente Opus de solo lectura por épica (zod, SQL preparado, secretos, npm audit, errores sin detalles internos). Ejemplo: encontró una devolución sin transacción y GET /tareas abierto a cualquier rol.',
  },
  {
    tag: 'D · Adaptabilidad',
    html: `
      <h2>Los CR entran por el mismo flujo</h2>
      <p class="sub">Nunca se parchea código: el CR modifica las specs y deja los tests en rojo antes de tocar código.</p>
      <div class="cols2">
        <div class="cr">
          <div class="col-tit">CR1 · Zonas y devolución libre</div>
          <div class="linea"><span>${esc(crs.CR1?.descarga ?? '—')}</span>descargado</div>
          <div class="linea"><span>${esc(crs.CR1?.entrada[0] ?? '—')}</span>historias publicadas</div>
          <div class="linea"><span>${esc(crs.CR1?.entrada[1] ?? '—')}</span><code>/cambio</code> sobre la spec ya aprobada de US-12</div>
          <p>Nuevas US-9, US-10 y US-11; 10 criterios nuevos en 6 historias existentes; change <code>${esc(crs.CR1?.change ?? '—')}</code>.</p>
        </div>
        <div class="cr">
          <div class="col-tit">CR2 · Rebalanceo y tareas del operario</div>
          <div class="linea"><span>${esc(crs.CR2?.descarga ?? '—')}</span>descargado</div>
          <div class="linea"><span>${esc(crs.CR2?.entrada[0] ?? '—')}</span>borrador del analista</div>
          <div class="linea"><span>${esc(crs.CR2?.entrada[1] ?? '—')}</span>publicado con informe de impacto (esperó a E4)</div>
          <p>Cruza E1, E2, E4 y CR1. Añade US-23 a US-29 y modifica US-22 dentro de su propia spec, sin change aparte.</p>
        </div>
      </div>
      <div class="flujo-cr"><code>epica.mjs CRn</code> → <code>impacto.js</code> (qué reglas, specs y tests toca) → <code>/cambio</code> (change + historias reabiertas + tests en rojo) → paso 4</div>
      <p class="honesto"><b>Lo que aprendimos:</b> el informe de impacto sobrestima (lista historias que solo comparten un código de error); el alcance real lo acota una persona. Y CR1 nos hizo mejorar un agente: el analista pasó a Sonnet con evidencia (LEC-004).</p>`,
    notas: 'Héctor. Tramo 3 · 1 min. No decir «ningún agente se tocó»: el git log de .claude/agents lo desmiente. Mensaje: los cambios entran por el mismo flujo y las lecciones vuelven al sistema como commits con su test.',
  },
  {
    tag: 'F · Producto',
    clase: 'demo',
    html: `
      <h2>Demo en vivo</h2>
      <p class="sub"><code>/ciclo</code> avanza una historia y <b>se para</b> en la puerta humana · test en rojo → verde</p>
      <div class="galeria">${imgs.map((i) => `<figure><img src="${i.src}" alt="${esc(i.nombre)}"><figcaption>${esc(i.nombre.replace(/^\d+-|\.png$/g, '').replace(/-/g, ' '))}</figcaption></figure>`).join('')}</div>
      <p class="fuente">Capturas de respaldo de <code>main</code> (USUARIO · OPERARIO · GESTOR). E1–E4, CR1 y CR2 funcionando.</p>`,
    notas: 'Nacho · 2 min. Si la demo falla, enseñar estas capturas y decirlo sin disculparse. Parar en la puerta 2 y enseñar el test en rojo y después en verde.',
  },
  {
    tag: 'E · Eficiencia · F · Producto',
    html: `
      <h2>Cifras <small>(todas salen de <code>docs/evidencias/generados/cifras.md</code>)</small></h2>
      <div class="kpis">
        <div class="kpi"><div class="big">${esc(cifra('historias fusionadas'))}/${esc(cifra('historias'))}</div><p>historias fusionadas</p></div>
        <div class="kpi"><div class="big">${esc(cifra('tests con [US-n]'))}</div><p>tests con <code>[US-n]</code></p></div>
        <div class="kpi"><div class="big">${esc(cifra('reglas en el índice'))}</div><p>reglas trazadas</p></div>
        <div class="kpi"><div class="big">${esc(cifra('CR absorbidos'))}</div><p>CR absorbidos</p></div>
        <div class="kpi"><div class="big">${esc(costeTotal)} $</div><p>coste total ${etiquetaCoste}</p></div>
        <div class="kpi"><div class="big">${esc(costeHist)} $</div><p>por historia ${etiquetaCoste}</p></div>
      </div>
      <p class="fuente">Presupuesto: 50 $ por persona. Si una cifra no está en <code>cifras.md</code>, no se dice.</p>`,
    notas: 'Héctor · tramo 4 · 1 min. Leer solo lo que hay en pantalla. Regenerar con npm run evidencias && npm run pitch justo antes de congelar.',
  },
  {
    tag: 'E · Eficiencia',
    html: `
      <h2>El modelo adecuado a cada tarea, con medida</h2>
      <table class="tabla">
        <tr><th>Modelo</th><th>Para qué</th><th>Piezas</th></tr>
        <tr><td class="s">ninguno · 0 $</td><td>Todo lo determinista</td><td>epica, publicar, aprobar, verificar, indices, impacto, evidencias, pitch</td></tr>
        <tr><td class="a">Sonnet</td><td>Requisitos, specs, código, revisión</td><td>analista, revisor y las skills</td></tr>
        <tr><td class="m">Opus</td><td>Solo donde un fallo no lo recupera nadie</td><td>auditor-seguridad, una vez por épica (coste acotado)</td></tr>
      </table>
      <div class="cols2 mt">
        <div class="cmp"><div class="col-tit">Analista sobre CR1 (LEC-004)</div>
          <table class="tabla mini"><tr><th></th><th>Haiku</th><th>Sonnet</th></tr>
          <tr><td>criterios</td><td>23</td><td><b>41</b></td></tr>
          <tr><td>tokens</td><td>63.444</td><td><b>46.486</b></td></tr></table>
          <p class="nota">Sonnet cubrió los valores de E3 y el orden de validación con menos tokens: subimos el analista con evidencia, no por intuición.</p></div>
        <div><div class="col-tit">Lo que fue caro</div>
          <p>El coste se concentra en pocas sesiones, no en las piezas automatizadas: los scripts cuestan 0 $. Detalle por persona y reflexión en <code>docs/evidencias/coste.md</code>.</p></div>
      </div>`,
    notas: 'Héctor. «Lo que se puede calcular, no lo pagamos en tokens». Haiku bastó en E1 y E2 (LEC-001, LEC-003); en CR, que cruza épicas, Sonnet fue claramente mejor.',
  },
  {
    tag: 'Lecciones',
    html: `
      <h2>Qué aprendimos y qué cambiaríamos</h2>
      <div class="lecciones">
        <div><b>Quitamos la puerta 1</b><p>Aprobar historias antes de publicarlas era el principal atasco. El refinado pasó a <code>/spec</code> (ADR-010).</p></div>
        <div><b>La puerta 2 se aprueba, no se fusiona</b><p>Fusionar una spec con tests en rojo puso <code>main</code> en rojo. Por eso <code>/aprobar</code> mira el Approve y no toca <code>main</code>.</p></div>
        <div><b>Convención no basta</b><p>Hubo autofusiones sin review. Cambiaríamos: protección de rama en GitHub, no solo la regla escrita.</p></div>
        <div><b>Los scripts también se revisan</b><p><code>verificar.js</code> tenía dos agujeros que encontró una persona; hoy cada uno tiene su test.</p></div>
      </div>
      <p class="honesto"><b>Qué no automatizamos, a propósito:</b> decidir qué requisito cambia y aprobar cada puerta. Eso lo decide siempre una persona.</p>`,
    notas: 'Brad o Javier · tramo 5 · 30 s. Fuente: docs/evidencias/lecciones.md y .claude/memory/lecciones.md.',
  },
  {
    tag: 'G · Equipo',
    clase: 'cierre',
    html: `
      <h2>Quién diseñó qué</h2>
      <div class="reparto">
        <div><b>Nacho</b><span>Orquestación</span><small><code>/ciclo</code>, <code>epica</code>, <code>/spec</code></small></div>
        <div><b>Marcos</b><span>Requisitos</span><small><code>analista</code>, <code>publicar</code></small></div>
        <div><b>Brad</b><span>Implementación</span><small><code>/implementar</code>, <code>indices</code></small></div>
        <div><b>Javier</b><span>Calidad</span><small><code>verificar</code>, <code>revisor</code>, <code>auditor-seguridad</code></small></div>
        <div><b>Héctor</b><span>Cambio y entrega</span><small><code>impacto</code>, <code>/cambio</code>, <code>evidencias</code></small></div>
      </div>
      <p class="lema final">«Lo que se puede calcular, no lo pagamos en tokens.»</p>
      <p class="fuente">Preguntas: cada persona responde de su pieza.</p>`,
    notas: 'Preguntas probables: ¿por qué /ciclo es un comando? (Nacho) · ¿cómo sabe el analista qué historias tocar? (Marcos) · ¿por qué indices es determinista? (Brad) · ¿qué pasa si impacto.js no encuentra la regla? (Héctor) · ¿cómo se verifica la seguridad? (Javier).',
  },
];

// ---------------------------------------------------------------------------------------------------------------
// 4. Página

const css = `
:root{--bg:#0f1720;--panel:#1c2a39;--txt:#e8edf2;--suave:#9fb0c0;--verde:#7bc47f;--azul:#7aa7e0;--rojo:#e07a76;--morado:#b59ae6;--ocre:#e0b860}
*{box-sizing:border-box}html,body{margin:0;height:100%;background:#000;font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color:var(--txt)}
.deck{position:fixed;inset:0;display:flex;align-items:center;justify-content:center}
.slide{position:absolute;width:1280px;height:720px;padding:48px 64px 40px;background:radial-gradient(circle at 85% 0%,#1d2b3a 0,var(--bg) 55%);display:flex;flex-direction:column;opacity:0;pointer-events:none;transition:opacity .35s ease,transform .35s ease;transform:translateX(30px);transform-origin:center}
.slide.activa{opacity:1;pointer-events:auto;transform:translateX(0)}
.slide.previa{transform:translateX(-30px)}
.tag{position:absolute;top:22px;right:64px;font-size:13px;letter-spacing:.08em;text-transform:uppercase;color:var(--ocre)}
.num{position:absolute;bottom:16px;right:64px;font-size:13px;color:var(--suave)}
h1{font-size:96px;margin:10px 0 0;letter-spacing:-.02em}h2{font-size:40px;margin:0 0 10px}.cuerpo{flex:1;display:flex;flex-direction:column;justify-content:center;padding-bottom:20px}h2 small{font-size:15px;color:var(--suave);font-weight:400}
code{font-family:ui-monospace,"JetBrains Mono",Menlo,monospace;font-size:.88em;background:#ffffff14;padding:1px 5px;border-radius:4px}
.sub{color:var(--suave);margin:0 0 14px;font-size:20px}.fuente{color:var(--suave);font-size:13px;margin-top:auto}
.nota{color:var(--suave);font-size:17px}.mt{margin-top:22px}
.portada{justify-content:center;background:radial-gradient(circle at 80% 20%,#24425e 0,var(--bg) 60%)}
.evento{color:var(--ocre);letter-spacing:.1em;text-transform:uppercase;font-size:15px}
.lema{font-size:26px;line-height:1.4;color:#cfd8e1;max-width:900px}.equipo{margin-top:36px;font-size:20px;color:var(--suave)}
.pie-portada{position:absolute;bottom:40px;font-size:15px;color:var(--suave)}
.dio-marco{flex:1;min-height:0;background:#fff;border-radius:12px;padding:8px;display:flex;justify-content:center}
.dio{height:100%;width:auto;max-width:100%}
.dio-txt{width:100%;height:100%;display:flex;align-items:center;justify-content:center;text-align:center;line-height:1.25;font-family:system-ui,sans-serif;padding:2px 4px}
.dio-etq{background:#fff;padding:0 3px;line-height:1.15}
.diagrama{padding:30px 40px 34px}.diagrama h2{font-size:26px;margin-bottom:8px}.diagrama .fuente{margin-top:6px}
.cols3{display:grid;grid-template-columns:repeat(3,1fr);gap:20px}.cols2{display:grid;grid-template-columns:1fr 1fr;gap:28px}
.col{background:var(--panel);border:1px solid #ffffff14;border-top-width:4px;border-radius:12px;padding:18px 20px;border-top:4px solid}.col p{font-size:17px;color:#cfd8e1;line-height:1.45;margin:6px 0 0}
.col.verde{border-color:var(--verde)}.col.azul{border-color:var(--azul)}.col.morado{border-color:var(--morado)}
.col-tit{font-weight:700;font-size:20px;margin-bottom:6px}.col-tit span{font-weight:400;font-size:13px;color:var(--suave);margin-left:6px}
.big{font-size:58px;font-weight:800;line-height:1.05;color:#fff}
.claves{margin:30px 0 0;padding-left:20px;font-size:20px;line-height:1.6;color:#cfd8e1}
.tabla{width:100%;border-collapse:collapse;font-size:19px}.tabla th{text-align:left;color:var(--suave);font-weight:600;border-bottom:1px solid #ffffff30;padding:6px 10px}
.tabla td{padding:9px 10px;border-bottom:1px solid #ffffff12}.tabla td.s{color:var(--verde)}.tabla td.a{color:var(--azul)}.tabla td.m{color:var(--morado)}
.tabla tr.puerta td{color:var(--rojo);font-weight:600}.tabla.mini{font-size:18px;width:auto}
.cadena{display:grid;grid-template-columns:repeat(6,1fr);gap:10px;counter-reset:e}
.eslabon{background:var(--panel);border:1px solid #ffffff14;border-radius:10px;padding:18px 14px;min-height:170px;position:relative;display:flex;flex-direction:column;gap:6px;border-top:3px solid var(--azul)}
.eslabon:not(:last-child)::after{content:"→";position:absolute;right:-12px;top:40%;color:var(--ocre);font-size:18px}
.eslabon span{font-size:13px;letter-spacing:.08em;text-transform:uppercase;color:var(--ocre)}.eslabon b{font-size:20px}.eslabon small{font-size:14px;color:#cfd8e1;line-height:1.4}
.checks{list-style:none;padding:0;margin:0;font-size:19px;line-height:1.45}.checks li{padding:7px 0 7px 30px;position:relative}
.checks li::before{content:"✓";position:absolute;left:0;color:var(--verde);font-weight:800}
.auditorias{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:10px 0}
.aud{background:var(--panel);border-radius:10px;padding:18px;font-size:18px;display:flex;justify-content:space-between;border-left:4px solid}
.aud.ok{border-color:var(--verde);color:var(--verde)}.aud.ko{border-color:var(--rojo);color:var(--rojo)}.aud b{color:#fff}
.cr{background:var(--panel);border:1px solid #ffffff14;border-radius:12px;padding:20px 22px;border-top:4px solid var(--ocre)}.cr p{font-size:18px;color:#cfd8e1;line-height:1.45}
.linea{font-size:18px;color:#cfd8e1;margin:4px 0}.linea span{display:inline-block;min-width:76px;font-weight:800;color:#fff;font-size:26px}
.flujo-cr{margin:26px 0 16px;padding:14px 16px;background:#ffffff0d;border-radius:10px;font-size:18px;text-align:center}
.honesto{font-size:18px;color:#cfd8e1;border-left:3px solid var(--ocre);padding-left:14px;line-height:1.5}
.galeria{display:grid;grid-template-columns:1fr 1fr;grid-template-rows:1fr 1fr;gap:12px;flex:1;min-height:0}
.galeria figure{min-height:0;margin:0;background:var(--panel);border-radius:10px;overflow:hidden;display:flex;flex-direction:column}
.galeria img{width:100%;height:0;flex:1;min-height:0;object-fit:cover;object-position:top}.galeria figcaption{font-size:13px;color:var(--suave);padding:6px 10px;text-transform:capitalize}
.kpis{display:grid;grid-template-columns:repeat(3,1fr);gap:18px}
.kpi{background:var(--panel);border:1px solid #ffffff14;border-radius:12px;padding:28px 24px}.kpi p{margin:6px 0 0;color:var(--suave);font-size:19px}.kpi .big{font-size:64px}
.parcial{display:block;margin-top:6px;color:var(--rojo);font-size:13px;font-weight:600}
.lecciones{display:grid;grid-template-columns:1fr 1fr;gap:16px}.lecciones div{background:var(--panel);border:1px solid #ffffff14;border-radius:12px;padding:20px 22px}.lecciones{margin-bottom:22px}
.lecciones b{font-size:21px}.lecciones p{font-size:18px;color:#cfd8e1;line-height:1.45;margin:6px 0 0}
.reparto{display:grid;grid-template-columns:repeat(5,1fr);gap:12px}.reparto div{background:var(--panel);border:1px solid #ffffff14;border-radius:12px;padding:20px 16px;display:flex;flex-direction:column;gap:6px}
.reparto b{font-size:26px}.reparto span{color:var(--ocre);font-size:16px}.reparto small{font-size:14px;color:#cfd8e1;line-height:1.6}
.lema.final{text-align:center;font-size:32px;margin:48px 0 0;color:#fff;font-style:italic}
.barra{position:fixed;left:0;bottom:0;height:4px;background:var(--ocre);transition:width .3s}
.notas{position:fixed;left:0;right:0;bottom:4px;background:#000d;color:#fff;font-size:18px;padding:14px 24px;line-height:1.45;display:none}
body.con-notas .notas{display:block}
@media print{@page{size:1280px 720px;margin:0}html,body{background:none}.deck{position:static;display:block}
.slide{position:relative;opacity:1;transform:none;page-break-after:always;break-after:page}.barra,.notas{display:none}}
`;

const js = `
const s=[...document.querySelectorAll('.slide')],barra=document.querySelector('.barra'),notas=document.querySelector('.notas');
let i=Math.max(0,Math.min(s.length-1,(parseInt(location.hash.slice(1))||1)-1));
function ir(n){i=Math.max(0,Math.min(s.length-1,n));s.forEach((e,k)=>{e.classList.toggle('activa',k===i);e.classList.toggle('previa',k<i)});
barra.style.width=((i+1)/s.length*100)+'%';notas.textContent=s[i].dataset.notas||'';history.replaceState(null,'','#'+(i+1))}
function escala(){const k=Math.min(innerWidth/1280,innerHeight/720);s.forEach(e=>e.style.scale=k)}
addEventListener('keydown',e=>{if(['ArrowRight','PageDown',' ','Enter'].includes(e.key)){e.preventDefault();ir(i+1)}
else if(['ArrowLeft','PageUp','Backspace'].includes(e.key)){e.preventDefault();ir(i-1)}
else if(e.key==='Home')ir(0);else if(e.key==='End')ir(s.length-1);
else if(e.key==='n'||e.key==='N')document.body.classList.toggle('con-notas');
else if(e.key==='f'||e.key==='F'){document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()}});
addEventListener('click',e=>{if(e.target.closest('a'))return;ir(e.clientX>innerWidth/3?i+1:i-1)});
addEventListener('resize',escala);escala();ir(i);
`;

// Lo que va entre el título y la fuente se centra en vertical (portada y diagrama tienen su propia maqueta).
function cuerpo(d) {
  if (['portada', 'diagrama', 'demo'].includes(d.clase)) return d.html;
  const m = d.html.match(/^([\s\S]*?<\/h2>\s*(?:<p class="sub">[\s\S]*?<\/p>)?)([\s\S]*?)(<p class="fuente">[\s\S]*)?$/);
  return m ? `${m[1]}<div class="cuerpo">${m[2]}</div>${m[3] || ''}` : d.html;
}

const html = `<!doctype html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>BiciCampus · pitch</title>
<!-- Generado por \`npm run pitch\` (scripts/pitch.mjs). No editar a mano: las cifras salen del repo. -->
<style>${css}</style></head>
<body><div class="deck">
${diapositivas
  .map(
    (d, k) => `<section class="slide ${d.clase || ''}" data-notas="${esc(d.notas)}">${d.tag ? `<div class="tag">${esc(d.tag)}</div>` : ''}${cuerpo(d)}<div class="num">${k + 1} / ${diapositivas.length}</div></section>`,
  )
  .join('\n')}
</div><div class="barra"></div><div class="notas"></div>
<script>${js}</script></body></html>
`;

writeFileSync(SALIDA, html);
console.log(`OK → ${SALIDA} (${diapositivas.length} diapositivas, ${(html.length / 1024).toFixed(0)} KB)`);
console.log(`  coste: ${costeCompleto ? 'completo' : `PARCIAL (faltan ${faltanCoste.join(', ')})`}`);
console.log(`  auditorías: ${auditorias.map((a) => `${a.epica} ${a.veredicto}`).join(', ')}`);
if (avisos.length) console.log(`  ${avisos.length} aviso(s): revisa antes de presentar.`);
