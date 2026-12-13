<script setup lang="ts">
import { RefreshCw } from 'lucide-vue-next'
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

// --- RSVP distribution: one stacked bar (widths are shares of all guests) ------
const rsvpSegments = computed(() => {
  if (!stats.value || stats.value.totals.guests === 0) return []
  const { guests, confirmed, declined, pending } = stats.value.totals
  const share = (n: number) => `${(n / guests) * 100}%`
  return [
    { key: 'confirmed', label: t('guests.rsvp.confirmed'), count: confirmed, width: share(confirmed), swatch: 'bg-royal-500' },
    { key: 'declined', label: t('guests.rsvp.declined'), count: declined, width: share(declined), swatch: 'bg-[#d9456b]' },
    { key: 'pending', label: t('guests.rsvp.pending'), count: pending, width: share(pending), swatch: 'bg-[#d9cdee]' },
  ]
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
  <div>
    <div class="flex flex-wrap items-start justify-between gap-4">
      <div>
        <h1 class="text-2xl font-bold">{{ t('dashboard.title') }}</h1>
        <p class="mt-1 text-sm text-ink-soft">{{ t('dashboard.subtitle') }}</p>
      </div>
      <button class="btn btn-quiet" :disabled="loading" @click="load">
        <RefreshCw class="size-4" :class="{ 'animate-spin': loading }" aria-hidden="true" />
        {{ t('dashboard.refresh') }}
      </button>
    </div>

    <!-- loading skeleton -->
    <div v-if="loading && !stats" class="mt-8 space-y-4" aria-hidden="true">
      <div class="h-40 animate-pulse rounded-2xl bg-paper-line/70" />
      <div class="h-24 animate-pulse rounded-2xl bg-paper-line/70" />
      <div class="h-72 animate-pulse rounded-2xl bg-paper-line/70" />
    </div>

    <!-- error state -->
    <div v-else-if="loadError && !stats" class="panel mt-8 p-10 text-center" role="alert">
      <p class="font-semibold">{{ t('dashboard.error') }}</p>
      <button class="btn btn-primary mt-5" @click="load">{{ t('dashboard.refresh') }}</button>
    </div>

    <!-- empty state -->
    <div v-else-if="stats && stats.totals.guests === 0" class="panel mt-8 p-12 text-center">
      <SharedHouseMark class="mx-auto size-12 text-royal-500/25" />
      <p class="mt-4 text-lg font-semibold">{{ t('dashboard.empty') }}</p>
      <NuxtLink to="/admin/import" class="btn btn-primary mt-6">{{ t('nav.import') }}</NuxtLink>
    </div>

    <template v-else-if="stats">
      <!-- how many guests have answered -->
      <section class="panel mt-8 grid gap-8 p-6 sm:p-8 lg:grid-cols-[auto_1fr] lg:items-center lg:gap-14" :aria-label="t('dashboard.rsvpChart')">
        <div>
          <p class="text-sm font-medium text-ink-soft">{{ t('dashboard.responseRate') }}</p>
          <p class="mt-1 font-heading text-6xl font-bold leading-none text-royal-500 sm:text-7xl">
            {{ stats.responseRate === null ? '—' : `${stats.responseRate}%` }}
          </p>
        </div>

        <div>
          <div
            class="flex h-4 overflow-hidden rounded-full bg-paper-line"
            role="img"
            :aria-label="`${t('guests.rsvp.confirmed')} ${stats.totals.confirmed} · ${t('guests.rsvp.declined')} ${stats.totals.declined} · ${t('guests.rsvp.pending')} ${stats.totals.pending}`"
          >
            <div
              v-for="segment in rsvpSegments"
              :key="segment.key"
              class="h-full first:rounded-s-full last:rounded-e-full"
              :class="segment.swatch"
              :style="{ width: segment.width }"
            />
          </div>
          <ul class="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-sm">
            <li v-for="segment in rsvpSegments" :key="segment.key" class="flex items-center gap-2">
              <span class="size-2.5 rounded-full" :class="segment.swatch" aria-hidden="true" />
              <span class="text-ink-soft">{{ segment.label }}</span>
              <span class="font-semibold tabular-nums">{{ segment.count }}</span>
            </li>
          </ul>
        </div>
      </section>

      <!-- the numbers, read as one strip -->
      <dl class="mt-4 grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-paper-line bg-paper-line sm:grid-cols-3 lg:grid-cols-6">
        <div v-for="card in statCards" :key="card.label" class="bg-white px-5 py-4">
          <dt class="text-sm text-ink-soft">{{ card.label }}</dt>
          <dd class="mt-1 font-heading text-3xl font-bold tabular-nums">{{ card.value }}</dd>
        </div>
      </dl>

      <!-- invitation activity (last 14 days) -->
      <section class="panel mt-4 p-6 sm:p-8" :aria-label="t('dashboard.activityChart')">
        <h2 class="font-semibold">{{ t('dashboard.activityChart') }}</h2>
        <div class="relative mt-6 flex h-52 items-end gap-1.5 border-b border-paper-line" style="background: repeating-linear-gradient(to bottom, transparent 0, transparent calc(25% - 1px), var(--color-paper-line) calc(25% - 1px), var(--color-paper-line) 25%)">
          <span class="absolute -top-2.5 end-0 bg-white ps-2 text-xs tabular-nums text-ink-soft">{{ maxActivity }}</span>
          <div
            v-for="day in stats.activity"
            :key="day.date"
            class="relative flex h-full flex-1 flex-col justify-end"
            :title="`${dayLabel(day.date)} — ${t('dashboard.legend.viewed')} ${day.viewed} · ${t('dashboard.legend.confirmed')} ${day.confirmed} · ${t('dashboard.legend.declined')} ${day.declined}`"
          >
            <div class="flex h-full w-full flex-col-reverse overflow-hidden rounded-t-md">
              <div class="w-full bg-royal-500" :style="{ height: barHeight(day.confirmed) }" />
              <div class="w-full bg-[#d9456b]" :style="{ height: barHeight(day.declined) }" />
              <div class="w-full bg-[#d9cdee]" :style="{ height: barHeight(day.viewed) }" />
            </div>
          </div>
        </div>
        <div class="mt-2 flex justify-between text-xs text-ink-soft">
          <span>{{ dayLabel(stats.activity[0]?.date ?? '') }}</span>
          <span>{{ dayLabel(stats.activity[stats.activity.length - 1]?.date ?? '') }}</span>
        </div>
        <ul class="mt-5 flex flex-wrap gap-x-6 gap-y-2 text-sm text-ink-soft">
          <li class="flex items-center gap-2"><span class="size-2.5 rounded-full bg-royal-500" aria-hidden="true" />{{ t('dashboard.legend.confirmed') }}</li>
          <li class="flex items-center gap-2"><span class="size-2.5 rounded-full bg-[#d9456b]" aria-hidden="true" />{{ t('dashboard.legend.declined') }}</li>
          <li class="flex items-center gap-2"><span class="size-2.5 rounded-full bg-[#d9cdee]" aria-hidden="true" />{{ t('dashboard.legend.viewed') }}</li>
        </ul>
      </section>
    </template>
  </div>
</template>
