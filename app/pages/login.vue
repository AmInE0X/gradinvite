<script setup lang="ts">
import type { MessageKey } from '~/utils/i18n'
import { gsap } from 'gsap'

const { t } = useLocale()

// Subtle entrance only — the login form itself stays plain and fast.
const root = ref<HTMLElement | null>(null)
let ctx: gsap.Context | undefined

onMounted(() => {
  if (!root.value) return
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
  ctx = gsap.context(() => {
    gsap.from('.auth-card', { autoAlpha: 0, y: 24, duration: 0.7, ease: 'power3.out' })
  }, root.value)
})

onUnmounted(() => ctx?.revert())

const email = ref('')
const password = ref('')
const loading = ref(false)
const githubLoading = ref(false)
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

async function signInWithGitHub() {
  if (githubLoading.value) return
  githubLoading.value = true
  errorMessage.value = ''
  try {
    const supabase = getSupabaseBrowserClient()
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'github',
      options: { redirectTo: `${window.location.origin}/auth/callback` },
    })
    // signInWithOAuth redirects the browser on success; reaching here means it failed.
    if (error) {
      errorMessage.value = t('auth.githubError')
      githubLoading.value = false
    }
  } catch {
    errorMessage.value = t('auth.githubError')
    githubLoading.value = false
  }
}
</script>

<template>
  <main ref="root" class="grid min-h-dvh place-items-center px-6">
    <div class="auth-card w-full max-w-sm">
      <h1 class="text-center text-2xl font-semibold tracking-wide">{{ t('auth.title') }}</h1>

      <button
        type="button"
        :disabled="githubLoading"
        class="mt-8 flex w-full items-center justify-center gap-3 rounded-lg border border-white/20 bg-white/5 px-4 py-2.5 font-medium text-white transition-colors hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-50"
        @click="signInWithGitHub"
      >
        <svg aria-hidden="true" viewBox="0 0 16 16" class="size-5 fill-current">
          <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27s1.36.09 2 .27c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8Z" />
        </svg>
        {{ githubLoading ? '…' : t('auth.github') }}
      </button>

      <div class="my-6 flex items-center gap-3 text-xs text-mist/60">
        <span class="h-px flex-1 bg-white/10" />
        {{ t('auth.or') }}
        <span class="h-px flex-1 bg-white/10" />
      </div>

      <form class="space-y-4" novalidate @submit.prevent="submit">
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
