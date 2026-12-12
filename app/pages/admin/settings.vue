<script setup lang="ts">
interface EventSettings {
  event_name: string
  event_name_ar: string | null
  event_name_fr: string | null
  description_ar: string | null
  description_fr: string | null
  event_date: string | null
  venue_ar: string | null
  venue_fr: string | null
  venue_address: string | null
  cover_image: string | null
  allow_rsvp_update: boolean
  default_max_attendees: number
}

definePageMeta({ layout: 'admin' })

const { t } = useLocale()

const form = reactive({
  event_name: '',
  event_name_ar: '',
  event_name_fr: '',
  description_ar: '',
  description_fr: '',
  event_date: '',
  venue_ar: '',
  venue_fr: '',
  venue_address: '',
  cover_image: '',
  allow_rsvp_update: true,
  default_max_attendees: 2,
})
const loading = ref(true)
const saving = ref(false)
const loadedDate = ref<string | null>(null)
const toast = ref('')
const errorMessage = ref('')

function isoToLocalInput(iso: string | null): string {
  if (!iso) return ''
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

function localInputToIso(value: string): string | null {
  if (!value) return null
  const d = new Date(value)
  return Number.isNaN(d.getTime()) ? null : d.toISOString()
}

onMounted(async () => {
  try {
    const res = await $fetch<{ settings: EventSettings | null }>('/api/admin/settings')
    const s = res.settings
    loadedDate.value = s?.event_date ?? null
    if (s) {
      form.event_name = s.event_name
      form.event_name_ar = s.event_name_ar ?? ''
      form.event_name_fr = s.event_name_fr ?? ''
      form.description_ar = s.description_ar ?? ''
      form.description_fr = s.description_fr ?? ''
      form.event_date = isoToLocalInput(s.event_date)
      form.venue_ar = s.venue_ar ?? ''
      form.venue_fr = s.venue_fr ?? ''
      form.venue_address = s.venue_address ?? ''
      form.cover_image = s.cover_image ?? ''
      form.allow_rsvp_update = s.allow_rsvp_update
      form.default_max_attendees = s.default_max_attendees
    }
  } catch {
    errorMessage.value = t('settings.error')
  } finally {
    loading.value = false
  }
})

async function save() {
  if (saving.value) return
  saving.value = true
  toast.value = ''
  errorMessage.value = ''
  try {
    const body = {
      ...form,
      // keep the stored date stable if the untouched input format differs
      event_date: form.event_date ? localInputToIso(form.event_date) : null,
    }
    if (!body.event_date && loadedDate.value && !form.event_date) body.event_date = null
    await $fetch('/api/admin/settings', { method: 'PUT', body })
    toast.value = t('settings.saved')
  } catch (err: unknown) {
    errorMessage.value =
      (err as { data?: { statusMessage?: string } } | null)?.data?.statusMessage || t('settings.error')
  } finally {
    saving.value = false
  }
}

const fieldClass =
  'mt-1 w-full rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-white outline-none focus:border-lavender'
</script>

<template>
  <section class="mx-auto max-w-2xl">
    <h1 class="text-2xl font-semibold">{{ t('settings.title') }}</h1>

    <div v-if="loading" class="mt-6 space-y-3" aria-busy="true">
      <div v-for="i in 4" :key="i" class="h-10 animate-pulse rounded-lg bg-white/5" />
    </div>

    <form v-else class="mt-6 space-y-4" novalidate @submit.prevent="save">
      <label class="block text-sm text-mist">
        {{ t('settings.eventName') }}
        <input v-model="form.event_name" required :class="fieldClass" />
      </label>
      <label class="block text-sm text-mist">
        {{ t('settings.eventNameAr') }}
        <input v-model="form.event_name_ar" :class="fieldClass" />
      </label>
      <label class="block text-sm text-mist">
        {{ t('settings.eventNameFr') }}
        <input v-model="form.event_name_fr" dir="ltr" :class="fieldClass" />
      </label>
      <label class="block text-sm text-mist">
        {{ t('settings.descAr') }}
        <textarea v-model="form.description_ar" rows="3" :class="fieldClass" />
      </label>
      <label class="block text-sm text-mist">
        {{ t('settings.descFr') }}
        <textarea v-model="form.description_fr" rows="3" dir="ltr" :class="fieldClass" />
      </label>
      <label class="block text-sm text-mist">
        {{ t('settings.eventDate') }}
        <input v-model="form.event_date" type="datetime-local" :class="fieldClass" />
      </label>
      <label class="block text-sm text-mist">
        {{ t('settings.venueAr') }}
        <input v-model="form.venue_ar" :class="fieldClass" />
      </label>
      <label class="block text-sm text-mist">
        {{ t('settings.venueFr') }}
        <input v-model="form.venue_fr" dir="ltr" :class="fieldClass" />
      </label>
      <label class="block text-sm text-mist">
        {{ t('settings.address') }}
        <input v-model="form.venue_address" dir="ltr" :class="fieldClass" />
      </label>
      <label class="block text-sm text-mist">
        {{ t('settings.coverImage') }}
        <input v-model="form.cover_image" dir="ltr" type="url" :class="fieldClass" />
      </label>
      <label class="flex items-center gap-3 text-sm text-mist">
        <input v-model="form.allow_rsvp_update" type="checkbox" class="h-4 w-4 accent-lavender" />
        {{ t('settings.allowUpdate') }}
      </label>
      <label class="block text-sm text-mist">
        {{ t('settings.defaultMax') }}
        <input v-model.number="form.default_max_attendees" type="number" min="1" max="20" :class="fieldClass" />
      </label>

      <p v-if="toast" role="status" class="text-sm text-emerald-300">{{ toast }}</p>
      <p v-if="errorMessage" role="alert" class="text-sm text-red-300">{{ errorMessage }}</p>

      <button
        type="submit"
        :disabled="saving"
        class="rounded-lg bg-lavender px-6 py-2.5 font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-50"
      >
        {{ t('common.save') }}
      </button>
    </form>
  </section>
</template>
