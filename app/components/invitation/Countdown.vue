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
    <p v-if="remaining?.started" class="text-center text-lg font-medium text-white">
      {{ t('countdown.started') }}
    </p>
    <div v-else-if="remaining" class="flex justify-center gap-3 sm:gap-5" role="timer">
      <div v-for="cell in cells" :key="cell.label" class="text-center">
        <div class="min-w-16 rounded-xl border border-white/15 bg-white/5 px-3 py-3 font-heading text-3xl tabular-nums text-white sm:text-4xl">
          {{ String(cell.value).padStart(2, '0') }}
        </div>
        <p class="mt-1 text-xs text-mist">{{ t(cell.label) }}</p>
      </div>
    </div>
  </div>
</template>
