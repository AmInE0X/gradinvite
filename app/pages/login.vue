<script setup lang="ts">
import type { MessageKey } from '~/utils/i18n'

const { t } = useLocale()

const email = ref('')
const password = ref('')
const loading = ref(false)
const errorMessage = ref('')

async function submit() {
  if (loading.value) return
  loading.value = true
  errorMessage.value = ''
  try {
    await $fetch('/api/auth/login', {
      method: 'POST',
      body: { email: email.value, password: password.value },
    })
    await navigateTo('/admin')
  } catch (err: unknown) {
    const status = (err as { statusCode?: number } | null)?.statusCode
    const key: MessageKey = status === 429 ? 'auth.tooMany' : 'auth.invalid'
    errorMessage.value = t(key)
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <main class="grid min-h-dvh place-items-center px-6">
    <div class="w-full max-w-sm">
      <h1 class="text-center text-2xl font-semibold tracking-wide">{{ t('auth.title') }}</h1>

      <form class="mt-8 space-y-4" novalidate @submit.prevent="submit">
        <div>
          <label class="mb-1 block text-sm text-mist" for="email">{{ t('auth.email') }}</label>
          <input
            id="email"
            v-model="email"
            type="email"
            autocomplete="email"
            required
            dir="ltr"
            class="w-full rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-white outline-none transition-colors focus:border-lavender"
          />
        </div>
        <div>
          <label class="mb-1 block text-sm text-mist" for="password">{{ t('auth.password') }}</label>
          <input
            id="password"
            v-model="password"
            type="password"
            autocomplete="current-password"
            required
            dir="ltr"
            class="w-full rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-white outline-none transition-colors focus:border-lavender"
          />
        </div>

        <p v-if="errorMessage" role="alert" class="text-sm text-red-300">{{ errorMessage }}</p>

        <button
          type="submit"
          :disabled="loading"
          class="w-full rounded-lg bg-lavender px-4 py-2 font-medium text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {{ loading ? '…' : t('auth.login') }}
        </button>
      </form>
    </div>
  </main>
</template>
