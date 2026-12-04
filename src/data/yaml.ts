export interface ReglaOroYaml {
  id: string
  numero: number
  titulo: string
  regla: string
  ejemplo: string
  porque: string
}

export interface ReglaProduccion {
  id: string
  titulo: string
  porque: string
  como: string
  nivel: 'obligatorio' | 'recomendado'
}

export interface PneumotecniaYaml {
  letra: string
  titulo: string
  frase: string
}

export interface TrampaYaml {
  mal: string
  bien: string
  porque: string
}

export interface GlosarioYaml {
  termino: string
  definicion: string
  ejemplo: string
}

export interface ClaveEjemplo {
  id: string
  clave: string
  tipo: string
  explica: string
  snippet: string
}

export type RequisitoYaml =
  | { tipo: 'clave'; ruta: string[]; contiene?: string; texto: string }
  | { tipo: 'hijos'; ruta: string[]; minimo: number; texto: string }
  | { tipo: 'profundidad'; minimo: number; texto: string }
  | { tipo: 'buscar'; clave: string; contiene?: string; texto: string }
  | { tipo: 'valor'; ruta: string[]; igual: string; texto: string }
  | { tipo: 'valor-contiene'; ruta: string[]; contiene: string; texto: string }
  | { tipo: 'sin-comodin'; texto: string }
  | { tipo: 'comentario'; texto: string }
  | { tipo: 'linea-en-blanco'; texto: string }
  | { tipo: 'sin-errores'; texto: string }

export interface RetoYaml {
  id: string
  titulo: string
  nivel: string
  objetivo: string
  pista: string
  pasos: string[]
  plantilla: string
  requisitos: RequisitoYaml[]
  ejecuta?: string
}

export const EJEMPLO_REAL = `AWSTemplateFormatVersion: '2010-09-09'
Transform: AWS::Serverless-2016-10-31

Globals:
  Function:
    Runtime: nodejs20.x
    Timeout: 10
    MemorySize: 256
    Tracing: Active
    Metadata:
      BuildMethod: esbuild
      BuildProperties:
        Minify: false
        Target: es2022
        EntryPoints:
          - src/getProducts.ts
          - src/getProductById.ts

Resources:
  GetProductsFunction:
    Type: AWS::Serverless::Function
    Properties:
      Handler: src/getProducts.handler
      CodeUri: .
      Environment:
        Variables:
          PRODUCTS_TABLE: Shop-Products
      Events:
        GetProducts:
          Type: Api
          Properties:
            Path: /products
            Method: get

  GetProductByIdFunction:
    Type: AWS::Serverless::Function
    Properties:
      Handler: src/getProductById.handler
      CodeUri: .
      Environment:
        Variables:
          PRODUCTS_TABLE: Shop-Products
      Events:
        GetProductById:
          Type: Api
          Properties:
            Path: /products/{id}
            Method: get

Outputs:
  ApiUrl:
    Description: Base URL del API Gateway
    Value: !Sub "https://\${ServerlessRestApi}.execute-api.\${AWS::Region}.amazonaws.com/Prod/"`

export const EJEMPLO_CORTO = `AWSTemplateFormatVersion: '2010-09-09'
Transform: AWS::Serverless-2016-10-31

Globals:
  Function:
    Runtime: nodejs20.x
    Timeout: 10

Resources:
  GetProductsFunction:
    Type: AWS::Serverless::Function
    Properties:
      Handler: src/getProducts.handler
      CodeUri: .
      Events:
        GetProducts:
          Type: Api
          Properties:
            Path: /products
            Method: get`

export const REGLAS_ORO: ReglaOroYaml[] = [
  {
    id: 'sangria',
    numero: 1,
    titulo: 'Sangría de 2 en 2',
    regla:
      'Cada nivel se sangra 2 espacios más que su padre. Los hermanos empiezan en la misma columna.',
    ejemplo: ['Resources:', '  GetProductsFunction:', '    Type: AWS::Serverless::Function'].join(
      '\n',
    ),
    porque:
      'La sangría ES la jerarquía. Si GetProductByIdFunction queda con 4 espacios en lugar de 2, termina metida dentro de GetProductsFunction y sam validate falla.',
  },
  {
    id: 'tabs',
    numero: 2,
    titulo: 'Nunca uses TAB',
    regla:
      'Solo espacios. Un TAB invisible cambia la columna y YAML rechaza el archivo.',
    ejemplo: ['Globals:', '  Function:', '    Runtime: nodejs20.x'].join('\n'),
    porque:
      'El TAB no tiene ancho fijo: tu editor lo dibuja de una forma y SAM lo rechaza al parsear. En el editor del simulador la tecla Tab inserta 2 espacios.',
  },
  {
    id: 'dos-puntos',
    numero: 3,
    titulo: 'Dos puntos y un espacio',
    regla: 'La forma correcta es clave: valor. Siempre un espacio después de los dos puntos.',
    ejemplo: ['Runtime: nodejs20.x', 'Timeout: 10', 'CodeUri: .'].join('\n'),
    porque:
      'Si escribes Timeout:10 sin espacio, YAML lo lee como una sola palabra en vez de clave y valor, y CloudFormation marca propiedad inválida.',
  },
  {
    id: 'listas',
    numero: 4,
    titulo: 'Guion y espacio para listas',
    regla: 'Cada elemento de una lista empieza con "-" y un espacio. Todos al mismo nivel.',
    ejemplo: ['EntryPoints:', '  - src/getProducts.ts', '  - src/getProductById.ts'].join('\n'),
    porque:
      'En tu template, EntryPoints es una lista de archivos TypeScript para esbuild. Sin el guion y su espacio, esbuild no encuentra los archivos.',
  },
  {
    id: 'comentarios',
    numero: 5,
    titulo: 'El gato # comenta',
    regla:
      'Todo lo que va después de # no se ejecuta. Sirve para anotar decisiones sin afectar el template.',
    ejemplo: [
      '# esbuild compila .ts directo sin paso manual de tsc',
      'BuildMethod: esbuild',
    ].join('\n'),
    porque:
      'El comentario ayuda a recordar por qué elegiste Timeout: 10 o Minify: false sin alterar lo que lee CloudFormation.',
  },
  {
    id: 'mayusculas',
    numero: 6,
    titulo: 'Las mayúsculas importan',
    regla: 'Properties, properties y PROPERTIES son claves distintas. Respeta el nombre exacto de AWS.',
    ejemplo: ['Type: AWS::Serverless::Function', 'MemorySize: 256'].join('\n'),
    porque:
      'YAML distingue mayúsculas y CloudFormation exige el nombre exacto. Un timeout: 10 en minúscula es ignorado o rechazado.',
  },
  {
    id: 'comillas',
    numero: 7,
    titulo: 'Comillas cuando el valor lo necesita',
    regla: 'Fechas como 2010-09-09 o URLs con variables en !Sub van entre comillas para evitar ambigüedad.',
    ejemplo: [
      "AWSTemplateFormatVersion: '2010-09-09'",
      'Value: !Sub "https://${ServerlessRestApi}.execute-api.${AWS::Region}.amazonaws.com/Prod/"',
    ].join('\n'),
    porque:
      'Sin comillas, 2010-09-09 podría interpretarse como fecha en lugar de texto y una cadena con caracteres especiales puede romper el parser.',
  },
]

export const REGLAS_PRODUCCION: ReglaProduccion[] = [
  {
    id: 'transform-sam',
    titulo: 'Declara Transform para usar SAM',
    porque:
      'CloudFormation puro no entiende Globals ni AWS::Serverless::Function. Transform: AWS::Serverless-2016-10-31 activa la macro de SAM que los expande.',
    como: [
      "AWSTemplateFormatVersion: '2010-09-09'",
      'Transform: AWS::Serverless-2016-10-31',
    ].join('\n'),
    nivel: 'obligatorio',
  },
  {
    id: 'globals-comunes',
    titulo: 'Centraliza en Globals.Function',
    porque:
      'En lugar de repetir Runtime, Timeout, MemorySize, Tracing y Metadata en GetProductsFunction y GetProductByIdFunction, los declaras una vez en Globals.Function.',
    como: [
      'Globals:',
      '  Function:',
      '    Runtime: nodejs20.x',
      '    Timeout: 10',
      '    MemorySize: 256',
      '    Tracing: Active',
    ].join('\n'),
    nivel: 'recomendado',
  },
  {
    id: 'timeout-memoria',
    titulo: 'Sube Timeout de 3 s y fija MemorySize',
    porque:
      'El default de Lambda son 3 segundos y 128 MB. Con SDK v3 + cold start hacia DynamoDB puede rozar el límite; 10 s y 256 MB dan margen y más CPU.',
    como: ['Timeout: 10', 'MemorySize: 256'].join('\n'),
    nivel: 'recomendado',
  },
  {
    id: 'esbuild-entrypoints',
    titulo: 'Alinea esbuild EntryPoints con Handler',
    porque:
      'Con BuildMethod: esbuild, SAM compila cada archivo listado en EntryPoints. El Handler apunta a src/<archivo>.handler (no a dist/), con CodeUri: .',
    como: [
      'Metadata:',
      '  BuildMethod: esbuild',
      '  BuildProperties:',
      '    Minify: false',
      '    Target: es2022',
      '    EntryPoints:',
      '      - src/getProducts.ts',
      '      - src/getProductById.ts',
    ].join('\n'),
    nivel: 'obligatorio',
  },
  {
    id: 'env-tabla',
    titulo: 'Pasa la tabla por Environment.Variables',
    porque:
      'Inyectar PRODUCTS_TABLE: Shop-Products en Environment.Variables evita hardcodear el nombre en TypeScript: tu código solo lee process.env.PRODUCTS_TABLE.',
    como: [
      'Environment:',
      '  Variables:',
      '    PRODUCTS_TABLE: Shop-Products',
    ].join('\n'),
    nivel: 'obligatorio',
  },
  {
    id: 'una-funcion-por-ruta',
    titulo: 'Una Lambda por operación y ruta',
    porque:
      'GetProductsFunction atiende GET /products y GetProductByIdFunction atiende GET /products/{id}. Evitas un monolito con un switch gigante y puedes ajustar permisos o memoria por función.',
    como: [
      'Events:',
      '  GetProductById:',
      '    Type: Api',
      '    Properties:',
      '      Path: /products/{id}',
      '      Method: get',
    ].join('\n'),
    nivel: 'recomendado',
  },
  {
    id: 'tracing-xray',
    titulo: 'Tracing: Active para ver latencias',
    porque:
      'Activa AWS X-Ray en tus Lambdas. Así puedes ver cuánto tarda el cold start, el handler y la llamada a DynamoDB desde la consola.',
    como: ['Tracing: Active'].join('\n'),
    nivel: 'recomendado',
  },
  {
    id: 'output-apiurl',
    titulo: 'Expón ApiUrl en Outputs con !Sub',
    porque:
      'Cuando no declaras un recurso Api propio, SAM crea ServerlessRestApi en stage Prod. Outputs.ApiUrl imprime la URL exacta al terminar sam deploy para copiarla a VITE_API_URL.',
    como: [
      'Outputs:',
      '  ApiUrl:',
      '    Description: Base URL del API Gateway',
      '    Value: !Sub "https://${ServerlessRestApi}.execute-api.${AWS::Region}.amazonaws.com/Prod/"',
    ].join('\n'),
    nivel: 'obligatorio',
  },
]

export const PNEUMOTECNIAS: PneumotecniaYaml[] = [
  {
    letra: 'S',
    titulo: 'Sangría siempre de 2',
    frase: 'Si dudas, cuenta: 2, 4, 6, 8, 10, 12. Nunca impares.',
  },
  {
    letra: 'A',
    titulo: 'Alinea a los hermanos',
    frase: 'GetProductsFunction y GetProductByIdFunction empiezan ambas en la columna 2.',
  },
  {
    letra: 'N',
    titulo: 'Nada de TAB',
    frase: 'Espacios, solo espacios. Un TAB invisible rompe todo el template.',
  },
  {
    letra: 'G',
    titulo: 'Guion con espacio',
    frase: '"- src/getProducts.ts" es elemento de EntryPoints. Sin espacio falla.',
  },
  {
    letra: 'R',
    titulo: 'Respeta mayúsculas',
    frase: 'CodeUri, MemorySize y BuildMethod llevan CamelCase exacto.',
  },
  {
    letra: 'E',
    titulo: 'Entrecomilla lo especial',
    frase: "'2010-09-09' y la URL de !Sub van entre comillas.",
  },
]

export const TRAMPAS: TrampaYaml[] = [
  {
    mal: 'Metadata:\n  BuildMethod: esbuild\nHandler: dist/getProducts.handler',
    bien: 'Metadata:\n  BuildMethod: esbuild\nHandler: src/getProducts.handler',
    porque:
      'Con esbuild, SAM compila el .ts por ti y el Handler debe apuntar a src/<archivo>.handler. Usar dist/ solo aplica si compilas a mano con tsc.',
  },
  {
    mal: 'EntryPoints:\n  - src/getProducts.ts\nHandler: src/getProductById.handler',
    bien: 'EntryPoints:\n  - src/getProducts.ts\n  - src/getProductById.ts',
    porque:
      'Si agregas GetProductByIdFunction pero olvidas añadir src/getProductById.ts a EntryPoints, sam build no empaqueta el segundo handler.',
  },
  {
    mal: 'AWSTemplateFormatVersion: 2010-09-09',
    bien: "AWSTemplateFormatVersion: '2010-09-09'",
    porque:
      'CloudFormation espera un texto literal con esa fecha. Sin comillas, algunos parsers YAML la convierten en objeto Date.',
  },
  {
    mal: 'Resources:\n  GetProductsFunction:\n    Type: AWS::Serverless::Function',
    bien: 'Transform: AWS::Serverless-2016-10-31\nResources:\n  GetProductsFunction:\n    Type: AWS::Serverless::Function',
    porque:
      'Sin la línea Transform en la raíz, CloudFormation no reconoce AWS::Serverless::Function ni Globals.',
  },
  {
    mal: 'Environment:\n  PRODUCTS_TABLE: Shop-Products',
    bien: 'Environment:\n  Variables:\n    PRODUCTS_TABLE: Shop-Products',
    porque:
      'Dentro de Environment siempre va la clave intermedia Variables: antes de cada variable de entorno.',
  },
  {
    mal: 'Properties:\n  Path: products\n  Method: get',
    bien: 'Properties:\n  Path: /products\n  Method: get',
    porque:
      'Las rutas de API Gateway en SAM siempre empiezan con "/". Y para el parámetro de ruta se usan llaves: /products/{id}.',
  },
  {
    mal: 'Outputs:\n  ApiUrl:\n    Value: !Sub "https://${RestApi}.execute-api.${AWS::Region}.amazonaws.com/Prod/"',
    bien: 'Outputs:\n  ApiUrl:\n    Value: !Sub "https://${ServerlessRestApi}.execute-api.${AWS::Region}.amazonaws.com/Prod/"',
    porque:
      'Como no declaraste un recurso AWS::Serverless::Api llamado RestApi, el API implícito que genera SAM se llama ServerlessRestApi.',
  },
]

export const GLOSARIO: GlosarioYaml[] = [
  {
    termino: 'AWSTemplateFormatVersion',
    definicion: 'Versión del formato de plantillas CloudFormation. Siempre es la cadena \'2010-09-09\'.',
    ejemplo: "AWSTemplateFormatVersion: '2010-09-09'",
  },
  {
    termino: 'Transform',
    definicion: 'Macro que convierte sintaxis corta de SAM en recursos completos de CloudFormation.',
    ejemplo: 'Transform: AWS::Serverless-2016-10-31',
  },
  {
    termino: 'Globals.Function',
    definicion: 'Bloque de valores por defecto que heredan todas las AWS::Serverless::Function.',
    ejemplo: 'Globals:\n  Function:\n    Runtime: nodejs20.x\n    Timeout: 10',
  },
  {
    termino: 'BuildMethod: esbuild',
    definicion: 'Indica a sam build que use esbuild para compilar TypeScript a JS sin paso previo de tsc.',
    ejemplo: 'Metadata:\n  BuildMethod: esbuild',
  },
  {
    termino: 'EntryPoints',
    definicion: 'Lista de archivos .ts que esbuild debe empaquetar dentro de Globals.Function.Metadata.',
    ejemplo: 'EntryPoints:\n  - src/getProducts.ts\n  - src/getProductById.ts',
  },
  {
    termino: 'Handler',
    definicion: 'Archivo y función exportada que Lambda ejecuta: ruta-sin-extension.nombreExportado.',
    ejemplo: 'Handler: src/getProducts.handler',
  },
  {
    termino: 'CodeUri',
    definicion: 'Carpeta raíz del código de la función. Con "." apunta a la raíz de shop-api.',
    ejemplo: 'CodeUri: .',
  },
  {
    termino: 'Environment.Variables',
    definicion: 'Variables de entorno disponibles dentro de la Lambda vía process.env.',
    ejemplo: 'Environment:\n  Variables:\n    PRODUCTS_TABLE: Shop-Products',
  },
  {
    termino: 'Events (Type: Api)',
    definicion: 'Conecta la Lambda a un endpoint HTTP de API Gateway creando el API automáticamente.',
    ejemplo: 'Events:\n  GetProducts:\n    Type: Api\n    Properties:\n      Path: /products\n      Method: get',
  },
  {
    termino: 'ServerlessRestApi',
    definicion: 'Nombre lógico del API Gateway implícito que SAM crea cuando usas Events de tipo Api.',
    ejemplo: '${ServerlessRestApi}',
  },
  {
    termino: '!Sub',
    definicion: 'Función intrínseca que sustituye ${Variables} y pseudo-parámetros como ${AWS::Region}.',
    ejemplo: 'Value: !Sub "https://${ServerlessRestApi}.execute-api.${AWS::Region}.amazonaws.com/Prod/"',
  },
  {
    termino: 'Outputs',
    definicion: 'Valores impresos en consola tras sam deploy y consultables en CloudFormation.',
    ejemplo: 'Outputs:\n  ApiUrl:\n    Description: Base URL del API Gateway',
  },
]

export const CLAVES_EJEMPLO: ClaveEjemplo[] = [
  {
    id: 'version',
    clave: 'AWSTemplateFormatVersion',
    tipo: 'Texto entre comillas',
    explica:
      'Declara la versión del formato CloudFormation. Siempre es \'2010-09-09\' entre comillas.',
    snippet: "AWSTemplateFormatVersion: '2010-09-09'",
  },
  {
    id: 'transform',
    clave: 'Transform',
    tipo: 'Texto',
    explica:
      'Activa AWS SAM. Permite usar Globals y AWS::Serverless::Function en lugar de decenas de líneas de CloudFormation puro.',
    snippet: 'Transform: AWS::Serverless-2016-10-31',
  },
  {
    id: 'globals',
    clave: 'Globals',
    tipo: 'Mapa',
    explica:
      'Valores heredados por todas tus funciones: Runtime nodejs20.x, Timeout 10 s, MemorySize 256 MB, Tracing Active y la configuración de esbuild.',
    snippet:
      'Globals:\n  Function:\n    Runtime: nodejs20.x\n    Timeout: 10\n    MemorySize: 256\n    Tracing: Active',
  },
  {
    id: 'metadata-esbuild',
    clave: 'Metadata (esbuild)',
    tipo: 'Mapa dentro de Globals.Function',
    explica:
      'Le dice a sam build que compile TypeScript con esbuild usando Target es2022, sin minificar para depurar mejor, tomando los archivos de EntryPoints.',
    snippet:
      'Metadata:\n  BuildMethod: esbuild\n  BuildProperties:\n    Minify: false\n    Target: es2022\n    EntryPoints:\n      - src/getProducts.ts\n      - src/getProductById.ts',
  },
  {
    id: 'resources',
    clave: 'Resources',
    tipo: 'Mapa de recursos',
    explica:
      'Los recursos reales que SAM despliega en AWS: aquí viven tus dos funciones GetProductsFunction y GetProductByIdFunction.',
    snippet:
      'Resources:\n  GetProductsFunction:\n    Type: AWS::Serverless::Function',
  },
  {
    id: 'handler-codeuri',
    clave: 'Handler y CodeUri',
    tipo: 'Propiedades de Function',
    explica:
      'CodeUri: . indica la raíz del proyecto; Handler: src/getProducts.handler apunta al export const handler de src/getProducts.ts.',
    snippet: 'Handler: src/getProducts.handler\nCodeUri: .',
  },
  {
    id: 'environment',
    clave: 'Environment',
    tipo: 'Mapa con Variables',
    explica:
      'Define process.env.PRODUCTS_TABLE = "Shop-Products" dentro de cada Lambda para no fijar el nombre de la tabla en el código.',
    snippet: 'Environment:\n  Variables:\n    PRODUCTS_TABLE: Shop-Products',
  },
  {
    id: 'events-api',
    clave: 'Events (Type: Api)',
    tipo: 'Mapa de eventos HTTP',
    explica:
      'Expone cada Lambda por API Gateway: GET /products y GET /products/{id} (donde {id} llega en event.pathParameters.id).',
    snippet:
      'Events:\n  GetProductById:\n    Type: Api\n    Properties:\n      Path: /products/{id}\n      Method: get',
  },
  {
    id: 'outputs',
    clave: 'Outputs (ApiUrl)',
    tipo: 'Mapa de salidas',
    explica:
      'Imprime la URL base del API Gateway implícito (ServerlessRestApi) en la región desplegada, lista para pegarla en VITE_API_URL.',
    snippet:
      'Outputs:\n  ApiUrl:\n    Description: Base URL del API Gateway\n    Value: !Sub "https://${ServerlessRestApi}.execute-api.${AWS::Region}.amazonaws.com/Prod/"',
  },
]

export interface LetraSeccionYaml {
  letra: string
  palabra: string
  clave: string
  queEs: string
}

export interface GrupoSeccionYaml {
  nombre: string
  alcance: string
  letras: string
  detalle: string
}

export interface MnemotecniaSecciones {
  secuencia: string
  frase: string
  idea: string
  letras: LetraSeccionYaml[]
  grupos: GrupoSeccionYaml[]
  ordenNoObligatorio: string
}

export const MNEMOTECNIA_SECCIONES: MnemotecniaSecciones = {
  secuencia: 'A · T · G · R · O',
  frase: '«Abre, Transforma, Guarda, Recursos, Ofrece»',
  idea:
    'Tu template.yaml inicial tiene cinco claves en la columna 0: A = AWSTemplateFormatVersion, T = Transform, G = Globals, R = Resources y O = Outputs. Con esas cinco letras recuerdas todo el archivo de memoria.',
  letras: [
    {
      letra: 'A',
      palabra: 'Abre',
      clave: 'AWSTemplateFormatVersion',
      queEs:
        "Abres el archivo declarando la versión del formato CloudFormation: '2010-09-09'.",
    },
    {
      letra: 'T',
      palabra: 'Transforma',
      clave: 'Transform',
      queEs:
        'Transformas CloudFormation en AWS SAM con AWS::Serverless-2016-10-31 para habilitar Globals y AWS::Serverless::Function.',
    },
    {
      letra: 'G',
      palabra: 'Guarda',
      clave: 'Globals',
      queEs:
        'Guardas la configuración compartida de tus Lambdas: nodejs20.x, Timeout 10, MemorySize 256, Tracing Active y compilación con esbuild.',
    },
    {
      letra: 'R',
      palabra: 'Recursos',
      clave: 'Resources',
      queEs:
        'Declaras GetProductsFunction (GET /products) y GetProductByIdFunction (GET /products/{id}), ambas conectadas a Shop-Products.',
    },
    {
      letra: 'O',
      palabra: 'Ofrece',
      clave: 'Outputs',
      queEs:
        'Ofreces ApiUrl al terminar el deploy para obtener la URL del API Gateway y usarla en VITE_API_URL.',
    },
  ],
  grupos: [
    {
      nombre: 'La cabecera',
      alcance: 'activa CloudFormation + SAM',
      letras: 'A · T',
      detalle:
        'Son solo dos líneas, pero sin Transform ninguna función AWS::Serverless::Function ni el bloque Globals funciona.',
    },
    {
      nombre: 'La base compartida',
      alcance: 'evita repetir en cada Lambda',
      letras: 'G',
      detalle:
        'Globals.Function aplica Runtime, Timeout, memoria, X-Ray y esbuild automáticamente a ambas funciones.',
    },
    {
      nombre: 'Lo que despliegas y lees',
      alcance: 'Lambdas + API + URL',
      letras: 'R · O',
      detalle:
        'Resources crea las 2 Lambdas y el API Gateway implícito ServerlessRestApi; Outputs te devuelve su URL.',
    },
  ],
  ordenNoObligatorio:
    'Nota práctica: aunque en YAML el orden de las claves raíz no cambia el resultado final, mantener A·T·G·R·O hace que cualquiera lea tu template de arriba abajo igual que se ejecuta: versión → SAM → defaults → funciones → URL de salida.',
}

export const LECTURA_EJEMPLO_REAL: { titulo: string; md: string }[] = [
  {
    titulo: '1. Cabecera: CloudFormation + Macro SAM',
    md: "AWSTemplateFormatVersion: '2010-09-09' fija la sintaxis de CloudFormation y Transform: AWS::Serverless-2016-10-31 activa SAM para transformar cada AWS::Serverless::Function en Lambda + Rol IAM + permisos + API Gateway.",
  },
  {
    titulo: '2. Globals.Function: herencia para todas tus Lambdas',
    md: 'Todo lo que pongas bajo Globals.Function lo heredan GetProductsFunction y GetProductByIdFunction: Runtime nodejs20.x, Timeout 10 s, MemorySize 256 MB y Tracing Active (X-Ray).',
  },
  {
    titulo: '3. Metadata + esbuild: TypeScript directo sin tsc manual',
    md: 'BuildMethod: esbuild compila tus .ts al hacer sam build. Target es2022 genera JS moderno para Node 20, Minify: false deja legibles los errores en CloudWatch, y EntryPoints lista exactamente los dos archivos de entrada.',
  },
  {
    titulo: '4. GetProductsFunction: listar y filtrar catálogo',
    md: 'Handler: src/getProducts.handler busca el archivo src/getProducts.ts y su export const handler. CodeUri: . toma la raíz de shop-api. Environment.Variables.PRODUCTS_TABLE inyecta Shop-Products en process.env.PRODUCTS_TABLE.',
  },
  {
    titulo: '5. GetProductByIdFunction: ruta dinámica /products/{id}',
    md: 'Comparte CodeUri y PRODUCTS_TABLE, pero su Handler apunta a src/getProductById.handler y su evento Api expone Path: /products/{id}. En el código, el segmento {id} llega en event.pathParameters.id.',
  },
  {
    titulo: '6. Events Type: Api y Outputs.ApiUrl',
    md: 'Como ambas funciones usan Type: Api sin RestApiId explícito, SAM crea un API Gateway llamado ServerlessRestApi con stage Prod. Outputs.ApiUrl usa !Sub para armar la URL real con ${ServerlessRestApi} y ${AWS::Region}.',
  },
]

export const RETOS_YAML: RetoYaml[] = [
  {
    id: 'reto-1',
    titulo: 'Cabecera SAM (A · T)',
    nivel: 'Paso 1 · Base',
    objetivo:
      'Empieza el template.yaml de shop-api declarando las dos líneas obligatorias de la raíz: la versión de CloudFormation entre comillas y la transformación SAM.',
    pista:
      "Escribe AWSTemplateFormatVersion: '2010-09-09' y debajo Transform: AWS::Serverless-2016-10-31 en la columna 0.",
    pasos: [
      "Añade AWSTemplateFormatVersion: '2010-09-09' en la primera línea.",
      'Añade Transform: AWS::Serverless-2016-10-31 justo debajo, sin sangría.',
      'Deja al menos una línea en blanco para separar la cabecera de Globals.',
    ],
    plantilla: [
      'AWSTemplateFormatVersion:',
      'Globals:',
    ].join('\n'),
    ejecuta: 'sam validate',
    requisitos: [
      {
        tipo: 'valor',
        ruta: ['AWSTemplateFormatVersion'],
        igual: '2010-09-09',
        texto: "AWSTemplateFormatVersion es '2010-09-09'",
      },
      {
        tipo: 'valor',
        ruta: ['Transform'],
        igual: 'AWS::Serverless-2016-10-31',
        texto: 'Transform es AWS::Serverless-2016-10-31',
      },
      { tipo: 'linea-en-blanco', texto: 'Separa la cabecera con una línea en blanco' },
      { tipo: 'sin-errores', texto: 'El YAML no tiene errores de sintaxis' },
    ],
  },
  {
    id: 'reto-2',
    titulo: 'Globals de ejecución',
    nivel: 'Paso 2 · Globals',
    objetivo:
      'Configura los valores compartidos de todas tus Lambdas bajo Globals.Function: Runtime nodejs20.x, Timeout 10, MemorySize 256 y Tracing Active.',
    pista:
      'Globals va en columna 0, Function a 2 espacios, y Runtime, Timeout, MemorySize y Tracing a 4 espacios.',
    pasos: [
      'Mantén Runtime: nodejs20.x dentro de Globals.Function.',
      'Agrega Timeout: 10 (evita el límite de 3 s por defecto).',
      'Agrega MemorySize: 256 y Tracing: Active.',
    ],
    plantilla: [
      "AWSTemplateFormatVersion: '2010-09-09'",
      'Transform: AWS::Serverless-2016-10-31',
      '',
      'Globals:',
      '  Function:',
      '    Runtime: nodejs20.x',
    ].join('\n'),
    ejecuta: 'sam validate',
    requisitos: [
      {
        tipo: 'valor',
        ruta: ['Globals', 'Function', 'Runtime'],
        igual: 'nodejs20.x',
        texto: 'Runtime es nodejs20.x',
      },
      {
        tipo: 'valor',
        ruta: ['Globals', 'Function', 'Timeout'],
        igual: '10',
        texto: 'Timeout es 10 segundos',
      },
      {
        tipo: 'valor',
        ruta: ['Globals', 'Function', 'MemorySize'],
        igual: '256',
        texto: 'MemorySize es 256 MB',
      },
      {
        tipo: 'valor',
        ruta: ['Globals', 'Function', 'Tracing'],
        igual: 'Active',
        texto: 'Tracing está en Active (X-Ray)',
      },
      { tipo: 'sin-errores', texto: 'El YAML no tiene errores de sintaxis' },
    ],
  },
  {
    id: 'reto-3',
    titulo: 'Compilar TS con esbuild',
    nivel: 'Paso 3 · Metadata',
    objetivo:
      'Añade Metadata dentro de Globals.Function para que sam build compile TypeScript con esbuild (Minify: false, Target: es2022) y ambos EntryPoints.',
    pista:
      'Metadata va al mismo nivel que Runtime (4 espacios). BuildMethod y BuildProperties van a 6 espacios. EntryPoints es una lista con "- src/getProducts.ts" y "- src/getProductById.ts".',
    pasos: [
      'Bajo Globals.Function añade Metadata: con BuildMethod: esbuild.',
      'Añade BuildProperties: con Minify: false y Target: es2022.',
      'Añade EntryPoints: con la lista de los dos archivos: src/getProducts.ts y src/getProductById.ts.',
    ],
    plantilla: [
      "AWSTemplateFormatVersion: '2010-09-09'",
      'Transform: AWS::Serverless-2016-10-31',
      '',
      'Globals:',
      '  Function:',
      '    Runtime: nodejs20.x',
      '    Timeout: 10',
      '    MemorySize: 256',
      '    Tracing: Active',
      '    Metadata:',
      '      BuildMethod:',
    ].join('\n'),
    ejecuta: 'sam build',
    requisitos: [
      {
        tipo: 'valor',
        ruta: ['Globals', 'Function', 'Metadata', 'BuildMethod'],
        igual: 'esbuild',
        texto: 'BuildMethod es esbuild',
      },
      {
        tipo: 'valor',
        ruta: ['Globals', 'Function', 'Metadata', 'BuildProperties', 'Minify'],
        igual: 'false',
        texto: 'Minify es false para depurar mejor',
      },
      {
        tipo: 'valor',
        ruta: ['Globals', 'Function', 'Metadata', 'BuildProperties', 'Target'],
        igual: 'es2022',
        texto: 'Target es es2022',
      },
      {
        tipo: 'valor',
        ruta: ['Globals', 'Function', 'Metadata', 'BuildProperties', 'EntryPoints', '0'],
        igual: 'src/getProducts.ts',
        texto: 'Primer EntryPoint: src/getProducts.ts',
      },
      {
        tipo: 'valor',
        ruta: ['Globals', 'Function', 'Metadata', 'BuildProperties', 'EntryPoints', '1'],
        igual: 'src/getProductById.ts',
        texto: 'Segundo EntryPoint: src/getProductById.ts',
      },
      { tipo: 'sin-errores', texto: 'El YAML no tiene errores de sintaxis' },
    ],
  },
  {
    id: 'reto-4',
    titulo: 'Lambda GetProductsFunction',
    nivel: 'Paso 4 · Resources',
    objetivo:
      'Declara la primera función en Resources: GetProductsFunction con su Type SAM, Handler, CodeUri: . y la variable de entorno PRODUCTS_TABLE: Shop-Products.',
    pista:
      'GetProductsFunction va a 2 espacios bajo Resources. Type y Properties a 4 espacios. Environment -> Variables -> PRODUCTS_TABLE: Shop-Products.',
    pasos: [
      'Asegura Type: AWS::Serverless::Function en GetProductsFunction.',
      'En Properties pon Handler: src/getProducts.handler y CodeUri: .',
      'Añade Environment -> Variables -> PRODUCTS_TABLE: Shop-Products.',
    ],
    plantilla: [
      "AWSTemplateFormatVersion: '2010-09-09'",
      'Transform: AWS::Serverless-2016-10-31',
      '',
      'Resources:',
      '  GetProductsFunction:',
      '    Type: AWS::Serverless::Function',
      '    Properties:',
      '      Handler:',
    ].join('\n'),
    ejecuta: 'sam validate',
    requisitos: [
      {
        tipo: 'valor',
        ruta: ['Resources', 'GetProductsFunction', 'Type'],
        igual: 'AWS::Serverless::Function',
        texto: 'GetProductsFunction es AWS::Serverless::Function',
      },
      {
        tipo: 'valor',
        ruta: ['Resources', 'GetProductsFunction', 'Properties', 'Handler'],
        igual: 'src/getProducts.handler',
        texto: 'Handler apunta a src/getProducts.handler',
      },
      {
        tipo: 'valor',
        ruta: ['Resources', 'GetProductsFunction', 'Properties', 'CodeUri'],
        igual: '.',
        texto: 'CodeUri es "." (raíz de shop-api)',
      },
      {
        tipo: 'valor',
        ruta: [
          'Resources',
          'GetProductsFunction',
          'Properties',
          'Environment',
          'Variables',
          'PRODUCTS_TABLE',
        ],
        igual: 'Shop-Products',
        texto: 'PRODUCTS_TABLE vale Shop-Products',
      },
      { tipo: 'sin-errores', texto: 'El YAML no tiene errores de sintaxis' },
    ],
  },
  {
    id: 'reto-5',
    titulo: 'Evento API GET /products',
    nivel: 'Paso 5 · Events',
    objetivo:
      'Conecta GetProductsFunction a API Gateway mediante Events.GetProducts de tipo Api escuchando GET /products.',
    pista:
      'Events va dentro de Properties (mismo nivel que Handler). Dentro va GetProducts -> Type: Api y Properties -> Path: /products y Method: get.',
    pasos: [
      'Dentro de Properties añade Events: y debajo GetProducts:.',
      'En GetProducts pon Type: Api y Properties:.',
      'Dentro de Properties del evento pon Path: /products y Method: get.',
    ],
    plantilla: [
      "AWSTemplateFormatVersion: '2010-09-09'",
      'Transform: AWS::Serverless-2016-10-31',
      '',
      'Resources:',
      '  GetProductsFunction:',
      '    Type: AWS::Serverless::Function',
      '    Properties:',
      '      Handler: src/getProducts.handler',
      '      CodeUri: .',
      '      Environment:',
      '        Variables:',
      '          PRODUCTS_TABLE: Shop-Products',
      '      Events:',
    ].join('\n'),
    ejecuta: 'sam local start-api',
    requisitos: [
      {
        tipo: 'valor',
        ruta: [
          'Resources',
          'GetProductsFunction',
          'Properties',
          'Events',
          'GetProducts',
          'Type',
        ],
        igual: 'Api',
        texto: 'El evento GetProducts es de Type: Api',
      },
      {
        tipo: 'valor',
        ruta: [
          'Resources',
          'GetProductsFunction',
          'Properties',
          'Events',
          'GetProducts',
          'Properties',
          'Path',
        ],
        igual: '/products',
        texto: 'Expone la ruta /products',
      },
      {
        tipo: 'valor',
        ruta: [
          'Resources',
          'GetProductsFunction',
          'Properties',
          'Events',
          'GetProducts',
          'Properties',
          'Method',
        ],
        igual: 'get',
        texto: 'Usa el método HTTP get',
      },
      { tipo: 'sin-errores', texto: 'El YAML no tiene errores de sintaxis' },
    ],
  },
  {
    id: 'reto-6',
    titulo: 'Segunda Lambda: /products/{id}',
    nivel: 'Paso 6 · Resources',
    objetivo:
      'Añade GetProductByIdFunction como hermana de GetProductsFunction (columna 2) para atender GET /products/{id} leyendo de Shop-Products.',
    pista:
      'GetProductByIdFunction empieza en la columna 2 (igual que GetProductsFunction). Handler: src/getProductById.handler, CodeUri: ., PRODUCTS_TABLE: Shop-Products y evento GetProductById con Path: /products/{id}.',
    pasos: [
      'Declara GetProductByIdFunction al mismo nivel que GetProductsFunction.',
      'Configura Handler: src/getProductById.handler, CodeUri: . y PRODUCTS_TABLE: Shop-Products.',
      'Añade Events -> GetProductById -> Type: Api con Path: /products/{id} y Method: get.',
    ],
    plantilla: [
      "AWSTemplateFormatVersion: '2010-09-09'",
      'Transform: AWS::Serverless-2016-10-31',
      '',
      'Resources:',
      '  GetProductsFunction:',
      '    Type: AWS::Serverless::Function',
      '    Properties:',
      '      Handler: src/getProducts.handler',
      '      CodeUri: .',
      '      Environment:',
      '        Variables:',
      '          PRODUCTS_TABLE: Shop-Products',
      '      Events:',
      '        GetProducts:',
      '          Type: Api',
      '          Properties:',
      '            Path: /products',
      '            Method: get',
      '',
      '  GetProductByIdFunction:',
    ].join('\n'),
    ejecuta: 'sam validate && sam build',
    requisitos: [
      {
        tipo: 'valor',
        ruta: ['Resources', 'GetProductByIdFunction', 'Type'],
        igual: 'AWS::Serverless::Function',
        texto: 'GetProductByIdFunction es AWS::Serverless::Function',
      },
      {
        tipo: 'valor',
        ruta: ['Resources', 'GetProductByIdFunction', 'Properties', 'Handler'],
        igual: 'src/getProductById.handler',
        texto: 'Handler apunta a src/getProductById.handler',
      },
      {
        tipo: 'valor',
        ruta: ['Resources', 'GetProductByIdFunction', 'Properties', 'CodeUri'],
        igual: '.',
        texto: 'CodeUri es "."',
      },
      {
        tipo: 'valor',
        ruta: [
          'Resources',
          'GetProductByIdFunction',
          'Properties',
          'Environment',
          'Variables',
          'PRODUCTS_TABLE',
        ],
        igual: 'Shop-Products',
        texto: 'PRODUCTS_TABLE vale Shop-Products',
      },
      {
        tipo: 'valor',
        ruta: [
          'Resources',
          'GetProductByIdFunction',
          'Properties',
          'Events',
          'GetProductById',
          'Type',
        ],
        igual: 'Api',
        texto: 'El evento GetProductById es de Type: Api',
      },
      {
        tipo: 'valor',
        ruta: [
          'Resources',
          'GetProductByIdFunction',
          'Properties',
          'Events',
          'GetProductById',
          'Properties',
          'Path',
        ],
        igual: '/products/{id}',
        texto: 'Expone la ruta dinámica /products/{id}',
      },
      {
        tipo: 'valor',
        ruta: [
          'Resources',
          'GetProductByIdFunction',
          'Properties',
          'Events',
          'GetProductById',
          'Properties',
          'Method',
        ],
        igual: 'get',
        texto: 'Usa el método HTTP get',
      },
      { tipo: 'sin-errores', texto: 'El YAML no tiene errores de sintaxis' },
    ],
  },
  {
    id: 'reto-7',
    titulo: 'Salida Outputs.ApiUrl',
    nivel: 'Paso 7 · Outputs',
    objetivo:
      'Declara Outputs.ApiUrl al final del template usando !Sub con ${ServerlessRestApi} y ${AWS::Region} para obtener la URL base del stage /Prod/.',
    pista:
      'Outputs va en columna 0, ApiUrl a 2 espacios, Description y Value a 4 espacios. Value: !Sub "https://${ServerlessRestApi}.execute-api.${AWS::Region}.amazonaws.com/Prod/".',
    pasos: [
      'Bajo Outputs añade ApiUrl:.',
      'Añade Description: Base URL del API Gateway.',
      'Añade Value con !Sub usando ${ServerlessRestApi}, ${AWS::Region} y /Prod/.',
    ],
    plantilla: [
      "AWSTemplateFormatVersion: '2010-09-09'",
      'Transform: AWS::Serverless-2016-10-31',
      '',
      'Resources:',
      '  GetProductsFunction:',
      '    Type: AWS::Serverless::Function',
      '    Properties:',
      '      Handler: src/getProducts.handler',
      '      CodeUri: .',
      '      Events:',
      '        GetProducts:',
      '          Type: Api',
      '          Properties:',
      '            Path: /products',
      '            Method: get',
      '',
      'Outputs:',
      '  ApiUrl:',
    ].join('\n'),
    ejecuta: 'sam deploy --guided',
    requisitos: [
      {
        tipo: 'clave',
        ruta: ['Outputs', 'ApiUrl', 'Description'],
        texto: 'ApiUrl tiene Description',
      },
      {
        tipo: 'valor-contiene',
        ruta: ['Outputs', 'ApiUrl', 'Value'],
        contiene: '!Sub',
        texto: 'Value usa la función intrínseca !Sub',
      },
      {
        tipo: 'valor-contiene',
        ruta: ['Outputs', 'ApiUrl', 'Value'],
        contiene: 'ServerlessRestApi',
        texto: 'Inserta el ID implícito ${ServerlessRestApi}',
      },
      {
        tipo: 'valor-contiene',
        ruta: ['Outputs', 'ApiUrl', 'Value'],
        contiene: 'AWS::Region',
        texto: 'Inserta la región ${AWS::Region}',
      },
      {
        tipo: 'valor-contiene',
        ruta: ['Outputs', 'ApiUrl', 'Value'],
        contiene: '/Prod/',
        texto: 'Apunta al stage /Prod/',
      },
      { tipo: 'sin-errores', texto: 'El YAML no tiene errores de sintaxis' },
    ],
  },
  {
    id: 'reto-8',
    titulo: 'template.yaml completo de shop-api',
    nivel: 'Paso 8 · Integrador',
    objetivo:
      'Completa el template.yaml completo del Paso 3: Globals con nodejs20.x y esbuild (2 EntryPoints), GetProductsFunction (/products), GetProductByIdFunction (/products/{id}) y Outputs.ApiUrl.',
    pista:
      'Completa los huecos: en Globals.Function faltan MemorySize, Tracing y el segundo EntryPoint; en Resources falta GetProductByIdFunction; y al final Outputs.ApiUrl.',
    pasos: [
      'Completa Globals.Function con MemorySize: 256, Tracing: Active y src/getProductById.ts en EntryPoints.',
      'Completa GetProductsFunction con PRODUCTS_TABLE: Shop-Products y evento GET /products.',
      'Añade GetProductByIdFunction completa con /products/{id}.',
      'Añade Outputs.ApiUrl con Description y Value !Sub.',
    ],
    plantilla: [
      "AWSTemplateFormatVersion: '2010-09-09'",
      'Transform: AWS::Serverless-2016-10-31',
      '',
      'Globals:',
      '  Function:',
      '    Runtime: nodejs20.x',
      '    Timeout: 10',
      '    Metadata:',
      '      BuildMethod: esbuild',
      '      BuildProperties:',
      '        Minify: false',
      '        Target: es2022',
      '        EntryPoints:',
      '          - src/getProducts.ts',
      '',
      'Resources:',
      '  GetProductsFunction:',
      '    Type: AWS::Serverless::Function',
      '    Properties:',
      '      Handler: src/getProducts.handler',
      '      CodeUri: .',
      '',
      'Outputs:',
    ].join('\n'),
    ejecuta: 'sam validate && sam build && sam deploy --guided',
    requisitos: [
      {
        tipo: 'valor',
        ruta: ['Globals', 'Function', 'Runtime'],
        igual: 'nodejs20.x',
        texto: 'Runtime global es nodejs20.x',
      },
      {
        tipo: 'valor',
        ruta: ['Globals', 'Function', 'Timeout'],
        igual: '10',
        texto: 'Timeout global es 10 s',
      },
      {
        tipo: 'valor',
        ruta: ['Globals', 'Function', 'MemorySize'],
        igual: '256',
        texto: 'MemorySize global es 256 MB',
      },
      {
        tipo: 'valor',
        ruta: ['Globals', 'Function', 'Tracing'],
        igual: 'Active',
        texto: 'Tracing global está Active',
      },
      {
        tipo: 'valor',
        ruta: ['Globals', 'Function', 'Metadata', 'BuildMethod'],
        igual: 'esbuild',
        texto: 'BuildMethod es esbuild',
      },
      {
        tipo: 'valor',
        ruta: ['Globals', 'Function', 'Metadata', 'BuildProperties', 'EntryPoints', '1'],
        igual: 'src/getProductById.ts',
        texto: 'EntryPoints incluye ambos archivos .ts',
      },
      {
        tipo: 'valor',
        ruta: [
          'Resources',
          'GetProductsFunction',
          'Properties',
          'Environment',
          'Variables',
          'PRODUCTS_TABLE',
        ],
        igual: 'Shop-Products',
        texto: 'GetProductsFunction recibe PRODUCTS_TABLE',
      },
      {
        tipo: 'valor',
        ruta: [
          'Resources',
          'GetProductsFunction',
          'Properties',
          'Events',
          'GetProducts',
          'Properties',
          'Path',
        ],
        igual: '/products',
        texto: 'GetProductsFunction expone /products',
      },
      {
        tipo: 'valor',
        ruta: ['Resources', 'GetProductByIdFunction', 'Properties', 'Handler'],
        igual: 'src/getProductById.handler',
        texto: 'GetProductByIdFunction apunta a src/getProductById.handler',
      },
      {
        tipo: 'valor',
        ruta: [
          'Resources',
          'GetProductByIdFunction',
          'Properties',
          'Environment',
          'Variables',
          'PRODUCTS_TABLE',
        ],
        igual: 'Shop-Products',
        texto: 'GetProductByIdFunction recibe PRODUCTS_TABLE',
      },
      {
        tipo: 'valor',
        ruta: [
          'Resources',
          'GetProductByIdFunction',
          'Properties',
          'Events',
          'GetProductById',
          'Properties',
          'Path',
        ],
        igual: '/products/{id}',
        texto: 'GetProductByIdFunction expone /products/{id}',
      },
      {
        tipo: 'valor-contiene',
        ruta: ['Outputs', 'ApiUrl', 'Value'],
        contiene: 'ServerlessRestApi',
        texto: 'Outputs.ApiUrl usa ${ServerlessRestApi}',
      },
      { tipo: 'sin-errores', texto: 'El YAML no tiene errores de sintaxis' },
    ],
  },
]
