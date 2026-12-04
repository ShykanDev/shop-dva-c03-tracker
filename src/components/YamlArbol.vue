<script setup lang="ts">
import { computed } from 'vue'
import type { NodoYaml } from '@/composables/useYaml'
import Icon from './Icon.vue'

const props = defineProps<{
  arbol: NodoYaml
}>()

interface FilaArbol {
  clave: string
  tipo: NodoYaml['tipo']
  valor: string
  nivel: number
}

function aplanar(nodo: NodoYaml, nivel = 0, clave = 'documento', salida: FilaArbol[] = []): FilaArbol[] {
  const valor =
    nodo.tipo === 'escalar'
      ? nodo.valor || '∅'
      : nodo.tipo === 'lista'
        ? `${nodo.items.length} ${nodo.items.length === 1 ? 'elemento' : 'elementos'}`
        : `${nodo.pares.length} ${nodo.pares.length === 1 ? 'campo' : 'campos'}`

  salida.push({ clave, tipo: nodo.tipo, valor, nivel })

  if (nodo.tipo === 'mapa') {
    for (const par of nodo.pares) aplanar(par.valor, nivel + 1, par.clave, salida)
  } else if (nodo.tipo === 'lista') {
    nodo.items.forEach((item, i) => aplanar(item, nivel + 1, `[${i}]`, salida))
  }

  return salida
}

const filas = computed(() => aplanar(props.arbol))

const colorTipo: Record<NodoYaml['tipo'], string> = {
  mapa: 'bg-accent-soft text-accent-deep',
  lista: 'bg-warning-soft text-warning',
  escalar: 'bg-success-soft text-success',
}
</script>

<template>
  <div class="rounded-xl border border-line bg-surface">
    <div class="flex items-center gap-2 border-b border-line bg-canvas/60 px-3 py-2">
      <Icon name="branch" :size="14" class="text-accent" />
      <span class="text-[11px] font-semibold uppercase tracking-wide text-ink-3">
        Lo que YAML entiende
      </span>
    </div>

    <ul class="scrollbar-thin max-h-[320px] overflow-auto p-2 font-mono text-[12px] leading-6">
      <li
        v-for="(fila, i) in filas"
        :key="`${i}-${fila.clave}-${fila.nivel}`"
        class="flex items-center gap-2 rounded px-1 py-0.5"
        :style="{ paddingLeft: `${fila.nivel * 14 + 4}px` }"
      >
        <span
          class="shrink-0 rounded px-1 text-[9.5px] font-bold uppercase tracking-wide"
          :class="colorTipo[fila.tipo]"
        >
          {{ fila.tipo }}
        </span>
        <span class="truncate font-semibold text-ink">{{ fila.clave }}</span>
        <span class="truncate text-ink-3">· {{ fila.valor }}</span>
      </li>
    </ul>

    <p v-if="filas.length === 0" class="px-3 py-3 text-[12px] text-ink-3">
      Escribe tu primer YAML para ver el árbol aquí.
    </p>
  </div>
</template>
