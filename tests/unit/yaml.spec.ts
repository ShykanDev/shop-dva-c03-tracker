import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import {
  analizarYaml,
  buscarNodo,
  colorearLineas,
  comentariosCoach,
  evaluarReto,
  retoCompletado,
} from '@/composables/useYaml'
import { EJEMPLO_CORTO, EJEMPLO_REAL, MNEMOTECNIA_SECCIONES, RETOS_YAML } from '@/data/yaml'
import { paso03 } from '@/data/pasos/paso-03'
import YamlView from '@/views/YamlView.vue'

describe('mnemotecnia de secciones', () => {
  it('la secuencia de 5 secciones sale literalmente de las claves del template', () => {
    expect(MNEMOTECNIA_SECCIONES.secuencia).toBe('A · T · G · R · O')
    expect(MNEMOTECNIA_SECCIONES.letras).toHaveLength(5)

    for (const item of MNEMOTECNIA_SECCIONES.letras) {
      expect(item.clave.startsWith(item.letra), `${item.clave} no empieza por ${item.letra}`).toBe(
        true,
      )
      expect(item.palabra.startsWith(item.letra), `${item.palabra} no empieza por ${item.letra}`).toBe(
        true,
      )
    }

    expect(MNEMOTECNIA_SECCIONES.letras.map((item) => item.clave)).toEqual([
      'AWSTemplateFormatVersion',
      'Transform',
      'Globals',
      'Resources',
      'Outputs',
    ])
  })

  it('cada sección de la mnemotecnia existe en EJEMPLO_REAL', () => {
    const analisis = analizarYaml(EJEMPLO_REAL)
    const raices = analisis.arbol.pares.map((par) => par.clave)
    for (const item of MNEMOTECNIA_SECCIONES.letras) {
      expect(raices, `falta ${item.clave} en la raíz`).toContain(item.clave)
    }
  })
})

describe('coherencia con el template.yaml del Paso 3', () => {
  it('EJEMPLO_REAL coincide exactamente con el bloque YAML de paso-03', () => {
    const bloqueYaml = paso03.guia.find((b) => b.tipo === 'codigo' && b.lenguaje === 'yaml')
    expect(bloqueYaml).toBeDefined()
    if (bloqueYaml?.tipo === 'codigo') {
      expect(EJEMPLO_REAL).toBe(bloqueYaml.codigo)
    }
  })
})

describe('parser YAML', () => {
  it('analiza la base mínima SAM sin errores ni comentarios', () => {
    const analisis = analizarYaml(EJEMPLO_CORTO)
    expect(analisis.tieneError).toBe(false)
    expect(analisis.errores).toHaveLength(0)
    expect(analisis.tieneComentario).toBe(false)
    expect(buscarNodo(analisis.arbol, ['Globals', 'Function', 'Runtime'])?.valor).toBe('nodejs20.x')
  })

  it('lee el template.yaml completo de shop-api sin errores ni comentarios', () => {
    const analisis = analizarYaml(EJEMPLO_REAL)
    expect(analisis.errores.filter((e) => e.severidad === 'error')).toHaveLength(0)
    expect(analisis.tieneComentario).toBe(false)

    expect(buscarNodo(analisis.arbol, ['Globals', 'Function', 'Runtime'])?.valor).toBe('nodejs20.x')
    expect(
      buscarNodo(analisis.arbol, ['Globals', 'Function', 'Metadata', 'BuildMethod'])?.valor,
    ).toBe('esbuild')
    expect(
      buscarNodo(analisis.arbol, [
        'Globals',
        'Function',
        'Metadata',
        'BuildProperties',
        'EntryPoints',
        '0',
      ])?.valor,
    ).toBe('src/getProducts.ts')
    expect(
      buscarNodo(analisis.arbol, [
        'Globals',
        'Function',
        'Metadata',
        'BuildProperties',
        'EntryPoints',
        '1',
      ])?.valor,
    ).toBe('src/getProductById.ts')

    const resources = buscarNodo(analisis.arbol, ['Resources'])
    expect(resources?.tipo).toBe('mapa')
    expect(resources?.pares.map((par) => par.clave)).toEqual([
      'GetProductsFunction',
      'GetProductByIdFunction',
    ])

    const pathProducts = buscarNodo(analisis.arbol, [
      'Resources',
      'GetProductsFunction',
      'Properties',
      'Events',
      'GetProducts',
      'Properties',
      'Path',
    ])
    expect(pathProducts?.valor).toBe('/products')

    const pathById = buscarNodo(analisis.arbol, [
      'Resources',
      'GetProductByIdFunction',
      'Properties',
      'Events',
      'GetProductById',
      'Properties',
      'Path',
    ])
    expect(pathById?.valor).toBe('/products/{id}')

    const apiUrl = buscarNodo(analisis.arbol, ['Outputs', 'ApiUrl', 'Value'])
    expect(apiUrl?.valor).toContain('${ServerlessRestApi}')
    expect(analisis.profundidad).toBeGreaterThanOrEqual(6)
  })

  it('detecta el TAB como error', () => {
    const analisis = analizarYaml('Resources:\n\tGetProductsFunction:')
    expect(analisis.tieneError).toBe(true)
    expect(analisis.errores.some((e) => e.mensaje.includes('TAB'))).toBe(true)
  })

  it('detecta la falta de espacio después de los dos puntos', () => {
    const analisis = analizarYaml('Timeout:10')
    expect(analisis.tieneError).toBe(true)
    expect(analisis.errores.some((e) => e.mensaje.includes('espacio'))).toBe(true)
  })

  it('detecta clave repetida en el mismo nivel', () => {
    const analisis = analizarYaml('Timeout: 10\nTimeout: 20')
    expect(analisis.tieneError).toBe(true)
    expect(analisis.errores.some((e) => e.mensaje.includes('repetida'))).toBe(true)
  })

  it('avisa de un valor con dos puntos sin comillas', () => {
    const analisis = analizarYaml('Description: API: Shop')
    expect(analisis.errores.some((e) => e.mensaje.includes('comillas'))).toBe(true)
  })

  it('no se confunde con dos puntos dentro de comillas', () => {
    const analisis = analizarYaml('Description: "API: Shop"')
    expect(analisis.errores.filter((e) => e.severidad === 'error')).toHaveLength(0)
    expect(buscarNodo(analisis.arbol, ['Description'])?.valor).toBe('API: Shop')
  })

  it('lee listas simples como EntryPoints en esbuild', () => {
    const analisis = analizarYaml(
      [
        'Globals:',
        '  Function:',
        '    Metadata:',
        '      BuildProperties:',
        '        EntryPoints:',
        '          - src/getProducts.ts',
        '          - src/getProductById.ts',
      ].join('\n'),
    )
    expect(analisis.tieneError).toBe(false)
    expect(
      buscarNodo(analisis.arbol, [
        'Globals',
        'Function',
        'Metadata',
        'BuildProperties',
        'EntryPoints',
        '1',
      ])?.valor,
    ).toBe('src/getProductById.ts')
  })

  it('cuenta las líneas, claves y listas vacías', () => {
    const analisis = analizarYaml('')
    expect(analisis.vacio).toBe(true)
    expect(analisis.lineas).toBe(1)
    expect(analisis.totalClaves).toBe(0)
  })
})

describe('diagnóstico SAM', () => {
  it('guía al inicio cuando el archivo está vacío', () => {
    const mensajes = comentariosCoach(analizarYaml(''))
    expect(mensajes.some((m) => m.tono === 'tip')).toBe(true)
  })

  it('detecta comodines "*" en políticas IAM y ausencia de Transform', () => {
    const yaml = [
      'Resources:',
      '  Fn:',
      '    Type: AWS::Serverless::Function',
      '    Properties:',
      '      Policies:',
      '        - Statement:',
      '            - Action: "*"',
      '              Resource: "*"',
    ].join('\n')
    const mensajes = comentariosCoach(analizarYaml(yaml))
    expect(mensajes.some((m) => m.tono === 'error' && m.texto.includes('*'))).toBe(true)
    expect(mensajes.some((m) => m.tono === 'error' && m.texto.includes('Transform'))).toBe(true)
  })

  it('avisa cuando falta un archivo en EntryPoints de esbuild', () => {
    const yaml = [
      "AWSTemplateFormatVersion: '2010-09-09'",
      'Transform: AWS::Serverless-2016-10-31',
      'Globals:',
      '  Function:',
      '    Metadata:',
      '      BuildMethod: esbuild',
      '      BuildProperties:',
      '        EntryPoints:',
      '          - src/getProducts.ts',
      'Resources:',
      '  GetProductByIdFunction:',
      '    Type: AWS::Serverless::Function',
      '    Properties:',
      '      Handler: src/getProductById.handler',
    ].join('\n')
    const mensajes = comentariosCoach(analizarYaml(yaml))
    expect(mensajes.some((m) => m.tono === 'ojo' && m.texto.includes('EntryPoints'))).toBe(true)
  })

  it('no supera seis mensajes en el template.yaml de shop-api', () => {
    const mensajes = comentariosCoach(analizarYaml(EJEMPLO_REAL))
    expect(mensajes.length).toBeLessThanOrEqual(6)
    expect(mensajes.some((m) => m.tono === 'bien')).toBe(true)
  })
})

describe('retos de shop-api', () => {
  function porId(id: string) {
    return RETOS_YAML.find((reto) => reto.id === id)!
  }

  it('ninguna plantilla de reto completa su propio reto ni lleva comentarios', () => {
    for (const reto of RETOS_YAML) {
      expect(reto.plantilla, reto.id).not.toContain('#')
      const resultados = evaluarReto(analizarYaml(reto.plantilla), reto)
      expect(retoCompletado(resultados), reto.id).toBe(false)
    }
  })

  it('el reto 1 completa la cabecera SAM', () => {
    const yaml = [
      "AWSTemplateFormatVersion: '2010-09-09'",
      'Transform: AWS::Serverless-2016-10-31',
      '',
      'Globals:',
    ].join('\n')
    expect(retoCompletado(evaluarReto(analizarYaml(yaml), porId('reto-1')))).toBe(true)
  })

  it('el reto 2 completa Globals.Function', () => {
    const yaml = [
      "AWSTemplateFormatVersion: '2010-09-09'",
      'Transform: AWS::Serverless-2016-10-31',
      'Globals:',
      '  Function:',
      '    Runtime: nodejs20.x',
      '    Timeout: 10',
      '    MemorySize: 256',
      '    Tracing: Active',
    ].join('\n')
    expect(retoCompletado(evaluarReto(analizarYaml(yaml), porId('reto-2')))).toBe(true)
  })

  it('el reto 3 completa Metadata con esbuild y los 2 EntryPoints', () => {
    const yaml = [
      "AWSTemplateFormatVersion: '2010-09-09'",
      'Transform: AWS::Serverless-2016-10-31',
      'Globals:',
      '  Function:',
      '    Metadata:',
      '      BuildMethod: esbuild',
      '      BuildProperties:',
      '        Minify: false',
      '        Target: es2022',
      '        EntryPoints:',
      '          - src/getProducts.ts',
      '          - src/getProductById.ts',
    ].join('\n')
    expect(retoCompletado(evaluarReto(analizarYaml(yaml), porId('reto-3')))).toBe(true)
  })

  it('el reto 4 completa GetProductsFunction con Handler, CodeUri y PRODUCTS_TABLE', () => {
    const yaml = [
      "AWSTemplateFormatVersion: '2010-09-09'",
      'Transform: AWS::Serverless-2016-10-31',
      'Resources:',
      '  GetProductsFunction:',
      '    Type: AWS::Serverless::Function',
      '    Properties:',
      '      Handler: src/getProducts.handler',
      '      CodeUri: .',
      '      Environment:',
      '        Variables:',
      '          PRODUCTS_TABLE: Shop-Products',
    ].join('\n')
    expect(retoCompletado(evaluarReto(analizarYaml(yaml), porId('reto-4')))).toBe(true)
  })

  it('el reto 5 completa Events.GetProducts con GET /products', () => {
    const yaml = [
      porId('reto-5').plantilla,
      '        GetProducts:',
      '          Type: Api',
      '          Properties:',
      '            Path: /products',
      '            Method: get',
    ].join('\n')
    expect(retoCompletado(evaluarReto(analizarYaml(yaml), porId('reto-5')))).toBe(true)
  })

  it('el reto 6 completa GetProductByIdFunction con /products/{id}', () => {
    const yaml = [
      porId('reto-6').plantilla,
      '    Type: AWS::Serverless::Function',
      '    Properties:',
      '      Handler: src/getProductById.handler',
      '      CodeUri: .',
      '      Environment:',
      '        Variables:',
      '          PRODUCTS_TABLE: Shop-Products',
      '      Events:',
      '        GetProductById:',
      '          Type: Api',
      '          Properties:',
      '            Path: /products/{id}',
      '            Method: get',
    ].join('\n')
    expect(retoCompletado(evaluarReto(analizarYaml(yaml), porId('reto-6')))).toBe(true)
  })

  it('el reto 7 completa Outputs.ApiUrl con !Sub', () => {
    const yaml = [
      porId('reto-7').plantilla,
      '    Description: Base URL del API Gateway',
      '    Value: !Sub "https://${ServerlessRestApi}.execute-api.${AWS::Region}.amazonaws.com/Prod/"',
    ].join('\n')
    expect(retoCompletado(evaluarReto(analizarYaml(yaml), porId('reto-7')))).toBe(true)
  })

  it('el reto 8 se completa exactamente con el template.yaml de shop-api (EJEMPLO_REAL)', () => {
    expect(retoCompletado(evaluarReto(analizarYaml(EJEMPLO_REAL), porId('reto-8')))).toBe(true)
  })
})

describe('semáforo en vivo mientras escribes', () => {
  function porId(id: string) {
    return RETOS_YAML.find((reto) => reto.id === id)!
  }

  function colorear(texto: string, id = 'reto-2') {
    const analisis = analizarYaml(texto)
    const reto = porId(id)
    return colorearLineas(analisis, evaluarReto(analisis, reto), reto)
  }

  it('pinta rojo el valor equivocado en el momento', () => {
    const colores = colorear(
      [
        "AWSTemplateFormatVersion: '2010-09-09'",
        'Transform: AWS::Serverless-2016-10-31',
        '',
        'Globals:',
        '  Function:',
        '    Runtime: nodejs18.x',
      ].join('\n'),
    )
    expect(colores.rojo).toContain(6)
    expect(colores.verde).toContain(4)
    expect(colores.verde).toContain(5)
  })

  it('pinta amarillo la clave que estás a medio escribir', () => {
    const colores = colorear(
      [
        "AWSTemplateFormatVersion: '2010-09-09'",
        'Transform: AWS::Serverless-2016-10-31',
        '',
        'Globals:',
        '  Function:',
        '    Runtime: nodejs20.x',
        '    Timeout:',
      ].join('\n'),
    )
    expect(colores.amarillo).toContain(7)
    expect(colores.verde).toContain(6)
    expect(colores.rojo).toHaveLength(0)
  })

  it('pinta verde el bloque completo', () => {
    const colores = colorear(
      [
        "AWSTemplateFormatVersion: '2010-09-09'",
        'Transform: AWS::Serverless-2016-10-31',
        '',
        'Globals:',
        '  Function:',
        '    Runtime: nodejs20.x',
        '    Timeout: 10',
        '    MemorySize: 256',
        '    Tracing: Active',
      ].join('\n'),
    )
    expect(colores.verde).toEqual([4, 5, 6, 7, 8, 9])
    expect(colores.rojo).toHaveLength(0)
    expect(colores.amarillo).toHaveLength(0)
  })

  it('pinta rojo lo que está en el nivel equivocado', () => {
    const colores = colorear(
      ['Globals:', '  Function: nodejs20.x', '    Timeout: 10'].join('\n'),
    )
    expect(colores.rojo).toContain(2)
    expect(colores.rojo).toContain(3)
  })

  it('pinta verde cada EntryPoint de la lista', () => {
    const colores = colorear(
      [
        "AWSTemplateFormatVersion: '2010-09-09'",
        'Transform: AWS::Serverless-2016-10-31',
        'Globals:',
        '  Function:',
        '    Metadata:',
        '      BuildMethod: esbuild',
        '      BuildProperties:',
        '        Minify: false',
        '        Target: es2022',
        '        EntryPoints:',
        '          - src/getProducts.ts',
        '          - src/getProductById.ts',
      ].join('\n'),
      'reto-3',
    )
    expect(colores.verde).toContain(11)
    expect(colores.verde).toContain(12)
    expect(colores.rojo).toHaveLength(0)
  })

  it('pinta rojo un EntryPoint que no toca', () => {
    const colores = colorear(
      [
        'Globals:',
        '  Function:',
        '    Metadata:',
        '      BuildMethod: esbuild',
        '      BuildProperties:',
        '        Minify: false',
        '        Target: es2022',
        '        EntryPoints:',
        '          - src/getProducts.ts',
        '          - src/otraCosa.ts',
      ].join('\n'),
      'reto-3',
    )
    expect(colores.rojo).toContain(10)
    expect(colores.verde).toContain(9)
  })

  it('pinta rojo una sección de raíz inventada', () => {
    const colores = colorear(
      ["AWSTemplateFormatVersion: '2010-09-09'", 'Recursos:', 'Globals:'].join('\n'),
      'reto-1',
    )
    expect(colores.rojo).toContain(2)
  })

  it('pinta amarillo una sección de raíz con una errata', () => {
    const colores = colorear(
      ["AWSTemplateFormatVersion: '2010-09-09'", 'Transfor: AWS::Serverless-2016-10-31'].join('\n'),
      'reto-1',
    )
    expect(colores.amarillo).toContain(2)
    expect(colores.rojo).not.toContain(2)
  })

  it('pinta rojo Template en lugar de Transform', () => {
    const colores = colorear(
      [
        "AWSTemplateFormatVersion: '2010-09-09'",
        'Template: AWS::Serverless::Function',
        'Globals:',
      ].join('\n'),
      'reto-1',
    )
    expect(colores.rojo).toContain(2)
  })

  it('respeta las secciones válidas que el reto no pide', () => {
    const colores = colorear(
      [
        "AWSTemplateFormatVersion: '2010-09-09'",
        'Description: Mi API',
        'Transform: AWS::Serverless-2016-10-31',
        '',
        'Globals:',
      ].join('\n'),
      'reto-1',
    )
    expect(colores.rojo).not.toContain(2)
  })

  it('no ensucia con rojos las claves legítimas que el reto no comprueba', () => {
    const reto = porId('reto-8')
    const pintado = colorearLineas(analizarYaml(reto.plantilla), evaluarReto(analizarYaml(reto.plantilla), reto), reto)
    expect(pintado.rojo).not.toContain(18)
    expect(pintado.rojo).not.toContain(11)
    expect(pintado.rojo).not.toContain(12)
  })

  it('marca amarillo el bloque declarado pero todavía vacío', () => {
    const colores = colorear(
      ['Resources:', '  GetProductsFunction:', 'Outputs:'].join('\n'),
      'reto-8',
    )
    expect(colores.amarillo).toContain(3)
    expect(colores.rojo).not.toContain(3)
  })

  it('pinta rojo un valor incompleto de Outputs.ApiUrl', () => {
    const colores = colorear(
      [
        'Outputs:',
        '  ApiUrl:',
        '    Value: !Sub "https://mi-api.example.com/"',
      ].join('\n'),
      'reto-7',
    )
    expect(colores.rojo).toContain(3)
  })
})

describe('valores a medio escribir', () => {
  function porId(id: string) {
    return RETOS_YAML.find((reto) => reto.id === id)!
  }

  function colorear(texto: string, id: string) {
    const analisis = analizarYaml(texto)
    const reto = porId(id)
    return colorearLineas(analisis, evaluarReto(analisis, reto), reto)
  }

  const cabecera = (transform: string) =>
    ["AWSTemplateFormatVersion: '2010-09-09'", `Transform: ${transform}`, '', 'Globals:'].join('\n')

  it('un prefijo del valor correcto es amarillo, no rojo', () => {
    const colores = colorear(cabecera('AWS::Serverless-2016-10-'), 'reto-1')
    expect(colores.amarillo).toContain(2)
    expect(colores.rojo).not.toContain(2)
  })

  it('el valor correcto completo es verde', () => {
    const colores = colorear(cabecera('AWS::Serverless-2016-10-31'), 'reto-1')
    expect(colores.verde).toContain(2)
  })

  it('un valor de otra familia sigue siendo rojo', () => {
    const colores = colorear(cabecera('AWS::S3::Bucket'), 'reto-1')
    expect(colores.rojo).toContain(2)
  })

  it('un runtime a medio escribir es amarillo', () => {
    const colores = colorear(
      [
        "AWSTemplateFormatVersion: '2010-09-09'",
        'Transform: AWS::Serverless-2016-10-31',
        '',
        'Globals:',
        '  Function:',
        '    Runtime: nodejs2',
      ].join('\n'),
      'reto-2',
    )
    expect(colores.amarillo).toContain(6)
    expect(colores.rojo).not.toContain(6)
  })

  it('un runtime de otra versión mayor es rojo', () => {
    const colores = colorear(
      [
        "AWSTemplateFormatVersion: '2010-09-09'",
        'Transform: AWS::Serverless-2016-10-31',
        '',
        'Globals:',
        '  Function:',
        '    Runtime: nodejs18.x',
      ].join('\n'),
      'reto-2',
    )
    expect(colores.rojo).toContain(6)
  })

  it('el panel de requisitos también muestra amarillo a medio escribir', () => {
    const analisis = analizarYaml(cabecera('AWS::Serverless-2016-10-'))
    const resultados = evaluarReto(analisis, porId('reto-1'))
    const transform = resultados.find((r) => r.texto.includes('Transform'))
    expect(transform?.estado).toBe('amarillo')
    expect(transform?.cumple).toBe(false)
  })
})

describe('claves a medio teclear', () => {
  const porId = (id: string) => RETOS_YAML.find((reto) => reto.id === id)!

  function colorear(texto: string, id: string) {
    const analisis = analizarYaml(texto)
    const reto = porId(id)
    return colorearLineas(analisis, evaluarReto(analisis, reto), reto)
  }

  const base = [
    "AWSTemplateFormatVersion: '2010-09-09'",
    'Transform: AWS::Serverless-2016-10-31',
    '',
    'Globals:',
    '  Function:',
    '    Runtime: nodejs20.x',
  ]

  it('una clave sin ":" es amarilla, no roja', () => {
    const colores = colorear([...base, '    Timeout'].join('\n'), 'reto-2')
    expect(colores.amarillo).toContain(7)
    expect(colores.rojo).not.toContain(7)
  })

  it('una clave sin ":" no cuenta como error de sintaxis', () => {
    const analisis = analizarYaml([...base, '    Timeout'].join('\n'))
    expect(analisis.tieneError).toBe(false)
    expect(analisis.tieneIncompleto).toBe(true)
  })

  it('una clave con ":" pero sin valor sigue siendo amarilla', () => {
    const colores = colorear([...base, '    Timeout:'].join('\n'), 'reto-2')
    expect(colores.amarillo).toContain(7)
    expect(colores.rojo).not.toContain(7)
  })

  it('un error de sintaxis real sigue siendo rojo', () => {
    const colores = colorear([...base, '    Timeout: [sin cerrar'].join('\n'), 'reto-2')
    expect(colores.amarillo).not.toContain(7)
  })

  it('un valor equivocado sí es rojo', () => {
    const colores = colorear([...base, '    Timeout: 5'].join('\n'), 'reto-2')
    expect(colores.rojo).toContain(7)
  })

  it('"El YAML no tiene errores" espera a que termines de escribir', () => {
    const analisis = analizarYaml([...base, '    Timeout'].join('\n'))
    const requisito = evaluarReto(analisis, porId('reto-2')).find((r) =>
      r.texto.includes('errores de sintaxis'),
    )
    expect(requisito?.estado).toBe('amarillo')
    expect(requisito?.cumple).toBe(false)
  })

  it('una palabra inventada sin ":" es roja, no amarilla', () => {
    const colores = colorear(
      [...base, '    Aquipongcualquiercosaymelotomacomovalido'].join('\n'),
      'reto-2',
    )
    expect(colores.rojo).toContain(7)
    expect(colores.amarillo).not.toContain(7)
  })

  it('una clave real sin ":" sigue siendo amarilla', () => {
    for (const clave of ['Metadata', 'MemorySize', 'Handler', 'Timeout', 'Tracing']) {
      const colores = colorear([...base, `    ${clave}`].join('\n'), 'reto-2')
      expect(colores.amarillo).toContain(7)
      expect(colores.rojo).not.toContain(7)
    }
  })

  it('una clave válida en el nivel equivocado es roja', () => {
    const colores = colorear([...base, '    BuildMethod'].join('\n'), 'reto-2')
    expect(colores.rojo).toContain(7)
    expect(colores.amarillo).not.toContain(7)
  })

  it('una tira larga de letras sin forma de clave es roja', () => {
    const analisis = analizarYaml([...base, '    asdfghjklqwertyuiopzx'].join('\n'))
    expect(analisis.tieneError).toBe(true)
    expect(analisis.tieneIncompleto).toBe(false)
  })
})

describe('semáforo por línea', () => {
  function porId(id: string) {
    return RETOS_YAML.find((reto) => reto.id === id)!
  }

  it('marca en verde las líneas que cumplen un requisito', () => {
    const analisis = analizarYaml(
      ['Resources:', '  GetProductsFunction:', '    Type: AWS::Serverless::Function'].join('\n'),
    )
    const colores = colorearLineas(analisis, evaluarReto(analisis, porId('reto-4')))
    expect(colores.verde).toContain(3)
  })

  it('marca en amarillo una clave iniciada pero vacía', () => {
    const analisis = analizarYaml(
      [
        'Resources:',
        '  GetProductsFunction:',
        '    Type: AWS::Serverless::Function',
        '    Properties:',
        '      Handler:',
      ].join('\n'),
    )
    const colores = colorearLineas(analisis, evaluarReto(analisis, porId('reto-4')))
    expect(colores.amarillo).toContain(5)
    expect(colores.rojo).not.toContain(5)
  })

  it('marca en rojo un valor que no coincide con el reto', () => {
    const analisis = analizarYaml(
      ['Resources:', '  GetProductsFunction:', '    Type: AWS::S3::Bucket'].join('\n'),
    )
    const colores = colorearLineas(analisis, evaluarReto(analisis, porId('reto-4')))
    expect(colores.rojo).toContain(3)
  })

  it('marca en rojo las líneas con error de sintaxis', () => {
    const analisis = analizarYaml('Resources:\n\tGetProductsFunction:')
    const colores = colorearLineas(analisis, evaluarReto(analisis, porId('reto-4')))
    expect(colores.rojo).toContain(2)
  })

  it('no pinta nada en un documento vacío', () => {
    const analisis = analizarYaml('')
    const colores = colorearLineas(analisis, evaluarReto(analisis, porId('reto-4')))
    expect(colores.rojo).toHaveLength(0)
    expect(colores.amarillo).toHaveLength(0)
    expect(colores.verde).toHaveLength(0)
  })
})

describe('YamlView IDE', () => {
  it('abre directamente en el Simulador IDE enfocado en shop-api', () => {
    const wrapper = mount(YamlView)
    expect(wrapper.text()).toContain('Simulador IDE')
    expect(wrapper.find('textarea[aria-label="Editor de YAML"]').exists()).toBe(true)
    expect(wrapper.text()).toContain('Cabecera SAM')
    expect(wrapper.text()).toContain('shop-api')
  })

  it('muestra los pasos del reto activo en orden', () => {
    const wrapper = mount(YamlView)
    const reto = RETOS_YAML[0]
    for (const paso of reto.pasos) {
      expect(wrapper.text()).toContain(paso)
    }
  })

  it('cada reto define pasos para resolverlo', () => {
    for (const reto of RETOS_YAML) {
      expect(reto.pasos.length, reto.id).toBeGreaterThanOrEqual(2)
      for (const paso of reto.pasos) {
        expect(paso.trim().length, reto.id).toBeGreaterThan(10)
      }
    }
  })

  it('el reto 8 se corresponde con el template.yaml real de shop-api', () => {
    expect(retoCompletado(evaluarReto(analizarYaml(EJEMPLO_REAL), RETOS_YAML[7]))).toBe(true)
    expect(RETOS_YAML[7].titulo).toContain('template.yaml')
  })
})
