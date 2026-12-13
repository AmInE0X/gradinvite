<script setup lang="ts">
import { LayoutDashboard, Users, FileSpreadsheet, LogOut } from 'lucide-vue-next'

const { t } = useLocale()

const links = [
  { to: '/admin', key: 'nav.dashboard' as const, icon: LayoutDashboard },
  { to: '/admin/guests', key: 'nav.guests' as const, icon: Users },
  { to: '/admin/import', key: 'nav.import' as const, icon: FileSpreadsheet },
]

async function logout() {
  await $fetch('/api/auth/logout', { method: 'POST' })
  await navigateTo('/login', { replace: true })
}
</script>

<template>
  <div class="admin-surface flex min-h-dvh flex-col bg-paper text-ink md:flex-row">
    <aside class="flex flex-wrap items-center gap-x-3 gap-y-3 bg-royal-900 p-4 text-white md:sticky md:top-0 md:h-dvh md:w-64 md:shrink-0 md:flex-col md:items-stretch md:flex-nowrap md:gap-0 md:p-5">
      <p class="order-1 flex flex-1 items-center gap-2.5 text-lg font-bold md:mb-8 md:flex-none">
        <SharedHouseMark class="size-8" />
        GradInvite
      </p>

      <nav class="order-3 flex w-full gap-1 md:order-2 md:w-auto md:flex-1 md:flex-col" :aria-label="t('nav.aria')">
        <NuxtLink
          v-for="link in links"
          :key="link.to"
          :to="link.to"
          class="flex flex-1 items-center justify-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-mist transition-colors hover:bg-white/10 hover:text-white md:flex-none md:justify-start"
          exact-active-class="!bg-white !text-royal-900"
        >
          <component :is="link.icon" class="size-[18px] shrink-0" aria-hidden="true" />
          {{ t(link.key) }}
        </NuxtLink>
      </nav>

      <div class="order-2 flex items-center gap-2 md:order-3 md:flex-col md:items-stretch md:gap-3 md:border-t md:border-white/10 md:pt-5">
        <SharedLangSwitch class="md:self-start" />
        <button
          type="button"
          class="flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm text-mist transition-colors hover:bg-white/10 hover:text-white"
          @click="logout"
        >
          <LogOut class="size-[18px]" aria-hidden="true" />
          <span class="max-md:sr-only">{{ t('auth.logout') }}</span>
        </button>
      </div>
    </aside>

    <main class="min-w-0 flex-1 px-4 py-6 sm:px-8 sm:py-10">
      <div class="mx-auto max-w-6xl">
        <slot />
      </div>
    </main>
  </div>
</template>
