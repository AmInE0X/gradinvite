<script setup lang="ts">
// Lightweight canvas particles: slow lavender/white drift, DPR-capped,
// disabled for reduced-motion. Single rAF loop, fully cleaned up.
const canvas = ref<HTMLCanvasElement | null>(null)
let raf = 0
let cleanup: (() => void) | undefined

onMounted(() => {
  const el = canvas.value
  if (!el) return
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

  const ctx = el.getContext('2d')
  if (!ctx) return

  const dpr = Math.min(window.devicePixelRatio || 1, 2)
  let width = 0
  let height = 0

  interface P { x: number; y: number; r: number; vx: number; vy: number; a: number; lavender: boolean }
  let particles: P[] = []

  const resize = () => {
    const rect = el.parentElement?.getBoundingClientRect()
    width = rect?.width ?? window.innerWidth
    height = rect?.height ?? window.innerHeight
    el.width = width * dpr
    el.height = height * dpr
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    const count = Math.min(70, Math.floor((width * height) / 18000))
    particles = Array.from({ length: count }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: 0.8 + Math.random() * 1.8,
      vx: (Math.random() - 0.5) * 0.15,
      vy: -0.1 - Math.random() * 0.2,
      a: 0.25 + Math.random() * 0.5,
      lavender: Math.random() < 0.6,
    }))
  }
  resize()
  window.addEventListener('resize', resize)

  const step = () => {
    ctx.clearRect(0, 0, width, height)
    for (const p of particles) {
      p.x += p.vx
      p.y += p.vy
      if (p.y < -5) { p.y = height + 5; p.x = Math.random() * width }
      if (p.x < -5) p.x = width + 5
      if (p.x > width + 5) p.x = -5
      ctx.beginPath()
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2)
      ctx.fillStyle = p.lavender ? `rgba(122, 82, 179, ${p.a})` : `rgba(255, 255, 255, ${p.a * 0.8})`
      ctx.fill()
    }
    raf = requestAnimationFrame(step)
  }
  raf = requestAnimationFrame(step)

  cleanup = () => {
    cancelAnimationFrame(raf)
    window.removeEventListener('resize', resize)
  }
})

onUnmounted(() => cleanup?.())
</script>

<template>
  <canvas ref="canvas" class="pointer-events-none absolute inset-0" aria-hidden="true" />
</template>
