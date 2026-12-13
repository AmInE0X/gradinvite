<script setup lang="ts">
interface InvitationData {
  guest: {
    first_name: string
    last_name: string
    rsvp_status: 'pending' | 'confirmed' | 'declined'
    attendance_count: number
    rsvp_note: string | null
    max_attendees: number
    responded_at: string | null
    has_image: boolean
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

// --- guest personalized photo (served only for this token's guest) ------------
const guestImageUrl = computed(() =>
  data.value?.guest.has_image ? `/api/invitations/${token.value}/image` : '',
)
const guestPhotoFailed = ref(false)
const photoFrame = ref<HTMLElement | null>(null)

async function revealPhoto() {
  const frame = photoFrame.value
  if (!frame || guestPhotoFailed.value) return
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
  try {
    const { gsap } = await import('gsap')
    gsap.fromTo(
      frame,
      { opacity: 0, y: 14, scale: 0.97 },
      { opacity: 1, y: 0, scale: 1, duration: 0.7, ease: 'power2.out', clearProps: 'all' },
    )
  } catch {
    // Animation is decorative — the photo simply appears without it.
  }
}

// --- intro overlay (3D gate; falls back to the CSS envelope) ------------------
const opened = ref(false)

// --- static event content (hardcoded, mirrors the TecHouse invitation) -------
const EVENT_TITLE = 'حفل اختتام وتخرج TecHouse'
const EVENT_DATETIME = '2026-12-26T14:00:00+01:00'
const VENUE = 'المركب الرياضي للأمير نايف - بشار'
const CALENDAR_URL =
  'https://calendar.google.com/calendar/render?action=TEMPLATE' +
  `&text=${encodeURIComponent(EVENT_TITLE)}` +
  '&dates=20261226T080000Z/20261226T160000Z' +
  `&location=${encodeURIComponent('المركب الرياضي للأمير نايف بشار')}`
const MAPS_URL =
  'https://www.google.com/maps/search/?api=1&query=' +
  encodeURIComponent('المركب الرياضي للأمير نايف بشار')

const STATS = [
  { value: '+6', label: 'أشهر من التكوين' },
  { value: '4', label: 'تخصصات' },
  { value: '50', label: 'مبرمجًا متخرجًا' },
]
const CHIPS = ['تطوير الويب', 'تطوير تطبيقات الهاتف', 'الذكاء الاصطناعي', 'التصميم الرقمي']
// --- graduates (static avatars) ------------------------------------------------

const INFO = [
  { label: 'التاريخ', lines: ['السبت', '26 ديسمبر 2026'] },
  { label: 'التوقيت', lines: ['09:00 عروض المشاريع', '14:00 حفل التخرج'] },
  { label: 'المكان', lines: ['المركب الرياضي', 'للأمير نايف - بشار'] },
]

const failedAvatars = ref<Record<string, boolean>>({})

function graduateInitials(name: string): string {
  const parts = name.trim().split(/\s+/)
  return parts
    .slice(0, 2)
    .map((p) => p[0] ?? '')
    .join(' ')
}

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

// --- scroll reveals (matches the source invitation; no-op on reduced motion) --
// The card only renders after the gate opens, so observe the card element
// whenever it appears (mounted with the gate already dismissed, or on open).
const cardRoot = ref<HTMLElement | null>(null)
let revealObserver: IntersectionObserver | undefined

function setupReveals(root: HTMLElement) {
  revealObserver?.disconnect()
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  if (reduced) {
    root.querySelectorAll<HTMLElement>('.rv').forEach((el) => el.classList.add('in'))
    return
  }
  revealObserver = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.classList.add('in')
          revealObserver?.unobserve(entry.target)
        }
      }
    },
    { threshold: 0.15 },
  )
  root.querySelectorAll<HTMLElement>('.rv').forEach((el) => revealObserver?.observe(el))
}

watch(cardRoot, (root) => {
  if (root) setupReveals(root)
})
onUnmounted(() => revealObserver?.disconnect())

function reloadPage() {
  window.location.reload()
}

useHead({
  title: 'دعوة حفل اختتام TecHouse',
  htmlAttrs: { lang: 'ar', dir: 'rtl' },
})
</script>

<template>
  <main class="th-page">
    <div v-if="status === 'pending' || status === 'idle'" class="th-loading">
      <div class="th-status">
        <SharedHouseMark class="th-mark th-mark--pulse" />
        <p role="status">{{ t('invite.loading') }}</p>
      </div>
    </div>

    <div v-else-if="notFound" class="th-loading">
      <div class="th-status">
        <SharedHouseMark class="th-mark" />
        <p class="th-status-title">{{ t('invite.notFound') }}</p>
      </div>
    </div>

    <!-- Any other API failure (server error, rate limit, network) must not render a blank page. -->
    <div v-else-if="status === 'error'" class="th-loading">
      <div class="th-status">
        <SharedHouseMark class="th-mark" />
        <p class="th-status-title" role="alert">{{ t('invite.error') }}</p>
        <button type="button" class="th-retry" @click="reloadPage">{{ t('invite.retry') }}</button>
      </div>
    </div>

    <template v-else-if="data">
      <!-- The gate is built for the royal-purple stage, whatever the card's light/dark theme is. -->
      <div v-if="!opened" class="th-gate">
        <InvitationGate3D
          :first-name="data.guest.first_name"
          :last-name="data.guest.last_name"
          @opened="opened = true"
        />
      </div>

      <div v-else class="wrap">
        <div class="card">
          <div class="hero">
            <div class="top">
              <img class="logo" src="/images/techoouse-logo.jpg" alt="TecHouse" />
<small>
  الجمهورية الجزائرية الديمقراطية الشعبية<br />
  وزارة الشباب<br />
  مديرية الشباب والرياضة لولاية بشار<br />
  برنامج تأهيل القيادات الشبابية<br />
  مركز الترفيه العلمي بشار<br />
  نادي tecHouse
</small>
              <img class="logo" src="/images/dz-young-leaders.jpg" alt="DZ Young Leaders" />
            </div>
            <div class="seal">
              <img src="/images/invitation-seal.png" class="inv" alt="دعوة" />
            </div>
          </div>

          <div ref="cardRoot" class="body">
            <div class="guest rv">
              <div class="gl"> دعوة خاصة إلى السيد (ة)</div>
              <div class="gn">{{ guestName }}</div>
              <figure v-if="guestImageUrl && !guestPhotoFailed" ref="photoFrame" class="guest-photo">
                <img
                  :src="guestImageUrl"
                  :alt="guestName"
                  loading="lazy"
                  @load="revealPhoto"
                  @error="guestPhotoFailed = true"
                />
              </figure>
            </div>

            <h1 class="rv">يتشرف نادي <b>TecHouse</b><br />بدعوتكم لحضور حفل اختتام وتخرج الدفعة الأولى من برنامجه التكويني</h1>
            <p class="rv">في إطار تجسيد رؤيتنا الرامية إلى تمكين الشباب الجزائري وتعزيز قدراته في المجال الرقمي والتكنولوجي، تتشرف القائدة <span class="hl">إكرام دليل</span>، رئيسة نادي TecHouse، بدعوتكم لحضور الحفل وتتويج دفعة متميزة من الشباب المبدع.</p>

            <div class="stats rv">
              <div v-for="stat in STATS" :key="stat.label">
                <strong>{{ stat.value }}</strong>
                <span>{{ stat.label }}</span>
              </div>
            </div>

            <p class="rv">لقد مثّل هذا البرنامج رحلة تكوينية استمرت على مدار أكثر من ستة أشهر، سعى خلالها النادي إلى تحويل شغف الشباب بالتكنولوجيا إلى مهارات عملية وكفاءات قادرة على الابتكار وصناعة الحلول، من خلال أربع مسارات متخصصة، ليختتم البرنامج بسبعة مشاريع تقنية تحل العديد من المشاكل المجتمعية.</p>

            <div class="chips rv">
              <span v-for="chip in CHIPS" :key="chip">{{ chip }}</span>
            </div>

            <p class="rv">وإذ نصل اليوم إلى محطة التتويج، نفخر بالاحتفاء بتخرج 50 مبرمجًا ومبدعًا رقميًا، بعد مسيرة حافلة بالتعلم والتطبيق والعمل الجماعي، ليكون هذا الإنجاز شاهدًا على ما يمكن أن يحققه الشباب حين تتاح لهم فرص التكوين والتأطير والمرافقة.</p>

            <!-- <section v-if="GRADUATES.length" class="grads rv">
              <h3 class="grads-title">تخرج معنا</h3>
              <div class="grads-grid">
                <figure v-for="g in GRADUATES" :key="g.name" class="grad">
                  <span v-if="!g.img || failedAvatars[g.name]" class="grad-fallback">{{ graduateInitials(g.name) }}</span>
                  <img
                    v-else
                    class="grad-photo"
                    :src="g.img"
                    :alt="g.name"
                    loading="lazy"
                    @error="failedAvatars[g.name] = true"
                  />
                  <figcaption>{{ g.name }}</figcaption>
                </figure>
              </div>
            </section> -->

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

            <p class="rv">إن حضوركم الكريم يشكل دعمًا معنويًا هائلًا لهذه المبادرة الشبابية، وتقديرًا للجهود التي بذلها المؤطرون والمتطوعون والطلبة طوال هذه الرحلة، كما يمثل حافزًا لمواصلة الاستثمار في الطاقات الشبابية وبناء جيل يمتلك أدوات المستقبل.</p>
            
            <p class="rv">في انتظار تشريفكم لنا، تفضلوا بقبول فائق عبارات التقدير والاحترام.</p>
            <div class="sign rv">أسرة TecHouse</div>
          </div>

          <div class="foot">
            <a href="tel:0664634279" dir="ltr">0664.63.42.79</a>
            <span dir="ltr">@TechouseDZ</span>
            <a href="mailto:techouse.dz08@gmail.com" dir="ltr">techouse.dz08@gmail.com</a>
          </div>
        </div>
      </div>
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

.th-gate {
  min-height: 100dvh;
  color: #fff;
  background: linear-gradient(160deg, #3c1e6b 0%, #4e2a84 50%, #5d3598 100%);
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
.th-status {
  display: grid;
  justify-items: center;
  gap: 14px;
  color: var(--mut);
}
.th-status-title {
  margin: 0;
  max-width: 28ch;
  font-size: 18px;
  font-weight: 700;
  color: var(--ink);
}
.th-mark {
  width: 64px;
  height: 64px;
  color: var(--p2);
}
.th-mark--pulse {
  animation: th-pulse 1.6s ease-in-out infinite;
}
@keyframes th-pulse {
  50% {
    opacity: 0.35;
  }
}
.th-retry {
  margin-top: 10px;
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
  width: min(100%, 340px);
  height: calc(min(100%, 340px) / 2 + 11px);
  background: var(--card);
  border-radius: 999px 999px 0 0;
  display: grid;
  place-items: center;
  padding: 22px 22px 0;
  box-shadow: 0 -8px 28px rgba(30, 15, 140, 0.16);
}
.seal::before {
  content: '';
  position: absolute;
  inset: 9px 9px 0;
  border-radius: 999px 999px 0 0;
  border: 1.5px solid color-mix(in srgb, var(--p2) 40%, transparent);
  border-bottom: 0;
  pointer-events: none;
}
.seal img {
  width: 58%;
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
.body p .hl {
  color: var(--p2);
  font-size: 17px;
  font-weight: 700;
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
.guest-photo {
  margin: 14px auto 0;
  max-width: 250px;
  padding: 8px;
  background: var(--soft);
  border: 2px solid var(--p2);
  border-radius: 20px;
  box-shadow: 0 10px 26px rgba(59, 31, 191, 0.16);
}
.guest-photo img {
  display: block;
  width: 100%;
  max-height: 320px;
  object-fit: cover;
  border-radius: 13px;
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

.grads {
  margin: 20px 0;
  background: var(--soft);
  border-radius: 22px;
  padding: 18px 14px;
}
.grads-title {
  margin: 0 0 14px;
  font-size: 15px;
  font-weight: 800;
  color: var(--p2);
}
.grads-grid {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 16px 14px;
}
.grad {
  width: 84px;
  margin: 0;
  display: grid;
  justify-items: center;
  gap: 6px;
}
.grad-photo,
.grad-fallback {
  width: 64px;
  height: 64px;
  border-radius: 50%;
  object-fit: cover;
  border: 2px solid var(--p2);
  background: var(--card);
  display: grid;
  place-items: center;
}
.grad-fallback {
  font-size: 20px;
  font-weight: 800;
  color: var(--p2);
}
.grad figcaption {
  font-size: 12px;
  color: var(--mut);
  line-height: 1.4;
  text-align: center;
  overflow-wrap: anywhere;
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

/* --- reveal on scroll ------------------------------------------------------- */
.rv {
  opacity: 0;
  transform: translateY(22px);
  transition:
    opacity 0.7s,
    transform 0.7s;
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
