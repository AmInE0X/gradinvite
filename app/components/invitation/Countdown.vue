<script setup lang="ts">
import { translations, type Locale, type MessageKey } from '~/utils/i18n'

const props = defineProps<{ targetIso: string | null; lang?: Locale }>()

const { t: globalT } = useLocale()
// Optional per-instance language override (admin preview) — falls back to the UI locale.
const t = (key: MessageKey) => (props.lang ? translations[props.lang][key] : globalT(key))
// Starts as null so the server render and the first client render are
// identical (empty container); real values appear once the client clock
// exists. Otherwise server/client time differences cause hydration mismatches.
const now = ref<number | null>(null)
let timer: ReturnType<typeof setInterval> | undefined

onMounted(() => {
  now.value = Date.now()
  timer = setInterval(() => {
    now.value = Date.now()
  }, 1000)
})

onUnmounted(() => {
  if (timer) clearInterval(timer)
})

const remaining = computed(() => {
  if (!props.targetIso || now.value === null) return null
  const target = new Date(props.targetIso).getTime()
  if (Number.isNaN(target)) return null
  const diff = target - now.value
  if (diff <= 0) return { started: true, days: 0, hours: 0, minutes: 0, seconds: 0 }
  return {
    started: false,
    days: Math.floor(diff / 86_400_000),
    hours: Math.floor(diff / 3_600_000) % 24,
    minutes: Math.floor(diff / 60_000) % 60,
    seconds: Math.floor(diff / 1_000) % 60,
  }
})

const cells = computed(() => {
  const r = remaining.value
  if (!r || r.started) return []
  return [
    { value: r.days, label: 'countdown.days' },
    { value: r.hours, label: 'countdown.hours' },
    { value: r.minutes, label: 'countdown.minutes' },
    { value: r.seconds, label: 'countdown.seconds' },
  ] as const
})
</script>

<template>
  <div>
    <p v-if="remaining?.started" class="text-center text-lg font-semibold">
      {{ t('countdown.started') }}
    </p>
    <div v-else-if="remaining" class="flex items-stretch justify-center" role="timer">
      <div
        v-for="(cell, index) in cells"
        :key="cell.label"
        class="px-3 text-center sm:px-5"
        :class="index > 0 ? 'border-s border-current/15' : ''"
      >
        <div class="font-heading text-4xl font-bold leading-none lining-nums tabular-nums sm:text-5xl">
          {{ String(cell.value).padStart(2, '0') }}
        </div>
        <p class="mt-2 text-xs opacity-70">{{ t(cell.label) }}</p>
      </div>
    </div>
  </div>
</template>
