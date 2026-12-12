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
const formattedDate = computed(() => {
  if (!eventDate.value) return null
  return new Intl.DateTimeFormat(activeLang.value === 'ar' ? 'ar' : 'fr-FR', { dateStyle: 'full' }).format(eventDate.value)
})
const formattedTime = computed(() => {
  if (!eventDate.value) return null
  return new Intl.DateTimeFormat(activeLang.value === 'ar' ? 'ar' : 'fr-FR', { timeStyle: 'short' }).format(eventDate.value)
})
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

    <!-- Event details: three outlined tiles (TecHouse اختتام style) -->
    <section v-if="event" class="reveal mt-12">
      <h2 class="sr-only">{{ t('invite.details') }}</h2>
      <div
        role="group"
        :aria-label="t('invite.details')"
        class="grid grid-cols-3 gap-2.5"
      >
        <div v-if="formattedDate" class="rounded-[20px] border-2 border-lavender px-1.5 py-3.5 text-center">
          <em class="block text-xs font-extrabold not-italic tracking-wide text-lavender">{{ t('invite.date') }}</em>
          <b class="mt-0.5 block text-[15px] font-bold leading-[1.5] text-white">{{ formattedDate }}</b>
        </div>
        <div v-if="formattedTime" class="rounded-[20px] border-2 border-lavender px-1.5 py-3.5 text-center">
          <em class="block text-xs font-extrabold not-italic tracking-wide text-lavender">{{ t('invite.time') }}</em>
          <b class="mt-0.5 block text-[15px] font-bold leading-[1.5] text-white" dir="ltr">{{ formattedTime }}</b>
        </div>
        <div v-if="venue" class="rounded-[20px] border-2 border-lavender px-1.5 py-3.5 text-center">
          <em class="block text-xs font-extrabold not-italic tracking-wide text-lavender">{{ t('invite.venue') }}</em>
          <b class="mt-0.5 block text-[15px] font-bold leading-[1.5] text-white">{{ venue }}</b>
          <span v-if="event.venue_address" class="mt-0.5 block text-xs text-mist" dir="ltr">{{ event.venue_address }}</span>
        </div>
      </div>

      <div class="mt-6 flex flex-wrap justify-center gap-2.5">
        <a
          v-if="mapsUrl"
          :href="mapsUrl"
          target="_blank"
          rel="noopener"
          class="min-w-[150px] flex-1 rounded-full border-2 border-lavender px-4 py-3 text-center text-[15px] font-extrabold text-lavender transition-colors hover:bg-lavender/10"
        >
          {{ t('invite.maps') }}
        </a>
        <a
          v-if="calendarUrl"
          :href="calendarUrl"
          target="_blank"
          rel="noopener"
          class="min-w-[150px] flex-1 rounded-full bg-lavender px-4 py-3 text-center text-[15px] font-extrabold text-white transition-opacity hover:opacity-90"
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
