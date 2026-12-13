<script setup lang="ts">
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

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
  event: unknown | null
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

// --- guest identity (the only data coming from the token) ---------------------
const guestName = computed(() => {
  const g = data.value?.guest
  const full = g ? `${g.first_name} ${g.last_name}`.trim() : ''
  return full || 'ضيفنا الكريم'
})

// --- intro overlay (3D gate; falls back to the CSS envelope) ------------------
const opened = ref(false)

// --- static event content (hardcoded, mirrors the TecHouse invitation) -------
const EVENT_TITLE = 'حفل اختتام TecHouse'
const EVENT_DATETIME = '2026-12-26T14:00:00+01:00'
const VENUE = 'المركب الرياضي للأمير نايف - بشار'
const CALENDAR_URL =
  'https://calendar.google.com/calendar/render?action=TEMPLATE' +
  `&text=${encodeURIComponent(EVENT_TITLE)}` +
  '&dates=20261226T130000Z/20261226T160000Z' +
  `&location=${encodeURIComponent('المركب الرياضي للأمير نايف بشار')}`
const MAPS_URL =
  'https://www.google.com/maps/search/?api=1&query=' +
  encodeURIComponent('المركب الرياضي للأمير نايف بشار')

const STATS = [
  { value: '+6', label: 'أشهر من التكوين' },
  { value: '4', label: 'تخصصات' },
  { value: '50', label: 'مبرمجًا متخرجًا' },
]
const CHIPS = ['برمجة المواقع', 'برمجة تطبيقات الهاتف', 'الذكاء الاصطناعي', 'التصميم']
const INFO = [
  { label: 'التاريخ', lines: ['السبت', '26 ديسمبر 2026'] },
  { label: 'التوقيت', lines: ['الساعة', '14:00'] },
  { label: 'المكان', lines: ['المركب الرياضي', 'للأمير نايف - بشار'] },
]

// --- countdown (SSR-safe: clock starts on mount) -------------------------------
const now = ref<number | null>(null)
let clockTimer: ReturnType<typeof setInterval> | undefined
const target = new Date(EVENT_DATETIME).getTime()

onMounted(() => {
  now.value = Date.now()
  clockTimer = setInterval(() => {
    now.value = Date.now()
  }, 1000)
})
onUnmounted(() => {
  if (clockTimer) clearInterval(clockTimer)
})

const countdown = computed(() => {
  if (now.value === null) return null
  const diff = target - now.value
  if (diff <= 0) return { over: true as const, parts: [] }
  const s = Math.floor(diff / 1000)
  const pad = (n: number) => (n < 10 ? `0${n}` : String(n))
  return {
    over: false as const,
    parts: [
      { value: String(Math.floor(s / 86_400)), label: 'يوم' },
      { value: pad(Math.floor((s % 86_400) / 3600)), label: 'ساعة' },
      { value: pad(Math.floor((s % 3600) / 60)), label: 'دقيقة' },
      { value: pad(s % 60), label: 'ثانية' },
    ],
  }
})

// --- motion: gate-open entrance + scroll reveals (GSAP) ------------------------
// The card only mounts after the gate opens, so the timeline is built when the
// wrap element appears (flush: post — the DOM is patched by then). All tweens
// live in one scoped context, reverted on unmount. Reduced motion skips GSAP
// and shows everything via the .in class.
const cardRoot = ref<HTMLElement | null>(null)
let ctx: gsap.Context | undefined

function setupMotion(root: HTMLElement) {
  ctx?.revert()
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    root.querySelectorAll<HTMLElement>('.rv').forEach((el) => el.classList.add('in'))
    return
  }
  gsap.registerPlugin(ScrollTrigger)
  ctx = gsap.context(() => {
    const items = gsap.utils.toArray<HTMLElement>('.rv')
    gsap.set(items, { autoAlpha: 0, y: 26 })

    gsap
      .timeline({
        defaults: { ease: 'power3.out' },
        onComplete: () => ScrollTrigger.refresh(),
      })
      .from('.card', { autoAlpha: 0, y: 48, scale: 0.98, duration: 0.9 })
      .from('.top > *', { autoAlpha: 0, y: 18, stagger: 0.12, duration: 0.6 }, '-=0.45')
      .from('.seal', { autoAlpha: 0, scale: 0.94, duration: 0.6 }, '-=0.35')

    ScrollTrigger.batch(items, {
      start: 'top 90%',
      once: true,
      onEnter: (batch) =>
        gsap.to(batch, {
          autoAlpha: 1,
          y: 0,
          duration: 0.7,
          ease: 'power2.out',
          stagger: 0.09,
          overwrite: true,
        }),
    })
  }, root)
}

watch(
  cardRoot,
  (root) => {
    if (root) setupMotion(root)
  },
  { flush: 'post' },
)
onUnmounted(() => ctx?.revert())

// --- RSVP ---------------------------------------------------------------------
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
  () => !hasResponded.value || (data.value?.event as { allow_rsvp_update?: boolean } | null)?.allow_rsvp_update !== false || editing.value,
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
  if (savedRsvp.value === 'confirmed') return t('guests.rsvp.confirmed')
  if (savedRsvp.value === 'declined') return t('guests.rsvp.declined')
  return t('guests.rsvp.pending')
})

function reloadPage() {
  window.location.reload()
}

// --- back-to-top ---------------------------------------------------------------
const showTop = ref(false)

function onScroll() {
  showTop.value = window.scrollY > 480
}

function toTop() {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' })
}

onMounted(() => {
  window.addEventListener('scroll', onScroll, { passive: true })
})
onUnmounted(() => window.removeEventListener('scroll', onScroll))

useHead({
  title: 'دعوة حفل اختتام TecHouse',
  htmlAttrs: { lang: 'ar', dir: 'rtl' },
})
</script>

<template>
  <main class="th-page">
    <div v-if="status === 'pending' || status === 'idle'" class="th-loading">
      <p>{{ t('invite.loading') }}</p>
    </div>

    <div v-else-if="notFound" class="th-loading">
      <div class="text-center">
        <p class="font-heading text-6xl tracking-[0.2em]">404</p>
        <p class="mt-4">{{ t('invite.notFound') }}</p>
      </div>
    </div>

    <!-- Any other API failure (server error, rate limit, network) must not render a blank page. -->
    <div v-else-if="status === 'error'" class="th-loading">
      <div class="text-center">
        <p>{{ t('invite.error') }}</p>
        <button type="button" class="th-retry" @click="reloadPage">{{ t('invite.retry') }}</button>
      </div>
    </div>

    <template v-else-if="data">
      <InvitationGate3D
        v-if="!opened"
        :first-name="data.guest.first_name"
        :last-name="data.guest.last_name"
        @opened="opened = true"
      />

      <div v-else ref="cardRoot" class="wrap">
        <div class="card">
          <div class="hero">
            <div class="top">
              <img class="logo" src="/images/techoouse-logo.jpg" alt="TecHouse" />
              <small>الجمهورية الجزائرية الديمقراطية الشعبية<br />وزارة الشباب<br />مديرية الشباب والرياضة لولاية بشار</small>
              <img class="logo" src="/images/dz-young-leaders.jpg" alt="DZ Young Leaders" />
            </div>
            <div class="seal">
              <img src="/images/invitation-seal.jpg" alt="دعوة" />
            </div>
          </div>

          <div class="body">
            <div class="guest rv">
              <div class="gl">دعوة خاصة إلى</div>
              <div class="gn">{{ guestName }}</div>
            </div>

            <h1 class="rv">يتشرف نادي <b>TecHouse</b><br />بدعوتكم لحضور حفل تخرج الدفعة الاولى من برنامجه التكويني</h1>
            <p class="rv">برنامجنا مبادرة تطوعية تُمكّن الشباب في مجالات التقنية والتكنولوجيا، في إطار برنامج DZ Young Leaders لتأهيل القيادات الشبابية.</p>

            <div class="stats rv">
              <div v-for="stat in STATS" :key="stat.label">
                <strong>{{ stat.value }}</strong>
                <span>{{ stat.label }}</span>
              </div>
            </div>

            <div class="chips rv">
              <span v-for="chip in CHIPS" :key="chip">{{ chip }}</span>
            </div>

            <div class="info rv">
              <div v-for="item in INFO" :key="item.label">
                <em>{{ item.label }}</em>
                <b>{{ item.lines[0] }}<br />{{ item.lines[1] }}</b>
              </div>
            </div>

            <div class="cd rv">
              <template v-if="countdown && !countdown.over">
                <h3>العد التنازلي لموعد الحفل</h3>
                <div class="t" role="timer">
                  <div v-for="part in countdown.parts" :key="part.label">
                    <b>{{ part.value }}</b>
                    <span>{{ part.label }}</span>
                  </div>
                </div>
              </template>
              <h3 v-else-if="countdown?.over" class="cd-over">حان موعد الحفل، نتشرف بحضوركم</h3>
            </div>

            <div class="btns rv">
              <a class="btn b1" target="_blank" rel="noopener" :href="CALENDAR_URL">أضف إلى التقويم</a>
              <a class="btn b2" target="_blank" rel="noopener" :href="MAPS_URL">افتح الموقع على الخريطة</a>
            </div>

            <p class="rv">إن تشريفكم لنا بالحضور سيكون مصدر اعتزاز ودعم كبير لهؤلاء الشباب، وتتويجًا لمسار من الجهد والمثابرة، بما يسهم في بناء جيل قادر على مواكبة التحولات الرقمية وصناعة مستقبل أفضل.</p>
            <p class="rv">وفي انتظار تشريفكم بالحضور، تقبلوا منا أسمى عبارات التقدير والاحترام.</p>
            <div class="sign rv">أسرة TecHouse</div>

            <!-- RSVP -->
            <article class="rsvp rv">
              <template v-if="submitted || (hasResponded && !editing)">
                <div class="rsvp-done">
                  <p v-if="savedRsvp === 'confirmed'" class="rsvp-strong">{{ t('invite.thanksConfirmed') }}</p>
                  <p v-else-if="savedRsvp === 'declined'" class="rsvp-strong">{{ t('invite.thanksDeclined') }}</p>
                  <p v-if="hasResponded" class="rsvp-muted">
                    {{ t('invite.yourResponse') }} {{ responseLabel }}
                    <template v-if="savedRsvp === 'confirmed'"> ({{ data.guest.attendance_count }})</template>
                  </p>
                  <button
                    v-if="hasResponded && showForm && !submitted"
                    type="button"
                    class="rsvp-btn rsvp-btn--ghost"
                    @click="editing = true"
                  >
                    {{ t('invite.updateResponse') }}
                  </button>
                </div>
              </template>

              <template v-else>
                <h2 class="rsvp-title">{{ t('invite.rsvpTitle') }}</h2>

                <div class="rsvp-choices">
                  <button
                    type="button"
                    class="rsvp-btn rsvp-btn--primary"
                    :class="{ 'rsvp-btn--active': rsvpChoice === 'confirmed' }"
                    @click="choose('confirmed')"
                  >
                    {{ t('invite.accept') }}
                  </button>
                  <button
                    type="button"
                    class="rsvp-btn rsvp-btn--ghost"
                    :class="{ 'rsvp-btn--active': rsvpChoice === 'declined' }"
                    @click="choose('declined')"
                  >
                    {{ t('invite.decline') }}
                  </button>
                </div>

                <form v-if="rsvpChoice" class="rsvp-form" @submit.prevent="submitRsvp">
                  <div v-if="rsvpChoice === 'confirmed' && data.guest.max_attendees > 1">
                    <label class="rsvp-label" for="attendees">{{ t('invite.attendees') }}</label>
                    <select id="attendees" v-model.number="attendanceCount" class="rsvp-input">
                      <option v-for="n in data.guest.max_attendees" :key="n" :value="n">{{ n }}</option>
                    </select>
                  </div>

                  <div>
                    <label class="rsvp-label" for="note">{{ t('invite.note') }}</label>
                    <textarea
                      id="note"
                      v-model="note"
                      rows="3"
                      maxlength="1000"
                      :placeholder="t('invite.notePlaceholder')"
                      class="rsvp-input"
                    />
                  </div>

                  <p v-if="rsvpError" role="alert" class="rsvp-error">{{ rsvpError }}</p>

                  <button type="submit" :disabled="submitting" class="rsvp-btn rsvp-btn--primary rsvp-btn--wide">
                    {{ t('invite.submit') }}
                  </button>
                </form>
              </template>
            </article>
          </div>

          <div class="foot">
            <a href="tel:0664634279" dir="ltr">0664.63.42.79</a>
            <span dir="ltr">@TechouseDZ</span>
            <a href="mailto:techouse.dz08@gmail.com" dir="ltr">techouse.dz08@gmail.com</a>
          </div>
        </div>
      </div>

      <button
        type="button"
        class="to-top"
        :class="{ 'to-top--show': showTop }"
        aria-label="العودة إلى الأعلى"
        @click="toTop"
      >
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 14l6-6 6 6" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" /></svg>
      </button>
    </template>
  </main>
</template>

<style scoped>
/* Tokens from the TecHouse invitation, with light/dark support. */
.th-page {
  --bg: #eeeafe;
  --ink: #1b1540;
  --mut: #5b5680;
  --p: #3b1fbf;
  --p2: #6a4dff;
  --dk: #1e0f8c;
  --card: #ffffff;
  --soft: #f3f0ff;
  min-height: 100dvh;
  color: var(--ink);
  background: var(--bg);
  line-height: 1.8;
  overflow-x: clip;
}
@media (prefers-color-scheme: dark) {
  .th-page {
    --bg: #0d0a24;
    --ink: #f1eeff;
    --mut: #b2abdc;
    --card: #17123a;
    --soft: #211a52;
  }
}

.th-loading {
  min-height: 100dvh;
  display: grid;
  place-items: center;
  padding: 24px;
  text-align: center;
  color: var(--ink);
  background: var(--bg);
}
.th-retry {
  margin-top: 24px;
  padding: 8px 16px;
  border-radius: 10px;
  border: 2px solid var(--p2);
  color: var(--p2);
  background: transparent;
  font-weight: 700;
  cursor: pointer;
}

.wrap {
  max-width: 720px;
  margin: 0 auto;
  padding: 18px 14px 40px;
}
.card {
  background: var(--card);
  border-radius: 28px;
  overflow: hidden;
  box-shadow: 0 20px 60px rgba(59, 31, 191, 0.22);
}

.hero {
  position: relative;
  background: linear-gradient(135deg, var(--dk), var(--p2));
  padding: 26px 20px 0;
  color: #fff;
  text-align: center;
  overflow: hidden;
}
.hero::before,
.hero::after {
  content: '';
  position: absolute;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.07);
}
.hero::before {
  width: 260px;
  height: 260px;
  top: -90px;
  left: -70px;
}
.hero::after {
  width: 180px;
  height: 180px;
  bottom: 30px;
  right: -60px;
}
.top {
  position: relative;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 10px;
}
.top .logo {
  background: #fff;
  border-radius: 16px;
  padding: 6px;
  height: 74px;
  width: auto;
}
.top small {
  font-size: 12px;
  line-height: 1.5;
  opacity: 0.92;
  flex: 1;
}
.seal {
  position: relative;
  margin: 18px auto -1px;
  background: var(--card);
  border-radius: 50% 50% 0 0 / 100% 100% 0 0;
  padding: 20px 20px 4px;
  max-width: 420px;
}
.seal img {
  width: 100%;
  display: block;
  mix-blend-mode: multiply;
  border-radius: 8px;
}
@media (prefers-color-scheme: dark) {
  .seal img {
    mix-blend-mode: normal;
    filter: invert(1) hue-rotate(180deg);
  }
}

.body {
  padding: 10px 22px 28px;
  text-align: center;
}
.body h1 {
  font-size: 23px;
  line-height: 1.7;
  margin: 6px 0 8px;
  font-weight: 800;
}
.body h1 b {
  color: var(--p2);
}
.body p {
  margin: 0 0 14px;
  color: var(--mut);
  font-size: 16px;
}

.guest {
  text-align: center;
  margin: 0 0 16px;
}
.gl {
  font-size: 13px;
  color: var(--mut);
}
.gn {
  font-size: clamp(28px, 8vw, 40px);
  font-weight: 800;
  color: var(--ink);
  line-height: 1.5;
}

.stats {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 10px;
  margin: 22px 0;
}
.stats > div {
  background: var(--soft);
  border-radius: 18px;
  padding: 12px 4px;
}
.stats strong {
  display: block;
  font-size: 30px;
  color: var(--p2);
  font-weight: 800;
  line-height: 1.2;
}
.stats span {
  font-size: 13px;
  color: var(--mut);
}

.chips {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  justify-content: center;
  margin-bottom: 6px;
}
.chips span {
  background: linear-gradient(135deg, var(--p), var(--p2));
  color: #fff;
  border-radius: 99px;
  padding: 5px 14px;
  font-size: 14px;
  font-weight: 600;
}

.info {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 10px;
  margin: 24px 0;
}
.info > div {
  border: 2px solid var(--p2);
  border-radius: 20px;
  padding: 14px 6px;
}
.info em {
  display: block;
  font-style: normal;
  font-size: 12px;
  color: var(--p2);
  font-weight: 800;
  letter-spacing: 0.5px;
}
.info b {
  font-size: 15px;
  line-height: 1.5;
  display: block;
}

.cd {
  background: linear-gradient(135deg, var(--dk), var(--p));
  border-radius: 22px;
  padding: 16px 8px;
  color: #fff;
  margin: 6px 0 20px;
}
.cd h3 {
  margin: 0 0 8px;
  font-size: 14px;
  font-weight: 600;
  opacity: 0.9;
}
.cd .cd-over {
  margin: 0;
  font-size: 16px;
  font-weight: 800;
  opacity: 1;
}
.t {
  display: flex;
  justify-content: center;
  gap: 8px;
  direction: ltr;
}
.t > div {
  min-width: 64px;
  background: rgba(255, 255, 255, 0.14);
  border-radius: 14px;
  padding: 6px 4px;
}
.t b {
  display: block;
  font-size: 28px;
  line-height: 1.2;
  font-variant-numeric: tabular-nums;
}
.t span {
  font-size: 11px;
  opacity: 0.85;
}

.btns {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
  justify-content: center;
  margin-bottom: 20px;
}
.btn {
  flex: 1;
  min-width: 150px;
  text-decoration: none;
  text-align: center;
  padding: 12px 16px;
  border-radius: 99px;
  font-weight: 800;
  font-size: 15px;
}
.b1 {
  background: #ffc83d;
  color: #2a1a00;
}
.b2 {
  border: 2px solid var(--p2);
  color: var(--p2);
}

.sign {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 16px;
  margin-top: 20px;
  font-weight: 800;
  color: var(--p2);
  font-size: 26px;
  line-height: 1.5;
}
.sign::before,
.sign::after {
  content: '';
  flex: 0 0 52px;
  height: 1px;
}
.sign::before {
  background: linear-gradient(to left, transparent, var(--p2));
}
.sign::after {
  background: linear-gradient(to right, transparent, var(--p2));
}

.foot {
  background: linear-gradient(90deg, var(--dk), var(--p2));
  color: #fff;
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 10px;
  padding: 18px 14px;
  font-size: 14px;
  direction: ltr;
}
.foot a,
.foot span {
  color: #fff;
  text-decoration: none;
  background: rgba(255, 255, 255, 0.13);
  border-radius: 99px;
  padding: 7px 15px;
  transition: background 0.15s;
}
.foot a:hover {
  background: rgba(255, 255, 255, 0.24);
}

/* --- back-to-top ------------------------------------------------------------- */
.to-top {
  position: fixed;
  bottom: 18px;
  inset-inline-start: 18px;
  z-index: 20;
  width: 46px;
  height: 46px;
  border-radius: 50%;
  border: 0;
  cursor: pointer;
  color: #fff;
  background: linear-gradient(135deg, var(--p), var(--p2));
  box-shadow: 0 10px 24px rgba(30, 15, 140, 0.45);
  display: grid;
  place-items: center;
  opacity: 0;
  transform: translateY(14px);
  pointer-events: none;
  transition: opacity 0.25s, transform 0.25s;
}
.to-top--show {
  opacity: 1;
  transform: none;
  pointer-events: auto;
}
.to-top svg {
  width: 22px;
  height: 22px;
}
@media (prefers-reduced-motion: reduce) {
  .to-top {
    transition: none;
  }
}

/* --- RSVP (reuses the app's invitation API; styled for this card) ---------- */
.rsvp {
  margin-top: 26px;
  padding-top: 18px;
  border-top: 1px solid var(--soft);
}
.rsvp-title {
  margin: 0 0 14px;
  font-size: 18px;
  font-weight: 800;
  color: var(--ink);
}
.rsvp-choices {
  display: flex;
  gap: 10px;
  justify-content: center;
  flex-wrap: wrap;
}
.rsvp-btn {
  font-family: inherit;
  font-weight: 800;
  font-size: 15px;
  border-radius: 99px;
  padding: 12px 22px;
  cursor: pointer;
  border: 2px solid var(--p2);
  transition: transform 0.15s;
}
.rsvp-btn:hover {
  transform: translateY(-2px);
}
.rsvp-btn--primary {
  background: linear-gradient(135deg, var(--p), var(--p2));
  border-color: transparent;
  color: #fff;
}
.rsvp-btn--ghost {
  background: transparent;
  color: var(--p2);
}
.rsvp-btn--active {
  outline: 3px solid var(--p2);
  outline-offset: 2px;
}
.rsvp-btn--wide {
  width: 100%;
}
.rsvp-btn:disabled {
  opacity: 0.5;
  cursor: wait;
}
.rsvp-form {
  margin-top: 16px;
  display: grid;
  gap: 12px;
  text-align: right;
}
.rsvp-label {
  display: block;
  margin-bottom: 4px;
  font-size: 13px;
  color: var(--mut);
}
.rsvp-input {
  width: 100%;
  font-family: inherit;
  font-size: 15px;
  color: var(--ink);
  background: var(--soft);
  border: 1px solid var(--p2);
  border-radius: 12px;
  padding: 10px 12px;
  outline: none;
}
.rsvp-input:focus-visible {
  outline: 2px solid var(--p2);
  outline-offset: 2px;
}
.rsvp-error {
  color: #c0392b;
  font-size: 14px;
}
.rsvp-done {
  background: var(--soft);
  border-radius: 18px;
  padding: 16px;
  text-align: center;
}
.rsvp-strong {
  margin: 0;
  font-weight: 800;
  color: var(--ink);
}
.rsvp-muted {
  margin: 6px 0 0;
  font-size: 14px;
  color: var(--mut);
}

/* --- reveal on scroll (GSAP drives the animation; CSS only pre-hides) ------- */
.rv {
  opacity: 0;
  transform: translateY(26px);
}
.rv.in {
  opacity: 1;
  transform: none;
}
@media (prefers-reduced-motion: reduce) {
  .rv {
    opacity: 1;
    transform: none;
    transition: none;
  }
}
</style>
