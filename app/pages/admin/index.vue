<script setup lang="ts">
import type { AdminStats } from '~/types/stats'

definePageMeta({ layout: 'admin' })

const { locale, t } = useLocale()

// Server endpoints are protected by requireAdmin — this guard only improves the UX.
const { error: sessionError } = await useFetch('/api/auth/session', { redirect: 'follow' })
if (sessionError.value) {
  await navigateTo('/login', { replace: true })
}

const stats = ref<AdminStats | null>(null)
const loading = ref(false)
const loadError = ref(false)

async function load() {
  loading.value = true
  loadError.value = false
  try {
    stats.value = await $fetch<AdminStats>('/api/admin/stats')
  } catch {
    loadError.value = true
  } finally {
    loading.value = false
  }
}

onMounted(load)

const dayFormatter = computed(
  () => new Intl.DateTimeFormat(locale.value === 'ar' ? 'ar' : 'fr-FR', { day: 'numeric', month: 'short' }),
)

function dayLabel(date: string) {
  return dayFormatter.value.format(new Date(`${date}T00:00:00Z`))
}

// --- RSVP distribution donut (conic-gradient, no chart lib) -----------------
const donutStyle = computed(() => {
  if (!stats.value) return {}
  const { guests, confirmed, declined } = stats.value.totals
  if (guests === 0) return {}
  const confirmedPct = (confirmed / guests) * 100
  const declinedPct = (declined / guests) * 100
  const pendingPct = Math.max(0, 100 - confirmedPct - declinedPct)
  const pendingStart = confirmedPct + declinedPct
  return {
    background: `conic-gradient(var(--color-lavender) 0% ${confirmedPct}%, rgba(255,255,255,0.35) ${confirmedPct}% ${pendingStart}%, rgba(216,204,232,0.15) ${pendingStart}% 100%)`,
  }
})

// --- activity bars -----------------------------------------------------------
const maxActivity = computed(() => {
  if (!stats.value) return 0
  return Math.max(
    1,
    ...stats.value.activity.map((d) => d.viewed + d.confirmed + d.declined),
  )
})

function barHeight(n: number) {
  return `${Math.round((n / maxActivity.value) * 100)}%`
}

const statCards = computed(() => {
  const s = stats.value
  if (!s) return []
  return [
    { label: t('dashboard.total'), value: s.totals.guests },
    { label: t('dashboard.confirmed'), value: s.totals.confirmed },
    { label: t('dashboard.declined'), value: s.totals.declined },
    { label: t('dashboard.pending'), value: s.totals.pending },
    { label: t('dashboard.viewed'), value: s.totals.viewed },
    { label: t('dashboard.attendees'), value: s.totals.attendees },
  ]
})
</script>

<template>
  <div class="mx-auto max-w-5xl">
    <div class="flex items-center justify-between gap-4">
      <div>
        <h1 class="font-heading text-3xl">{{ t('dashboard.title') }}</h1>
        <p class="mt-1 text-sm text-mist">{{ t('dashboard.subtitle') }}</p>
      </div>
      <button
        class="rounded-lg border border-white/20 px-4 py-2 text-sm text-white transition-colors hover:bg-white/10 disabled:opacity-50"
        :disabled="loading"
        @click="load"
      >
        {{ t('dashboard.refresh') }}
      </button>
    </div>

    <!-- loading skeleton -->
    <div v-if="loading && !stats" class="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-hidden="true">
      <div v-for="i in 6" :key="i" class="h-28 animate-pulse rounded-xl border border-white/10 bg-white/5" />
      <div class="h-64 animate-pulse rounded-xl border border-white/10 bg-white/5 sm:col-span-2 lg:col-span-2" />
      <div class="h-64 animate-pulse rounded-xl border border-white/10 bg-white/5" />
    </div>

    <!-- error state -->
    <div v-else-if="loadError && !stats" class="mt-8 rounded-xl border border-white/15 bg-white/5 p-8 text-center">
      <p class="text-mist">{{ t('dashboard.error') }}</p>
    </div>

    <!-- empty state -->
    <div v-else-if="stats && stats.totals.guests === 0" class="mt-8 rounded-xl border border-white/15 bg-white/5 p-10 text-center">
      <p class="font-heading text-xl">{{ t('dashboard.empty') }}</p>
      <NuxtLink to="/admin/import" class="mt-4 inline-block rounded-lg bg-lavender px-4 py-2 text-sm text-white">
        {{ t('nav.import') }}
      </NuxtLink>
    </div>

    <template v-else-if="stats">
      <!-- stat cards -->
      <div class="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div
          v-for="card in statCards"
          :key="card.label"
          class="rounded-xl border border-white/10 bg-white/5 p-5"
        >
          <p class="text-sm text-mist">{{ card.label }}</p>
          <p class="mt-2 font-heading text-4xl">{{ card.value }}</p>
        </div>
        <div class="rounded-xl border border-white/10 bg-white/5 p-5">
          <p class="text-sm text-mist">{{ t('dashboard.responseRate') }}</p>
          <p class="mt-2 font-heading text-4xl">
            {{ stats.responseRate === null ? '—' : `${stats.responseRate}%` }}
          </p>
        </div>
      </div>

      <div class="mt-6 grid gap-6 lg:grid-cols-5">
        <!-- RSVP distribution donut -->
        <section class="rounded-xl border border-white/10 bg-white/5 p-6 lg:col-span-2" :aria-label="t('dashboard.rsvpChart')">
          <h2 class="text-sm font-semibold text-mist">{{ t('dashboard.rsvpChart') }}</h2>
          <div class="mt-6 flex items-center justify-center">
            <div
              class="grid size-44 place-items-center rounded-full"
              :style="donutStyle"
              role="img"
              :aria-label="`${t('guests.rsvp.confirmed')} ${stats.totals.confirmed} · ${t('guests.rsvp.declined')} ${stats.totals.declined} · ${t('guests.rsvp.pending')} ${stats.totals.pending}`"
            >
              <div class="grid size-28 place-items-center rounded-full bg-royal-900 text-center">
                <div>
                  <p class="font-heading text-2xl">{{ stats.totals.guests }}</p>
                  <p class="text-xs text-mist">{{ t('dashboard.total') }}</p>
                </div>
              </div>
            </div>
          </div>
          <ul class="mt-6 space-y-1.5 text-sm text-mist">
            <li class="flex items-center gap-2">
              <span class="size-2.5 rounded-full bg-lavender" aria-hidden="true" />
              {{ t('guests.rsvp.confirmed') }} — {{ stats.totals.confirmed }}
            </li>
            <li class="flex items-center gap-2">
              <span class="size-2.5 rounded-full bg-white/35" aria-hidden="true" />
              {{ t('guests.rsvp.declined') }} — {{ stats.totals.declined }}
            </li>
            <li class="flex items-center gap-2">
              <span class="size-2.5 rounded-full bg-mist/15" aria-hidden="true" />
              {{ t('guests.rsvp.pending') }} — {{ stats.totals.pending }}
            </li>
          </ul>
        </section>

        <!-- invitation activity (last 14 days) -->
        <section class="rounded-xl border border-white/10 bg-white/5 p-6 lg:col-span-3" :aria-label="t('dashboard.activityChart')">
          <h2 class="text-sm font-semibold text-mist">{{ t('dashboard.activityChart') }}</h2>
          <div class="mt-6 flex h-48 items-end gap-1.5">
            <div
              v-for="day in stats.activity"
              :key="day.date"
              class="group flex h-full flex-1 flex-col justify-end"
              :title="`${dayLabel(day.date)} — ${t('dashboard.legend.viewed')} ${day.viewed} · ${t('dashboard.legend.confirmed')} ${day.confirmed} · ${t('dashboard.legend.declined')} ${day.declined}`"
            >
              <div class="flex h-full w-full flex-col-reverse overflow-hidden rounded-t-sm">
                <div class="w-full bg-lavender/80" :style="{ height: barHeight(day.confirmed) }" />
                <div class="w-full bg-white/35" :style="{ height: barHeight(day.declined) }" />
                <div class="w-full bg-mist/25" :style="{ height: barHeight(day.viewed) }" />
              </div>
            </div>
          </div>
          <div class="mt-2 flex justify-between text-xs text-mist/70">
            <span>{{ dayLabel(stats.activity[0]?.date ?? '') }}</span>
            <span>{{ dayLabel(stats.activity[stats.activity.length - 1]?.date ?? '') }}</span>
          </div>
          <ul class="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-xs text-mist">
            <li class="flex items-center gap-1.5">
              <span class="size-2 rounded-full bg-lavender/80" aria-hidden="true" />
              {{ t('dashboard.legend.confirmed') }}
            </li>
            <li class="flex items-center gap-1.5">
              <span class="size-2 rounded-full bg-white/35" aria-hidden="true" />
              {{ t('dashboard.legend.declined') }}
            </li>
            <li class="flex items-center gap-1.5">
              <span class="size-2 rounded-full bg-mist/25" aria-hidden="true" />
              {{ t('dashboard.legend.viewed') }}
            </li>
          </ul>
        </section>
      </div>
    </template>
  </div>
</template>
