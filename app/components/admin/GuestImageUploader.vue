<script setup lang="ts">
import { ImagePlus, Trash2, X } from 'lucide-vue-next'
import type { Guest } from '~/types/guest'

const props = defineProps<{ guest: Guest }>()
const emit = defineEmits<{ close: []; changed: [action: 'uploaded' | 'deleted'] }>()

const { t } = useLocale()

const GUEST_IMAGE_MAX_BYTES = 5 * 1024 * 1024
const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/webp']

const selectedFile = ref<File | null>(null)
const selectedPreview = ref('')
const uploading = ref(false)
const progress = ref(0)
const errorMessage = ref('')

// Cache-buster so the preview refreshes after upload/replace.
const version = ref(Date.now())
const currentImageUrl = computed(() =>
  props.guest.invitation_image_path
    ? `/api/admin/guests/${props.guest.id}/image?v=${version.value}`
    : '',
)

let objectUrl: string | undefined
onUnmounted(() => {
  if (objectUrl) URL.revokeObjectURL(objectUrl)
})

const fileInput = ref<HTMLInputElement | null>(null)

function choose() {
  fileInput.value?.click()
}

function clearSelection() {
  selectedFile.value = null
  selectedPreview.value = ''
  progress.value = 0
}

function onFileChange(e: Event) {
  errorMessage.value = ''
  const input = e.target as HTMLInputElement
  const file = input.files?.[0] ?? null
  input.value = ''
  if (!file) return
  if (!ACCEPTED_TYPES.includes(file.type)) {
    errorMessage.value = t('guests.image.invalidType')
    return
  }
  if (file.size > GUEST_IMAGE_MAX_BYTES) {
    errorMessage.value = t('guests.image.tooLarge')
    return
  }
  if (objectUrl) URL.revokeObjectURL(objectUrl)
  objectUrl = URL.createObjectURL(file)
  selectedFile.value = file
  selectedPreview.value = objectUrl
}

function upload(): Promise<void> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest()
    xhr.open('POST', `/api/admin/guests/${props.guest.id}/image`)
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) progress.value = Math.round((e.loaded / e.total) * 100)
    }
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        resolve()
        return
      }
      let message = ''
      try {
        message = JSON.parse(xhr.responseText)?.statusMessage ?? ''
      } catch {
        message = ''
      }
      reject(new Error(message || `HTTP ${xhr.status}`))
    }
    xhr.onerror = () => reject(new Error('network'))
    const body = new FormData()
    body.append('file', selectedFile.value as File)
    xhr.send(body)
  })
}

async function submit() {
  if (uploading.value || !selectedFile.value) return
  uploading.value = true
  errorMessage.value = ''
  progress.value = 0
  try {
    await upload()
    clearSelection()
    version.value = Date.now()
    emit('changed', 'uploaded')
  } catch {
    errorMessage.value = t('guests.error')
  } finally {
    uploading.value = false
  }
}

async function removeImage() {
  if (uploading.value) return
  if (!window.confirm(t('guests.image.deleteConfirm'))) return
  uploading.value = true
  errorMessage.value = ''
  try {
    await $fetch(`/api/admin/guests/${props.guest.id}/image`, { method: 'DELETE' })
    version.value = Date.now()
    emit('changed', 'deleted')
  } catch {
    errorMessage.value = t('guests.error')
  } finally {
    uploading.value = false
  }
}
</script>

<template>
  <div
    class="admin-surface fixed inset-0 z-50 grid place-items-center bg-ink/55 p-4 backdrop-blur-[2px]"
    role="dialog"
    aria-modal="true"
    aria-labelledby="guest-image-title"
    @click.self="emit('close')"
  >
    <div class="w-full max-w-md rounded-2xl bg-white p-6 text-ink shadow-2xl">
      <div class="flex items-center justify-between gap-4">
        <h2 id="guest-image-title" class="text-lg font-bold">
          {{ t('guests.image.title') }}
          <span class="block text-sm font-normal text-ink-soft">{{ guest.first_name }} {{ guest.last_name }}</span>
        </h2>
        <button type="button" class="btn-icon" :aria-label="t('common.close')" @click="emit('close')">
          <X class="size-4" aria-hidden="true" />
        </button>
      </div>

      <!-- Current image / empty state -->
      <div class="mt-5">
        <img
          v-if="guest.invitation_image_path"
          :src="currentImageUrl"
          :alt="t('guests.image.currentAlt')"
          loading="lazy"
          class="mx-auto max-h-56 w-auto rounded-xl border border-paper-line object-contain shadow-sm"
        />
        <div
          v-else
          class="grid place-items-center rounded-xl border-2 border-dashed border-paper-line bg-paper/60 p-8 text-center text-sm text-ink-soft"
        >
          <div>
            <ImagePlus class="mx-auto size-8 text-ink-soft/50" aria-hidden="true" />
            <p class="mt-2">{{ t('guests.image.empty') }}</p>
          </div>
        </div>
      </div>

      <!-- Selected-file preview -->
      <div v-if="selectedPreview" class="mt-4">
        <p class="field-label">{{ t('guests.image.replace') }}</p>
        <img :src="selectedPreview" :alt="''" class="mx-auto max-h-44 w-auto rounded-xl border border-royal-500/40 object-contain" />
      </div>

      <input ref="fileInput" type="file" accept="image/jpeg,image/png,image/webp" class="sr-only" @change="onFileChange" />

      <div class="mt-4 flex flex-wrap items-center gap-2">
        <button type="button" class="btn btn-quiet" :disabled="uploading" @click="choose">
          <ImagePlus class="size-4" aria-hidden="true" />
          {{ guest.invitation_image_path ? t('guests.image.replace') : t('guests.image.choose') }}
        </button>
        <button
          v-if="guest.invitation_image_path"
          type="button"
          class="btn btn-quiet text-rose-700"
          :disabled="uploading"
          @click="removeImage"
        >
          <Trash2 class="size-4" aria-hidden="true" />
          {{ t('guests.image.delete') }}
        </button>
        <button
          v-if="selectedFile"
          type="button"
          class="btn btn-primary ms-auto"
          :disabled="uploading"
          @click="submit"
        >
          {{ uploading ? t('guests.image.uploading') : t('guests.image.upload') }}
        </button>
      </div>

      <!-- Upload progress -->
      <div v-if="uploading && progress > 0" class="mt-3" role="status" :aria-label="t('guests.image.uploading')">
        <div class="h-1.5 overflow-hidden rounded-full bg-paper-line">
          <div class="h-full rounded-full bg-royal-500 transition-[width]" :style="{ width: `${progress}%` }" />
        </div>
        <p class="mt-1 text-end text-xs tabular-nums text-ink-soft" dir="ltr">{{ progress }}%</p>
      </div>

      <p v-if="errorMessage" role="alert" class="mt-3 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">{{ errorMessage }}</p>
      <p v-else class="mt-3 text-xs text-ink-soft">{{ t('guests.image.hint') }}</p>
    </div>
  </div>
</template>
