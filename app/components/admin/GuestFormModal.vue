<script setup lang="ts">
import type { Guest } from '~/types/guest'

const props = defineProps<{ guest: Guest | null }>()
const emit = defineEmits<{ close: []; saved: [guest: Guest] }>()

const { t } = useLocale()

const form = reactive({
  first_name: props.guest?.first_name ?? '',
  last_name: props.guest?.last_name ?? '',
  phone: props.guest?.phone ?? '',
  email: props.guest?.email ?? '',
  max_attendees: props.guest?.max_attendees ?? 2,
})
const saving = ref(false)
const errorMessage = ref('')

async function submit() {
  if (saving.value) return
  saving.value = true
  errorMessage.value = ''
  try {
    const res = props.guest
      ? await $fetch<{ guest: Guest }>(`/api/admin/guests/${props.guest.id}`, {
          method: 'PATCH',
          body: form,
        })
      : await $fetch<{ guest: Guest }>('/api/admin/guests', { method: 'POST', body: form })
    emit('saved', res.guest)
  } catch (err: unknown) {
    const message = (err as { data?: { statusMessage?: string } } | null)?.data?.statusMessage
    errorMessage.value = message || t('guests.error')
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <div
    class="fixed inset-0 z-50 grid place-items-center bg-black/60 p-4"
    role="dialog"
    aria-modal="true"
    @click.self="emit('close')"
  >
    <div class="w-full max-w-md rounded-2xl border border-white/10 bg-royal-700 p-6 shadow-2xl">
      <h2 class="text-lg font-semibold">{{ props.guest ? t('guests.edit') : t('guests.add') }}</h2>

      <form class="mt-4 space-y-3" novalidate @submit.prevent="submit">
        <input
          v-model="form.first_name"
          required
          :placeholder="t('guests.form.firstName')"
          class="w-full rounded-lg border border-white/15 bg-white/5 px-3 py-2 outline-none focus:border-lavender"
        />
        <input
          v-model="form.last_name"
          required
          :placeholder="t('guests.form.lastName')"
          class="w-full rounded-lg border border-white/15 bg-white/5 px-3 py-2 outline-none focus:border-lavender"
        />
        <input
          v-model="form.phone"
          type="tel"
          dir="ltr"
          :placeholder="t('guests.form.phone')"
          class="w-full rounded-lg border border-white/15 bg-white/5 px-3 py-2 outline-none focus:border-lavender"
        />
        <input
          v-model="form.email"
          type="email"
          dir="ltr"
          :placeholder="t('guests.form.email')"
          class="w-full rounded-lg border border-white/15 bg-white/5 px-3 py-2 outline-none focus:border-lavender"
        />
        <label class="block text-sm text-mist">
          {{ t('guests.form.maxAttendees') }}
          <input
            v-model.number="form.max_attendees"
            type="number"
            min="1"
            max="20"
            class="mt-1 w-full rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-white outline-none focus:border-lavender"
          />
        </label>

        <p v-if="errorMessage" role="alert" class="text-sm text-red-300">{{ errorMessage }}</p>

        <div class="flex justify-end gap-2 pt-2">
          <button
            type="button"
            class="rounded-lg border border-white/15 px-4 py-2 text-sm text-mist transition-colors hover:bg-white/10"
            @click="emit('close')"
          >
            {{ t('common.cancel') }}
          </button>
          <button
            type="submit"
            :disabled="saving"
            class="rounded-lg bg-lavender px-4 py-2 text-sm font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-50"
          >
            {{ t('common.save') }}
          </button>
        </div>
      </form>
    </div>
  </div>
</template>
