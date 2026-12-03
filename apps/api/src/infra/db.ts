import Database from 'better-sqlite3';

export type Db = Database.Database;

/** Abre la base y crea el esquema. `':memory:'` para tests; el seed usa el fichero. */
export function abrirBaseDeDatos(ruta: string = ':memory:'): Db {
  const db = new Database(ruta);
  db.pragma('journal_mode = WAL');
  db.exec(`
    CREATE TABLE IF NOT EXISTS _meta (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS estacion (
      id TEXT PRIMARY KEY,
      nombre TEXT NOT NULL,
      capacidad INTEGER NOT NULL CHECK (capacidad > 0),
      activa INTEGER NOT NULL CHECK (activa IN (0, 1))
    );
    CREATE TABLE IF NOT EXISTS zona (
      id TEXT PRIMARY KEY,
      nombre TEXT NOT NULL,
      tipo TEXT NOT NULL CHECK (tipo IN ('LIBRE', 'PROHIBIDA'))
    );
    CREATE TABLE IF NOT EXISTS vehiculo (
      id TEXT PRIMARY KEY,
      tipo TEXT NOT NULL CHECK (tipo IN ('BICI', 'PATINETE')),
      estacion_id TEXT REFERENCES estacion(id),
      zona_id TEXT REFERENCES zona(id),
      estado TEXT NOT NULL CHECK (estado IN ('DISPONIBLE', 'RESERVADO', 'EN_USO', 'AVERIADO', 'FUERA_DE_ESTACION')),
      bateria INTEGER CHECK (bateria BETWEEN 0 AND 100)
    );
    CREATE TABLE IF NOT EXISTS tarea (
      id TEXT PRIMARY KEY,
      tipo TEXT NOT NULL CHECK (tipo IN ('REPONER', 'RETIRAR', 'RECOGER', 'RECARGAR')),
      estacion_id TEXT,
      vehiculo_id TEXT,
      cantidad INTEGER,
      prioridad TEXT NOT NULL CHECK (prioridad IN ('ALTA', 'MEDIA', 'BAJA')),
      estado TEXT NOT NULL CHECK (estado IN ('PENDIENTE', 'ASIGNADA', 'HECHA', 'CANCELADA')),
      asignada_a TEXT,
      creada_en TEXT NOT NULL,
      hecha_en TEXT
    );
    -- E0 (usuarios semilla) y E2 (diccionario de datos). Fechas en ISO 8601 UTC.
    CREATE TABLE IF NOT EXISTS usuario (
      id TEXT PRIMARY KEY,
      nombre TEXT NOT NULL,
      rol TEXT NOT NULL CHECK (rol IN ('USUARIO', 'OPERARIO', 'GESTOR'))
    );
    -- Préstamo con las columnas de E2 y, nulas hasta que se usen, las de E3 (importe, recargo, bono)
    -- y CR1 (zona de destino), para que las historias siguientes no tengan que migrar la tabla.
    CREATE TABLE IF NOT EXISTS prestamo (
      id TEXT PRIMARY KEY,
      codigo TEXT UNIQUE,
      vehiculo_id TEXT NOT NULL REFERENCES vehiculo(id),
      usuario_id TEXT NOT NULL REFERENCES usuario(id),
      estacion_origen_id TEXT REFERENCES estacion(id),
      estacion_destino_id TEXT REFERENCES estacion(id),
      zona_destino_id TEXT REFERENCES zona(id),
      inicio TEXT,
      fin TEXT,
      minutos INTEGER,
      estado TEXT NOT NULL DEFAULT 'EN_CURSO',
      excedido INTEGER NOT NULL DEFAULT 0,
      importe_cent INTEGER,
      recargo_cent INTEGER,
      bono_aplicado TEXT
    );
    CREATE TABLE IF NOT EXISTS reserva (
      id TEXT PRIMARY KEY,
      vehiculo_id TEXT NOT NULL REFERENCES vehiculo(id),
      usuario_id TEXT NOT NULL REFERENCES usuario(id),
      creada_en TEXT NOT NULL,
      expira_en TEXT NOT NULL,
      estado TEXT NOT NULL DEFAULT 'ACTIVA'
    );
    -- E3 (diccionario): bono de 30 días, fechas YYYY-MM-DD en Europe/Madrid, ambos extremos incluidos.
    CREATE TABLE IF NOT EXISTS bono (
      id TEXT PRIMARY KEY,
      usuario_id TEXT NOT NULL REFERENCES usuario(id),
      tipo TEXT NOT NULL CHECK (tipo IN ('BASICO', 'PLUS')),
      desde TEXT NOT NULL,
      hasta TEXT NOT NULL
    );
    -- E4 (diccionario de datos de Incidencia), una tabla para toda la épica (US-17 a US-22):
    -- resuelta_en queda nula hasta RESUELTA (US-21). La gravedad se guarda derivada del tipo.
    CREATE TABLE IF NOT EXISTS incidencia (
      id TEXT PRIMARY KEY,
      vehiculo_id TEXT NOT NULL REFERENCES vehiculo(id),
      usuario_id TEXT NOT NULL REFERENCES usuario(id),
      tipo TEXT NOT NULL CHECK (tipo IN ('FRENOS', 'PINCHAZO', 'BATERIA', 'LUCES', 'CADENA', 'OTRO')),
      gravedad TEXT NOT NULL CHECK (gravedad IN ('GRAVE', 'LEVE')),
      descripcion TEXT NOT NULL,
      estado TEXT NOT NULL DEFAULT 'ABIERTA' CHECK (estado IN ('ABIERTA', 'EN_REPARACION', 'RESUELTA')),
      creada_en TEXT NOT NULL,
      resuelta_en TEXT
    );
  `);
  return db;
}

// id, nombre, capacidad, activa, nº de bicis, primera bici, nº de patinetes, primer patinete
const ESTACIONES: Array<[string, string, number, boolean, number, number, number, number]> = [
  ['ST-01', 'Ágora', 16, true, 10, 1, 4, 1],
  ['ST-02', 'Biblioteca General', 14, true, 8, 11, 3, 5],
  ['ST-03', 'ETSINF', 14, true, 9, 19, 3, 8],
  ['ST-04', 'ETSID', 12, true, 7, 28, 2, 11],
  ['ST-05', 'ETSA', 12, true, 6, 35, 2, 13],
  ['ST-06', 'Área Deportiva', 16, true, 10, 41, 3, 15],
  ['ST-07', 'CPI', 12, true, 5, 51, 1, 18],
  ['ST-08', 'Acceso Camino de Vera', 16, true, 5, 56, 2, 19],
  ['ST-09', 'Cubos (en obras)', 8, false, 0, 0, 0, 0],
];

// Batería de los patinetes: P-001 a P-016 = 100 − 4·(n − 1); P-017 a P-020 fijos (E1, datos semilla).
function bateriaPatinete(n: number): number {
  const fija: Record<number, number> = { 17: 20, 18: 19, 19: 10, 20: 5 };
  return fija[n] ?? 100 - 4 * (n - 1);
}

const id3 = (prefijo: string, n: number) => `${prefijo}-${String(n).padStart(3, '0')}`;

/** Semilla de E1 (+ las tres zonas de CR1). Idempotente: borra y vuelve a crear. */
export function sembrarE1(db: Db): void {
  const insertarEstacion = db.prepare('INSERT INTO estacion (id, nombre, capacidad, activa) VALUES (?, ?, ?, ?)');
  const insertarZona = db.prepare('INSERT INTO zona (id, nombre, tipo) VALUES (?, ?, ?)');
  const insertarVehiculo = db.prepare(
    'INSERT INTO vehiculo (id, tipo, estacion_id, zona_id, estado, bateria) VALUES (?, ?, ?, NULL, ?, ?)',
  );

  db.transaction(() => {
    // Incidencias (E4), reservas y préstamos (E2) apuntan a vehiculo, estacion y zona: se borran antes para que la FK
    // no impida volver a sembrar una base ya usada (npm run seed tras una demo). sembrarE2 los deja vacíos igualmente.
    db.exec(
      'DELETE FROM incidencia; DELETE FROM tarea; DELETE FROM reserva; DELETE FROM prestamo; DELETE FROM vehiculo; DELETE FROM zona; DELETE FROM estacion;',
    );

    for (const [id, nombre, capacidad, activa, bicis, primeraBici, patinetes, primerPatinete] of ESTACIONES) {
      insertarEstacion.run(id, nombre, capacidad, activa ? 1 : 0);
      for (let i = 0; i < bicis; i++) {
        const n = primeraBici + i;
        insertarVehiculo.run(id3('B', n), 'BICI', id, n === 60 ? 'AVERIADO' : 'DISPONIBLE', null);
      }
      for (let i = 0; i < patinetes; i++) {
        const n = primerPatinete + i;
        insertarVehiculo.run(id3('P', n), 'PATINETE', id, 'DISPONIBLE', bateriaPatinete(n));
      }
    }

    insertarZona.run('Z-01', 'Explanada del Ágora', 'LIBRE');
    insertarZona.run('Z-02', 'Paseo peatonal del Rectorado', 'PROHIBIDA');
    insertarZona.run('Z-03', 'Aparcamiento ETSID', 'LIBRE');

    // Usuarios de E0 (u1–u5): forman parte de la semilla base, porque préstamos, incidencias y tareas apuntan a
    // ellos (FK) y los roles salen de esta tabla (US-22). OR IGNORE: si ya existen, sembrarE2 es quien los reinicia.
    const insertarUsuario = db.prepare('INSERT OR IGNORE INTO usuario (id, nombre, rol) VALUES (?, ?, ?)');
    for (const [id, nombre, rol] of USUARIOS) insertarUsuario.run(id, nombre, rol);
  })();
}

// Usuarios semilla de E0. Los bonos (E3) y los excesos de u3 los siembra cada historia que los necesita.
const USUARIOS: Array<[string, string, 'USUARIO' | 'OPERARIO' | 'GESTOR']> = [
  ['u1', 'Laia Ferrer', 'USUARIO'],
  ['u2', 'Marc Soler', 'USUARIO'],
  ['u3', 'Nerea Climent', 'USUARIO'],
  ['u4', 'Pau Gisbert', 'OPERARIO'],
  ['u5', 'Joan Martí', 'GESTOR'],
];

/** Semilla de E2: usuarios u1–u5 sin préstamos, reservas, bonos ni incidencias. Idempotente: borra y vuelve a crear. */
export function sembrarE2(db: Db): void {
  const insertarUsuario = db.prepare('INSERT INTO usuario (id, nombre, rol) VALUES (?, ?, ?)');
  db.transaction(() => {
    // Primero lo que apunta a usuario (FK): incidencias, reservas, préstamos y bonos.
    db.exec('DELETE FROM incidencia; DELETE FROM reserva; DELETE FROM prestamo; DELETE FROM bono; DELETE FROM usuario;');
    for (const [id, nombre, rol] of USUARIOS) insertarUsuario.run(id, nombre, rol);
  })();
}

/**
 * Semilla de E4: la incidencia GRAVE de FRENOS, ABIERTA, sobre B-060 (que E1 ya siembra AVERIADO), reportada por u2
 * el 29-nov-2026. Necesita sembrarE1 y sembrarE2. Idempotente: borra las incidencias y vuelve a crearla.
 */
export function sembrarE4(db: Db): void {
  db.transaction(() => {
    db.exec('DELETE FROM incidencia;');
    db.prepare(
      `INSERT INTO incidencia (id, vehiculo_id, usuario_id, tipo, gravedad, descripcion, estado, creada_en, resuelta_en)
       VALUES ('INC-0001', 'B-060', 'u2', 'FRENOS', 'GRAVE', 'Freno trasero sin respuesta', 'ABIERTA', ?, NULL)`,
    ).run(new Date('2026-11-29T10:00:00+01:00').toISOString());
  })();
}
