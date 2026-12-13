<script setup lang="ts">
import { gsap } from 'gsap'

// Decorative envelope: floats gently; click lifts the letter out of the pocket
// for a moment, then tucks it back. Fully cleaned up on unmount.
const root = ref<HTMLElement | null>(null)
const { t } = useLocale()
const flap = ref<HTMLElement | null>(null)
const letter = ref<HTMLElement | null>(null)
let openTl: gsap.core.Timeline | null = null
let ctx: gsap.Context | undefined

onMounted(() => {
  if (!root.value) return
  ctx = gsap.context(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    gsap.to('.teaser-envelope', { y: -6, duration: 2.4, ease: 'sine.inOut', repeat: -1, yoyo: true })
  }, root.value)
})

onUnmounted(() => {
  openTl?.kill()
  ctx?.revert()
})

function peek() {
  if (!flap.value || !letter.value) return
  openTl?.kill()
  openTl = gsap
    .timeline()
    .to(flap.value, { rotationX: 150, duration: 0.5, ease: 'power2.inOut' })
    .to(letter.value, { y: -46, duration: 0.55, ease: 'power2.out' }, '-=0.15')
    .to(letter.value, { y: 0, duration: 0.5, ease: 'power2.inOut' }, '+=1')
    .to(flap.value, { rotationX: 0, duration: 0.5, ease: 'power2.inOut' }, '-=0.2')
}
</script>

<template>
  <div ref="root" class="grid place-items-center" style="perspective: 800px">
    <button
      class="teaser-envelope group relative h-44 w-64 cursor-pointer rounded-xl sm:h-52 sm:w-72"
      :aria-label="t('landing.openDemo')"
      @click="peek"
    >
      <!-- back of the envelope -->
      <div class="absolute inset-0 rounded-xl bg-[#e6ddf5] shadow-[0_24px_48px_-18px_rgba(20,6,48,0.7)]" />
      <!-- letter -->
      <div ref="letter" class="absolute inset-x-5 top-3 bottom-6 rounded-md bg-white px-4 pt-5 shadow-sm">
        <div class="mx-auto h-1.5 w-2/5 rounded-full bg-royal-500/80" />
        <div class="mx-auto mt-3 h-1 w-3/4 rounded-full bg-royal-500/15" />
        <div class="mx-auto mt-2 h-1 w-3/5 rounded-full bg-royal-500/15" />
      </div>
      <!-- pocket -->
      <div
        class="absolute inset-0 rounded-xl bg-gradient-to-b from-white to-[#efe9fa]"
        style="clip-path: polygon(0 34%, 50% 66%, 100% 34%, 100% 100%, 0 100%)"
      />
      <!-- flap -->
      <div
        ref="flap"
        class="absolute inset-x-0 top-0 h-[58%] rounded-t-xl bg-gradient-to-b from-royal-500 to-royal-700"
        style="clip-path: polygon(0 0, 100% 0, 50% 100%); transform-origin: top center; backface-visibility: hidden; z-index: 2"
      />
      <!-- seal -->
      <div class="absolute left-1/2 top-[48%] z-[3] grid size-11 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-sun text-royal-900 shadow-lg transition-transform duration-300 group-hover:scale-110">
        <SharedHouseMark class="size-6" />
      </div>
    </button>
  </div>
</template>
