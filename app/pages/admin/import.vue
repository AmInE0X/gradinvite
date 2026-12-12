<script setup lang="ts">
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
  if (row.errors.length) return 'text-red-300'
  if (row.duplicate) return 'text-yellow-300'
  return 'text-emerald-300'
}
</script>

<template>
  <section>
    <h1 class="text-2xl font-semibold">{{ t('import.title') }}</h1>
    <p class="mt-2 max-w-2xl text-sm text-mist">{{ t('import.hint') }}</p>
    <p class="mt-1 max-w-2xl text-xs text-mist/70">{{ t('import.xlsNote') }}</p>

    <div class="mt-4 flex flex-wrap items-center gap-3">
      <input ref="fileInput" type="file" accept=".xlsx,.csv" class="hidden" @change="onFileChange" />
      <button
        class="rounded-lg border border-white/15 px-4 py-2 text-sm text-mist transition-colors hover:bg-white/10"
        @click="pickFile"
      >
        {{ t('import.chooseFile') }}
      </button>
      <span class="text-sm text-mist">{{ file ? file.name : t('import.noFile') }}</span>

      <a
        href="/api/admin/guests/import/template"
        class="ms-auto rounded-lg border border-white/15 px-4 py-2 text-sm text-mist transition-colors hover:bg-white/10"
      >
        {{ t('import.template') }}
      </a>
      <button
        class="rounded-lg bg-lavender px-4 py-2 text-sm font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-50"
        :disabled="!file || phase === 'previewing'"
        @click="runPreview"
      >
        {{ t('import.preview') }}
      </button>
    </div>

    <p v-if="errorMessage" role="alert" class="mt-3 text-sm text-red-300">{{ errorMessage }}</p>

    <div v-if="phase === 'done' && result" class="mt-8 rounded-xl border border-emerald-400/30 bg-emerald-400/5 p-6">
      <p class="text-lg font-medium text-emerald-200">{{ t('import.imported', { inserted: String(result.inserted) }) }}</p>
      <p class="mt-1 text-sm text-mist">
        {{ t('import.skipped', { duplicates: String(result.skippedDuplicates), invalid: String(result.skippedInvalid) }) }}
      </p>
      <NuxtLink to="/admin/guests" class="mt-4 inline-block text-sm text-lavender underline">
        {{ t('nav.guests') }} →
      </NuxtLink>
    </div>

    <template v-if="preview && (phase === 'preview' || phase === 'importing')">
      <div class="mt-6 flex flex-wrap gap-4 text-sm text-mist">
        <span>{{ t('import.ok') }}: <strong class="text-white">{{ preview.summary.valid }}</strong></span>
        <span>{{ t('import.duplicate') }}: <strong class="text-white">{{ preview.summary.duplicates }}</strong></span>
        <span>{{ t('import.invalid') }}: <strong class="text-white">{{ preview.summary.invalid }}</strong></span>
      </div>

      <div class="mt-3 overflow-x-auto rounded-xl border border-white/10">
        <table class="w-full min-w-[640px] text-sm">
          <thead class="bg-white/5 text-mist">
            <tr>
              <th class="px-4 py-3 text-start">{{ t('import.row') }}</th>
              <th class="px-4 py-3 text-start">{{ t('import.name') }}</th>
              <th class="px-4 py-3 text-start">{{ t('guests.table.email') }}</th>
              <th class="px-4 py-3 text-start">{{ t('guests.table.max') }}</th>
              <th class="px-4 py-3 text-start">{{ t('import.status') }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="row in preview.rows" :key="row.rowNumber" class="border-t border-white/10 align-top">
              <td class="px-4 py-3 text-mist">{{ row.rowNumber }}</td>
              <td class="px-4 py-3">{{ row.first_name }} {{ row.last_name }}</td>
              <td class="px-4 py-3" dir="ltr">{{ row.email || row.phone || '—' }}</td>
              <td class="px-4 py-3">{{ row.max_attendees }}</td>
              <td class="px-4 py-3">
                <span :class="rowStatusClass(row)">{{ rowStatusLabel(row) }}</span>
                <span v-if="row.errors.length" class="block text-xs text-red-300/80" dir="ltr">
                  {{ row.errors.join(', ') }}
                </span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <button
        class="mt-4 rounded-lg bg-lavender px-4 py-2 text-sm font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-50"
        :disabled="preview.summary.valid === 0 || phase === 'importing'"
        @click="runImport"
      >
        {{ t('import.import', { count: String(preview.summary.valid) }) }}
      </button>
    </template>
  </section>
</template>
