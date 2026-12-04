<script setup lang="ts">
import { computed, ref } from 'vue'
import type { ColoresLineas, EstadoLinea } from '@/composables/useYaml'
import Icon from './Icon.vue'

const props = withDefaults(
  defineProps<{
    modelo: string
    colores?: ColoresLineas
    archivo?: string
  }>(),
  {
    colores: () => ({ rojo: [], amarillo: [], verde: [] }),
    archivo: 'template.yaml',
  },
)

const emit = defineEmits<{
  'update:modelo': [valor: string]
}>()

const area = ref<HTMLTextAreaElement | null>(null)

const ALTO_LINEA = 24

const lineas = computed(() => Math.max(props.modelo.split('\n').length, 1))

const numeros = computed(() =>
  Array.from({ length: lineas.value }, (_, i) => i + 1),
)

const estados = computed(() => {
  const mapa = new Map<number, EstadoLinea>()
  for (const linea of props.colores.verde) mapa.set(linea, 'verde')
  for (const linea of props.colores.amarillo) mapa.set(linea, 'amarillo')
  for (const linea of props.colores.rojo) mapa.set(linea, 'rojo')
  return mapa
})

const conteo = computed(() => ({
  verde: props.colores.verde.length,
  amarillo: props.colores.amarillo.length,
  rojo: props.colores.rojo.length,
}))

const tintes: Record<EstadoLinea, string> = {
  verde: 'rgba(78, 201, 106, 0.16)',
  amarillo: 'rgba(226, 168, 51, 0.18)',
  rojo: 'rgba(255, 114, 114, 0.26)',
  pendiente: 'transparent',
}

const barras: Record<EstadoLinea, string> = {
  verde: '#4ec96a',
  amarillo: '#e2a833',
  rojo: '#ff7272',
  pendiente: 'transparent',
}

const tintaNumeros: Record<EstadoLinea, string> = {
  verde: '#8ce49c',
  amarillo: '#f0c86a',
  rojo: '#ff9d9d',
  pendiente: '#b88282',
}

function estadoDe(linea: number): EstadoLinea {
  return estados.value.get(linea) ?? 'pendiente'
}

const alto = computed(() => Math.max(lineas.value * ALTO_LINEA + 24, 560))

const cursor = ref({ linea: 1, columna: 1 })

function actualizarCursor() {
  const objetivo = area.value
  if (!objetivo) return
  const antes = props.modelo.slice(0, objetivo.selectionStart)
  const partes = antes.split('\n')
  cursor.value = {
    linea: partes.length,
    columna: (partes[partes.length - 1]?.length ?? 0) + 1,
  }
}

function actualizar(evento: Event) {
  emit('update:modelo', (evento.target as HTMLTextAreaElement).value)
  actualizarCursor()
}

function alPulsarTecla(evento: KeyboardEvent) {
  if (evento.key !== 'Tab' || !area.value) return
  evento.preventDefault()
  const objetivo = area.value
  const inicio = objetivo.selectionStart
  const fin = objetivo.selectionEnd
  const antes = props.modelo.slice(0, inicio)
  const despues = props.modelo.slice(fin)
  const nuevo = `${antes}  ${despues}`
  emit('update:modelo', nuevo)
  requestAnimationFrame(() => {
    objetivo.selectionStart = objetivo.selectionEnd = inicio + 2
    actualizarCursor()
  })
}

const atajos = [
  { texto: 'Transform', snippet: 'Transform: AWS::Serverless-2016-10-31' },
  {
    texto: 'Globals',
    snippet: 'Globals:\n  Function:\n    Runtime: nodejs20.x\n    Timeout: 10',
  },
  { texto: 'Evento Api', snippet: 'Type: Api\nProperties:\n  Path: /products\n  Method: get' },
  {
    texto: 'ApiUrl',
    snippet:
      '!Sub "https://${ServerlessRestApi}.execute-api.${AWS::Region}.${AWS::URLSuffix}/Prod/"',
  },
]

function insertar(texto: string) {
  const objetivo = area.value
  if (!objetivo) {
    emit('update:modelo', `${props.modelo}${props.modelo ? '\n' : ''}${texto}`)
    return
  }
  const inicio = objetivo.selectionStart
  const fin = objetivo.selectionEnd
  const necesitaSalto = inicio > 0 && props.modelo[inicio - 1] !== '\n'
  const sangria = necesitaSalto ? '  ' : ''
  const prefijo = necesitaSalto ? '\n' : ''
  const nuevo = `${props.modelo.slice(0, inicio)}${prefijo}${sangria}${texto}${props.modelo.slice(fin)}`
  emit('update:modelo', nuevo)
  const destino = inicio + prefijo.length + sangria.length + texto.length
  requestAnimationFrame(() => {
    objetivo.focus()
    objetivo.selectionStart = objetivo.selectionEnd = destino
    actualizarCursor()
  })
}

const minimapa = computed(() =>
  props.modelo.split('\n').slice(0, 120).map((linea) => {
    const limpia = linea.replace(/\t/g, '  ')
    return {
      ancho: Math.min(Math.max(limpia.trim().length * 0.6, 2), 46),
      sangria: Math.min(limpia.length - limpia.trimStart().length, 10),
    }
  }),
)
</script>

<template>
  <div class="overflow-hidden rounded-xl border border-[#4a1414] bg-[#2b0f0f] shadow-soft">
    <div class="flex items-stretch gap-2 bg-[#200a0a] px-2 pt-1.5">
      <div class="flex items-center gap-1.5 rounded-t-md border-t-2 border-[#e05a5a] bg-[#2b0f0f] px-3 py-1.5">
        <span class="h-2 w-2 rounded-full bg-[#e0c341]" aria-hidden="true" />
        <span class="font-mono text-[11.5px] text-[#f0dede]">{{ archivo }}</span>
        <span class="ml-1 text-[11px] text-[#a97272]">×</span>
      </div>
      <div class="ml-auto flex items-center gap-1 pb-1">
        <button
          v-for="boton in atajos"
          :key="boton.texto"
          type="button"
          class="rounded px-1.5 py-0.5 font-mono text-[10.5px] text-[#c99494] transition-colors hover:bg-[#3d1414] hover:text-[#ffe2e2]"
          @click="insertar(boton.snippet)"
        >
          {{ boton.texto }}
        </button>
      </div>
    </div>

    <div class="flex items-center gap-1 bg-[#2b0f0f] px-3 py-1 font-mono text-[10.5px] text-[#a97272]">
      <span>shop-api</span>
      <Icon name="chevron-right" :size="10" />
      <span class="text-[#f0dede]">{{ archivo }}</span>
    </div>

    <div class="flex items-start">
      <div class="scrollbar-thin flex min-w-0 max-h-[680px] flex-1 items-start overflow-auto">
        <div
          class="shrink-0 border-r border-[#3d1414] bg-[#260c0c] py-3 font-mono text-[11.5px] leading-6"
          :style="{ height: `${alto}px` }"
          aria-hidden="true"
        >
          <div v-for="n in numeros" :key="n" class="flex h-6 items-center">
            <span
              class="h-6 w-[3px] shrink-0"
              :style="{ backgroundColor: barras[estadoDe(n)] }"
            />
            <span
              class="w-9 pr-2 text-right tabular-nums"
              :style="{ color: tintaNumeros[estadoDe(n)] }"
            >
              {{ n }}
            </span>
          </div>
        </div>

        <div class="relative min-w-0 flex-1" :style="{ height: `${alto}px` }">
          <div class="pointer-events-none absolute inset-0 py-3" aria-hidden="true">
            <div
              v-for="n in numeros"
              :key="n"
              class="h-6"
              :style="{ backgroundColor: tintes[estadoDe(n)] }"
            />
          </div>

          <textarea
            ref="area"
            :value="modelo"
            spellcheck="false"
            autocomplete="off"
            autocapitalize="off"
            wrap="off"
            aria-label="Editor de YAML"
            class="relative h-full w-full resize-none overflow-hidden whitespace-pre bg-transparent p-3 font-mono text-[12.5px] leading-6 text-[#f3e2e2] caret-[#ffd9d9] outline-none selection:bg-[#7a2323]"
            @input="actualizar"
            @keydown="alPulsarTecla"
            @keyup="actualizarCursor"
            @click="actualizarCursor"
          />
        </div>
      </div>

      <div
        class="hidden shrink-0 gap-[2px] border-l border-[#3d1414] bg-[#260c0c] px-1.5 py-3 sm:flex sm:flex-col"
        aria-hidden="true"
      >
        <div
          v-for="(fila, i) in minimapa"
          :key="i"
          class="flex h-[3px] items-center"
          :style="{ paddingLeft: `${fila.sangria}px` }"
        >
          <span
            class="h-[2px] rounded-sm bg-[#8c4a4a]"
            :style="{ width: `${fila.ancho}px` }"
          />
        </div>
      </div>
    </div>

    <div class="flex flex-wrap items-center gap-x-3 gap-y-1 bg-[#b32020] px-3 py-1 font-mono text-[10.5px] text-white/90">
      <span class="flex items-center gap-1 text-white">
        <Icon name="branch" :size="11" />
        main
      </span>
      <span class="flex items-center gap-1">
        <span class="h-1.5 w-1.5 rounded-full bg-[#ffb3b3]" />
        {{ conteo.rojo }}
      </span>
      <span class="flex items-center gap-1">
        <span class="h-1.5 w-1.5 rounded-full bg-[#ffd98a]" />
        {{ conteo.amarillo }}
      </span>
      <span class="flex items-center gap-1">
        <span class="h-1.5 w-1.5 rounded-full bg-[#a6f0b4]" />
        {{ conteo.verde }}
      </span>
      <span class="ml-auto">Ln {{ cursor.linea }}, Col {{ cursor.columna }}</span>
      <span>Espacios: 2</span>
      <span>UTF-8</span>
      <span>YAML</span>
    </div>
  </div>
</template>
