<script setup lang="ts">
import { translations, type Locale, type MessageKey } from '~/utils/i18n'

const props = defineProps<{
  firstName: string
  lastName: string
  event: {
    event_name_ar: string | null
    event_name_fr: string | null
    description_ar: string | null
    description_fr: string | null
    event_date: string | null
    venue_ar: string | null
    venue_fr: string | null
    venue_address: string | null
  } | null
  /** Optional per-instance language override (admin preview); falls back to the UI locale. */
  lang?: Locale
}>()

const { t: globalT, locale: globalLocale } = useLocale()
const activeLang = computed<Locale>(() => props.lang ?? globalLocale.value)
const t = (key: MessageKey) => translations[activeLang.value][key]
const isRtl = computed(() => activeLang.value === 'ar')

// --- derived event info -------------------------------------------------------
const eventName = computed(() => (isRtl.value ? props.event?.event_name_ar : props.event?.event_name_fr))
const eventDescription = computed(() =>
  isRtl.value ? props.event?.description_ar : props.event?.description_fr,
)
const venue = computed(() => (isRtl.value ? props.event?.venue_ar : props.event?.venue_fr))
const eventDate = computed(() => {
  const iso = props.event?.event_date
  if (!iso) return null
  const d = new Date(iso)
  return Number.isNaN(d.getTime()) ? null : d
})
const formattedDate = computed(() =>
  eventDate.value
    ? new Intl.DateTimeFormat(activeLang.value === 'ar' ? 'ar' : 'fr-FR', {
        dateStyle: 'full',
        timeStyle: 'short',
      }).format(eventDate.value)
    : null,
)
const mapsUrl = computed(() =>
  props.event?.venue_address
    ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(props.event.venue_address)}`
    : null,
)
const calendarUrl = computed(() => {
  if (!eventDate.value) return null
  const start = eventDate.value
  const end = new Date(start.getTime() + 2 * 60 * 60 * 1000)
  const fmt = (d: Date) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: eventName.value || 'GradInvite',
    dates: `${fmt(start)}/${fmt(end)}`,
  })
  if (props.event?.venue_address) params.set('location', props.event.venue_address)
  return `https://calendar.google.com/calendar/render?${params.toString()}`
})
</script>

<template>
  <div :dir="isRtl ? 'rtl' : 'ltr'">
    <!-- Greeting + name reveal -->
    <header class="reveal text-center">
      <p class="text-sm tracking-widest text-mist">{{ t('invite.dear') }}</p>
      <h1 class="mt-3 font-heading text-4xl leading-snug text-white sm:text-5xl">
        {{ firstName }} {{ lastName }}
      </h1>
      <p v-if="eventName" class="mt-6 text-xl text-lavender">{{ eventName }}</p>
      <p class="mx-auto mt-6 max-w-xl leading-relaxed text-mist">
        {{ t('invite.message') }}
      </p>
      <p v-if="eventDescription" class="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-mist/80">
        {{ eventDescription }}
      </p>
    </header>

    <!-- Event details -->
    <section v-if="event" class="reveal mt-12 rounded-2xl border border-white/10 bg-white/5 p-6">
      <h2 class="text-lg font-semibold text-white">{{ t('invite.details') }}</h2>
      <dl class="mt-4 space-y-3 text-sm">
        <div v-if="formattedDate" class="flex flex-wrap gap-2">
          <dt class="text-mist">{{ t('invite.date') }}:</dt>
          <dd class="text-white">{{ formattedDate }}</dd>
        </div>
        <div v-if="venue" class="flex flex-wrap gap-2">
          <dt class="text-mist">{{ t('invite.venue') }}:</dt>
          <dd class="text-white">{{ venue }}</dd>
        </div>
        <div v-if="event.venue_address" class="flex flex-wrap gap-2">
          <dt class="text-mist">{{ t('invite.address') }}:</dt>
          <dd class="text-white" dir="ltr">{{ event.venue_address }}</dd>
        </div>
      </dl>
      <div class="mt-5 flex flex-wrap gap-3 text-sm">
        <a
          v-if="mapsUrl"
          :href="mapsUrl"
          target="_blank"
          rel="noopener"
          class="rounded-lg border border-white/20 px-4 py-2 text-white transition-colors hover:bg-white/10"
        >
          {{ t('invite.maps') }}
        </a>
        <a
          v-if="calendarUrl"
          :href="calendarUrl"
          target="_blank"
          rel="noopener"
          class="rounded-lg border border-white/20 px-4 py-2 text-white transition-colors hover:bg-white/10"
        >
          {{ t('invite.addCalendar') }}
        </a>
      </div>
    </section>

    <!-- Countdown -->
    <section class="reveal mt-10">
      <h2 v-if="eventDate" class="mb-4 text-center text-sm tracking-widest text-mist">
        {{ t('invite.countdownTitle') }}
      </h2>
      <Countdown :target-iso="event?.event_date ?? null" :lang="lang" />
    </section>
  </div>
</template>
