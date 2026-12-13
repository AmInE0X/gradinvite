<script setup lang="ts">
import { X } from 'lucide-vue-next'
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
    class="admin-surface fixed inset-0 z-50 grid place-items-center bg-ink/55 p-4 backdrop-blur-[2px]"
    role="dialog"
    aria-modal="true"
    aria-labelledby="guest-form-title"
    @click.self="emit('close')"
  >
    <div class="w-full max-w-md rounded-2xl bg-white p-6 text-ink shadow-2xl">
      <div class="flex items-center justify-between gap-4">
        <h2 id="guest-form-title" class="text-lg font-bold">{{ props.guest ? t('guests.edit') : t('guests.add') }}</h2>
        <button type="button" class="btn-icon" :aria-label="t('common.close')" @click="emit('close')">
          <X class="size-4" aria-hidden="true" />
        </button>
      </div>

      <form class="mt-5 space-y-4" novalidate @submit.prevent="submit">
        <div class="grid gap-4 sm:grid-cols-2">
          <div>
            <label class="field-label" for="guest-first-name">{{ t('guests.form.firstName') }}</label>
            <input id="guest-first-name" v-model="form.first_name" required class="field" />
          </div>
          <div>
            <label class="field-label" for="guest-last-name">{{ t('guests.form.lastName') }}</label>
            <input id="guest-last-name" v-model="form.last_name" required class="field" />
          </div>
        </div>
        <div>
          <label class="field-label" for="guest-phone">{{ t('guests.form.phone') }}</label>
          <input id="guest-phone" v-model="form.phone" type="tel" dir="ltr" class="field" />
        </div>
        <div>
          <label class="field-label" for="guest-email">{{ t('guests.form.email') }}</label>
          <input id="guest-email" v-model="form.email" type="email" dir="ltr" class="field" />
        </div>
        <div>
          <label class="field-label" for="guest-max">{{ t('guests.form.maxAttendees') }}</label>
          <input id="guest-max" v-model.number="form.max_attendees" type="number" min="1" max="20" class="field w-28" />
        </div>

        <p v-if="errorMessage" role="alert" class="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">{{ errorMessage }}</p>

        <div class="flex justify-end gap-2 border-t border-paper-line pt-4">
          <button type="button" class="btn btn-quiet" @click="emit('close')">{{ t('common.cancel') }}</button>
          <button type="submit" :disabled="saving" class="btn btn-primary">{{ t('common.save') }}</button>
        </div>
      </form>
    </div>
  </div>
</template>
