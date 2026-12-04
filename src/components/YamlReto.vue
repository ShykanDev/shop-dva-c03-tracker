<script setup lang="ts">
import { computed, ref } from 'vue'
import type { ResultadoRequisito } from '@/composables/useYaml'
import type { RetoYaml } from '@/data/yaml'
import { useCopiar } from '@/composables/useCopiar'
import Icon from './Icon.vue'

const props = defineProps<{
  retos: RetoYaml[]
  activoId: string
  resultados: ResultadoRequisito[]
  completado: boolean
}>()

const emit = defineEmits<{
  seleccionar: [id: string]
  cargarPlantilla: [reto: RetoYaml]
}>()

const { copiado, copiar } = useCopiar()
const mostrarPista = ref(false)

const activo = computed(() => props.retos.find((reto) => reto.id === props.activoId))

const indiceActivo = computed(() => props.retos.findIndex((reto) => reto.id === props.activoId))

const cumplidos = computed(() => props.resultados.filter((r) => r.cumple).length)

const estilos: Record<
  ResultadoRequisito['estado'],
  { icono: 'check' | 'alert' | 'chevron-right' | 'clock'; circulo: string }
> = {
  verde: { icono: 'check', circulo: 'bg-success text-white' },
  amarillo: { icono: 'clock', circulo: 'bg-warning text-white' },
  rojo: { icono: 'alert', circulo: 'bg-danger text-white' },
  pendiente: {
    icono: 'chevron-right',
    circulo: 'bg-canvas text-ink-3 ring-1 ring-inset ring-line',
  },
}
</script>

<template>
  <div class="rounded-2xl border border-line bg-surface shadow-soft">
    <div class="border-b border-line px-4 py-3">
      <div class="flex flex-wrap items-center gap-2">
        <p class="text-[13px] font-semibold text-ink">Retos</p>
        <span class="ml-auto text-[11px] font-medium text-ink-3">
          {{ completado ? 'Reto completado' : `${cumplidos} / ${resultados.length}` }}
        </span>
      </div>
      <div class="mt-2 flex flex-wrap gap-1">
        <button
          v-for="(reto, i) in retos"
          :key="reto.id"
          type="button"
          class="rounded-lg px-2 py-1 text-[11.5px] font-semibold transition-colors"
          :class="
            reto.id === activoId
              ? 'bg-accent text-white'
              : 'bg-canvas text-ink-2 ring-1 ring-inset ring-line hover:text-accent'
          "
          @click="emit('seleccionar', reto.id)"
        >
          {{ i + 1 }}. {{ reto.titulo }}
        </button>
      </div>
    </div>

    <div v-if="activo" class="p-4">
      <div class="flex flex-wrap items-center gap-2">
        <span class="rounded-full bg-canvas px-2 py-0.5 text-[10.5px] font-semibold text-ink-3 ring-1 ring-inset ring-line">
          {{ activo.nivel }}
        </span>
        <span class="text-[11.5px] text-ink-3">Reto {{ indiceActivo + 1 }} de {{ retos.length }}</span>
        <span
          v-if="completado"
          class="ml-auto inline-flex items-center gap-1 rounded-full bg-success-soft px-2 py-0.5 text-[11px] font-semibold text-success ring-1 ring-inset ring-success/20"
        >
          <Icon name="check" :size="12" />
          Completado
        </span>
      </div>

      <p class="mt-2 text-[13px] leading-6 text-ink-2">{{ activo.objetivo }}</p>

      <button
        type="button"
        class="mt-2 inline-flex items-center gap-1 text-[11.5px] font-semibold text-accent transition-colors hover:text-accent-deep"
        @click="mostrarPista = !mostrarPista"
      >
        <Icon name="spark" :size="12" />
        {{ mostrarPista ? 'Ocultar pista' : 'Ver pista' }}
      </button>
      <p
        v-if="mostrarPista"
        class="mt-1.5 rounded-lg bg-accent-soft/60 px-3 py-2 text-[12px] leading-5 text-ink-2"
      >
        {{ activo.pista }}
      </p>

      <ol v-if="activo.pasos.length" class="mt-3 space-y-1 rounded-lg border border-line bg-canvas/50 p-2.5">
        <li
          v-for="(paso, i) in activo.pasos"
          :key="i"
          class="flex items-start gap-2 text-[12px] leading-5 text-ink-2"
        >
          <span class="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-accent-soft text-[9.5px] font-bold text-accent-deep">
            {{ i + 1 }}
          </span>
          <span class="min-w-0">{{ paso }}</span>
        </li>
      </ol>

      <ul class="mt-3 space-y-1.5">
        <li
          v-for="(resultado, i) in resultados"
          :key="i"
          class="flex items-start gap-2 text-[12.5px] leading-5"
          :class="resultado.cumple ? 'text-ink-2' : 'text-ink-3'"
        >
          <span
            class="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full"
            :class="estilos[resultado.estado].circulo"
          >
            <Icon :name="estilos[resultado.estado].icono" :size="10" />
          </span>
          <span class="min-w-0">
            {{ resultado.texto }}
            <span v-if="resultado.linea" class="ml-1 font-mono text-[10.5px] text-ink-3">
              L{{ resultado.linea }}
            </span>
          </span>
        </li>
      </ul>

      <div
        v-if="activo.ejecuta"
        class="mt-3 flex items-center gap-2 rounded-lg border border-[#3d1414] bg-[#260c0c] px-2.5 py-1.5"
      >
        <span class="font-mono text-[10px] font-semibold text-[#8ce49c]">$</span>
        <code class="min-w-0 flex-1 truncate font-mono text-[11px] text-[#f3e2e2]">{{ activo.ejecuta }}</code>
        <button
          type="button"
          class="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10.5px] font-medium text-[#c99494] transition-colors hover:bg-[#3d1414] hover:text-white"
          @click="copiar(activo.ejecuta ?? '')"
        >
          <Icon name="copy" :size="11" />
          {{ copiado ? 'Copiado' : 'Copiar' }}
        </button>
      </div>

      <button
        type="button"
        class="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-line px-3 py-2 text-[12px] font-semibold text-ink-2 transition-colors hover:border-accent/40 hover:text-accent"
        @click="emit('cargarPlantilla', activo)"
      >
        <Icon name="reset" :size="13" />
        Restaurar plantilla de este reto
      </button>
    </div>
  </div>
</template>
