import { describe, it, expect } from 'vitest';
import { validarReserva, type VehiculoReservable } from './reserva.js';

// Reloj: martes 1-dic-2026. Europe/Madrid = UTC+1 en diciembre.
const a = (hora: string) => new Date(`2026-12-01T${hora}:00Z`);
const BICI_DISPONIBLE: VehiculoReservable = { id: 'B-001', tipo: 'BICI', estado: 'DISPONIBLE', bateria: null };

const base = { vehiculo: BICI_DISPONIBLE, bloqueado: false, prestamoActivo: false };

describe('dominio: reserva de vehículo (E2 R1–R5)', () => {
  it('[US-4] CA1 (E2.R1) Reservar a las 06:59 se rechaza', () => {
    // 06:59 Madrid = 05:59 UTC
    expect(validarReserva({ ...base, now: a('05:59') })).toBe('FUERA_DE_SERVICIO');
  });

  it('[US-4] CA2 (E2.R1) Reservar a las 07:00 se acepta (valor límite)', () => {
    // 07:00 Madrid = 06:00 UTC
    expect(validarReserva({ ...base, now: a('06:00') })).toBeNull();
  });

  it('[US-4] CA3 (E2.R1) Reservar a las 22:01 se rechaza', () => {
    // 22:01 Madrid = 21:01 UTC
    expect(validarReserva({ ...base, now: a('21:01') })).toBe('FUERA_DE_SERVICIO');
  });

  it('[US-4] CA4 (E2.R2) Reservar un vehículo averiado se rechaza', () => {
    const averiada: VehiculoReservable = { id: 'B-060', tipo: 'BICI', estado: 'AVERIADO', bateria: null };
    expect(validarReserva({ ...base, vehiculo: averiada, now: a('08:10') })).toBe('VEHICULO_NO_DISPONIBLE');
  });

  it('[US-4] CA5 (E2.R2) Reservar un vehículo ya reservado por otro usuario se rechaza', () => {
    const reservado: VehiculoReservable = { id: 'P-003', tipo: 'PATINETE', estado: 'RESERVADO', bateria: 80 };
    expect(validarReserva({ ...base, vehiculo: reservado, now: a('08:10') })).toBe('VEHICULO_NO_DISPONIBLE');
  });

  it('[US-4] CA6 (E2.R2, E2.R3) Si fallan R2 y R3, se devuelve la primera de la tabla', () => {
    const averiada: VehiculoReservable = { id: 'B-060', tipo: 'BICI', estado: 'AVERIADO', bateria: null };
    expect(validarReserva({ ...base, vehiculo: averiada, bloqueado: true, now: a('08:10') })).toBe('VEHICULO_NO_DISPONIBLE');
  });

  it('[US-4] CA7 (E2.R3) Un usuario bloqueado no puede reservar', () => {
    expect(validarReserva({ ...base, bloqueado: true, now: a('08:10') })).toBe('USUARIO_BLOQUEADO');
  });

  it('[US-4] CA8 (E2.R4) Con un préstamo en curso no se puede reservar otro vehículo', () => {
    expect(validarReserva({ ...base, prestamoActivo: true, now: a('08:10') })).toBe('PRESTAMO_ACTIVO');
  });

  it('[US-4] CA9 (E2.R5) Reservar un patinete con 19 % de batería se rechaza', () => {
    const patinete: VehiculoReservable = { id: 'P-018', tipo: 'PATINETE', estado: 'DISPONIBLE', bateria: 19 };
    expect(validarReserva({ ...base, vehiculo: patinete, now: a('08:10') })).toBe('BATERIA_INSUFICIENTE');
  });

  it('[US-4] CA10 (E2.R5) Reservar un patinete con 20 % de batería se acepta (valor límite)', () => {
    const patinete: VehiculoReservable = { id: 'P-017', tipo: 'PATINETE', estado: 'DISPONIBLE', bateria: 20 };
    expect(validarReserva({ ...base, vehiculo: patinete, now: a('08:10') })).toBeNull();
  });

  it('[US-4] CA11 (E2.R5) Una bici no se ve afectada por la regla de batería', () => {
    expect(validarReserva({ ...base, now: a('08:10') })).toBeNull();
  });

  it('[US-4] CA13 (CR1.C4, E2.R2) Reservar un patinete FUERA_DE_ESTACION se rechaza', () => {
    const fuera: VehiculoReservable = { id: 'P-002', tipo: 'PATINETE', estado: 'FUERA_DE_ESTACION', bateria: 96 };
    expect(validarReserva({ ...base, vehiculo: fuera, now: a('08:10') })).toBe('VEHICULO_NO_DISPONIBLE');
  });

  it('[US-4] CA14 (E2.R1) Reservar a las 22:00 se acepta (valor límite)', () => {
    // 22:00 Madrid = 21:00 UTC
    expect(validarReserva({ ...base, now: a('21:00') })).toBeNull();
  });

  it('[US-4] CA15 (E2.R1, E2.R2) Si fallan R1 y R2, se devuelve la primera de la tabla', () => {
    const averiada: VehiculoReservable = { id: 'B-060', tipo: 'BICI', estado: 'AVERIADO', bateria: null };
    // 06:59 Madrid = 05:59 UTC
    expect(validarReserva({ ...base, vehiculo: averiada, now: a('05:59') })).toBe('FUERA_DE_SERVICIO');
  });

  it('[US-4] CA16 (E2.R2) Reservar un vehículo que ya tienes reservado se rechaza', () => {
    // La reserva propia hace que R4 también falle, pero R2 va antes: en reservar no cuenta «el mismo usuario».
    const propio: VehiculoReservable = { id: 'P-002', tipo: 'PATINETE', estado: 'RESERVADO', bateria: 96 };
    expect(validarReserva({ ...base, vehiculo: propio, prestamoActivo: true, now: a('08:10') })).toBe('VEHICULO_NO_DISPONIBLE');
  });
});
