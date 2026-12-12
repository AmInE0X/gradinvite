<script setup lang="ts">
import { gsap } from 'gsap'

const emit = defineEmits<{ opened: [] }>()

const { t } = useLocale()
const root = ref<HTMLElement | null>(null)
const opening = ref(false)

let ctx: gsap.Context | undefined
let mm: gsap.MatchMedia | undefined

onMounted(() => {
  if (!root.value) return
  ctx = gsap.context(() => {
    mm = gsap.matchMedia()
    mm.add({ reduceMotion: '(prefers-reduced-motion: reduce)' }, (context) => {
      if (context.conditions?.reduceMotion) {
        // Still visible, no idle float; open becomes instant (handled on click)
        return
      }
      gsap.to('.envelope', {
        y: -8,
        duration: 2.2,
        ease: 'sine.inOut',
        repeat: -1,
        yoyo: true,
      })
      gsap.from('.seal', { scale: 0, duration: 0.6, ease: 'back.out(1.7)', delay: 0.2 })
    })
  }, root.value)
})

onUnmounted(() => {
  mm?.revert()
  ctx?.revert()
})

function open() {
  if (opening.value || !root.value) return
  opening.value = true

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  if (reduced) {
    emit('opened')
    return
  }

  const tl = gsap.timeline({ onComplete: () => emit('opened') })
  tl.to('.seal', { autoAlpha: 0, scale: 0.5, duration: 0.35, ease: 'power2.in' })
    .to('.flap', { rotationX: 180, duration: 0.7, ease: 'power2.inOut' }, '<0.1')
    .to('.envelope', { y: 30, scale: 0.96, duration: 0.5, ease: 'power2.in' }, '>-0.1')
    .to(root.value, { autoAlpha: 0, duration: 0.4, ease: 'power1.out' }, '>-0.1')
}
</script>

<template>
  <div ref="root" class="grid min-h-dvh place-items-center px-6">
    <div class="text-center">
      <div class="envelope-wrap mx-auto" style="perspective: 800px">
        <div class="envelope relative h-56 w-80">
          <!-- body -->
          <div class="absolute inset-0 rounded-xl bg-gradient-to-b from-royal-600 to-royal-700 shadow-2xl" />
          <!-- inner card peeking -->
          <div class="absolute inset-x-4 top-3 h-44 rounded-lg bg-white/10" />
          <!-- pocket (front) -->
          <div
            class="absolute inset-0 rounded-xl bg-gradient-to-b from-royal-500 to-royal-600"
            style="clip-path: polygon(0 35%, 50% 65%, 100% 35%, 100% 100%, 0 100%)"
          />
          <!-- flap -->
          <div
            class="flap absolute inset-x-0 top-0 h-28 rounded-t-xl bg-gradient-to-b from-royal-700 to-royal-900"
            style="clip-path: polygon(0 0, 100% 0, 50% 100%); transform-origin: top center; backface-visibility: hidden; z-index: 2"
          />
          <!-- wax seal -->
          <div
            class="seal absolute left-1/2 top-[4.2rem] z-[3] grid h-12 w-12 -translate-x-1/2 place-items-center rounded-full bg-lavender font-heading text-lg text-white shadow-lg"
          >
            G
          </div>
        </div>
      </div>

      <button
        class="mt-10 rounded-full bg-lavender px-8 py-3 font-medium text-white shadow-lg transition-all hover:scale-[1.03] hover:shadow-xl active:scale-95 disabled:opacity-60"
        :disabled="opening"
        @click="open"
      >
        {{ t('invite.open') }}
      </button>
    </div>
  </div>
</template>
