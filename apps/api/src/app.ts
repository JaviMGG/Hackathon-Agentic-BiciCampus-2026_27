import express, { type ErrorRequestHandler } from 'express';
import { bonosRouter } from './http/bonos.js';
import { cuentaRouter } from './http/cuenta.js';
import { desbloqueoRouter } from './http/desbloqueo.js';
import { devolucionRouter } from './http/devolucion.js';
import { estacionesRouter } from './http/estaciones.js';
import { recogerRouter } from './http/recoger.js';
import { incidenciasRouter } from './http/incidencias.js';
import { mantenimientoRouter } from './http/mantenimiento.js';
import { panelRouter } from './http/panel.js';
import { rebalanceoRouter } from './http/rebalanceo.js';
import { completarTareasRouter, tareasRouter } from './http/tareas.js';
import { reservasRouter } from './http/reservas.js';
import { vehiculosRouter } from './http/vehiculos.js';
import { zonasRouter } from './http/zonas.js';
import type { Db } from './infra/db.js';

export interface AppDeps {
  db: Db;
  /** Reloj inyectado (ADR-007). Sin él no se montan las rutas que dependen de la hora. */
  ahora?: () => Date;
}

// Fábrica de la aplicación Express. Separada de server.ts para poder testearla
// con Supertest sin abrir ningún puerto. La base se inyecta (memoria en tests).
export function createApp(deps?: AppDeps) {
  const app = express();
  app.disable('x-powered-by');

  app.use(express.json());

  // Prefijo fijo del stack: /api
  app.get('/api/health', (_req, res) => {
    res.status(200).json({ status: 'ok' });
  });

  if (deps) {
    app.use('/api', estacionesRouter(deps.db));
    app.use('/api', vehiculosRouter(deps.db));
    app.use('/api', recogerRouter(deps.db));
    app.use('/api', zonasRouter(deps.db));
    app.use('/api', tareasRouter(deps.db));
    // Rutas que dependen de la hora: solo con reloj inyectado (ADR-007). server.ts pasa relojReal.
    if (deps.ahora) {
      app.use('/api', desbloqueoRouter(deps.db, deps.ahora));
      app.use('/api', reservasRouter(deps.db, deps.ahora));
      app.use('/api', devolucionRouter(deps.db, deps.ahora));
      app.use('/api', bonosRouter(deps.db, deps.ahora));
      app.use('/api', cuentaRouter(deps.db, deps.ahora));
      app.use('/api', incidenciasRouter(deps.db, deps.ahora));
      app.use('/api', mantenimientoRouter(deps.db, deps.ahora));
      app.use('/api', panelRouter(deps.db, deps.ahora));
      app.use('/api', rebalanceoRouter(deps.db, deps.ahora));
      app.use('/api', completarTareasRouter(deps.db, deps.ahora));
    }
  }

  app.use(manejadorDeErrores);

  return app;
}

// ADR-004: el cuerpo de error es siempre { code, message }, sin traza, SQL ni rutas, sea cual sea
// NODE_ENV. El detalle va al log del servidor. Cuerpo JSON mal formado = petición inválida (ADR-009).
const manejadorDeErrores: ErrorRequestHandler = (err, _req, res, next) => {
  if (res.headersSent) {
    next(err);
    return;
  }
  if (err?.type === 'entity.parse.failed') {
    res.status(422).json({ code: 'PETICION_INVALIDA', message: 'El cuerpo de la petición no es JSON válido' });
    return;
  }
  // Otros errores 4xx de express.json() (413 cuerpo demasiado grande, 415 charset o codificación no soportada)
  // son peticiones inválidas del cliente, no fallos del servidor (E4 R1 / CR2 W8, seguridad-E1 hallazgo bajo).
  if (typeof err?.status === 'number' && err.status >= 400 && err.status < 500 && err.expose === true) {
    res.status(422).json({ code: 'PETICION_INVALIDA', message: 'El cuerpo de la petición no es válido' });
    return;
  }
  console.error(err);
  res.status(500).json({ code: 'INTERNAL_ERROR', message: 'Error interno del servidor' });
};
