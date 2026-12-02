import { describe, it, expect } from 'vitest'
import { renderToString } from 'react-dom/server'
import App from './App'

describe('smoke: web', () => {
  it('App se renderiza sin errores y muestra el título', () => {
    const html = renderToString(<App />)

    expect(html).toContain('BiciCampus')
  })
})
