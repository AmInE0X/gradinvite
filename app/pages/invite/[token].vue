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
const { t } = useLocale()

const token = computed(() => String(route.params.token ?? ''))

const { data, error, status } = await useFetch<InvitationData>(() => `/api/invitations/${token.value}`, {
  key: `invitation-${token.value}`,
})

const errorStatus = computed(() => (error.value as { statusCode?: number } | null)?.statusCode ?? 0)
const notFound = computed(() => status.value === 'error' && errorStatus.value === 404)

// --- view state -------------------------------------------------------------
const opened = ref(false)
const cardRoot = ref<HTMLElement | null>(null)
let ctx: gsap.Context | undefined

function onOpened() {
  opened.value = true
  nextTick(() => {
    if (!cardRoot.value) return
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduced) return
    try {
      let watchdog = 0
      ctx = gsap.context(() => {
        gsap.fromTo(
          '.reveal',
          { autoAlpha: 0, y: 24 },
          {
            autoAlpha: 1,
            y: 0,
            duration: 0.7,
            ease: 'power2.out',
            stagger: 0.15,
            onComplete: () => {
              window.clearTimeout(watchdog)
              gsap.set('.reveal', { clearProps: 'opacity,visibility,transform' })
            },
          },
        )
        // Fail-safe: if the GSAP ticker never runs (hidden tab, suspended rAF),
        // the elements would stay at autoAlpha 0 — force them visible.
        watchdog = window.setTimeout(() => {
          gsap.set('.reveal', { autoAlpha: 1, y: 0, clearProps: 'opacity,visibility,transform' })
        }, 3000)
      }, cardRoot.value)
    } catch {
      // Never let an animation failure blank the invitation content.
      cardRoot.value.querySelectorAll<HTMLElement>('.reveal').forEach((el) => {
        el.style.opacity = ''
        el.style.visibility = ''
        el.style.transform = ''
      })
    }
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

const responseLabel = computed(() => {
  const map: Record<string, MessageKey> = {
    confirmed: 'guests.rsvp.confirmed',
    declined: 'guests.rsvp.declined',
    pending: 'guests.rsvp.pending',
  }
  const key = map[savedRsvp.value] ?? ('guests.rsvp.pending' as MessageKey)
  return t(key)
})

function reloadPage() {
  window.location.reload()
}

useHead({ title: () => `${t('site.name')} — ${t('site.tagline')}` })
</script>

<template>
  <main>
    <div v-if="status === 'pending' || status === 'idle'" class="grid min-h-dvh place-items-center text-mist">
      <p>{{ t('invite.loading') }}</p>
    </div>

    <div v-else-if="notFound" class="grid min-h-dvh place-items-center px-6 text-center">
      <div>
        <p class="font-heading text-6xl tracking-[0.2em]">404</p>
        <p class="mt-4 text-mist">{{ t('invite.notFound') }}</p>
      </div>
    </div>

    <!-- Any other API failure (server error, rate limit, network) must not render a blank page. -->
    <div v-else-if="status === 'error'" class="grid min-h-dvh place-items-center px-6 text-center">
      <div>
        <p class="text-mist">{{ t('invite.error') }}</p>
        <button
          class="mt-6 rounded-lg border border-white/20 px-4 py-2 text-sm text-white transition-colors hover:bg-white/10"
          @click="reloadPage"
        >
          {{ t('invite.retry') }}
        </button>
      </div>
    </div>

    <template v-else-if="data">
      <InvitationGate3D
        v-if="!opened"
        :first-name="data.guest.first_name"
        :last-name="data.guest.last_name"
        @opened="onOpened"
      />

      <article v-else ref="cardRoot" class="mx-auto max-w-2xl px-6 py-16">
        <InvitationInviteContent
          :first-name="data.guest.first_name"
          :last-name="data.guest.last_name"
          :event="data.event"
        />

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
