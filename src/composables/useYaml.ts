import type { RequisitoYaml, RetoYaml } from '@/data/yaml'

export interface ParYaml {
  clave: string
  valor: NodoYaml
  linea: number
}

/** Árbol simplificado de un documento YAML: mapas, listas y escalares. */
export interface NodoYaml {
  tipo: 'mapa' | 'lista' | 'escalar'
  linea: number
  indentacion: number
  pares: ParYaml[]
  items: NodoYaml[]
  valor: string
}

export interface ErrorYaml {
  linea: number
  mensaje: string
  severidad: 'error' | 'aviso'
  incompleto?: boolean
  texto?: string
}

export interface AnalisisYaml {
  arbol: NodoYaml
  errores: ErrorYaml[]
  tieneError: boolean
  tieneIncompleto: boolean
  tieneComentario: boolean
  tieneLineaEnBlanco: boolean
  profundidad: number
  totalClaves: number
  totalListas: number
  lineas: number
  vacio: boolean
}

export interface MensajeCoach {
  tono: 'bien' | 'ojo' | 'error' | 'tip'
  texto: string
}

export type EstadoLinea = 'verde' | 'amarillo' | 'rojo' | 'pendiente'

export interface ResultadoRequisito {
  texto: string
  cumple: boolean
  estado: EstadoLinea
  linea?: number
}

interface LineaUtil {
  indent: number
  content: string
  linea: number
}

function crearNodo(
  tipo: NodoYaml['tipo'],
  linea: number,
  indentacion: number,
  valor = '',
): NodoYaml {
  return { tipo, linea, indentacion, pares: [], items: [], valor }
}

function estaEntreComillas(texto: string): boolean {
  return (
    (texto.startsWith('"') && texto.endsWith('"')) ||
    (texto.startsWith("'") && texto.endsWith("'"))
  )
}

function limpiarEscalar(texto: string): string {
  const limpio = texto.trim()
  if (limpio.length >= 2 && estaEntreComillas(limpio)) {
    return limpio.slice(1, -1)
  }
  return limpio
}

function esGuion(content: string): boolean {
  return content === '-' || content.startsWith('- ')
}

function trasGuion(content: string): string {
  return content === '-' ? '' : content.slice(2).trim()
}

function parecePar(texto: string): boolean {
  const indice = texto.indexOf(':')
  return indice > 0 && (indice === texto.length - 1 || texto[indice + 1] === ' ')
}

/**
 * True si el texto puede ser una clave a la que aún le falta el ":". Una clave
 * YAML real es corta, sin espacios y con forma identificable (camelCase,
 * PascalCase, kebab-case o snake_case). Una tira larga de letras es basura.
 */
function pareceClave(texto: string): boolean {
  if (!/^[A-Za-z_][A-Za-z0-9_.-]*$/.test(texto)) return false
  if (texto.length > 24) return false
  if (/[_\-.]/.test(texto)) return true
  const tieneMayusculaInterior = /[a-z][A-Z]/.test(texto)
  const esPascal = /^[A-Z][a-z]/.test(texto)
  return texto.length <= 16 || tieneMayusculaInterior || esPascal
}

function separarClave(texto: string): { clave: string; resto: string } | null {
  const indice = texto.indexOf(':')
  if (indice <= 0) return null
  return {
    clave: texto.slice(0, indice).trim(),
    resto: texto.slice(indice + 1).trim(),
  }
}

/** Separa el código del comentario en línea respetando comillas. */
function quitarComentario(texto: string): { codigo: string; comentario: string | null } {
  let comilla: '"' | "'" | null = null
  for (let i = 0; i < texto.length; i += 1) {
    const caracter = texto[i]
    if (comilla) {
      if (caracter === comilla && texto[i - 1] !== '\\') comilla = null
    } else if (caracter === '"' || caracter === "'") {
      comilla = caracter
    } else if (caracter === '#' && (i === 0 || /\s/.test(texto[i - 1]))) {
      return {
        codigo: texto.slice(0, i).replace(/\s+$/, ''),
        comentario: texto.slice(i),
      }
    }
  }
  return { codigo: texto, comentario: null }
}

function parsearMapa(
  tokens: LineaUtil[],
  inicio: number,
  indent: number,
  errores: ErrorYaml[],
): { nodo: NodoYaml; i: number } {
  const pares: ParYaml[] = []
  const clavesVistas = new Set<string>()
  const lineaNodo = tokens[inicio]?.linea ?? 1
  let i = inicio

  while (i < tokens.length && tokens[i].indent === indent && !esGuion(tokens[i].content)) {
    const token = tokens[i]
    const separador = separarClave(token.content)
    i += 1

    if (!separador) {
      const pendiente = token.content.trim()
      // Una clave a la que todavía le falta el ":" es algo a medio escribir,
      // no un error: el usuario está tecleando "Timeout" antes de "Timeout: 10".
      // Pero solo si tiene forma de clave: una cadena larguísima pegada no lo es.
      const aMedias = pareceClave(pendiente)
      errores.push({
        linea: token.linea,
        mensaje: aMedias
          ? `"${pendiente}" está a medias: le falta el ":" al final. Debe ser "${pendiente}:" con su valor.`
          : `"${token.content}" no tiene la forma clave: valor.`,
        severidad: aMedias ? 'aviso' : 'error',
        incompleto: aMedias,
        texto: aMedias ? pendiente : undefined,
      })
      if (aMedias) {
        pares.push({
          clave: pendiente,
          valor: crearNodo('escalar', token.linea, indent + 2, ''),
          linea: token.linea,
        })
      }
      continue
    }

    const indiceDosPuntos = token.content.indexOf(':')
    const siguiente = token.content[indiceDosPuntos + 1]
    if (indiceDosPuntos < token.content.length - 1 && siguiente !== ' ') {
      errores.push({
        linea: token.linea,
        mensaje: `Falta un espacio después de ":" en "${separador.clave}". Debe ser "${separador.clave}: valor".`,
        severidad: 'error',
      })
    }

    if (clavesVistas.has(separador.clave)) {
      errores.push({
        linea: token.linea,
        mensaje: `La clave "${separador.clave}" está repetida en el mismo nivel.`,
        severidad: 'error',
      })
    }
    clavesVistas.add(separador.clave)

    let valor: NodoYaml
    if (separador.resto === '') {
      if (i < tokens.length && tokens[i].indent > indent) {
        const resultado = parsearNodo(tokens, i, tokens[i].indent, errores)
        valor = resultado.nodo
        i = resultado.i
      } else {
        valor = crearNodo('escalar', token.linea, indent + 2, '')
      }
    } else {
      if (!estaEntreComillas(separador.resto) && separador.resto.includes(': ')) {
        errores.push({
          linea: token.linea,
          mensaje: `El valor de "${separador.clave}" lleva ": " dentro. Ponlo entre comillas.`,
          severidad: 'aviso',
        })
      }
      valor = crearNodo('escalar', token.linea, indent + 2, limpiarEscalar(separador.resto))
    }

    pares.push({ clave: separador.clave, valor, linea: token.linea })
  }

  const nodo = crearNodo('mapa', lineaNodo, indent)
  nodo.pares = pares
  return { nodo, i }
}

function parsearLista(
  tokens: LineaUtil[],
  inicio: number,
  indent: number,
  errores: ErrorYaml[],
): { nodo: NodoYaml; i: number } {
  const items: NodoYaml[] = []
  const lineaNodo = tokens[inicio]?.linea ?? 1
  let i = inicio

  while (i < tokens.length && tokens[i].indent === indent && esGuion(tokens[i].content)) {
    const token = tokens[i]
    const resto = trasGuion(token.content)
    i += 1

    if (resto === '') {
      if (i < tokens.length && tokens[i].indent > indent) {
        const resultado = parsearNodo(tokens, i, tokens[i].indent, errores)
        items.push(resultado.nodo)
        i = resultado.i
      } else {
        items.push(crearNodo('escalar', token.linea, indent + 2, ''))
      }
      continue
    }

    if (parecePar(resto)) {
      const separador = separarClave(resto)
      if (!separador) {
        items.push(crearNodo('escalar', token.linea, indent + 2, limpiarEscalar(resto)))
        continue
      }

      const mapa = crearNodo('mapa', token.linea, indent + 2)
      let valorItem: NodoYaml

      if (separador.resto === '') {
        if (i < tokens.length && tokens[i].indent > indent) {
          const anidado = parsearNodo(tokens, i, tokens[i].indent, errores)
          valorItem = anidado.nodo
          i = anidado.i
        } else {
          valorItem = crearNodo('escalar', token.linea, indent + 4, '')
        }
      } else {
        valorItem = crearNodo(
          'escalar',
          token.linea,
          indent + 4,
          limpiarEscalar(separador.resto),
        )
      }

      mapa.pares.push({ clave: separador.clave, valor: valorItem, linea: token.linea })

      if (i < tokens.length && tokens[i].indent > indent && !esGuion(tokens[i].content)) {
        const continuacion = parsearMapa(tokens, i, tokens[i].indent, errores)
        mapa.pares.push(...continuacion.nodo.pares)
        i = continuacion.i
      }
      items.push(mapa)
      continue
    }

    items.push(crearNodo('escalar', token.linea, indent + 2, limpiarEscalar(resto)))
  }

  const nodo = crearNodo('lista', lineaNodo, indent)
  nodo.items = items
  return { nodo, i }
}

function parsearNodo(
  tokens: LineaUtil[],
  inicio: number,
  indent: number,
  errores: ErrorYaml[],
): { nodo: NodoYaml; i: number } {
  if (inicio >= tokens.length) {
    return { nodo: crearNodo('mapa', 1, 0), i: inicio }
  }
  return esGuion(tokens[inicio].content)
    ? parsearLista(tokens, inicio, indent, errores)
    : parsearMapa(tokens, inicio, indent, errores)
}

function calcularProfundidad(nodo: NodoYaml): number {
  if (nodo.tipo === 'escalar') return 0
  const hijos = nodo.tipo === 'mapa' ? nodo.pares.map((par) => par.valor) : nodo.items
  if (hijos.length === 0) return 0
  return 1 + Math.max(...hijos.map(calcularProfundidad))
}

function contarClaves(nodo: NodoYaml): number {
  if (nodo.tipo === 'escalar') return 0
  if (nodo.tipo === 'lista') {
    return nodo.items.reduce((total, item) => total + contarClaves(item), 0)
  }
  return nodo.pares.reduce(
    (total, par) => total + 1 + contarClaves(par.valor),
    0,
  )
}

function contarListas(nodo: NodoYaml): number {
  if (nodo.tipo === 'escalar') return 0
  if (nodo.tipo === 'lista') {
    return 1 + nodo.items.reduce((total, item) => total + contarListas(item), 0)
  }
  return nodo.pares.reduce((total, par) => total + contarListas(par.valor), 0)
}

/** Analiza un texto YAML, construye el árbol y acumula errores y avisos. */
export function analizarYaml(texto: string): AnalisisYaml {
  const errores: ErrorYaml[] = []
  const tokens: LineaUtil[] = []
  const lineas = texto.replace(/\r\n?/g, '\n').split('\n')
  let tieneComentario = false
  let tieneLineaEnBlanco = false

  for (let indice = 0; indice < lineas.length; indice += 1) {
    const cruda = lineas[indice]
    const sangria = cruda.match(/^[ \t]*/)?.[0] ?? ''
    const indent = sangria.length
    const sinSangria = cruda.slice(sangria.length)

    if (sangria.includes('\t')) {
      errores.push({
        linea: indice + 1,
        mensaje: 'Hay un TAB en la sangría. Cámbialo por espacios (2 por nivel).',
        severidad: 'error',
      })
    }

    if (sinSangria.trim() === '') {
      tieneLineaEnBlanco = true
      continue
    }

    if (sinSangria.startsWith('#')) {
      tieneComentario = true
      continue
    }

    const marcador = sinSangria.trim()
    if (marcador === '---' || marcador === '...') continue

    const { codigo, comentario } = quitarComentario(sinSangria)
    if (comentario) tieneComentario = true
    if (codigo.trim() === '') continue

    if (indent % 2 !== 0) {
      errores.push({
        linea: indice + 1,
        mensaje: `Sangría de ${indent} espacios. Lo claro es 2 por nivel: 2, 4, 6.`,
        severidad: 'aviso',
      })
    }

    tokens.push({ indent, content: codigo.replace(/\s+$/, ''), linea: indice + 1 })
  }

  let arbol: NodoYaml
  if (tokens.length === 0) {
    arbol = crearNodo('mapa', 1, 0)
  } else {
    // La primera línea debe empezar sin sangría: el documento nace en la columna 0.
    if (tokens[0].indent !== 0) {
      errores.push({
        linea: tokens[0].linea,
        mensaje: 'La primera clave debe empezar sin sangría, en la columna 0.',
        severidad: 'error',
      })
    }
    const resultado = parsearNodo(tokens, 0, tokens[0].indent, errores)
    arbol = resultado.nodo

    let resto = resultado.i
    while (resto < tokens.length) {
      const huerfano = tokens[resto]
      const anterior = resto > 0 ? tokens[resto - 1] : undefined
      const claveAnterior = anterior ? separarClave(anterior.content) : null
      const padreConValor =
        anterior !== undefined &&
        claveAnterior !== null &&
        huerfano.indent > anterior.indent &&
        claveAnterior.resto !== ''

      if (huerfano.indent > (anterior?.indent ?? -1)) {
        errores.push({
          linea: huerfano.linea,
          mensaje: padreConValor
            ? `"${claveAnterior.clave}" ya tiene valor en esa misma línea, así que no admite hijos. Deja "${claveAnterior.clave}:" solo y baja el valor a su propia línea.`
            : 'La sangría no coincide con ningún nivel abierto. Revisa cuántos espacios tiene esta línea.',
          severidad: 'error',
        })
      }

      const reanudado = parsearNodo(tokens, resto, huerfano.indent, errores)
      if (arbol.tipo === 'mapa' && reanudado.nodo.tipo === 'mapa') {
        arbol.pares.push(...reanudado.nodo.pares)
      } else if (arbol.tipo === 'lista' && reanudado.nodo.tipo === 'lista') {
        arbol.items.push(...reanudado.nodo.items)
      }
      resto = Math.max(reanudado.i, resto + 1)
    }
  }

  return {
    arbol,
    errores,
    tieneError: errores.some((error) => error.severidad === 'error'),
    tieneIncompleto: errores.some((error) => error.incompleto === true),
    tieneComentario,
    tieneLineaEnBlanco,
    profundidad: calcularProfundidad(arbol),
    totalClaves: contarClaves(arbol),
    totalListas: contarListas(arbol),
    lineas: lineas.length,
    vacio: tokens.length === 0,
  }
}

/** Busca un nodo por el camino de claves. Devuelve null si no existe. */
export function buscarNodo(nodo: NodoYaml, ruta: string[]): NodoYaml | null {
  let actual: NodoYaml | null = nodo
  for (const clave of ruta) {
    if (!actual) return null
    if (actual.tipo === 'lista') {
      const indice = Number(clave)
      if (!Number.isInteger(indice) || indice < 0 || indice >= actual.items.length) {
        return null
      }
      actual = actual.items[indice]
    } else if (actual.tipo === 'mapa') {
      actual = actual.pares.find((par) => par.clave === clave)?.valor ?? null
    } else {
      return null
    }
  }
  return actual
}

export function nodoTieneContenido(nodo: NodoYaml | null): boolean {
  if (!nodo) return false
  if (nodo.tipo === 'escalar') return nodo.valor !== ''
  if (nodo.tipo === 'lista') return nodo.items.length > 0
  return nodo.pares.length > 0
}

/** Recorre el árbol y junta los pares cuya clave coincide. */
function paresConClave(nodo: NodoYaml, clave: string): ParYaml[] {
  if (nodo.tipo === 'escalar') return []
  if (nodo.tipo === 'lista') {
    return nodo.items.flatMap((item) => paresConClave(item, clave))
  }
  return nodo.pares.flatMap((par) => {
    const propios = par.clave === clave ? [par] : []
    return [...propios, ...paresConClave(par.valor, clave)]
  })
}

function valorComoTexto(nodo: NodoYaml): string {
  if (nodo.tipo === 'escalar') return nodo.valor
  if (nodo.tipo === 'lista') return nodo.items.map(valorComoTexto).join(' ')
  return nodo.pares.map((par) => `${par.clave}: ${valorComoTexto(par.valor)}`).join(' ')
}

/** Devuelve la línea donde vive el último tramo de una ruta, si existe. */
function lineaDeRuta(arbol: NodoYaml, ruta: string[]): number | undefined {
  let actual: NodoYaml | null = arbol
  let linea: number | undefined
  for (const clave of ruta) {
    if (!actual) return undefined
    if (actual.tipo === 'lista') {
      const indice = Number(clave)
      if (!Number.isInteger(indice) || indice < 0 || indice >= actual.items.length) {
        return undefined
      }
      actual = actual.items[indice]
      linea = actual.linea
    } else if (actual.tipo === 'mapa') {
      const par: ParYaml | undefined = actual.pares.find((item) => item.clave === clave)
      if (!par) return undefined
      linea = par.linea
      actual = par.valor
    } else {
      return undefined
    }
  }
  return linea
}

/** Recorre el árbol y devuelve la línea del primer comodín "*" en políticas IAM. */
function lineaDeComodin(nodo: NodoYaml, dentroDePolitica = false): number | undefined {
  if (nodo.tipo === 'escalar') {
    return dentroDePolitica && nodo.valor.trim() === '*' ? nodo.linea : undefined
  }
  if (nodo.tipo === 'lista') {
    for (const item of nodo.items) {
      const encontrada = lineaDeComodin(item, dentroDePolitica)
      if (encontrada) return encontrada
    }
    return undefined
  }
  for (const par of nodo.pares) {
    const esClaveIam =
      dentroDePolitica ||
      par.clave === 'Policies' ||
      par.clave === 'Statement' ||
      par.clave === 'Action' ||
      par.clave === 'NotAction' ||
      par.clave === 'Resource' ||
      par.clave === 'NotResource'
    if (
      (par.clave === 'Action' || par.clave === 'Resource' || par.clave === 'NotAction' || par.clave === 'NotResource') &&
      par.valor.tipo === 'escalar' &&
      par.valor.valor.trim() === '*'
    ) {
      return par.linea
    }
    const encontrada = lineaDeComodin(par.valor, esClaveIam)
    if (encontrada) return encontrada
  }
  return undefined
}

/** Evalúa los requisitos de un reto contra el análisis actual. */
export function evaluarReto(
  analisis: AnalisisYaml,
  reto: RetoYaml,
): ResultadoRequisito[] {
  return reto.requisitos.map((requisito: RequisitoYaml): ResultadoRequisito => {
    switch (requisito.tipo) {
      case 'clave': {
        const nodo = buscarNodo(analisis.arbol, requisito.ruta)
        const cumple = nodoTieneContenido(nodo)
        const linea = lineaDeRuta(analisis.arbol, requisito.ruta)
        return {
          texto: requisito.texto,
          cumple,
          linea,
          estado: cumple ? 'verde' : linea ? 'amarillo' : 'pendiente',
        }
      }
      case 'hijos': {
        const nodo = buscarNodo(analisis.arbol, requisito.ruta)
        const cantidad =
          nodo?.tipo === 'lista'
            ? nodo.items.length
            : nodo?.tipo === 'mapa'
              ? nodo.pares.length
              : 0
        const cumple = cantidad >= requisito.minimo
        const linea = lineaDeRuta(analisis.arbol, requisito.ruta)
        return {
          texto: requisito.texto,
          cumple,
          linea,
          estado: cumple ? 'verde' : linea ? 'amarillo' : 'pendiente',
        }
      }
      case 'profundidad': {
        const cumple = analisis.profundidad >= requisito.minimo
        return { texto: requisito.texto, cumple, estado: cumple ? 'verde' : 'pendiente' }
      }
      case 'buscar': {
        const encontrados = paresConClave(analisis.arbol, requisito.clave)
        const coincidencias = encontrados.filter((par) => {
          if (!requisito.contiene) return true
          return valorComoTexto(par.valor)
            .toLowerCase()
            .includes(requisito.contiene.toLowerCase())
        })
        const cumple = coincidencias.length > 0
        const primero = encontrados[0]
        const vacio = primero ? valorComoTexto(primero.valor).trim() === '' : false
        return {
          texto: requisito.texto,
          cumple,
          linea: (cumple ? coincidencias[0] : primero)?.linea,
          estado: cumple ? 'verde' : primero ? (vacio ? 'amarillo' : 'rojo') : 'pendiente',
        }
      }
      case 'valor': {
        const nodo = buscarNodo(analisis.arbol, requisito.ruta)
        const linea = lineaDeRuta(analisis.arbol, requisito.ruta)
        const escrito = nodo && nodo.tipo === 'escalar' ? nodo.valor : ''
        const cumple =
          escrito.trim().toLowerCase() === requisito.igual.trim().toLowerCase()
        const vacio = nodo !== null && escrito.trim() === ''
        const aMedias = !cumple && !vacio && estaSinTerminar(escrito, requisito.igual)
        return {
          texto: requisito.texto,
          cumple,
          linea,
          estado: cumple
            ? 'verde'
            : vacio || aMedias
              ? 'amarillo'
              : nodo
                ? 'rojo'
                : 'pendiente',
        }
      }
      case 'valor-contiene': {
        const nodo = buscarNodo(analisis.arbol, requisito.ruta)
        const linea = lineaDeRuta(analisis.arbol, requisito.ruta)
        const escrito = nodo && nodo.tipo === 'escalar' ? nodo.valor : ''
        const cumple =
          escrito.trim() !== '' &&
          escrito.toLowerCase().includes(requisito.contiene.toLowerCase())
        const vacio = nodo !== null && escrito.trim() === ''
        const aMedias =
          !cumple && !vacio && nodo !== null && vaPorBuenCamino(escrito, [requisito.contiene])
        return {
          texto: requisito.texto,
          cumple,
          linea,
          estado: cumple
            ? 'verde'
            : vacio || aMedias
              ? 'amarillo'
              : nodo
                ? 'rojo'
                : 'pendiente',
        }
      }
      case 'sin-comodin': {
        const linea = lineaDeComodin(analisis.arbol)
        const cumple = !linea && !analisis.vacio
        return {
          texto: requisito.texto,
          cumple,
          linea,
          estado: linea ? 'rojo' : analisis.vacio ? 'pendiente' : 'verde',
        }
      }
      case 'comentario':
        return {
          texto: requisito.texto,
          cumple: analisis.tieneComentario,
          estado: analisis.tieneComentario ? 'verde' : 'pendiente',
        }
      case 'linea-en-blanco':
        return {
          texto: requisito.texto,
          cumple: analisis.tieneLineaEnBlanco,
          estado: analisis.tieneLineaEnBlanco ? 'verde' : 'pendiente',
        }
      case 'sin-errores':
        return {
          texto: requisito.texto,
          cumple: !analisis.tieneError && !analisis.vacio && !analisis.tieneIncompleto,
          linea: analisis.errores.find((error) => error.severidad === 'error')?.linea,
          estado: analisis.tieneError
            ? 'rojo'
            : analisis.vacio
              ? 'pendiente'
              : analisis.tieneIncompleto
                ? 'amarillo'
                : 'verde',
        }
      default:
        return { texto: 'Requisito desconocido', cumple: false, estado: 'pendiente' }
    }
  })
}

export interface ColoresLineas {
  rojo: number[]
  amarillo: number[]
  verde: number[]
}

export interface ClaveEnLinea {
  linea: number
  ruta: string[]
  tipo: NodoYaml['tipo']
  valor: string
  hijos: number
  indentacion: number
}

/** Devuelve cada clave del documento con su ruta completa y su sangría real. */
export function clavesPorLinea(analisis: AnalisisYaml): ClaveEnLinea[] {
  const salida: ClaveEnLinea[] = []

  function recorrer(nodo: NodoYaml, ruta: string[], sangria: number) {
    if (nodo.tipo === 'escalar') return
    if (nodo.tipo === 'lista') {
      nodo.items.forEach((item, indice) => {
        if (item.tipo === 'escalar') {
          salida.push({
            linea: item.linea,
            ruta: [...ruta, String(indice)],
            tipo: 'escalar',
            valor: item.valor,
            hijos: 0,
            indentacion: sangria,
          })
          return
        }
        recorrer(item, [...ruta, String(indice)], sangria + 2)
      })
      return
    }
    for (const par of nodo.pares) {
      salida.push({
        linea: par.linea,
        ruta: [...ruta, par.clave],
        tipo: par.valor.tipo,
        valor: par.valor.tipo === 'escalar' ? par.valor.valor : '',
        hijos:
          par.valor.tipo === 'escalar'
            ? 0
            : par.valor.tipo === 'lista'
              ? par.valor.items.length
              : par.valor.pares.length,
        indentacion: sangria,
      })
      recorrer(par.valor, [...ruta, par.clave], sangria + 2)
    }
  }

  recorrer(analisis.arbol, [], 0)
  return salida
}

const SEPARADOR_RUTA = '\u0000'

/** Propiedades válidas de una función SAM en Globals.Function o en Resources. */
const CLAVES_FUNCION = [
  'Handler',
  'Runtime',
  'CodeUri',
  'InlineCode',
  'ImageUri',
  'PackageType',
  'MemorySize',
  'Timeout',
  'Environment',
  'Events',
  'Layers',
  'Tracing',
  'Architectures',
  'Role',
  'RolePath',
  'Policies',
  'VpcConfig',
  'Tags',
  'FunctionName',
  'Description',
  'DeadLetterQueue',
  'EphemeralStorage',
  'ProvisionedConcurrencyConfig',
  'AutoPublishAlias',
  'AutoPublishCodeSha256',
  'DeploymentPreference',
  'PermissionsBoundary',
  'ReservedConcurrentExecutions',
  'AssumeRolePolicyDocument',
  'EventInvokeConfig',
  'FileSystemConfigs',
  'FunctionUrlConfig',
  'RuntimeManagementConfig',
  'LoggingConfig',
  'RecursiveLoop',
  'PropagateTags',
  'SnapStart',
  'Metadata',
]

const CLAVES_METADATA = [
  'BuildMethod',
  'BuildProperties',
  'DockerContext',
  'Dockerfile',
  'DockerTag',
  'DockerBuildArgs',
  'CacheFrom',
]

const CLAVES_BUILD_PROPERTIES = [
  'Minify',
  'Target',
  'Sourcemap',
  'EntryPoints',
  'External',
  'Loader',
  'MainFields',
  'Defines',
  'Tsconfig',
  'Cache',
  'Outdir',
  'EsbuildVersion',
  'LogLevel',
  'KeepNames',
  'Format',
  'Splitting',
  'OutExtension',
  'MinifyWhitespace',
  'MinifyIdentifiers',
  'MinifySyntax',
]

const CLAVES_RECURSO = [
  'Type',
  'Properties',
  'DependsOn',
  'Metadata',
  'Condition',
  'DeletionPolicy',
  'UpdateReplacePolicy',
  'CreationPolicy',
  'UpdatePolicy',
  'Connectors',
  'OverrideTransform',
  'IgnoreGlobals',
]

const CLAVES_SALIDA = ['Description', 'Value', 'Export', 'Condition']

const CLAVES_PARAMETRO = [
  'Type',
  'Description',
  'Default',
  'AllowedValues',
  'AllowedPattern',
  'ConstraintDescription',
  'MaxLength',
  'MinLength',
  'MaxValue',
  'MinValue',
  'NoEcho',
]

const CLAVES_EVENTO = ['Type', 'Properties']

const CLAVES_EVENTO_PROPIEDADES = [
  'Path',
  'Method',
  'RestApiId',
  'Auth',
  'RequestParameters',
  'RequestModel',
  'TimeoutInMillis',
  'ApiId',
  'StageName',
  'RouteKey',
  'PayloadFormatVersion',
  'AuthorizerType',
  'BatchSize',
  'Stream',
  'StartingPosition',
  'Queue',
  'Schedule',
  'Input',
]

interface Contexto {
  permitidas: string[] | null
  conocido: boolean
}

/** Claves que puede tener un nivel: null significa "cualquier nombre". */
function clavesDelContexto(padre: string[]): Contexto {
  const n = padre.length
  if (n === 0) return { permitidas: SECCIONES_RAIZ, conocido: true }
  if (n === 1) {
    switch (padre[0]) {
      case 'Globals':
        return { permitidas: ['Function', 'Api', 'HttpApi', 'SimpleTable'], conocido: true }
      case 'Resources':
      case 'Outputs':
      case 'Parameters':
      case 'Mappings':
      case 'Conditions':
        return { permitidas: null, conocido: true }
      default:
        return { permitidas: null, conocido: false }
    }
  }
  if (padre[0] === 'Globals') {
    if (n === 2) return { permitidas: CLAVES_FUNCION, conocido: true }
    if (n === 3 && padre[2] === 'Metadata') {
      return { permitidas: CLAVES_METADATA, conocido: true }
    }
    if (n === 4 && padre[2] === 'Metadata' && padre[3] === 'BuildProperties') {
      return { permitidas: CLAVES_BUILD_PROPERTIES, conocido: true }
    }
    return { permitidas: null, conocido: false }
  }
  if (padre[0] === 'Resources') {
    if (n === 2) return { permitidas: CLAVES_RECURSO, conocido: true }
    if (n === 3 && padre[2] === 'Properties') {
      return { permitidas: CLAVES_FUNCION, conocido: true }
    }
    if (n === 4 && padre[2] === 'Properties' && padre[3] === 'Environment') {
      return { permitidas: ['Variables'], conocido: true }
    }
    if (n === 5 && padre[2] === 'Properties' && padre[3] === 'Environment') {
      return { permitidas: null, conocido: true }
    }
    if (n === 4 && padre[2] === 'Properties' && padre[3] === 'Events') {
      return { permitidas: null, conocido: true }
    }
    if (n === 5 && padre[2] === 'Properties' && padre[3] === 'Events') {
      return { permitidas: CLAVES_EVENTO, conocido: true }
    }
    if (n === 6 && padre[2] === 'Properties' && padre[3] === 'Events' && padre[5] === 'Properties') {
      return { permitidas: CLAVES_EVENTO_PROPIEDADES, conocido: true }
    }
    return { permitidas: null, conocido: false }
  }
  if (padre[0] === 'Outputs') {
    if (n === 2) return { permitidas: CLAVES_SALIDA, conocido: true }
    return { permitidas: null, conocido: false }
  }
  if (padre[0] === 'Parameters') {
    if (n === 2) return { permitidas: CLAVES_PARAMETRO, conocido: true }
    return { permitidas: null, conocido: false }
  }
  return { permitidas: null, conocido: false }
}

/**
 * Secciones válidas en la raíz de un template de CloudFormation / SAM. Cualquier
 * otra clave en la columna 0 no la entiende el despliegue.
 */
const SECCIONES_RAIZ = [
  'AWSTemplateFormatVersion',
  'Description',
  'Metadata',
  'Parameters',
  'Rules',
  'Mappings',
  'Conditions',
  'Transform',
  'Globals',
  'Resources',
  'Outputs',
  'Hooks',
]

interface EsquemaEsperado {
  bloque?: boolean
  valor?: string
  contiene: string[]
}

/** Distancia de edición: sirve para detectar claves casi correctas (typos). */
function distancia(a: string, b: string): number {
  const corto = a.toLowerCase()
  const largo = b.toLowerCase()
  let previa = Array.from({ length: largo.length + 1 }, (_, i) => i)
  for (let i = 1; i <= corto.length; i += 1) {
    const actual = [i]
    for (let j = 1; j <= largo.length; j += 1) {
      const costo = corto[i - 1] === largo[j - 1] ? 0 : 1
      actual[j] = Math.min(previa[j] + 1, actual[j - 1] + 1, previa[j - 1] + costo)
    }
    previa = actual
  }
  return previa[largo.length]
}

function esCasiIgual(a: string, b: string): boolean {
  if (a.length < 4 || b.length < 4) return false
  const margen = Math.max(a.length, b.length) >= 8 ? 2 : 1
  return distancia(a, b) <= margen
}

/** True si lo escrito es solo el principio del valor correcto (te faltan letras). */
function estaSinTerminar(escrito: string, esperado: string): boolean {
  const a = escrito.trim().toLowerCase()
  const b = esperado.trim().toLowerCase()
  return a.length >= 3 && a !== b && b.startsWith(a)
}

/** Última palabra escrita: sirve para saber si el usuario va por el trozo correcto. */
function colaEscrita(escrito: string): string {
  const cola = escrito.trim().match(/[A-Za-z0-9:/\-._]+$/)?.[0] ?? ''
  return cola.toLowerCase()
}

/**
 * True si lo escrito contiene el inicio de algún trozo obligatorio, es decir,
 * todavía está a medio escribir el valor que exige el reto.
 */
function vaPorBuenCamino(escrito: string, trozos: string[]): boolean {
  const cola = colaEscrita(escrito)
  if (cola.length < 3) return false
  return trozos.some((trozo) => trozo.trim().toLowerCase().startsWith(cola))
}

/** Clave sin ":" escrita en su nivel: cuenta como "a medias" solo si ahí encaja. */
function incompletaCoherente(analisis: AnalisisYaml, linea: number): boolean {
  const clave = clavesPorLinea(analisis).find((item) => item.linea === linea)
  if (!clave) return false
  const nombre = clave.ruta[clave.ruta.length - 1]
  const contexto = clavesDelContexto(clave.ruta.slice(0, -1))
  if (!contexto.conocido || contexto.permitidas === null) return true
  if (contexto.permitidas.includes(nombre)) return true
  return contexto.permitidas.some((permitida) => esCasiIgual(nombre, permitida))
}

/**
 * Traduce los requisitos de un reto a un semáforo por línea: rojo si la línea
 * está mal o fuera de sitio, amarillo si va por buen camino y verde si ya cumple.
 */
export function colorearLineas(
  analisis: AnalisisYaml,
  resultados: ResultadoRequisito[],
  reto?: RetoYaml,
): ColoresLineas {
  const prioridad: Record<EstadoLinea, number> = {
    pendiente: 0,
    verde: 1,
    amarillo: 2,
    rojo: 3,
  }
  const porLinea = new Map<number, EstadoLinea>()
  const aMedias = new Set(
    analisis.errores
      .filter((error) => error.incompleto && incompletaCoherente(analisis, error.linea))
      .map((error) => error.linea),
  )

  function marcar(linea: number | undefined, estado: EstadoLinea) {
    if (!linea || linea < 1) return
    // Lo que está a medio teclear nunca es un error: como mucho, amarillo.
    if (aMedias.has(linea) && estado === 'rojo') return
    const previo = porLinea.get(linea) ?? 'pendiente'
    if (prioridad[estado] >= prioridad[previo]) porLinea.set(linea, estado)
  }

  for (const error of analisis.errores) {
    marcar(error.linea, error.severidad === 'error' ? 'rojo' : 'amarillo')
  }
  for (const resultado of resultados) {
    marcar(resultado.linea, resultado.estado)
  }
  if (reto) aplicarEstructura(analisis, reto, marcar)

  const colores: ColoresLineas = { rojo: [], amarillo: [], verde: [] }
  for (const [linea, estado] of porLinea) {
    if (estado === 'rojo') colores.rojo.push(linea)
    else if (estado === 'amarillo') colores.amarillo.push(linea)
    else if (estado === 'verde') colores.verde.push(linea)
  }

  return {
    rojo: colores.rojo.sort((a, b) => a - b),
    amarillo: colores.amarillo.sort((a, b) => a - b),
    verde: colores.verde.sort((a, b) => a - b),
  }
}

/**
 * Compara cada línea escrita con el esquema que exige el reto, para que el
 * semáforo responda aunque la clave exista en el nivel equivocado.
 */
function aplicarEstructura(
  analisis: AnalisisYaml,
  reto: RetoYaml,
  marcar: (linea: number | undefined, estado: EstadoLinea) => void,
) {
  const esperados = new Map<string, EsquemaEsperado>()

  for (const requisito of reto.requisitos) {
    if (!('ruta' in requisito)) continue
    const clave = requisito.ruta.join(SEPARADOR_RUTA)
    const previo = esperados.get(clave) ?? { contiene: [] }
    if (requisito.tipo === 'valor') esperados.set(clave, { ...previo, valor: requisito.igual })
    else if (requisito.tipo === 'valor-contiene') {
      esperados.set(clave, { ...previo, contiene: [...previo.contiene, requisito.contiene] })
    } else {
      esperados.set(clave, { ...previo })
    }

    for (let i = 1; i < requisito.ruta.length; i += 1) {
      const padre = requisito.ruta.slice(0, i).join(SEPARADOR_RUTA)
      const nodo = esperados.get(padre) ?? { contiene: [] }
      if (nodo.valor === undefined && nodo.contiene.length === 0) {
        esperados.set(padre, { ...nodo, bloque: true })
      }
    }
  }

  for (const clave of clavesPorLinea(analisis)) {
    const ruta = clave.ruta.join(SEPARADOR_RUTA)
    const esperado = esperados.get(ruta)
    const escrita = clave.ruta[clave.ruta.length - 1]

    if (!esperado) {
      const padreRuta = clave.ruta.slice(0, -1)
      const contexto = clavesDelContexto(padreRuta)

      if (!contexto.conocido) continue
      if (contexto.permitidas === null) continue
      if (contexto.permitidas.includes(escrita)) continue

      const parecida = contexto.permitidas.find((permitida) => esCasiIgual(escrita, permitida))
      marcar(clave.linea, parecida ? 'amarillo' : 'rojo')
      continue
    }

    if (esperado.bloque) {
      if (clave.tipo === 'escalar') {
        marcar(clave.linea, clave.valor.trim() === '' ? 'amarillo' : 'rojo')
      } else {
        marcar(clave.linea, clave.hijos > 0 ? 'verde' : 'amarillo')
      }
      continue
    }

    if (clave.tipo !== 'escalar') {
      marcar(clave.linea, 'rojo')
      continue
    }

    const escrito = clave.valor.trim()
    if (escrito === '') {
      marcar(clave.linea, 'amarillo')
    } else if (esperado.valor !== undefined) {
      const igual = escrito.toLowerCase() === esperado.valor.trim().toLowerCase()
      if (igual) marcar(clave.linea, 'verde')
      else if (estaSinTerminar(escrito, esperado.valor)) marcar(clave.linea, 'amarillo')
      else marcar(clave.linea, 'rojo')
    } else if (esperado.contiene.length > 0) {
      const contiene = esperado.contiene.every((trozo) =>
        escrito.toLowerCase().includes(trozo.toLowerCase()),
      )
      if (contiene) marcar(clave.linea, 'verde')
      else if (vaPorBuenCamino(escrito, esperado.contiene)) marcar(clave.linea, 'amarillo')
      else marcar(clave.linea, 'rojo')
    } else {
      marcar(clave.linea, 'verde')
    }
  }
}

export function retoCompletado(resultados: ResultadoRequisito[]): boolean {
  return resultados.length > 0 && resultados.every((resultado) => resultado.cumple)
}

/**
 * Analizador estático SAM/CloudFormation: sin IA, solo reglas de sintaxis YAML
 * y comprobaciones enfocadas en el template.yaml inicial de shop-api.
 */
export function comentariosCoach(analisis: AnalisisYaml): MensajeCoach[] {
  const mensajes: MensajeCoach[] = []

  for (const error of analisis.errores.slice(0, 3)) {
    mensajes.push({
      tono: error.severidad === 'error' ? 'error' : 'ojo',
      texto: `L${error.linea}: ${error.mensaje}`,
    })
  }

  if (analisis.vacio) {
    mensajes.push({
      tono: 'tip',
      texto:
        "Empieza con AWSTemplateFormatVersion: '2010-09-09', Transform: AWS::Serverless-2016-10-31 y Globals o Resources.",
    })
    return mensajes
  }

  const lineaComodin = lineaDeComodin(analisis.arbol)
  if (lineaComodin) {
    mensajes.push({
      tono: 'error',
      texto: `L${lineaComodin}: Evita "*" en IAM. Acota la política al ARN o usa políticas SAM específicas.`,
    })
  }

  const tieneResources = buscarNodo(analisis.arbol, ['Resources']) !== null
  const tieneType = paresConClave(analisis.arbol, 'Type').length > 0
  if (tieneType && !tieneResources) {
    mensajes.push({
      tono: 'ojo',
      texto:
        'En SAM, los recursos con Type viven dentro de Resources (no en la raíz del template).',
    })
  }

  const tieneTransform = buscarNodo(analisis.arbol, ['Transform']) !== null
  const raizInvalida = analisis.arbol.pares.find(
    (par) => !SECCIONES_RAIZ.includes(par.clave),
  )
  if (raizInvalida) {
    const parecida = SECCIONES_RAIZ.find((seccion) => esCasiIgual(raizInvalida.clave, seccion))
    mensajes.push({
      tono: 'error',
      texto: parecida
        ? `L${raizInvalida.linea}: "${raizInvalida.clave}" no existe en la raíz. ¿Querías decir "${parecida}"?`
        : `L${raizInvalida.linea}: "${raizInvalida.clave}" no es una sección válida en la columna 0. Usa Transform, Globals, Resources u Outputs.`,
    })
  }
  const tipos = paresConClave(analisis.arbol, 'Type').map((par) =>
    valorComoTexto(par.valor),
  )
  const usaServerless = tipos.some((valor) => valor.startsWith('AWS::Serverless::'))
  if (usaServerless && !tieneTransform) {
    mensajes.push({
      tono: 'error',
      texto:
        'Usas AWS::Serverless::* sin Transform: AWS::Serverless-2016-10-31 en la raíz. CloudFormation lo rechazará.',
    })
  }

  const buildMethod = buscarNodo(analisis.arbol, [
    'Globals',
    'Function',
    'Metadata',
    'BuildMethod',
  ])?.valor
  const entryPointsNodo = buscarNodo(analisis.arbol, [
    'Globals',
    'Function',
    'Metadata',
    'BuildProperties',
    'EntryPoints',
  ])
  const entryPoints =
    entryPointsNodo?.tipo === 'lista'
      ? entryPointsNodo.items.map((item) => item.valor.trim())
      : []

  const recursos = buscarNodo(analisis.arbol, ['Resources'])
  if (recursos?.tipo === 'mapa') {
    for (const recurso of recursos.pares) {
      const tipo = buscarNodo(recurso.valor, ['Type'])?.valor
      if (tipo === 'AWS::Serverless::Function') {
        const handler = buscarNodo(recurso.valor, ['Properties', 'Handler'])?.valor ?? ''
        if (buildMethod === 'esbuild' && handler.startsWith('dist/')) {
          mensajes.push({
            tono: 'ojo',
            texto: `${recurso.clave}: con BuildMethod: esbuild, Handler debe apuntar a src/...handler (no dist/).`,
          })
          break
        }
        if (buildMethod === 'esbuild' && handler.endsWith('.handler')) {
          const archivoTs = `${handler.slice(0, -'.handler'.length)}.ts`
          if (entryPoints.length > 0 && !entryPoints.includes(archivoTs)) {
            mensajes.push({
              tono: 'ojo',
              texto: `${recurso.clave}: falta "${archivoTs}" en Globals.Function.Metadata.BuildProperties.EntryPoints.`,
            })
            break
          }
        }
      }
      if (tipo === 'AWS::DynamoDB::Table' || tipo === 'AWS::S3::Bucket') {
        const retention = buscarNodo(recurso.valor, ['DeletionPolicy'])?.valor
        if (retention !== 'Retain') {
          mensajes.push({
            tono: 'ojo',
            texto: `${recurso.clave} (${tipo}) no tiene DeletionPolicy: Retain. Sin eso puedes perder datos al borrar el stack.`,
          })
          break
        }
      }
    }
  }

  const globalsFunction = buscarNodo(analisis.arbol, ['Globals', 'Function'])
  if (usaServerless && !globalsFunction) {
    mensajes.push({
      tono: 'tip',
      texto:
        'Centraliza Runtime: nodejs20.x, Timeout: 10, MemorySize: 256, Tracing: Active y Metadata (esbuild) en Globals.Function.',
    })
  } else if (usaServerless && !buildMethod) {
    mensajes.push({
      tono: 'tip',
      texto:
        'En shop-api usamos Metadata.BuildMethod: esbuild dentro de Globals.Function para compilar los .ts en sam build.',
    })
  }

  const usaApi = tipos.includes('Api')
  const tieneApiUrl = buscarNodo(analisis.arbol, ['Outputs', 'ApiUrl']) !== null
  if (usaApi && !tieneApiUrl) {
    mensajes.push({
      tono: 'tip',
      texto:
        'Añade Outputs.ApiUrl con !Sub usando ${ServerlessRestApi} para obtener la URL del API Gateway al desplegar.',
    })
  }

  if (!analisis.tieneError && !lineaComodin) {
    mensajes.push({
      tono: 'bien',
      texto: `Sintaxis válida: ${analisis.totalClaves} claves en ${analisis.profundidad} niveles sin errores.`,
    })
  }

  if (mensajes.length === 0) {
    mensajes.push({
      tono: 'tip',
      texto: 'Completa los requisitos del reto y verifica el template con sam validate.',
    })
  }

  return mensajes.slice(0, 6)
}
