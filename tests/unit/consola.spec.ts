import { describe, expect, it } from 'vitest'
import { PASOS_CONSOLA } from '@/data/consola'
import { PASOS } from '@/data/pasos'
import { SECCIONES_CIERRE } from '@/data/cierre'

const IDS_ACCIONES = [
  ...PASOS.flatMap((paso) => [
    ...paso.acciones.map((accion) => accion.id),
    ...paso.verifica.map((accion) => accion.id),
  ]),
  ...SECCIONES_CIERRE.flatMap((seccion) => seccion.acciones.map((accion) => accion.id)),
]

const CUBIERTAS = PASOS_CONSOLA.flatMap((paso) =>
  paso.bloques.map((bloque) => bloque.accionId).filter((id): id is string => Boolean(id)),
)

describe('consola', () => {
  it('hay un paso por cada paso de la guía, más el cierre', () => {
    expect(PASOS_CONSOLA).toHaveLength(PASOS.length + 1)
  })

  it('los ids y números coinciden con la guía', () => {
    PASOS_CONSOLA.slice(0, PASOS.length).forEach((paso, i) => {
      expect(paso.id).toBe(PASOS[i].id)
      expect(paso.numero).toBe(PASOS[i].numero)
    })
    expect(PASOS_CONSOLA[PASOS_CONSOLA.length - 1].id).toBe('cierre')
  })

  it('todas las acciones del proyecto tienen su bloque de consola', () => {
    const sinCubrir = IDS_ACCIONES.filter((id) => !CUBIERTAS.includes(id))
    expect(sinCubrir).toEqual([])
  })

  it('no hay bloques apuntando a acciones inexistentes', () => {
    const fantasmas = CUBIERTAS.filter((id) => !IDS_ACCIONES.includes(id))
    expect(fantasmas).toEqual([])
  })

  it('ningún bloque queda sin comandos', () => {
    for (const paso of PASOS_CONSOLA) {
      expect(paso.bloques.length).toBeGreaterThan(0)
      for (const bloque of paso.bloques) {
        expect(bloque.comandos.length).toBeGreaterThan(0)
        expect(bloque.comandos.join('').trim().length).toBeGreaterThan(0)
        expect(bloque.verifica, `${bloque.id} sin "verifica"`).toBeTruthy()
      }
    }
  })

  it('los ids de bloque son únicos', () => {
    const ids = PASOS_CONSOLA.flatMap((paso) => paso.bloques.map((bloque) => bloque.id))
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('cada acción tiene exactamente un bloque dueño', () => {
    const cuenta = new Map<string, number>()
    for (const id of CUBIERTAS) cuenta.set(id, (cuenta.get(id) ?? 0) + 1)
    const repetidas = [...cuenta.entries()].filter(([, n]) => n > 1).map(([id]) => id)
    expect(repetidas).toEqual([])
  })

  it('la consola no exige SAM ni escribir YAML', () => {
    const prohibidos = [
      /^\s*sam\s/,
      /\bsam\s+(init|build|deploy|validate|local|package|sync)\b/,
      /template\.yaml/,
      /(^|\s)cd\s+\.aws-sam\b/,
    ]
    const infracciones: string[] = []

    for (const paso of PASOS_CONSOLA) {
      for (const bloque of paso.bloques) {
        for (const linea of bloque.comandos) {
          if (prohibidos.some((patron) => patron.test(linea))) {
            infracciones.push(`${bloque.id}: ${linea.trim()}`)
          }
        }
      }
    }

    expect(infracciones).toEqual([])
  })

  it('cada bloque trae al menos un comando de AWS o de shell real', () => {
    const real = /^(aws|curl|npx|npm|node|zip|printf|cat|git|docker|export|for|ls|mkdir|chmod|cd|localStorage|time|grep|#)/
    for (const paso of PASOS_CONSOLA) {
      for (const bloque of paso.bloques) {
        const primero = bloque.comandos[0].trim()
        expect(real.test(primero), `${bloque.id} empieza con "${primero}"`).toBe(true)
      }
    }
  })
})
