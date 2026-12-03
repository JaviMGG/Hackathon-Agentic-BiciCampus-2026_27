#!/usr/bin/env node
// Uso: npm run pitch   (después de npm run evidencias)
// Genera docs/pitch/presentacion.html: una sola página HTML, sin dependencias ni conexión, para proyectar en el pitch.
// Sin modelo: 0 tokens.
//
// Las cifras NO se escriben a mano: salen del repo en el momento de generar.
//   docs/evidencias/generados/cifras.md          → diapositiva de cifras
//   docs/evidencias/coste-<nombre>.md             → cuántos informes de coste hay (si faltan, el coste sale como parcial)
//   docs/evidencias/diagramas/flujo-v1.drawio     → diagrama v1, primer diseño (se convierte a SVG aquí mismo)
//   docs/evidencias/diagramas/flujo-v2.drawio     → diagrama v2, sin la puerta 1 (ADR-010)
//   docs/evidencias/diagrama_agentes_final.drawio → diagrama v3, el flujo final (ADR-013)
//   docs/pitch/video-demo.mp4                     → vídeo de la app (se incrusta en base64)
//
// Diapositivas: portada, contexto, arquitectura en números, diagramas v1, v2 y v3, vídeo, cifras y despedida.
//
// Navegación: ← → o espacio · F pantalla completa · N notas del orador · Inicio/Fin.

import { readFileSync, writeFileSync, existsSync, readdirSync } from 'node:fs';

const SALIDA = 'docs/pitch/presentacion.html';
const DIAGRAMAS = {
  v1: 'docs/evidencias/diagramas/flujo-v1.drawio',
  v2: 'docs/evidencias/diagramas/flujo-v2.drawio',
  v3: 'docs/evidencias/diagrama_agentes_final.drawio',
};
const VIDEO = 'docs/pitch/video-demo.mp4';
const MIEMBROS = ['nacho', 'marcos', 'brad', 'javier', 'hector'];

const avisos = [];
const aviso = (m) => { avisos.push(m); console.warn(`Aviso: ${m}`); };
const leer = (f) => (existsSync(f) ? readFileSync(f, 'utf8') : (aviso(`no existe ${f}`), ''));
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// ---------------------------------------------------------------------------------------------------------------
// 1. Datos del repo

function tablaClaveValor(texto) {
  const datos = {};
  for (const l of texto.split(/\r?\n/)) {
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

// Paleta oscura para proyectar: los drawio se editan en claro y al convertirlos se pasan a oscuro.
const OSCURO = {
  '#d5e8d4': '#10281a', '#82b366': '#5cc27a', // script
  '#dae8fc': '#11243d', '#6c8ebf': '#6ea6f0', // skill
  '#e1d5e7': '#2c1c50', '#9673a6': '#bb96f2', // subagente
  '#f8cecc': '#3a1412', '#b85450': '#f07f78', // persona y vueltas atrás
  '#fff2cc': '#33290b', '#d6b656': '#e8c160', // CR
  '#f5f5f5': '#1a2531', '#666666': '#93a4b5', // inicio, fin y «siguiente historia»
  '#999999': '#5f6c79', '#888888': '#7d8a98',
  '#333333': '#c6d1db', '#1a1a1a': '#eef2f6',
};
const oscuro = (c) => OSCURO[String(c).toLowerCase()] ?? c;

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
    const relleno = e.fillColor && e.fillColor !== 'none' ? oscuro(e.fillColor) : 'none';
    const trazo = oscuro(e.strokeColor || '#333333');
    const sombra = relleno === 'none' ? '' : ' filter="url(#sombra)"';
    const grosor = e.strokeWidth || 1;
    const discontinua = e.dashed === '1' ? ' stroke-dasharray="6 4"' : '';
    if (e.ellipse) {
      out.push(`<ellipse cx="${v.x + v.w / 2}" cy="${v.y + v.h / 2}" rx="${v.w / 2}" ry="${v.h / 2}" fill="${relleno}" stroke="${trazo}" stroke-width="${grosor * 1.4}"${discontinua}${sombra}/>`);
    } else if (!e.text) {
      const r = e.rounded === '1' ? Math.min(12, v.h * 0.22) : 0;
      out.push(`<rect x="${v.x}" y="${v.y}" width="${v.w}" height="${v.h}" rx="${r}" fill="${relleno}" stroke="${trazo}" stroke-width="${grosor * 1.4}"${discontinua}${sombra}/>`);
    }
    const color = oscuro(e.fontColor || '#1a1a1a');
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
    const trazo = oscuro(e.strokeColor || '#333333');
    colores.add(trazo);
    const flecha = e.endArrow === 'none' ? '' : ` marker-end="url(#fl-${trazo.slice(1)})"`;
    const discontinua = e.dashed === '1' ? ' stroke-dasharray="6 4"' : '';
    out.push(`<polyline points="${pts.map((p) => `${p.x},${p.y}`).join(' ')}" fill="none" stroke="${trazo}" stroke-width="1.7"${discontinua}${flecha}/>`);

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
        `<foreignObject x="${m.x - w / 2}" y="${m.y - h / 2}" width="${w}" height="${h}"><div xmlns="http://www.w3.org/1999/xhtml" class="dio-txt"><span class="dio-etq" style="color:${oscuro(e.fontColor || '#333333')};font-size:${e.fontSize || 11}px">${a.valor}</span></div></foreignObject>`,
      );
    }
  }

  const marcadores = [...colores]
    .map((c) => `<marker id="fl-${c.slice(1)}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="${c}"/></marker>`)
    .join('');
  return `<svg class="dio" viewBox="${minX} ${minY} ${maxX - minX} ${maxY - minY}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Diagrama del flujo /ciclo"><defs>${marcadores}<filter id="sombra" x="-10%" y="-20%" width="120%" height="150%"><feDropShadow dx="0" dy="3" stdDeviation="4" flood-color="#000" flood-opacity=".55"/></filter></defs>${out.join('')}</svg>`;
}

const svg = (f) => (existsSync(f) ? drawioASvg(readFileSync(f, 'utf8')) : (aviso(`no existe ${f}`), '<p>Sin diagrama</p>'));
const diagramas = Object.fromEntries(Object.entries(DIAGRAMAS).map(([v, f]) => [v, svg(f)]));
const video = existsSync(VIDEO) ? `data:video/mp4;base64,${readFileSync(VIDEO).toString('base64')}` : (aviso(`no existe ${VIDEO}`), '');

// ---------------------------------------------------------------------------------------------------------------
// 3. Diapositivas. Cada una: { tag (criterio de la rúbrica), html, notas (orador y tiempo) }

const coma = (v) => String(v).replace('.', ',');
const costeTotal = coma(cifra('coste total ($)'));
const costeHist = coma(cifra('coste por historia ($)'));
const etiquetaCoste = costeCompleto ? '' : `<span class="parcial">parcial: faltan ${faltanCoste.length} de ${MIEMBROS.length} informes</span>`;


const diapoDiagrama = (v, titulo, notas) => ({
  tag: 'A · Diseño del sistema',
  clase: 'diagrama',
  html: `
      <h2>${titulo}</h2>
      <div class="dio-marco">${diagramas[v]}</div>`,
  notas,
});

// Inventario de la arquitectura, contado desde el repo: subagentes, skills propias (las openspec-* las instala OpenSpec) y scripts del flujo.
const enOrden = (nombres, orden) => [...nombres].sort((a, b) => (orden.indexOf(a) + 1 || 99) - (orden.indexOf(b) + 1 || 99) || a.localeCompare(b));
const subagentes = enOrden(readdirSync('.claude/agents').filter((n) => n.endsWith('.md') && n !== 'README.md').map((n) => n.replace(/\.md$/, '')), ['analista', 'revisor', 'auditor-seguridad']);
const todasSkills = readdirSync('.claude/skills', { withFileTypes: true }).filter((d) => d.isDirectory() && existsSync(`.claude/skills/${d.name}/SKILL.md`)).map((d) => d.name);
const skills = enOrden(todasSkills.filter((n) => !n.startsWith('openspec')), ['spec', 'implementar', 'aprobar', 'cambio', 'gherkin', 'reglas-dominio', 'memoria']);
const skillsOpenspec = todasSkills.filter((n) => n.startsWith('openspec')).length;
const scripts = enOrden(
  [...readdirSync('scripts').filter((n) => /\.m?js$/.test(n) && !n.includes('.test.') && n !== 'pitch.mjs'), ...(existsSync('verificar.js') ? ['verificar.js'] : [])].map((n) => n.replace(/\.m?js$/, '')),
  ['epica', 'publicar', 'impacto', 'aprobar', 'verificar', 'indices', 'evidencias'],
);
const fichas = (nombres) => nombres.map((n) => `<code>${esc(n)}</code>`).join('');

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
    tag: 'Contexto',
    html: `
      <h2>Contexto: la aplicación</h2>
      <p class="sub">BiciCampus · bicis y patinetes compartidos del campus de Vera (UPV)</p>
      <div class="roles">
        <div class="rol-c"><b>Usuario</b><p>Busca, reserva y desbloquea un vehículo, lo devuelve en una estación o en una zona libre, paga y reporta incidencias.</p></div>
        <div class="rol-c operario"><b>Operario</b><p>Repara incidencias, ejecuta el rebalanceo, toma tareas y recoge los vehículos que quedan fuera de estación.</p></div>
        <div class="rol-c gestor"><b>Gestor</b><p>Ve el panel de flota: disponibilidad, viajes, ingresos, incidencias y tareas abiertas.</p></div>
      </div>
      <div class="epicas">
        <span>E1 · Estaciones y flota</span><span>E2 · Préstamo y devolución</span><span>E3 · Tarifas, bonos y penalizaciones</span><span>E4 · Incidencias, mantenimiento y panel</span>
        <span class="cr">CR1 · Zonas y devolución libre</span><span class="cr">CR2 · Rebalanceo y tareas del operario</span>
      </div>`,
    notas: 'Nacho · 20 s. Qué es BiciCampus: tres roles (usuario, operario y gestor) y el alcance: cuatro épicas y dos cambios de requisitos que llegaron a mitad del hackathon. Reglas de negocio muy precisas (batería mínima, importes en céntimos, orden de los errores). La app no lleva IA.',
  },
  {
    tag: 'A · Diseño del sistema',
    html: `
      <h2>La arquitectura en números</h2>
      <p class="sub">Todo lo orquesta un único comando, <code>/ciclo</code>, que se para en 2 puertas humanas</p>
      <div class="piezas">
        <div class="pieza subagente"><div class="big">${subagentes.length}</div><b>subagentes</b><p>Contexto aislado. Solo donde hace falta independencia</p><div class="fichas">${fichas(subagentes)}</div></div>
        <div class="pieza skill"><div class="big">${skills.length}</div><b>skills</b><p>En la propia sesión${skillsOpenspec ? `, más ${skillsOpenspec} de OpenSpec` : ''}</p><div class="fichas">${fichas(skills)}</div></div>
        <div class="pieza script"><div class="big">${scripts.length}</div><b>scripts</b><p>Lo mecánico, sin IA: 0 $</p><div class="fichas">${fichas(scripts)}</div></div>
      </div>`,
    notas: `Nacho · 20 s. Regla de diseño: script > skill > subagente. ${scripts.length} scripts hacen lo mecánico gratis; ${skills.length} skills trabajan en la sesión; solo ${subagentes.length} subagentes, donde hace falta aislar contexto o independencia (el revisor y el auditor no pueden editar). /ciclo es un comando porque un subagente no lanza subagentes.`,
  },
  diapoDiagrama(
    'v1',
    'v1 · El primer diseño: tres puertas humanas',
    'Nacho. El primer /ciclo: aprobar historias (puerta 1), aprobar la spec (puerta 2) y fusionar (puerta 3). Verificar y revisar iban juntos, con una sola vuelta atrás. Verde = script (0 $), azul = IA, rojo = persona.',
  ),
  diapoDiagrama(
    'v2',
    'v2 · Quitamos la aprobación de historias (ADR-010)',
    'Nacho. El stakeholder pidió quitar la aprobación de historias, que era el principal atasco: el refinado de criterios pasó a /spec. Cada paso tiene responsable y cada vuelta atrás tiene tope; si se agota, para y decide una persona.',
  ),
  diapoDiagrama(
    'v3',
    'v3 · El flujo final: 2 puertas humanas, 3 subagentes',
    'Nacho. Por historia: el analista escribe las historias, /spec deja la spec y los tests en rojo, otra persona la aprueba (puerta 1), /implementar las pone en verde, verificar.js comprueba que ningún test se tocó, el revisor da su veredicto sin poder editar y otra persona fusiona (puerta 2). Al cerrar la épica, el auditor de seguridad en Opus. Los pasos mecánicos (descargar la épica, publicar issues, archivar la spec, índice de trazabilidad) son scripts de 0 $ y no salen en el diagrama.',
  ),
  {
    tag: 'F · Producto',
    clase: 'video',
    html: `
      <h2>La app funcionando: usuario, operario y gestor</h2>
      <div class="video-marco">${video ? `<video src="${video}" muted playsinline controls preload="auto"></video>` : '<p>Sin vídeo</p>'}</div>`,
    notas: 'Nacho. Usuario: reserva y desbloquea P-001, lo devuelve en una zona libre (0,65 € + 1,00 € de recargo), busca, reporta una incidencia y contrata un bono. Operario: pasa la incidencia a reparación, ejecuta el rebalanceo, toma una tarea y recoge el patinete. Gestor: el panel de flota con el viaje y los ingresos.',
  },
  {
    tag: 'E · Eficiencia · F · Producto',
    html: `
      <h2>Cifras</h2>
      <div class="kpis">
        <div class="kpi"><div class="big">${esc(cifra('historias fusionadas'))}/${esc(cifra('historias'))}</div><p>historias fusionadas</p></div>
        <div class="kpi"><div class="big">${esc(cifra('reglas en el índice'))}</div><p>reglas trazadas</p></div>
        <div class="kpi"><div class="big">${esc(costeTotal)} $</div><p>coste total ${etiquetaCoste}</p></div>
        <div class="kpi"><div class="big">${esc(costeHist)} $</div><p>por historia ${etiquetaCoste}</p></div>
      </div>`,
    notas: 'Héctor · tramo 4 · 1 min. Leer solo lo que hay en pantalla. Regenerar con npm run evidencias && npm run pitch justo antes de congelar.',
  },
  {
    tag: '',
    clase: 'despedida',
    html: `
      <blockquote class="cita-final">«Creo que la mayoría de la gente subestima lo radical que puede llegar a ser el lado positivo de la IA, igual que subestima lo graves que pueden ser los riesgos.»<cite>Dario Amodei · <i>Machines of Loving Grace</i>, 2024</cite></blockquote>`,
    notas: 'Despedida. Leer la cita despacio y cerrar: por eso el sistema tiene puertas humanas y topes; el potencial es enorme y los riesgos también. Gracias.',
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
.dio-marco{flex:1;min-height:0;background:radial-gradient(ellipse at 50% -10%,#16273a 0,#0b1219 62%);border:1px solid #ffffff17;border-radius:14px;padding:10px;display:flex;justify-content:center;box-shadow:0 18px 40px #0008}
.dio{height:100%;width:auto;max-width:100%}
.video{padding:30px 40px 34px}.video h2{font-size:26px;margin-bottom:8px}.video .fuente{margin-top:6px}
.video-marco{flex:1;min-height:0;display:flex;justify-content:center}.video-marco video{height:100%;max-width:100%;border-radius:12px;background:#000}
.dio-txt{width:100%;height:100%;display:flex;align-items:center;justify-content:center;text-align:center;line-height:1.25;font-family:system-ui,sans-serif;padding:2px 4px}
.dio-etq{background:#0d1620;padding:0 4px;border-radius:4px;line-height:1.15}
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
.kpis{display:grid;grid-template-columns:repeat(2,1fr);gap:18px;max-width:900px;width:100%;margin:0 auto}
.roles{display:grid;grid-template-columns:repeat(3,1fr);gap:18px}.rol-c{background:var(--panel);border:1px solid #ffffff14;border-top:4px solid var(--azul);border-radius:12px;padding:24px 24px 20px}.rol-c b{font-size:28px}.rol-c p{margin:10px 0 0;color:var(--suave);font-size:18px;line-height:1.45}.rol-c.operario{border-top-color:var(--ocre)}.rol-c.gestor{border-top-color:var(--verde)}
.piezas{display:grid;grid-template-columns:repeat(3,1fr);gap:18px}.pieza{background:var(--panel);border:1px solid #ffffff14;border-top:4px solid var(--c);border-radius:12px;padding:24px 24px 22px}.pieza .big{font-size:76px;color:var(--c)}.pieza b{display:block;font-size:26px;margin-top:2px}.pieza p{margin:6px 0 16px;color:var(--suave);font-size:17px;line-height:1.4}.pieza.subagente{--c:#bb96f2}.pieza.skill{--c:#6ea6f0}.pieza.script{--c:#5cc27a}.fichas{display:flex;flex-wrap:wrap;gap:7px}.fichas code{font-size:14px;padding:4px 9px;border-radius:6px;background:#ffffff0d;border:1px solid color-mix(in srgb,var(--c) 45%,transparent);color:#dbe4ec}
.epicas{display:flex;flex-wrap:wrap;gap:10px;margin-top:28px}.epicas span{background:#ffffff0d;border:1px solid #ffffff22;border-radius:999px;padding:8px 16px;font-size:16px}.epicas span.cr{border-color:var(--ocre);color:var(--ocre)}
.despedida{justify-content:center;align-items:center;background:radial-gradient(circle at 50% 35%,#24425e 0,var(--bg) 62%)}.cita-final{margin:0;max-width:1020px;font-size:42px;line-height:1.32;font-weight:600;letter-spacing:-.01em;text-align:center;color:var(--txt)}.cita-final cite{display:block;margin-top:34px;font-size:19px;font-weight:400;font-style:normal;letter-spacing:.06em;color:var(--ocre)}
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
barra.style.width=((i+1)/s.length*100)+'%';notas.textContent=s[i].dataset.notas||'';history.replaceState(null,'','#'+(i+1));
document.querySelectorAll('video').forEach(v=>{if(s[i].contains(v)){v.currentTime=0;v.defaultPlaybackRate=v.playbackRate=2;v.play().catch(()=>{})}else v.pause()})}
function escala(){const k=Math.min(innerWidth/1280,innerHeight/720);s.forEach(e=>e.style.scale=k)}
addEventListener('keydown',e=>{if(['ArrowRight','PageDown',' ','Enter'].includes(e.key)){e.preventDefault();ir(i+1)}
else if(['ArrowLeft','PageUp','Backspace'].includes(e.key)){e.preventDefault();ir(i-1)}
else if(e.key==='Home')ir(0);else if(e.key==='End')ir(s.length-1);
else if(e.key==='n'||e.key==='N')document.body.classList.toggle('con-notas');
else if(e.key==='f'||e.key==='F'){document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()}});
addEventListener('click',e=>{if(e.target.closest('a,video'))return;ir(e.clientX>innerWidth/3?i+1:i-1)});
addEventListener('resize',escala);escala();ir(i);
`;

// Lo que va bajo el título se centra en vertical (portada, diagrama y vídeo tienen su propia maqueta).
function cuerpo(d) {
  if (['portada', 'diagrama', 'video'].includes(d.clase)) return d.html;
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
if (avisos.length) console.log(`  ${avisos.length} aviso(s): revisa antes de presentar.`);
