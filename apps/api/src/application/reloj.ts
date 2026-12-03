/** ADR-007: único punto que lee la hora real. Los tests inyectan su propio reloj. */
export const relojReal = (): Date => new Date();
