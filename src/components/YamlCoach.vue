<script setup lang="ts">
import type { MensajeCoach } from '@/composables/useYaml'
import Icon from './Icon.vue'

defineProps<{
  mensajes: MensajeCoach[]
}>()

const estilos: Record<MensajeCoach['tono'], { caja: string; icono: 'check' | 'alert' | 'spark' | 'flag'; color: string; etiqueta: string }> = {
  bien: {
    caja: 'border-success/25 bg-success-soft',
    icono: 'check',
    color: 'text-success',
    etiqueta: 'Vas bien',
  },
  ojo: {
    caja: 'border-warning/25 bg-warning-soft',
    icono: 'alert',
    color: 'text-warning',
    etiqueta: 'No olvides',
  },
  error: {
    caja: 'border-danger/25 bg-danger-soft',
    icono: 'alert',
    color: 'text-danger',
    etiqueta: 'Revisa',
  },
  tip: {
    caja: 'border-accent/20 bg-accent-soft/60',
    icono: 'spark',
    color: 'text-accent-deep',
    etiqueta: 'Tip',
  },
}
</script>

<template>
  <div class="rounded-2xl border border-line bg-surface shadow-soft">
    <div class="flex items-center gap-2 border-b border-line px-4 py-2.5">
      <span class="flex h-7 w-7 items-center justify-center rounded-lg bg-accent text-white">
        <Icon name="spark" :size="15" />
      </span>
      <div class="min-w-0">
        <p class="text-[12.5px] font-semibold leading-4 text-ink">Diagnóstico SAM / YAML</p>
        <p class="text-[10.5px] leading-4 text-ink-3">
          Reglas locales de sintaxis YAML y del template.yaml de shop-api
        </p>
      </div>
    </div>

    <div class="space-y-2 p-3" aria-live="polite">
      <div
        v-for="(mensaje, i) in mensajes"
        :key="i"
        class="flex items-start gap-2 rounded-xl border px-3 py-2"
        :class="estilos[mensaje.tono].caja"
      >
        <Icon
          :name="estilos[mensaje.tono].icono"
          :size="14"
          class="mt-0.5"
          :class="estilos[mensaje.tono].color"
        />
        <div class="min-w-0">
          <p class="text-[10px] font-bold uppercase tracking-wide" :class="estilos[mensaje.tono].color">
            {{ estilos[mensaje.tono].etiqueta }}
          </p>
          <p class="mt-0.5 text-[12.5px] leading-5 text-ink-2">{{ mensaje.texto }}</p>
        </div>
      </div>
    </div>
  </div>
</template>
