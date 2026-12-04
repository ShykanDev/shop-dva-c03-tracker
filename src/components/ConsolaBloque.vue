<script setup lang="ts">
import { computed } from 'vue'
import type { BloqueConsola } from '@/types/consola'
import { useCopiar } from '@/composables/useCopiar'
import Icon from './Icon.vue'

const props = defineProps<{
  bloque: BloqueConsola
  hecho: boolean
}>()

const emit = defineEmits<{
  toggle: [id: string]
}>()

const { copiado, copiar } = useCopiar()

const texto = computed(() => props.bloque.comandos.join('\n'))

function marcar() {
  if (props.bloque.accionId) emit('toggle', props.bloque.accionId)
}

function colorDe(linea: string): string {
  const limpia = linea.trim()
  if (limpia === '') return 'text-[#6b7280]'
  if (limpia.startsWith('#')) return 'text-[#6b7280] italic'
  if (limpia.startsWith('--') || limpia.startsWith('  --')) return 'text-[#c3a6ff]'
  return 'text-[#e6edf3]'
}
</script>

<template>
  <article class="overflow-hidden rounded-xl border border-[#2a2f3a] bg-[#161a20] shadow-soft">
    <header class="flex items-center gap-2 border-b border-[#2a2f3a] bg-[#1e232b] px-3 py-1.5">
      <span class="flex items-center gap-1.5" aria-hidden="true">
        <span class="h-2.5 w-2.5 rounded-full bg-[#ff5f57]" />
        <span class="h-2.5 w-2.5 rounded-full bg-[#febc2e]" />
        <span class="h-2.5 w-2.5 rounded-full bg-[#28c840]" />
      </span>
      <span class="min-w-0 truncate font-mono text-[11.5px] font-medium text-[#9aa4b2]">
        {{ bloque.titulo }}
      </span>
      <span class="ml-auto rounded bg-[#2a2f3a] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#9aa4b2]">
        bash
      </span>
      <button
        type="button"
        class="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium text-[#9aa4b2] transition-colors hover:bg-[#2a2f3a] hover:text-[#e6edf3]"
        @click="copiar(texto)"
      >
        <Icon name="copy" :size="12" />
        {{ copiado ? 'Copiado' : 'Copiar' }}
      </button>
    </header>

    <div class="scrollbar-thin overflow-x-auto">
      <pre class="py-2 font-mono text-[12.5px] leading-[1.7]"><code><span
        v-for="(linea, i) in bloque.comandos"
        :key="i"
        class="flex"
      ><span class="w-10 shrink-0 select-none pr-3 text-right text-[#4b5563]" aria-hidden="true">{{ i + 1 }}</span><span class="pr-4 whitespace-pre" :class="colorDe(linea)">{{ linea || ' ' }}</span></span></code></pre>
    </div>

    <div class="flex items-center gap-3 border-t border-[#2a2f3a] bg-[#1e232b] px-3 py-1 font-mono text-[10.5px] text-[#6b7280]">
      <span>bash</span>
      <span aria-hidden="true">·</span>
      <span>UTF-8</span>
      <span aria-hidden="true">·</span>
      <span>LF</span>
      <span class="ml-auto">{{ bloque.comandos.length }} líneas</span>
    </div>

    <div v-if="bloque.nota" class="border-t border-[#2a2f3a] bg-[#1a1f26] px-3 py-2 text-[12px] leading-5 text-[#9aa4b2]">
      {{ bloque.nota }}
    </div>

    <footer class="flex flex-wrap items-center gap-2 border-t border-[#2a2f3a] bg-[#1a1f26] px-3 py-2">
      <button
        v-if="bloque.accionId"
        type="button"
        role="checkbox"
        :aria-checked="hecho"
        class="inline-flex items-center gap-2 rounded-lg px-2 py-1 text-[12px] font-medium transition-colors"
        :class="hecho ? 'text-[#4ade80]' : 'text-[#9aa4b2] hover:bg-[#242a33] hover:text-[#e6edf3]'"
        @click="marcar"
      >
        <span
          class="flex h-4 w-4 items-center justify-center rounded border"
          :class="hecho ? 'border-[#4ade80] bg-[#4ade80] text-[#161a20]' : 'border-[#4b5563] text-transparent'"
          aria-hidden="true"
        >
          <Icon name="check" :size="11" />
        </span>
        Hecho
      </button>

      <p v-if="bloque.verifica" class="min-w-0 flex-1 text-[12px] leading-5 text-[#9aa4b2]">
        <span class="font-semibold text-[#e6edf3]">Verifica:</span> {{ bloque.verifica }}
      </p>
    </footer>
  </article>
</template>
