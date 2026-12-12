<script setup lang="ts">
const { locale, setLocale, t } = useLocale()

const links = [
  { to: '/admin', key: 'nav.dashboard' as const },
  { to: '/admin/guests', key: 'nav.guests' as const },
  { to: '/admin/import', key: 'nav.import' as const },
  { to: '/admin/preview', key: 'nav.preview' as const },
  { to: '/admin/settings', key: 'nav.settings' as const },
]

async function logout() {
  await $fetch('/api/auth/logout', { method: 'POST' })
  await navigateTo('/login', { replace: true })
}
</script>

<template>
  <div class="flex min-h-dvh">
    <aside class="flex w-56 shrink-0 flex-col border-e border-white/10 bg-royal-900/80 p-4">
      <p class="font-heading text-lg tracking-[0.25em]">GRADINVITE</p>

      <nav class="mt-8 flex flex-1 flex-col gap-1" :aria-label="t('nav.aria')">
        <NuxtLink
          v-for="link in links"
          :key="link.to"
          :to="link.to"
          class="rounded-lg px-3 py-2 text-sm text-mist transition-colors hover:bg-white/10 hover:text-white"
          active-class="bg-lavender/20 text-white"
        >
          {{ t(link.key) }}
        </NuxtLink>
      </nav>

      <div class="flex flex-col gap-2 border-t border-white/10 pt-4 text-sm">
        <div class="flex gap-1" :aria-label="t('lang.aria')">
          <button
            class="flex-1 rounded-md px-2 py-1 transition-colors"
            :class="locale === 'ar' ? 'bg-lavender text-white' : 'text-mist hover:text-white'"
            :aria-pressed="locale === 'ar'"
            @click="setLocale('ar')"
          >
            العربية
          </button>
          <button
            class="flex-1 rounded-md px-2 py-1 transition-colors"
            :class="locale === 'fr' ? 'bg-lavender text-white' : 'text-mist hover:text-white'"
            :aria-pressed="locale === 'fr'"
            @click="setLocale('fr')"
          >
            Français
          </button>
        </div>
        <button
          class="rounded-md border border-white/15 px-3 py-1.5 text-mist transition-colors hover:bg-white/10 hover:text-white"
          @click="logout"
        >
          {{ t('auth.logout') }}
        </button>
      </div>
    </aside>

    <main class="flex-1 overflow-x-auto p-6">
      <slot />
    </main>
  </div>
</template>
