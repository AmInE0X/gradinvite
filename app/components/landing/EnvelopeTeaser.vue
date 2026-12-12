<script setup lang="ts">
import { gsap } from 'gsap'

// Decorative envelope teaser: hover lift via CSS, click plays a short
// flap-open peek, then closes again. Fully cleaned up on unmount.
const root = ref<HTMLElement | null>(null)
const { t } = useLocale()
const flap = ref<HTMLElement | null>(null)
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
  if (!flap.value) return
  openTl?.kill()
  openTl = gsap
    .timeline()
    .to(flap.value, { rotationX: 150, duration: 0.5, ease: 'power2.inOut' })
    .to(flap.value, { rotationX: 0, duration: 0.6, ease: 'power2.inOut' }, '+=0.8')
}
</script>

<template>
  <div ref="root" class="grid place-items-center" style="perspective: 700px">
    <button
      class="teaser-envelope group relative h-44 w-64 cursor-pointer outline-none"
      :aria-label="t('landing.openDemo')"
      @click="peek"
      @keydown.enter="peek"
    >
      <div class="absolute inset-0 rounded-xl bg-gradient-to-b from-royal-600 to-royal-700 shadow-2xl transition-transform duration-300 group-hover:scale-[1.03]" />
      <div class="absolute inset-x-4 top-3 h-32 rounded-lg bg-white/10" />
      <div
        class="absolute inset-0 rounded-xl bg-gradient-to-b from-royal-500 to-royal-600"
        style="clip-path: polygon(0 35%, 50% 65%, 100% 35%, 100% 100%, 0 100%)"
      />
      <div
        ref="flap"
        class="absolute inset-x-0 top-0 h-24 rounded-t-xl bg-gradient-to-b from-royal-700 to-royal-900"
        style="clip-path: polygon(0 0, 100% 0, 50% 100%); transform-origin: top center; backface-visibility: hidden; z-index: 2"
      />
      <div class="absolute left-1/2 top-[3.4rem] z-[3] grid h-10 w-10 -translate-x-1/2 place-items-center rounded-full bg-lavender font-heading text-sm text-white shadow-lg">
        G
      </div>
    </button>
  </div>
</template>
