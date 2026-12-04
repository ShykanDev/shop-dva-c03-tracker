<script setup lang="ts">
import { computed, ref } from 'vue'
import Icon from '@/components/Icon.vue'
import YamlArbol from '@/components/YamlArbol.vue'
import YamlCoach from '@/components/YamlCoach.vue'
import YamlEditor from '@/components/YamlEditor.vue'
import YamlReto from '@/components/YamlReto.vue'
import { useCopiar } from '@/composables/useCopiar'
import {
  analizarYaml,
  colorearLineas,
  comentariosCoach,
  evaluarReto,
  retoCompletado,
} from '@/composables/useYaml'
import {
  CLAVES_EJEMPLO,
  EJEMPLO_CORTO,
  EJEMPLO_REAL,
  GLOSARIO,
  LECTURA_EJEMPLO_REAL,
  MNEMOTECNIA_SECCIONES,
  REGLAS_ORO,
  REGLAS_PRODUCCION,
  RETOS_YAML,
  TRAMPAS,
} from '@/data/yaml'

const { copiado, copiar } = useCopiar()

const vista = ref<'ide' | 'referencia'>('ide')
const panelInspector = ref<'coach' | 'arbol'>('coach')
const subtabReferencia = ref<'template' | 'reglas' | 'secciones' | 'trampas'>('template')
const claveAbierta = ref<string | null>(null)

const modelo = ref(RETOS_YAML[0].plantilla)
const retoActivo = ref(RETOS_YAML[0].id)

const plantillasBase = new Set([
  '',
  EJEMPLO_CORTO,
  EJEMPLO_REAL,
  ...RETOS_YAML.map((item) => item.plantilla),
])

const analisis = computed(() => analizarYaml(modelo.value))
const mensajes = computed(() => comentariosCoach(analisis.value))

const reto = computed(
  () => RETOS_YAML.find((item) => item.id === retoActivo.value) ?? RETOS_YAML[0],
)

const resultados = computed(() => evaluarReto(analisis.value, reto.value))
const completado = computed(() => retoCompletado(resultados.value))
const colores = computed(() => colorearLineas(analisis.value, resultados.value, reto.value))

const resumenColor = computed(() => ({
  rojo: colores.value.rojo.length,
  amarillo: colores.value.amarillo.length,
  verde: colores.value.verde.length,
}))

const veredicto = computed(() => {
  if (analisis.value.vacio) {
    return { texto: 'Editor vacío', color: 'text-ink-3', fondo: 'bg-canvas' }
  }
  if (analisis.value.tieneError) {
    return { texto: 'Error de sintaxis YAML', color: 'text-danger', fondo: 'bg-danger-soft' }
  }
  if (analisis.value.tieneIncompleto) {
    return { texto: 'Escribiendo YAML', color: 'text-warning', fondo: 'bg-warning-soft' }
  }
  return { texto: 'YAML válido', color: 'text-success', fondo: 'bg-success-soft' }
})

function cargarPlantilla(texto: string) {
  modelo.value = texto
  vista.value = 'ide'
}

function seleccionarReto(id: string) {
  const siguiente = RETOS_YAML.find((item) => item.id === id)
  const debeAutocargar = plantillasBase.has(modelo.value)
  retoActivo.value = id
  if (siguiente && debeAutocargar) {
    modelo.value = siguiente.plantilla
  }
}

function cargarReto(retoSeleccionado: (typeof RETOS_YAML)[number]) {
  retoActivo.value = retoSeleccionado.id
  cargarPlantilla(retoSeleccionado.plantilla)
}

function alternarClave(id: string) {
  claveAbierta.value = claveAbierta.value === id ? null : id
}
</script>

<template>
  <main class="mx-auto max-w-[1440px] px-3 py-4 sm:px-5 sm:py-5">
    <header class="flex flex-wrap items-center gap-3 rounded-2xl border border-line bg-surface px-4 py-3 shadow-soft sm:px-5">
      <div class="min-w-0">
        <div class="flex flex-wrap items-center gap-2">
          <h1 class="text-[18px] font-bold tracking-[-0.02em] text-ink sm:text-[20px]">
            SAM template.yaml · shop-api (Paso 3)
          </h1>
          <span class="rounded-full bg-accent-soft px-2 py-0.5 font-mono text-[10.5px] font-semibold text-accent">
            shop-api
          </span>
        </div>
        <p class="mt-0.5 text-[12.5px] text-ink-2">
          Domina el template inicial de shop-api: Globals con esbuild, GetProductsFunction, GetProductByIdFunction y Outputs.ApiUrl.
        </p>
      </div>

      <div class="ml-auto flex flex-wrap items-center gap-2">
        <div class="inline-flex rounded-xl border border-line bg-canvas p-0.5">
          <button
            type="button"
            class="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[12px] font-semibold transition-colors"
            :class="
              vista === 'ide'
                ? 'bg-accent text-white shadow-sm'
                : 'text-ink-2 hover:text-ink'
            "
            @click="vista = 'ide'"
          >
            <Icon name="code" :size="13" />
            Simulador IDE
          </button>
          <button
            type="button"
            class="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[12px] font-semibold transition-colors"
            :class="
              vista === 'referencia'
                ? 'bg-accent text-white shadow-sm'
                : 'text-ink-2 hover:text-ink'
            "
            @click="vista = 'referencia'"
          >
            <Icon name="book" :size="13" />
            Guía del template
          </button>
        </div>
      </div>
    </header>

    <section v-if="vista === 'ide'" class="mt-3">
      <div class="mb-3 flex flex-wrap items-center gap-2">
        <button
          type="button"
          class="inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface px-2.5 py-1.5 text-[12px] font-semibold text-ink-2 transition-colors hover:border-accent/40 hover:text-accent"
          @click="cargarPlantilla(EJEMPLO_REAL)"
        >
          <Icon name="code" :size="13" />
          Cargar template.yaml de shop-api
        </button>
        <button
          type="button"
          class="inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface px-2.5 py-1.5 text-[12px] font-semibold text-ink-2 transition-colors hover:border-accent/40 hover:text-accent"
          @click="cargarPlantilla(EJEMPLO_CORTO)"
        >
          <Icon name="play" :size="13" />
          Base mínima SAM
        </button>
        <button
          type="button"
          class="inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface px-2.5 py-1.5 text-[12px] font-semibold text-ink-2 transition-colors hover:border-accent/40 hover:text-accent"
          @click="copiar(modelo)"
        >
          <Icon name="copy" :size="13" />
          {{ copiado ? 'YAML copiado' : 'Copiar editor' }}
        </button>
        <button
          type="button"
          class="inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface px-2.5 py-1.5 text-[12px] font-semibold text-ink-2 transition-colors hover:border-danger/40 hover:text-danger"
          @click="cargarPlantilla('')"
        >
          <Icon name="trash" :size="13" />
          Limpiar
        </button>

        <div class="ml-auto flex flex-wrap items-center gap-2 rounded-xl border border-line bg-surface px-3 py-1.5">
          <span
            class="rounded-full px-2 py-0.5 text-[11px] font-semibold"
            :class="`${veredicto.fondo} ${veredicto.color}`"
          >
            {{ veredicto.texto }}
          </span>
          <span class="font-mono text-[11px] text-ink-3">
            {{ analisis.lineas }}L · {{ analisis.totalClaves }} claves · prof. {{ analisis.profundidad }}
          </span>
        </div>
      </div>

      <div class="grid items-start gap-3 lg:grid-cols-[1.45fr_1fr]">
        <div class="min-w-0 space-y-2.5">
          <YamlEditor v-model:modelo="modelo" :colores="colores" />

          <div class="flex flex-wrap items-center gap-3 rounded-xl border border-line bg-surface px-3.5 py-2">
            <span class="flex items-center gap-1.5 text-[11.5px] font-medium text-ink-2">
              <span class="h-2.5 w-2.5 rounded-sm bg-success" />
              {{ resumenColor.verde }} completadas
            </span>
            <span class="flex items-center gap-1.5 text-[11.5px] font-medium text-ink-2">
              <span class="h-2.5 w-2.5 rounded-sm bg-warning" />
              {{ resumenColor.amarillo }} en camino
            </span>
            <span class="flex items-center gap-1.5 text-[11.5px] font-medium text-ink-2">
              <span class="h-2.5 w-2.5 rounded-sm bg-danger" />
              {{ resumenColor.rojo }} por corregir
            </span>
            <span class="ml-auto font-mono text-[11px] text-ink-3">
              {{ reto.titulo }} · {{ resultados.filter((r) => r.cumple).length }}/{{ resultados.length }}
            </span>
          </div>
        </div>

        <div class="min-w-0 space-y-3">
          <YamlReto
            :retos="RETOS_YAML"
            :activo-id="retoActivo"
            :resultados="resultados"
            :completado="completado"
            @seleccionar="seleccionarReto"
            @cargar-plantilla="cargarReto"
          />

          <div class="rounded-2xl border border-line bg-surface shadow-soft">
            <div class="flex items-center gap-1 border-b border-line px-3 py-2">
              <button
                type="button"
                class="rounded-lg px-2.5 py-1 text-[11.5px] font-semibold transition-colors"
                :class="
                  panelInspector === 'coach'
                    ? 'bg-accent-soft text-accent-deep'
                    : 'text-ink-3 hover:text-ink'
                "
                @click="panelInspector = 'coach'"
              >
                Diagnóstico SAM ({{ mensajes.length }})
              </button>
              <button
                type="button"
                class="rounded-lg px-2.5 py-1 text-[11.5px] font-semibold transition-colors"
                :class="
                  panelInspector === 'arbol'
                    ? 'bg-accent-soft text-accent-deep'
                    : 'text-ink-3 hover:text-ink'
                "
                @click="panelInspector = 'arbol'"
              >
                Árbol AST
              </button>
            </div>
            <div class="p-2.5">
              <YamlCoach v-if="panelInspector === 'coach'" :mensajes="mensajes" />
              <YamlArbol v-else :arbol="analisis.arbol" />
            </div>
          </div>
        </div>
      </div>
    </section>

    <section v-else class="mt-3 space-y-4">
      <div class="flex flex-wrap items-center gap-1.5 rounded-2xl border border-line bg-surface p-2 shadow-soft">
        <button
          v-for="tab in [
            { id: 'template' as const, label: 'Template explicado' },
            { id: 'reglas' as const, label: `Reglas clave (${REGLAS_PRODUCCION.length})` },
            { id: 'secciones' as const, label: `Estructura (${MNEMOTECNIA_SECCIONES.letras.length} secciones)` },
            { id: 'trampas' as const, label: 'Trampas, sintaxis y glosario' },
          ]"
          :key="tab.id"
          type="button"
          class="rounded-xl px-3 py-1.5 text-[12px] font-semibold transition-colors"
          :class="
            subtabReferencia === tab.id
              ? 'bg-accent text-white'
              : 'text-ink-2 hover:bg-canvas hover:text-ink'
          "
          @click="subtabReferencia = tab.id"
        >
          {{ tab.label }}
        </button>

        <button
          type="button"
          class="ml-auto inline-flex items-center gap-1.5 rounded-xl bg-accent-soft px-3 py-1.5 text-[12px] font-semibold text-accent-deep transition-colors hover:bg-accent hover:text-white"
          @click="cargarPlantilla(EJEMPLO_REAL)"
        >
          <Icon name="play" :size="13" />
          Abrir template.yaml en el IDE
        </button>
      </div>

      <div
        v-if="subtabReferencia === 'template'"
        class="space-y-4 rounded-2xl border border-line bg-surface p-5 shadow-soft"
      >
        <div class="flex flex-wrap items-center gap-2">
          <h2 class="text-[16px] font-semibold text-ink">
            shop-api / template.yaml (Paso 3)
          </h2>
          <button
            type="button"
            class="ml-auto inline-flex items-center gap-1 rounded-md border border-line px-2.5 py-1 text-[11.5px] font-medium text-ink-2 transition-colors hover:border-accent/40 hover:text-accent"
            @click="copiar(EJEMPLO_REAL)"
          >
            <Icon name="copy" :size="13" />
            {{ copiado ? 'Copiado' : 'Copiar template.yaml' }}
          </button>
        </div>

        <div class="grid gap-3 lg:grid-cols-[1.2fr_1fr]">
          <div class="overflow-hidden rounded-xl border border-[#4a1414] bg-[#2b0f0f]">
            <div class="flex items-center justify-between border-b border-[#3d1414] bg-[#200a0a] px-3 py-1.5">
              <span class="font-mono text-[11px] font-semibold text-[#f0dede]">
                shop-api / template.yaml
              </span>
            </div>
            <pre class="scrollbar-thin max-h-[580px] overflow-auto p-3 font-mono text-[11.5px] leading-5 text-[#f3e2e2]"><code>{{ EJEMPLO_REAL }}</code></pre>
          </div>

          <div class="space-y-2">
            <article
              v-for="(bloque, i) in LECTURA_EJEMPLO_REAL"
              :key="i"
              class="rounded-xl border border-line bg-canvas/40 p-3"
            >
              <p class="flex items-start gap-2 text-[12.5px] font-semibold text-ink">
                <span class="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-accent-soft text-[10.5px] font-bold text-accent">
                  {{ i + 1 }}
                </span>
                {{ bloque.titulo }}
              </p>
              <p class="mt-1 pl-7 text-[12px] leading-5 text-ink-2">{{ bloque.md }}</p>
            </article>
          </div>
        </div>

        <div class="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          <button
            v-for="clave in CLAVES_EJEMPLO"
            :key="clave.id"
            type="button"
            class="rounded-xl border border-line bg-canvas/40 p-3 text-left transition-colors hover:border-accent/30"
            @click="alternarClave(clave.id)"
          >
            <div class="flex items-center gap-2">
              <span class="font-mono text-[12px] font-semibold text-accent">{{ clave.clave }}</span>
              <Icon
                name="chevron-down"
                :size="13"
                class="ml-auto text-ink-3 transition-transform"
                :class="claveAbierta === clave.id ? 'rotate-180' : ''"
              />
            </div>
            <p class="mt-1 text-[12px] leading-5 text-ink-2">{{ clave.explica }}</p>
            <pre
              v-if="claveAbierta === clave.id"
              class="mt-2 overflow-x-auto rounded-lg border border-line bg-surface px-2.5 py-1.5 font-mono text-[11px] leading-5 text-ink"
            ><code>{{ clave.snippet }}</code></pre>
          </button>
        </div>
      </div>

      <div
        v-else-if="subtabReferencia === 'reglas'"
        class="grid gap-3 rounded-2xl border border-line bg-surface p-5 shadow-soft sm:grid-cols-2 lg:grid-cols-3"
      >
        <article
          v-for="regla in REGLAS_PRODUCCION"
          :key="regla.id"
          class="flex flex-col rounded-xl border border-line bg-canvas/40 p-3.5"
        >
          <div class="flex items-center gap-2">
            <h3 class="text-[13.5px] font-semibold text-ink">{{ regla.titulo }}</h3>
            <span
              class="ml-auto rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide"
              :class="
                regla.nivel === 'obligatorio'
                  ? 'bg-danger-soft text-danger'
                  : 'bg-accent-soft text-accent-deep'
              "
            >
              {{ regla.nivel }}
            </span>
          </div>
          <p class="mt-1.5 text-[12.5px] leading-5 text-ink-2">{{ regla.porque }}</p>
          <pre class="mt-auto overflow-x-auto rounded-lg border border-[#3d1414] bg-[#260c0c] px-2.5 py-2 font-mono text-[11px] leading-5 text-[#f3e2e2]"><code>{{ regla.como }}</code></pre>
        </article>
      </div>

      <div
        v-else-if="subtabReferencia === 'secciones'"
        class="space-y-4 rounded-2xl border border-line bg-surface p-5 shadow-soft"
      >
        <div class="flex flex-wrap items-baseline gap-2">
          <h2 class="text-[16px] font-semibold text-ink">
            Las {{ MNEMOTECNIA_SECCIONES.letras.length }} secciones de raíz
          </h2>
          <span class="rounded-full bg-accent-soft px-2 py-0.5 font-mono text-[11px] font-semibold text-accent">
            {{ MNEMOTECNIA_SECCIONES.secuencia }}
          </span>
        </div>
        <p class="text-[13px] leading-6 text-ink-2">{{ MNEMOTECNIA_SECCIONES.idea }}</p>

        <div class="overflow-x-auto">
          <table class="w-full min-w-[560px] text-left text-[12.5px]">
            <thead>
              <tr class="border-b border-line text-[10.5px] uppercase tracking-wide text-ink-3">
                <th class="py-2 pr-3 font-semibold">Inicial</th>
                <th class="py-2 pr-3 font-semibold">Clave CloudFormation / SAM</th>
                <th class="py-2 font-semibold">Función en shop-api</th>
              </tr>
            </thead>
            <tbody>
              <tr
                v-for="item in MNEMOTECNIA_SECCIONES.letras"
                :key="item.letra"
                class="border-b border-line/60 last:border-0"
              >
                <td class="py-2 pr-3 font-mono text-[12px] font-bold text-accent">{{ item.letra }}</td>
                <td class="py-2 pr-3 font-mono text-[12px] font-semibold text-ink">{{ item.clave }}</td>
                <td class="py-2 leading-5 text-ink-2">{{ item.queEs }}</td>
              </tr>
            </tbody>
          </table>
        </div>

        <div class="grid gap-2 sm:grid-cols-3">
          <div
            v-for="grupo in MNEMOTECNIA_SECCIONES.grupos"
            :key="grupo.nombre"
            class="rounded-xl border border-line bg-canvas/40 p-3"
          >
            <p class="text-[12.5px] font-semibold text-ink">
              {{ grupo.nombre }}
              <span class="font-normal text-ink-3">· {{ grupo.alcance }}</span>
            </p>
            <p class="mt-0.5 font-mono text-[11px] font-semibold text-accent">{{ grupo.letras }}</p>
            <p class="mt-1 text-[12px] leading-5 text-ink-2">{{ grupo.detalle }}</p>
          </div>
        </div>
      </div>

      <div v-else class="space-y-4">
        <div class="rounded-2xl border border-line bg-surface p-5 shadow-soft">
          <h2 class="text-[15px] font-semibold text-ink">Antipatrones frecuentes en SAM</h2>
          <div class="mt-3 space-y-2">
            <div
              v-for="(trampa, i) in TRAMPAS"
              :key="i"
              class="grid gap-2 rounded-xl border border-line bg-canvas/40 p-3 sm:grid-cols-[1fr_1fr_1.2fr]"
            >
              <div class="rounded-lg border border-danger/25 bg-danger-soft px-2.5 py-1.5">
                <p class="text-[9.5px] font-bold uppercase tracking-wide text-danger">Evitar</p>
                <pre class="mt-0.5 overflow-x-auto font-mono text-[11px] leading-5 text-ink"><code>{{ trampa.mal }}</code></pre>
              </div>
              <div class="rounded-lg border border-success/25 bg-success-soft px-2.5 py-1.5">
                <p class="text-[9.5px] font-bold uppercase tracking-wide text-success">Correcto</p>
                <pre class="mt-0.5 overflow-x-auto font-mono text-[11px] leading-5 text-ink"><code>{{ trampa.bien }}</code></pre>
              </div>
              <p class="self-center text-[12px] leading-5 text-ink-2">{{ trampa.porque }}</p>
            </div>
          </div>
        </div>

        <div class="grid gap-4 lg:grid-cols-2">
          <div class="rounded-2xl border border-line bg-surface p-5 shadow-soft">
            <h2 class="text-[15px] font-semibold text-ink">Reglas de sintaxis YAML</h2>
            <div class="mt-3 space-y-2">
              <div
                v-for="regla in REGLAS_ORO"
                :key="regla.id"
                class="rounded-xl border border-line bg-canvas/40 p-3"
              >
                <p class="text-[12.5px] font-semibold text-ink">
                  {{ regla.numero }}. {{ regla.titulo }}
                </p>
                <p class="mt-0.5 text-[12px] leading-5 text-ink-2">{{ regla.regla }}</p>
              </div>
            </div>
          </div>

          <div class="rounded-2xl border border-line bg-surface p-5 shadow-soft">
            <h2 class="text-[15px] font-semibold text-ink">Glosario AWS SAM</h2>
            <div class="mt-3 grid gap-2 sm:grid-cols-2">
              <div
                v-for="item in GLOSARIO"
                :key="item.termino"
                class="rounded-xl border border-line bg-canvas/40 p-3"
              >
                <p class="text-[12.5px] font-semibold text-ink">{{ item.termino }}</p>
                <p class="mt-0.5 text-[12px] leading-5 text-ink-2">{{ item.definicion }}</p>
                <pre class="mt-1.5 overflow-x-auto rounded bg-surface px-2 py-1 font-mono text-[10.5px] leading-4 text-ink"><code>{{ item.ejemplo }}</code></pre>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  </main>
</template>
