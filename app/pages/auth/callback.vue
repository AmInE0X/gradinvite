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
  <main class="grid min-h-dvh place-items-center px-6">
    <div class="flex max-w-md flex-col items-center text-center">
      <SharedHouseMark class="size-14 text-white" :class="{ 'animate-pulse': status === 'working' }" />

      <p v-if="status === 'working'" class="mt-5 text-mist" role="status">{{ t('auth.callbackWorking') }}</p>

      <template v-else-if="status === 'not-admin'">
        <p class="mt-5 text-lg font-semibold" role="alert">{{ t('auth.notAdmin', { email: rejectedEmail ?? '' }) }}</p>
        <p class="mt-2 text-sm leading-7 text-mist">{{ t('auth.notAdminHint') }}</p>
        <NuxtLink to="/login" class="mt-6 rounded-full bg-white px-5 py-2 text-sm font-semibold text-royal-900 transition-colors hover:bg-mist">
          {{ t('auth.backToLogin') }}
        </NuxtLink>
      </template>

      <template v-else>
        <p class="mt-5 text-lg font-semibold" role="alert">{{ t('auth.callbackError') }}</p>
        <NuxtLink to="/login" class="mt-6 rounded-full bg-white px-5 py-2 text-sm font-semibold text-royal-900 transition-colors hover:bg-mist">
          {{ t('auth.backToLogin') }}
        </NuxtLink>
      </template>
    </div>
  </main>
</template>
