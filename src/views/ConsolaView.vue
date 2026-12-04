<script setup lang="ts">
import { computed, watch } from 'vue'
import { useRouter } from 'vue-router'
import ConsolaBloque from '@/components/ConsolaBloque.vue'
import Icon from '@/components/Icon.vue'
import ProgresoBar from '@/components/ProgresoBar.vue'
import { PASOS_CONSOLA, buscarPasoConsola } from '@/data/consola'
import { alternarAccion, estaHecha } from '@/composables/useProgreso'

const props = defineProps<{ pasoId?: string }>()
const router = useRouter()

const indice = computed(() => {
  if (!props.pasoId) return 0
  const i = PASOS_CONSOLA.findIndex((item) => item.id === props.pasoId)
  return i < 0 ? 0 : i
})

const paso = computed(() => PASOS_CONSOLA[indice.value])

const anterior = computed(() => (indice.value > 0 ? PASOS_CONSOLA[indice.value - 1] : null))
const siguiente = computed(() =>
  indice.value < PASOS_CONSOLA.length - 1 ? PASOS_CONSOLA[indice.value + 1] : null,
)

const avance = computed(() => {
  const ids = paso.value.bloques.map((bloque) => bloque.accionId).filter(Boolean) as string[]
  const unicos = [...new Set(ids)]
  const hechas = unicos.filter((id) => estaHecha(id)).length
  return {
    hechas,
    total: unicos.length,
    pct: unicos.length === 0 ? 0 : Math.round((hechas / unicos.length) * 100),
  }
})

const totalHecho = computed(() => {
  const ids = PASOS_CONSOLA.flatMap((item) =>
    item.bloques.map((bloque) => bloque.accionId).filter(Boolean),
  ) as string[]
  const unicos = [...new Set(ids)]
  return { hechas: unicos.filter((id) => estaHecha(id)).length, total: unicos.length }
})

watch(
  () => props.pasoId,
  (id) => {
    if (id && !buscarPasoConsola(id)) router.replace('/consola/paso-0')
  },
  { immediate: true },
)
</script>

<template>
  <main class="mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-8">
    <div class="rounded-2xl border border-line bg-surface p-5 shadow-soft sm:p-7">
      <div class="flex flex-wrap items-start gap-3">
        <div class="min-w-0 flex-1">
          <p class="text-[11px] font-semibold uppercase tracking-[0.1em] text-accent">
            {{ paso.esCierre ? 'Cierre del proyecto' : `Consola · Paso ${paso.numero} de ${PASOS_CONSOLA.length - 2}` }}
          </p>
          <h1 class="mt-1.5 text-balance text-[24px] font-bold leading-[1.2] tracking-[-0.02em] text-ink sm:text-[28px]">
            {{ paso.titulo }}
          </h1>
          <p class="mt-2 max-w-2xl text-[14px] leading-7 text-ink-2">{{ paso.resumen }}</p>
        </div>
        <div class="w-full shrink-0 sm:w-44">
          <p class="mb-1 text-[11px] font-semibold uppercase tracking-wide text-ink-3">
            Este paso
          </p>
          <ProgresoBar
            :valor="avance.pct"
            compacta
            :tono="avance.pct === 100 ? 'success' : 'accent'"
          />
          <p class="mt-1 text-[11.5px] tabular-nums text-ink-3">
            {{ avance.hechas }} de {{ avance.total }} bloques ·
            {{ totalHecho.hechas }}/{{ totalHecho.total }} en total
          </p>
        </div>
      </div>

      <div class="mt-4 flex flex-wrap gap-1.5">
        <RouterLink
          v-for="item in PASOS_CONSOLA"
          :key="item.id"
          :to="`/consola/${item.id}`"
          class="rounded-lg px-2 py-1 font-mono text-[11px] font-semibold transition-colors"
          :class="
            item.id === paso.id
              ? 'bg-accent text-white'
              : 'bg-canvas text-ink-3 ring-1 ring-inset ring-line hover:text-accent'
          "
          :title="item.titulo"
        >
          {{ item.esCierre ? 'Cierre' : item.numero }}
        </RouterLink>
      </div>
    </div>

    <div class="mt-5 space-y-4">
      <ConsolaBloque
        v-for="bloque in paso.bloques"
        :key="bloque.id"
        :bloque="bloque"
        :hecho="bloque.accionId ? estaHecha(bloque.accionId) : false"
        @toggle="alternarAccion"
      />
    </div>

    <nav class="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
      <RouterLink
        v-if="anterior"
        :to="`/consola/${anterior.id}`"
        class="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[12.5px] font-semibold text-ink-2 transition-colors hover:bg-surface hover:text-accent"
      >
        <Icon name="chevron-right" :size="14" class="rotate-180" />
        {{ anterior.esCierre ? 'Cierre del proyecto' : `Paso ${anterior.numero} — ${anterior.titulo}` }}
      </RouterLink>
      <span v-else />

      <RouterLink
        v-if="siguiente"
        :to="`/consola/${siguiente.id}`"
        class="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[12.5px] font-semibold text-accent transition-colors hover:bg-accent-soft"
      >
        {{ siguiente.esCierre ? 'Cierre del proyecto' : `Paso ${siguiente.numero} — ${siguiente.titulo}` }}
        <Icon name="chevron-right" :size="14" />
      </RouterLink>
      <RouterLink
        v-else
        to="/checklist"
        class="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[12.5px] font-semibold text-accent transition-colors hover:bg-accent-soft"
      >
        Ver el checklist completo
        <Icon name="chevron-right" :size="14" />
      </RouterLink>
    </nav>
  </main>
</template>
