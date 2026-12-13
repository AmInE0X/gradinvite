<script setup lang="ts">
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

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

// --- entrance + scroll reveals ---------------------------------------------
const root = ref<HTMLElement | null>(null)
let ctx: gsap.Context | undefined

onMounted(() => {
  if (!root.value) return
  gsap.registerPlugin(ScrollTrigger)
  ctx = gsap.context(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduced) return

    gsap.from('.hero-title', { autoAlpha: 0, y: 30, duration: 1, ease: 'power3.out', stagger: 0.2, delay: 0.2 })
    gsap.from('.scroll-hint', { autoAlpha: 0, duration: 1, delay: 1.4 })
    gsap.from('.hero-glow', { autoAlpha: 0, scale: 0.8, duration: 1.6, ease: 'power2.out' })

    gsap.utils.toArray<HTMLElement>('.reveal-section').forEach((section) => {
      gsap.from(section, {
        autoAlpha: 0,
        y: 40,
        duration: 0.8,
        ease: 'power2.out',
        scrollTrigger: { trigger: section, start: 'top 80%', once: true },
      })
    })

    gsap.utils.toArray<HTMLElement>('.event-row').forEach((row, i) => {
      gsap.from(row, {
        autoAlpha: 0,
        y: 16,
        duration: 0.5,
        delay: i * 0.06,
        ease: 'power2.out',
        scrollTrigger: { trigger: row, start: 'top 88%', once: true },
      })
    })

    gsap.from('.site-footer', {
      autoAlpha: 0,
      duration: 0.8,
      ease: 'power2.out',
      scrollTrigger: { trigger: '.site-footer', start: 'top 95%', once: true },
    })
  }, root.value)
})

onUnmounted(() => ctx?.revert())
</script>

<template>
  <div ref="root">
    <!-- A. Cinematic hero -->
    <section class="relative grid min-h-dvh place-items-center overflow-hidden px-6 text-center">
      <div
        class="hero-glow pointer-events-none absolute left-1/2 top-1/3 h-[30rem] w-[30rem] -translate-x-1/2 rounded-full opacity-40 blur-3xl"
        style="background: radial-gradient(circle, rgba(122, 82, 179, 0.5) 0%, transparent 70%)"
        aria-hidden="true"
      />
      <LandingHeroParticles />
      <div class="relative">
        <h1 class="hero-title font-heading text-5xl tracking-[0.3em] text-white sm:text-7xl">GRADINVITE</h1>
        <p class="hero-title mt-5 text-lg text-mist sm:text-xl">{{ t('site.tagline') }}</p>
      </div>
      <div class="scroll-hint absolute bottom-8 text-center text-xs text-mist">
        <p>{{ t('landing.scroll') }}</p>
        <div class="mx-auto mt-2 h-8 w-px animate-pulse bg-gradient-to-b from-white/60 to-transparent" />
      </div>
    </section>

    <!-- B. About -->
    <section class="reveal-section mx-auto max-w-2xl px-6 py-24 text-center">
      <h2 class="font-heading text-3xl text-white sm:text-4xl">{{ t('landing.aboutTitle') }}</h2>
      <p class="mt-6 leading-relaxed text-mist">{{ t('invite.message') }}</p>
      <p v-if="eventDescription" class="mt-4 leading-relaxed text-mist/80">{{ eventDescription }}</p>
    </section>

    <!-- C. Invitation experience -->
    <section class="reveal-section mx-auto max-w-3xl px-6 py-24 text-center">
      <h2 class="font-heading text-3xl text-white sm:text-4xl">{{ t('landing.experienceTitle') }}</h2>
      <p class="mt-4 text-mist">{{ t('landing.experienceText') }}</p>
      <div class="mt-10">
        <LandingEnvelopeTeaser />
      </div>
    </section>

    <!-- D. Event preview -->
    <section v-if="data?.event" class="reveal-section mx-auto max-w-2xl px-6 py-24">
      <h2 class="text-center font-heading text-3xl text-white sm:text-4xl">{{ t('landing.eventTitle') }}</h2>
      <p v-if="eventName" class="mt-6 text-center text-xl text-lavender">{{ eventName }}</p>

      <dl class="mt-8 space-y-4 text-center text-sm">
        <div v-if="formattedDate" class="event-row">
          <dt class="text-xs tracking-widest text-mist">{{ t('invite.date') }}</dt>
          <dd class="mt-1 text-white">{{ formattedDate }}</dd>
        </div>
        <div v-if="formattedTime" class="event-row">
          <dt class="text-xs tracking-widest text-mist">{{ t('invite.time') }}</dt>
          <dd class="mt-1 text-white" dir="ltr">{{ formattedTime }}</dd>
        </div>
        <div v-if="venue" class="event-row">
          <dt class="text-xs tracking-widest text-mist">{{ t('invite.venue') }}</dt>
          <dd class="mt-1 text-white">{{ venue }}</dd>
        </div>
        <div v-if="data.event.venue_address" class="event-row">
          <dt class="text-xs tracking-widest text-mist">{{ t('invite.address') }}</dt>
          <dd class="mt-1 text-white" dir="ltr">{{ data.event.venue_address }}</dd>
        </div>
      </dl>

      <div v-if="eventDate" class="mt-12">
        <InvitationCountdown :target-iso="data.event.event_date" />
      </div>
    </section>

    <!-- E. Footer -->
    <footer class="site-footer border-t border-white/10 py-10 text-center text-sm text-mist">
      <p class="font-heading tracking-[0.3em] text-white">GRADINVITE</p>
      <p class="mt-2">{{ t('footer.rights', { year: String(new Date().getFullYear()) }) }}</p>
    </footer>
  </div>
</template>
