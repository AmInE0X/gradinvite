// Regression: the full /invite/[token] flow — EnvelopeIntro click -> open
// timeline -> emit('opened') -> component swap -> card must render and be
// reachable with real GSAP. Covers both a normal invitation and the
// event-settings-missing (event: null) shape served by the API.
// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest'
import { createApp, computed, ref, onMounted, onUnmounted, nextTick, watch, defineComponent, h, Suspense } from 'vue'

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

const g = globalThis as unknown as Record<string, unknown>
g.computed = computed
g.ref = ref
g.onMounted = onMounted
g.onUnmounted = onUnmounted
g.nextTick = nextTick
g.watch = watch
g.useLocale = () => ({
  locale: ref('ar'),
  isRtl: computed(() => true),
  setLocale: () => {},
  t: (key: string, params?: Record<string, string>) => {
    let str: string = String(key)
    if (params) for (const [k, v] of Object.entries(params)) str = str.replaceAll(`{${k}}`, v)
    return str
  },
})
g.useHead = () => {}
g.useRoute = () => ({ params: { token: 'a'.repeat(64) } })

interface CaseData {
  event: Record<string, unknown> | null
  responded: boolean
  hasImage?: boolean
}

function makeData({ event, responded, hasImage = false }: CaseData) {
  return {
    guest: {
      first_name: 'Ahmed',
      last_name: 'Benali',
      rsvp_status: responded ? ('confirmed' as const) : ('pending' as const),
      attendance_count: responded ? 2 : 0,
      rsvp_note: null,
      max_attendees: 4,
      responded_at: responded ? new Date().toISOString() : null,
      has_image: hasImage,
    },
    event,
    serverTime: new Date().toISOString(),
  }
}

const fullEvent = {
  event_name_ar: 'حفل التخرج',
  event_name_fr: null,
  description_ar: null,
  description_fr: null,
  event_date: new Date(Date.now() + 86_400_000).toISOString(),
  venue_ar: 'القاعة',
  venue_fr: null,
  venue_address: 'Alger',
  allow_rsvp_update: true,
}

import InvitePage from '../../app/pages/invite/[token].vue'
import EnvelopeIntro from '../../app/components/invitation/EnvelopeIntro.vue'
import Gate3D from '../../app/components/invitation/Gate3D.vue'
import Countdown from '../../app/components/invitation/Countdown.vue'

async function mountAndOpen(data: unknown): Promise<HTMLDivElement> {
  const host = document.createElement('div')
  document.body.appendChild(host)
  g.useFetch = () => ({ data: ref(data), error: ref(null), status: ref('success') })

  // The page awaits useFetch (async setup) — it must sit inside <Suspense>,
  // exactly like Nuxt's page outlet does in the real app. Render function
  // because runtime template compilation is not available in vitest.
  const SuspenseHost = defineComponent({
    render: () => h(Suspense, () => h(InvitePage)),
  })
  const app = createApp(SuspenseHost)
  app.component('InvitationEnvelopeIntro', EnvelopeIntro)
  // happy-dom's getContext() returns null, so Gate3D falls back to the
  // envelope — the open-click flow below exercises the fallback path.
  app.component('InvitationGate3D', Gate3D)
  app.component('InvitationCountdown', Countdown)
  app.component('NuxtLink', defineComponent({ props: ['to'], template: '<a><slot /></a>' }))
  app.config.errorHandler = (err) => {
    throw err
  }
  app.mount(host)

  // Suspense resolves on a microtask; give it a macrotask too.
  await sleep(50)
  const openButton = host.querySelector<HTMLButtonElement>('button')
  expect(openButton).toBeTruthy()
  expect(host.textContent).toContain('invite.open')

  openButton!.click()
  // Open timeline (~1.6s) + reveal (~1.4s) + watchdog margin.
  await sleep(4500)
  return host
}

describe('regression: full invite open flow', () => {
  it('ends with the visible card after the envelope opens', async () => {
    const host = await mountAndOpen(makeData({ event: fullEvent, responded: false }))
    const card = host.querySelector('.card')
    expect(card).toBeTruthy()
    // Static TecHouse info tiles must render (labels are hardcoded Arabic;
    // the guest name comes from the token lookup stub).
    expect(host.textContent).toContain('Ahmed')
    expect(host.textContent).toContain('إكرام دليل')
    expect(host.textContent).toContain('التاريخ')
    expect(host.textContent).toContain('التوقيت')
    expect(host.textContent).toContain('المركب الرياضي')
    // The reveal watchdog must have cleared any GSAP hidden state.
    for (const el of card!.querySelectorAll<HTMLElement>('.reveal')) {
      expect(el.style.visibility).not.toBe('hidden')
      expect(el.style.opacity).not.toBe('0')
    }
    // Guest has no image in this scenario — the framed photo must not render.
    expect(host.querySelector('.guest-photo')).toBeNull()
    appCleanup(host)
  }, 20_000)

  it('renders the card when event settings are missing and guest already responded', async () => {
    const host = await mountAndOpen(makeData({ event: null, responded: true }))
    expect(host.querySelector('.card')).toBeTruthy()
    expect(host.textContent).toContain('Ahmed')
    appCleanup(host)
  }, 20_000)

  it('renders the framed guest photo only when has_image is true', async () => {
    const host = await mountAndOpen(makeData({ event: fullEvent, responded: false, hasImage: true }))
    const photo = host.querySelector<HTMLImageElement>('.guest-photo img')
    expect(photo).toBeTruthy()
    // The image URL is token-scoped; it can never point at another guest.
    expect(photo!.getAttribute('src')).toBe('/api/invitations/' + 'a'.repeat(64) + '/image')
    expect(photo!.getAttribute('loading')).toBe('lazy')
    expect(photo!.getAttribute('alt')).toContain('Ahmed')
    appCleanup(host)
  }, 20_000)
})

function appCleanup(host: HTMLElement) {
  // Vue app instances are per-mount; removing the host discards the tree.
  host.remove()
}
