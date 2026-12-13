<script setup lang="ts">
import { AlertTriangle, Check, FileSpreadsheet, Download, X } from 'lucide-vue-next'

interface PreviewRow {
  rowNumber: number
  first_name: string
  last_name: string
  phone: string | null
  email: string | null
  max_attendees: number
  errors: string[]
  duplicate: boolean
}

interface PreviewResponse {
  rows: PreviewRow[]
  summary: { total: number; valid: number; duplicates: number; invalid: number }
}

definePageMeta({ layout: 'admin' })

const { t } = useLocale()

type Phase = 'idle' | 'previewing' | 'preview' | 'importing' | 'done'

const phase = ref<Phase>('idle')
const fileInput = ref<HTMLInputElement | null>(null)
const file = ref<File | null>(null)
const preview = ref<PreviewResponse | null>(null)
const result = ref<{ inserted: number; skippedDuplicates: number; skippedInvalid: number } | null>(null)
const errorMessage = ref('')

function pickFile() {
  fileInput.value?.click()
}

function onFileChange(e: Event) {
  const selected = (e.target as HTMLInputElement).files?.[0] ?? null
  file.value = selected
  preview.value = null
  result.value = null
  phase.value = 'idle'
  errorMessage.value = ''
}

async function runPreview() {
  if (!file.value || phase.value === 'previewing') return
  phase.value = 'previewing'
  errorMessage.value = ''
  try {
    const body = new FormData()
    body.append('file', file.value)
    preview.value = await $fetch<PreviewResponse>('/api/admin/guests/import/preview', { method: 'POST', body })
    phase.value = 'preview'
  } catch (err: unknown) {
    errorMessage.value = (err as { data?: { statusMessage?: string } } | null)?.data?.statusMessage || t('import.error')
    phase.value = 'idle'
  }
}

async function runImport() {
  if (!file.value || phase.value === 'importing') return
  phase.value = 'importing'
  try {
    const body = new FormData()
    body.append('file', file.value)
    result.value = await $fetch('/api/admin/guests/import/confirm', { method: 'POST', body })
    phase.value = 'done'
  } catch (err: unknown) {
    errorMessage.value = (err as { data?: { statusMessage?: string } } | null)?.data?.statusMessage || t('import.error')
    phase.value = 'preview'
  }
}

function rowStatusLabel(row: PreviewRow): string {
  if (row.errors.length) return t('import.invalid')
  if (row.duplicate) return t('import.duplicate')
  return t('import.ok')
}

function rowStatusClass(row: PreviewRow): string {
  if (row.errors.length) return 'bg-rose-50 text-rose-700'
  if (row.duplicate) return 'bg-amber-50 text-amber-800'
  return 'bg-royal-500/10 text-royal-600'
}

function rowStatusIcon(row: PreviewRow) {
  if (row.errors.length) return X
  if (row.duplicate) return AlertTriangle
  return Check
}

// The flow really is a sequence: choose a file, check the preview, import.
const currentStep = computed(() => {
  if (phase.value === 'importing' || phase.value === 'done') return 3
  if (phase.value === 'preview' || phase.value === 'previewing') return 2
  return 1
})
const steps = computed(() => [
  { n: 1, label: t('import.chooseFile') },
  { n: 2, label: t('import.preview') },
  { n: 3, label: t('import.stepImport') },
])
</script>

<template>
  <section>
    <h1 class="text-2xl font-bold">{{ t('import.title') }}</h1>
    <p class="mt-2 max-w-2xl text-sm leading-7 text-ink-soft">{{ t('import.hint') }}</p>
    <p class="mt-1 max-w-2xl text-xs leading-6 text-ink-soft/80">{{ t('import.xlsNote') }}</p>

    <ol class="mt-6 flex items-center gap-3 text-sm" :aria-label="t('import.title')">
      <li v-for="(step, i) in steps" :key="step.n" class="flex items-center gap-3" :aria-current="step.n === currentStep ? 'step' : undefined">
        <span
          class="grid size-7 place-items-center rounded-full text-xs font-bold tabular-nums"
          :class="step.n < currentStep ? 'bg-royal-500 text-white' : step.n === currentStep ? 'bg-royal-500 text-white ring-4 ring-royal-500/15' : 'bg-paper-line text-ink-soft'"
        >
          <Check v-if="step.n < currentStep" class="size-4" aria-hidden="true" />
          <template v-else>{{ step.n }}</template>
        </span>
        <span :class="step.n === currentStep ? 'font-semibold' : 'text-ink-soft'">{{ step.label }}</span>
        <span v-if="i < steps.length - 1" class="h-px w-8 bg-paper-line sm:w-14" aria-hidden="true" />
      </li>
    </ol>

    <div class="panel mt-6 flex flex-wrap items-center gap-3 p-5">
      <input ref="fileInput" type="file" accept=".xlsx,.csv" class="hidden" @change="onFileChange" />
      <button class="btn btn-quiet" @click="pickFile">
        <FileSpreadsheet class="size-4" aria-hidden="true" />
        {{ t('import.chooseFile') }}
      </button>
      <span class="min-w-0 truncate text-sm" :class="file ? 'font-medium' : 'text-ink-soft'" dir="auto">
        {{ file ? file.name : t('import.noFile') }}
      </span>

      <a href="/api/admin/guests/import/template" class="btn btn-quiet ms-auto">
        <Download class="size-4" aria-hidden="true" />
        {{ t('import.template') }}
      </a>
      <button class="btn btn-primary" :disabled="!file || phase === 'previewing'" @click="runPreview">
        {{ phase === 'previewing' ? '…' : t('import.preview') }}
      </button>
    </div>

    <p v-if="errorMessage" role="alert" class="mt-4 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">{{ errorMessage }}</p>

    <div v-if="phase === 'done' && result" class="mt-6 flex items-start gap-4 rounded-2xl border border-royal-500/25 bg-royal-500/[0.06] p-6">
      <span class="grid size-10 shrink-0 place-items-center rounded-full bg-royal-500 text-white">
        <Check class="size-5" aria-hidden="true" />
      </span>
      <div>
        <p class="text-lg font-bold">{{ t('import.imported', { inserted: String(result.inserted) }) }}</p>
        <p class="mt-1 text-sm text-ink-soft">
          {{ t('import.skipped', { duplicates: String(result.skippedDuplicates), invalid: String(result.skippedInvalid) }) }}
        </p>
        <NuxtLink to="/admin/guests" class="btn btn-primary mt-4">{{ t('nav.guests') }}</NuxtLink>
      </div>
    </div>

    <template v-if="preview && (phase === 'preview' || phase === 'importing')">
      <ul class="mt-6 flex flex-wrap gap-3 text-sm">
        <li class="flex items-center gap-2 rounded-full bg-royal-500/10 px-3 py-1.5 text-royal-600">
          <Check class="size-4" aria-hidden="true" />{{ t('import.ok') }} <strong class="tabular-nums">{{ preview.summary.valid }}</strong>
        </li>
        <li class="flex items-center gap-2 rounded-full bg-amber-50 px-3 py-1.5 text-amber-800">
          <AlertTriangle class="size-4" aria-hidden="true" />{{ t('import.duplicate') }} <strong class="tabular-nums">{{ preview.summary.duplicates }}</strong>
        </li>
        <li class="flex items-center gap-2 rounded-full bg-rose-50 px-3 py-1.5 text-rose-700">
          <X class="size-4" aria-hidden="true" />{{ t('import.invalid') }} <strong class="tabular-nums">{{ preview.summary.invalid }}</strong>
        </li>
      </ul>

      <div class="panel mt-4 overflow-x-auto">
        <table class="w-full min-w-[640px] text-sm">
          <thead>
            <tr class="border-b border-paper-line bg-paper/70 text-ink-soft">
              <th class="px-4 py-3 text-start font-medium">{{ t('import.row') }}</th>
              <th class="px-4 py-3 text-start font-medium">{{ t('import.name') }}</th>
              <th class="px-4 py-3 text-start font-medium">{{ t('guests.table.email') }}</th>
              <th class="px-4 py-3 text-start font-medium">{{ t('guests.table.max') }}</th>
              <th class="px-4 py-3 text-start font-medium">{{ t('import.status') }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="row in preview.rows" :key="row.rowNumber" class="border-b border-paper-line align-top last:border-0">
              <td class="px-4 py-3 tabular-nums text-ink-soft">{{ row.rowNumber }}</td>
              <td class="px-4 py-3 font-medium">{{ row.first_name }} {{ row.last_name }}</td>
              <td class="px-4 py-3 text-ink-soft" dir="ltr">{{ row.email || row.phone || '—' }}</td>
              <td class="px-4 py-3 tabular-nums">{{ row.max_attendees }}</td>
              <td class="px-4 py-3">
                <span class="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold" :class="rowStatusClass(row)">
                  <component :is="rowStatusIcon(row)" class="size-3.5" aria-hidden="true" />
                  {{ rowStatusLabel(row) }}
                </span>
                <span v-if="row.errors.length" class="mt-1 block text-xs text-rose-700" dir="ltr">
                  {{ row.errors.join(', ') }}
                </span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <button class="btn btn-primary mt-5" :disabled="preview.summary.valid === 0 || phase === 'importing'" @click="runImport">
        {{ phase === 'importing' ? '…' : t('import.import', { count: String(preview.summary.valid) }) }}
      </button>
    </template>
  </section>
</template>
