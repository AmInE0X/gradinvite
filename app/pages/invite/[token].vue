<script setup lang="ts">
import { gsap } from 'gsap'
import type { MessageKey } from '~/utils/i18n'

interface InvitationData {
  guest: {
    first_name: string
    last_name: string
    rsvp_status: 'pending' | 'confirmed' | 'declined'
    attendance_count: number
    rsvp_note: string | null
    max_attendees: number
    responded_at: string | null
  }
  event: {
    event_name_ar: string | null
    event_name_fr: string | null
    description_ar: string | null
    description_fr: string | null
    event_date: string | null
    venue_ar: string | null
    venue_fr: string | null
    venue_address: string | null
    allow_rsvp_update: boolean
  } | null
  serverTime: string
}

const route = useRoute()
const { t, locale, isRtl } = useLocale()

const token = computed(() => String(route.params.token ?? ''))

const { data, error, status } = await useFetch<InvitationData>(() => `/api/invitations/${token.value}`, {
  key: `invitation-${token.value}`,
})

const notFound = computed(() => status.value === 'error' && (error.value as { statusCode?: number } | null)?.statusCode === 404)

// --- view state -------------------------------------------------------------
const opened = ref(false)
const cardRoot = ref<HTMLElement | null>(null)
let ctx: gsap.Context | undefined

onMounted(() => {
  if (!opened.value || !cardRoot.value) return
})

function onOpened() {
  opened.value = true
  nextTick(() => {
    if (!cardRoot.value) return
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ctx = gsap.context(() => {
      if (reduced) return
      gsap.from('.reveal', {
        autoAlpha: 0,
        y: 24,
        duration: 0.7,
        ease: 'power2.out',
        stagger: 0.15,
      })
    }, cardRoot.value)
  })
}

onUnmounted(() => ctx?.revert())

// --- RSVP state ---------------------------------------------------------------
const rsvpChoice = ref<'confirmed' | 'declined' | null>(null)
const attendanceCount = ref(1)
const note = ref('')
const submitting = ref(false)
const submitted = ref(false)
const rsvpError = ref('')
const editing = ref(false)

const savedRsvp = computed(() => data.value?.guest.rsvp_status ?? 'pending')
const hasResponded = computed(() => Boolean(data.value?.guest.responded_at))
const showForm = computed(
  () => !hasResponded.value || (data.value?.event?.allow_rsvp_update ?? true) || editing.value,
)

function choose(choice: 'confirmed' | 'declined') {
  rsvpChoice.value = choice
  if (choice === 'confirmed') {
    attendanceCount.value = data.value?.guest.attendance_count || 1
  }
}

async function submitRsvp() {
  if (submitting.value || !rsvpChoice.value) return
  submitting.value = true
  rsvpError.value = ''
  try {
    const res = await $fetch<{ guest: InvitationData['guest'] }>(`/api/invitations/${token.value}/rsvp`, {
      method: 'POST',
      body: {
        status: rsvpChoice.value,
        attendance_count: rsvpChoice.value === 'confirmed' ? attendanceCount.value : undefined,
        note: note.value || undefined,
      },
    })
    if (data.value) data.value.guest = res.guest
    submitted.value = true
    editing.value = false
  } catch {
    rsvpError.value = t('invite.rsvpError')
  } finally {
    submitting.value = false
  }
}

// --- derived event info -------------------------------------------------------
const eventName = computed(() =>
  isRtl.value ? data.value?.event?.event_name_ar : data.value?.event?.event_name_fr,
)
const eventDescription = computed(() =>
  isRtl.value ? data.value?.event?.description_ar : data.value?.event?.description_fr,
)
const venue = computed(() =>
  isRtl.value ? data.value?.event?.venue_ar : data.value?.event?.venue_fr,
)
const eventDate = computed(() => {
  const iso = data.value?.event?.event_date
  if (!iso) return null
  const d = new Date(iso)
  return Number.isNaN(d.getTime()) ? null : d
})
const formattedDate = computed(() =>
  eventDate.value
    ? new Intl.DateTimeFormat(locale.value === 'ar' ? 'ar' : 'fr-FR', {
        dateStyle: 'full',
        timeStyle: 'short',
      }).format(eventDate.value)
    : null,
)
const mapsUrl = computed(() =>
  data.value?.event?.venue_address
    ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(data.value.event.venue_address)}`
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
  if (data.value?.event?.venue_address) params.set('location', data.value.event.venue_address)
  return `https://calendar.google.com/calendar/render?${params.toString()}`
})

const responseLabel = computed(() => {
  const map: Record<string, MessageKey> = {
    confirmed: 'guests.rsvp.confirmed',
    declined: 'guests.rsvp.declined',
    pending: 'guests.rsvp.pending',
  }
  const key = map[savedRsvp.value] ?? ('guests.rsvp.pending' as MessageKey)
  return t(key)
})

useHead({ title: () => `${t('site.name')} — ${t('site.tagline')}` })
</script>

<template>
  <main>
    <div v-if="status === 'pending'" class="grid min-h-dvh place-items-center text-mist">
      <p>{{ t('invite.loading') }}</p>
    </div>

    <div v-else-if="notFound" class="grid min-h-dvh place-items-center px-6 text-center">
      <div>
        <p class="font-heading text-6xl tracking-[0.2em]">404</p>
        <p class="mt-4 text-mist">{{ t('invite.notFound') }}</p>
      </div>
    </div>

    <template v-else-if="data">
      <EnvelopeIntro v-if="!opened" @opened="onOpened" />

      <article v-else ref="cardRoot" class="mx-auto max-w-2xl px-6 py-16">
        <!-- Greeting + name reveal -->
        <header class="reveal text-center">
          <p class="text-sm tracking-widest text-mist">{{ t('invite.dear') }}</p>
          <h1 class="mt-3 font-heading text-4xl leading-snug text-white sm:text-5xl">
            {{ data.guest.first_name }} {{ data.guest.last_name }}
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
        <section v-if="data.event" class="reveal mt-12 rounded-2xl border border-white/10 bg-white/5 p-6">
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
            <div v-if="data.event.venue_address" class="flex flex-wrap gap-2">
              <dt class="text-mist">{{ t('invite.address') }}:</dt>
              <dd class="text-white" dir="ltr">{{ data.event.venue_address }}</dd>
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
          <Countdown :target-iso="data.event?.event_date ?? null" />
        </section>

        <!-- RSVP -->
        <section class="reveal mt-12">
          <template v-if="submitted || (hasResponded && !editing)">
            <div class="rounded-2xl border border-lavender/40 bg-lavender/10 p-6 text-center">
              <p v-if="savedRsvp === 'confirmed'" class="text-lg font-medium text-white">
                {{ t('invite.thanksConfirmed') }}
              </p>
              <p v-else-if="savedRsvp === 'declined'" class="text-lg font-medium text-white">
                {{ t('invite.thanksDeclined') }}
              </p>
              <p v-if="hasResponded" class="mt-2 text-sm text-mist">
                {{ t('invite.yourResponse') }} {{ responseLabel }}
                <template v-if="savedRsvp === 'confirmed'"> ({{ data.guest.attendance_count }})</template>
              </p>
              <button
                v-if="hasResponded && showForm && !submitted"
                class="mt-4 rounded-lg border border-white/20 px-4 py-2 text-sm text-white transition-colors hover:bg-white/10"
                @click="editing = true"
              >
                {{ t('invite.updateResponse') }}
              </button>
            </div>
          </template>

          <template v-else>
            <h2 class="text-center text-lg font-semibold text-white">{{ t('invite.rsvpTitle') }}</h2>

            <div class="mt-6 flex justify-center gap-4">
              <button
                class="rounded-full bg-lavender px-6 py-3 font-medium text-white transition-transform hover:scale-[1.03] active:scale-95"
                :class="{ 'ring-2 ring-white': rsvpChoice === 'confirmed' }"
                @click="choose('confirmed')"
              >
                {{ t('invite.accept') }}
              </button>
              <button
                class="rounded-full border border-white/25 px-6 py-3 font-medium text-white transition-colors hover:bg-white/10"
                :class="{ 'bg-white/10 ring-2 ring-white': rsvpChoice === 'declined' }"
                @click="choose('declined')"
              >
                {{ t('invite.decline') }}
              </button>
            </div>

            <form v-if="rsvpChoice" class="mx-auto mt-8 max-w-md space-y-4" @submit.prevent="submitRsvp">
              <div v-if="rsvpChoice === 'confirmed' && data.guest.max_attendees > 1">
                <label class="mb-1 block text-sm text-mist" for="attendees">{{ t('invite.attendees') }}</label>
                <select
                  id="attendees"
                  v-model.number="attendanceCount"
                  class="w-full rounded-lg border border-white/15 bg-royal-700 px-3 py-2 text-white outline-none focus:border-lavender"
                >
                  <option v-for="n in data.guest.max_attendees" :key="n" :value="n">{{ n }}</option>
                </select>
              </div>

              <div>
                <label class="mb-1 block text-sm text-mist" for="note">{{ t('invite.note') }}</label>
                <textarea
                  id="note"
                  v-model="note"
                  rows="3"
                  maxlength="1000"
                  :placeholder="t('invite.notePlaceholder')"
                  class="w-full rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-white outline-none focus:border-lavender"
                />
              </div>

              <p v-if="rsvpError" role="alert" class="text-sm text-red-300">{{ rsvpError }}</p>

              <button
                type="submit"
                :disabled="submitting"
                class="w-full rounded-lg bg-lavender px-4 py-3 font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-50"
              >
                {{ t('invite.submit') }}
              </button>
            </form>
          </template>
        </section>
      </article>
    </template>
  </main>
</template>
