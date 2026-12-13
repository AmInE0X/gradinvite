<script setup lang="ts">
import { gsap } from 'gsap'
import { CalendarDays, Clock, MapPin, Map as MapIcon } from 'lucide-vue-next'

interface PublicEvent {
  event_name_ar: string | null
  event_name_fr: string | null
  description_ar: string | null
  description_fr: string | null
  event_date: string | null
  venue_ar: string | null
  venue_fr: string | null
  venue_address: string | null
  cover_image: string | null
}

const { t, locale, isRtl } = useLocale()

const { data } = await useFetch<{ event: PublicEvent | null }>('/api/event', { lazy: true })

const eventName = computed(() => (isRtl.value ? data.value?.event?.event_name_ar : data.value?.event?.event_name_fr))
const eventDescription = computed(() => (isRtl.value ? data.value?.event?.description_ar : data.value?.event?.description_fr))
const venue = computed(() => (isRtl.value ? data.value?.event?.venue_ar : data.value?.event?.venue_fr))
const eventDate = computed(() => {
  const iso = data.value?.event?.event_date
  if (!iso) return null
  const d = new Date(iso)
  return Number.isNaN(d.getTime()) ? null : d
})
const formattedDate = computed(() =>
  eventDate.value
    ? new Intl.DateTimeFormat(locale.value === 'ar' ? 'ar' : 'fr-FR', { dateStyle: 'full' }).format(eventDate.value)
    : null,
)
const formattedTime = computed(() =>
  eventDate.value
    ? new Intl.DateTimeFormat(locale.value === 'ar' ? 'ar' : 'fr-FR', { timeStyle: 'short' }).format(eventDate.value)
    : null,
)

// --- one orchestrated hero entrance -------------------------------------------
const root = ref<HTMLElement | null>(null)
let ctx: gsap.Context | undefined

onMounted(() => {
  if (!root.value) return
  ctx = gsap.context(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    gsap
      .timeline({ defaults: { ease: 'power3.out' } })
      .from('.hero-house', { autoAlpha: 0, scale: 0.94, duration: 1.2 })
      .from('.hero-line', { autoAlpha: 0, y: 24, duration: 0.9, stagger: 0.15 }, 0.15)
      .from('.hero-envelope', { autoAlpha: 0, y: 36, duration: 0.9 }, 0.5)
  }, root.value)
})

onUnmounted(() => ctx?.revert())
</script>

<template>
  <div ref="root">
    <!-- Hero: the house is the stage, the envelope is the invitation -->
    <section class="relative isolate overflow-hidden">
      <LandingHeroParticles />
      <header class="relative z-10 mx-auto flex max-w-6xl items-center justify-between px-6 py-6">
        <span class="flex items-center gap-2.5 font-bold">
          <SharedHouseMark class="size-7" />
          GradInvite
        </span>
        <SharedLangSwitch />
      </header>

      <div class="relative mx-auto grid min-h-[calc(100dvh-5rem)] max-w-6xl items-center gap-10 px-6 pb-16 lg:grid-cols-[1.15fr_1fr]">
        <div>
          <h1 class="hero-line text-[clamp(2.5rem,8.5vw,5.75rem)] font-extrabold leading-none tracking-tight">GRADINVITE</h1>
          <p class="hero-line mt-5 max-w-md text-xl leading-9 text-mist">{{ t('site.tagline') }}</p>
        </div>

        <div class="relative mx-auto aspect-square w-full max-w-[34rem]">
          <SharedHouseMark class="hero-house absolute inset-0 size-full text-white/[0.09]" />
          <SharedHouseMark outline class="hero-house absolute inset-0 size-full text-white/30" />
          <div class="hero-envelope absolute inset-x-0 top-[27%] flex flex-col items-center gap-4">
            <LandingEnvelopeTeaser />
            <p class="text-sm text-mist">{{ t('landing.openDemo') }}</p>
          </div>
        </div>
      </div>
    </section>

    <!-- About the celebration + the invitation experience -->
    <section class="mx-auto grid max-w-6xl gap-10 px-6 py-24 lg:grid-cols-[1fr_1.4fr] lg:gap-20">
      <h2 class="font-heading text-3xl font-bold leading-snug sm:text-4xl">{{ t('landing.aboutTitle') }}</h2>
      <div class="max-w-[62ch] space-y-5 text-lg leading-9 text-mist">
        <p>{{ t('invite.message') }}</p>
        <p v-if="eventDescription">{{ eventDescription }}</p>
        <div class="border-s-2 border-sun ps-5">
          <h3 class="font-semibold text-white">{{ t('landing.experienceTitle') }}</h3>
          <p class="mt-1">{{ t('landing.experienceText') }}</p>
        </div>
      </div>
    </section>

    <!-- Event: a ticket with the countdown on its stub -->
    <section v-if="data?.event" class="mx-auto max-w-5xl px-6 pb-28">
      <div class="ticket grid overflow-hidden rounded-3xl bg-paper text-ink shadow-[0_30px_60px_-24px_rgba(15,4,40,0.8)] md:grid-cols-[1.4fr_1fr]">
        <div class="p-8 sm:p-10">
          <p class="text-sm font-medium text-royal-500">{{ t('landing.eventTitle') }}</p>
          <h2 v-if="eventName" class="mt-2 font-heading text-3xl font-bold leading-snug">{{ eventName }}</h2>

          <dl class="mt-8 grid gap-x-8 gap-y-6 sm:grid-cols-2">
            <div v-if="formattedDate" class="flex gap-3">
              <CalendarDays class="mt-0.5 size-5 shrink-0 text-royal-500" aria-hidden="true" />
              <div>
                <dt class="text-sm text-ink-soft">{{ t('invite.date') }}</dt>
                <dd class="mt-0.5 font-semibold">{{ formattedDate }}</dd>
              </div>
            </div>
            <div v-if="formattedTime" class="flex gap-3">
              <Clock class="mt-0.5 size-5 shrink-0 text-royal-500" aria-hidden="true" />
              <div>
                <dt class="text-sm text-ink-soft">{{ t('invite.time') }}</dt>
                <dd class="mt-0.5 font-semibold" dir="ltr">{{ formattedTime }}</dd>
              </div>
            </div>
            <div v-if="venue" class="flex gap-3">
              <MapPin class="mt-0.5 size-5 shrink-0 text-royal-500" aria-hidden="true" />
              <div>
                <dt class="text-sm text-ink-soft">{{ t('invite.venue') }}</dt>
                <dd class="mt-0.5 font-semibold">{{ venue }}</dd>
              </div>
            </div>
            <div v-if="data.event.venue_address" class="flex gap-3">
              <MapIcon class="mt-0.5 size-5 shrink-0 text-royal-500" aria-hidden="true" />
              <div>
                <dt class="text-sm text-ink-soft">{{ t('invite.address') }}</dt>
                <dd class="mt-0.5 font-semibold" dir="ltr">{{ data.event.venue_address }}</dd>
              </div>
            </div>
          </dl>
        </div>

        <div v-if="eventDate" class="ticket-stub flex flex-col justify-center border-t border-dashed border-ink/25 bg-royal-600 p-8 text-white md:border-s md:border-t-0">
          <p class="mb-5 text-center text-sm text-mist">{{ t('invite.countdownTitle') }}</p>
          <InvitationCountdown :target-iso="data.event.event_date" />
        </div>
      </div>
    </section>

    <footer class="border-t border-white/10 py-10">
      <div class="mx-auto flex max-w-6xl flex-col items-center gap-3 px-6 text-center text-sm text-mist sm:flex-row sm:justify-between sm:text-start">
        <span class="flex items-center gap-2.5 font-bold text-white">
          <SharedHouseMark class="size-6" />
          GradInvite
        </span>
        <p>{{ t('footer.rights', { year: String(new Date().getFullYear()) }) }}</p>
      </div>
    </footer>
  </div>
</template>

<style scoped>
/* Punch real notches where the stub meets the ticket (wide screens only). */
@media (min-width: 768px) {
  .ticket {
    --split: 58.333%;
    --notch: 14px;
    mask:
      radial-gradient(circle var(--notch) at var(--split) 0, #0000 97%, #000) top / 100% 51% no-repeat,
      radial-gradient(circle var(--notch) at var(--split) 100%, #0000 97%, #000) bottom / 100% 51% no-repeat;
  }
  :global([dir='rtl']) .ticket {
    --split: 41.667%;
  }
}
</style>
