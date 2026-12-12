<script setup lang="ts">
// Minimal placeholder until the Phase 6 dashboard. Server endpoints are
// protected by requireAdmin — this guard only improves the UX.
const { data, error, status } = await useFetch<{ email: string }>('/api/auth/session', {
  redirect: 'follow',
})

if (error.value) {
  await navigateTo('/login', { replace: true })
}

const loggingOut = ref(false)

async function logout() {
  if (loggingOut.value) return
  loggingOut.value = true
  await $fetch('/api/auth/logout', { method: 'POST' })
  await navigateTo('/login', { replace: true })
}
</script>

<template>
  <main v-if="status === 'success' && data" class="grid min-h-dvh place-items-center px-6 text-center">
    <div>
      <p class="text-sm text-mist">{{ data.email }}</p>
      <h1 class="mt-2 font-heading text-4xl tracking-[0.2em]">GRADINVITE</h1>
      <p class="mt-4 text-mist">Admin dashboard — Phase 6</p>
      <button
        class="mt-8 rounded-lg border border-white/20 px-4 py-2 text-sm text-white transition-colors hover:bg-white/10 disabled:opacity-50"
        :disabled="loggingOut"
        @click="logout"
      >
        Log out
      </button>
    </div>
  </main>
</template>
