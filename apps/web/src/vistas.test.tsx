import { describe, it, expect } from 'vitest'
import { renderToString } from 'react-dom/server'
import App from './App'
import { USUARIOS } from './api'
import { dia, euros, fechaHora, hoyMadrid, porcentaje } from './formato'
import { VistaGestor } from './VistaGestor'
import { VistaOperario } from './VistaOperario'
import { VistaUsuario } from './VistaUsuario'

// Los espacios de Intl son de no separación; se normalizan para comparar.
const plano = (s: string) => s.replace(/\s/g, ' ')
const usuario = (id: string) => USUARIOS.find((u) => u.id === id)!
const informar = () => {}

describe('web: formato (E0)', () => {
  it('muestra los céntimos en euros con coma decimal', () => {
    expect(plano(euros(150))).toBe('1,50 €')
    expect(plano(euros(0))).toBe('0,00 €')
  })

  it('muestra las fechas en hora de Madrid', () => {
    expect(fechaHora('2026-12-01T09:10:00.000Z')).toBe('01/12/2026, 10:10')
    expect(fechaHora(null)).toBe('—')
    expect(dia('2026-12-14')).toBe('14/12/2026')
    expect(hoyMadrid(new Date('2026-11-30T23:30:00Z'))).toBe('2026-12-01')
    expect(plano(porcentaje(87.5))).toBe('87,5 %')
  })
})

describe('web: vistas por rol', () => {
  it('la cabecera tiene el selector de usuario de demo con label y los cinco usuarios semilla', () => {
    const html = renderToString(<App />)
    expect(html).toContain('Usuario de demo')
    for (const u of USUARIOS) expect(html).toContain(u.nombre)
  })

  it('USUARIO ve su préstamo, estaciones, búsqueda, incidencias y cuenta', () => {
    const html = renderToString(<VistaUsuario usuario={usuario('u1')} informar={informar} />)
    for (const t of ['Mi préstamo', 'Estaciones', 'Buscar vehículos', 'Reportar una incidencia', 'Mi cuenta']) expect(html).toContain(t)
  })

  it('OPERARIO ve la cola de incidencias, las tareas, los vehículos fuera de estación y los procesos', () => {
    const html = renderToString(<VistaOperario usuario={usuario('u4')} informar={informar} />)
    for (const t of ['Cola de incidencias', 'Tareas', 'Vehículos fuera de estación', 'Ejecutar rebalanceo']) expect(html).toContain(t)
  })

  it('GESTOR ve el panel de flota', () => {
    const html = renderToString(<VistaGestor usuario={usuario('u5')} />)
    expect(html).toContain('Panel de flota')
  })
})
