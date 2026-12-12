<script setup lang="ts">
const { t } = useLocale()

const status = ref<'working' | 'error' | 'not-admin'>('working')
const rejectedEmail = ref<string | null>(null)

onMounted(async () => {
  // Supabase implicit flow returns the session in the URL fragment (#access_token=...).
  const hash = new URLSearchParams(window.location.hash.slice(1))
  const accessToken = hash.get('access_token')

  if (!accessToken) {
    status.value = 'error'
    return
  }

  try {
    await $fetch('/api/auth/github', {
      method: 'POST',
      body: { access_token: accessToken },
    })
    window.location.hash = ''
    await navigateTo('/admin', { replace: true })
  } catch (err: unknown) {
    const data = (err as { data?: { email?: string } } | null)?.data
    if ((err as { statusCode?: number } | null)?.statusCode === 403) {
      status.value = 'not-admin'
      rejectedEmail.value = data?.email ?? null
    } else {
      status.value = 'error'
    }
  }
})
</script>

<template>
  <main class="grid min-h-dvh place-items-center px-6 text-center">
    <div v-if="status === 'working'">
      <p class="text-mist">{{ t('auth.callbackWorking') }}</p>
    </div>
    <div v-else-if="status === 'not-admin'">
      <p class="text-red-300">{{ t('auth.notAdmin', { email: rejectedEmail ?? '' }) }}</p>
      <p class="mt-2 text-sm text-mist">{{ t('auth.notAdminHint') }}</p>
      <NuxtLink
        to="/login"
        class="mt-6 inline-block rounded-lg border border-white/20 px-4 py-2 text-sm text-white transition-colors hover:bg-white/10"
      >
        {{ t('auth.backToLogin') }}
      </NuxtLink>
    </div>
    <div v-else>
      <p class="text-red-300">{{ t('auth.callbackError') }}</p>
      <NuxtLink
        to="/login"
        class="mt-6 inline-block rounded-lg border border-white/20 px-4 py-2 text-sm text-white transition-colors hover:bg-white/10"
      >
        {{ t('auth.backToLogin') }}
      </NuxtLink>
    </div>
  </main>
</template>
