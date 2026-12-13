<script setup lang="ts">
import { Copy, Download, ExternalLink, QrCode, X } from 'lucide-vue-next'
import type { Guest } from '~/types/guest'

const props = defineProps<{ guest: Guest; url: string | null }>()
const emit = defineEmits<{ close: [] }>()

const { t } = useLocale()

const previewUrl = ref('')
const generating = ref(false)
const downloading = ref(false)
const downloadDone = ref(false)
const copied = ref(false)
const errorMessage = ref('')

// Cache the preview for as long as the modal lives (one render per guest).
const previewCache = new Map<string, string>()

watch(
  () => props.url,
  async (url) => {
    if (!url) return
    const cached = previewCache.get(url)
    if (cached) {
      previewUrl.value = cached
      return
    }
    generating.value = true
    errorMessage.value = ''
    try {
      const canvas = await renderGuestQrCanvas(
        url,
        `${props.guest.first_name} ${props.guest.last_name}`.trim(),
        640,
      )
      const dataUrl = canvas.toDataURL('image/png')
      previewCache.set(url, dataUrl)
      previewUrl.value = dataUrl
    } catch {
      errorMessage.value = t('guests.qr.error')
    } finally {
      generating.value = false
    }
  },
  { immediate: true },
)

async function download() {
  if (!props.url || downloading.value) return
  downloading.value = true
  downloadDone.value = false
  errorMessage.value = ''
  try {
    await downloadGuestQr(props.url, props.guest.first_name, props.guest.last_name)
    downloadDone.value = true
  } catch {
    errorMessage.value = t('guests.qr.error')
  } finally {
    downloading.value = false
  }
}

async function copy() {
  if (!props.url) return
  await navigator.clipboard.writeText(props.url)
  copied.value = true
}

function view() {
  if (!props.url) return
  window.open(props.url, '_blank', 'noopener')
}
</script>

<template>
  <div
    class="admin-surface fixed inset-0 z-50 grid place-items-center bg-ink/55 p-4 backdrop-blur-[2px]"
    role="dialog"
    aria-modal="true"
    aria-labelledby="guest-qr-title"
    @click.self="emit('close')"
  >
    <div class="w-full max-w-sm rounded-2xl bg-white p-6 text-ink shadow-2xl">
      <div class="flex items-center justify-between gap-4">
        <h2 id="guest-qr-title" class="text-lg font-bold">
          {{ t('guests.qr.title') }}
          <span class="block text-sm font-normal text-ink-soft">{{ guest.first_name }} {{ guest.last_name }}</span>
        </h2>
        <button type="button" class="btn-icon" :aria-label="t('common.close')" @click="emit('close')">
          <X class="size-4" aria-hidden="true" />
        </button>
      </div>

      <!-- QR preview: loading / error / ready -->
      <div class="mt-5 grid place-items-center">
        <div v-if="generating" class="grid h-64 w-64 place-items-center rounded-xl bg-paper/60" aria-busy="true">
          <QrCode class="size-10 animate-pulse text-ink-soft/50" aria-hidden="true" />
          <p class="mt-2 text-sm text-ink-soft">{{ t('guests.qr.generating') }}</p>
        </div>
        <div v-else-if="errorMessage" class="grid h-64 w-64 place-items-center rounded-xl bg-rose-50 text-center" role="alert">
          <p class="px-4 text-sm text-rose-700">{{ errorMessage }}</p>
        </div>
        <img
          v-else-if="previewUrl"
          :src="previewUrl"
          :alt="`${guest.first_name} ${guest.last_name} — QR`"
          class="w-64 rounded-xl border border-paper-line shadow-sm"
        />
      </div>

      <p v-if="previewUrl" class="mt-3 text-center text-xs text-ink-soft">{{ t('guests.qr.scanHint') }}</p>

      <p v-if="url" class="mt-3 break-all rounded-lg bg-paper px-3 py-2 text-xs text-ink-soft" dir="ltr">{{ url }}</p>

      <p v-if="downloadDone" role="status" class="mt-3 rounded-lg bg-royal-500/10 px-3 py-2 text-center text-sm text-royal-600">
        {{ t('guests.qr.downloaded') }}
      </p>
      <p v-else-if="copied" role="status" class="mt-3 rounded-lg bg-royal-500/10 px-3 py-2 text-center text-sm text-royal-600">
        {{ t('guests.linkCopied') }}
      </p>

      <div class="mt-4 flex flex-wrap items-center gap-2">
        <button type="button" class="btn btn-primary" :disabled="!url || downloading || generating" @click="download">
          <Download class="size-4" aria-hidden="true" />
          {{ downloading ? t('guests.qr.downloading') : t('guests.qr.download') }}
        </button>
        <button type="button" class="btn btn-quiet" :disabled="!url" @click="copy">
          <Copy class="size-4" aria-hidden="true" />
          {{ t('guests.actions.copyLink') }}
        </button>
        <button type="button" class="btn btn-quiet ms-auto" :disabled="!url" @click="view">
          <ExternalLink class="size-4" aria-hidden="true" />
          {{ t('guests.qr.viewInvitation') }}
        </button>
      </div>
    </div>
  </div>
</template>
