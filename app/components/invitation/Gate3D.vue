<script setup lang="ts">
import { gsap } from 'gsap'

/**
 * 3D invitation gate: a floating procedural TecHouse envelope (flap, wax seal
 * with the logo drawn on a canvas texture) with drifting lavender particles
 * and pointer parallax. three.js is dynamically imported (lazy chunk, invite
 * page only). Falls back to the CSS envelope when WebGL is unavailable or the
 * visitor prefers reduced motion. Everything is disposed on unmount.
 */
const props = defineProps<{ firstName?: string | null; lastName?: string | null }>()
const emit = defineEmits<{ opened: [] }>()

const { t } = useLocale()

const stage = ref<HTMLElement | null>(null)
const mode = ref<'pending' | '3d' | 'fallback'>('pending')
const opening = ref(false)

let teardown: (() => void) | null = null
let playOpen: (() => void) | null = null

onMounted(() => {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const probe = document.createElement('canvas')
  const hasWebGL = Boolean(probe.getContext('webgl2') ?? probe.getContext('webgl'))
  if (reduced || !hasWebGL) {
    mode.value = 'fallback'
    return
  }
  void initScene()
})

async function initScene() {
  try {
    const THREE = await import('three')
    const el = stage.value
    if (!el || !el.clientWidth) {
      mode.value = 'fallback'
      return
    }

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.setClearColor(0x000000, 0)
    renderer.domElement.style.width = '100%'
    renderer.domElement.style.height = '100%'
    renderer.domElement.setAttribute('aria-hidden', 'true')
    el.appendChild(renderer.domElement)

    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 50)
    camera.position.set(0, 0.4, 7.2)
    camera.lookAt(0, 0, 0)

    scene.add(new THREE.AmbientLight(0xffffff, 0.55))
    const key = new THREE.DirectionalLight(0xffffff, 2.4)
    key.position.set(4, 6, 6)
    scene.add(key)
    const rim = new THREE.PointLight(0x7a52b3, 60, 30)
    rim.position.set(-5, 2, -4)
    scene.add(rim)

    // --- procedural 3D envelope with the TecHouse logo -------------------------
    const logoTexture = (() => {
      // TecHouse mark (house + TH) drawn on a canvas — no external asset.
      const c = document.createElement('canvas')
      c.width = c.height = 256
      const g = c.getContext('2d')!
      g.fillStyle = '#ffffff'
      g.beginPath()
      g.moveTo(40, 122)
      g.lineTo(128, 44)
      g.lineTo(216, 122)
      g.lineTo(196, 122)
      g.lineTo(196, 208)
      g.lineTo(60, 208)
      g.lineTo(60, 122)
      g.closePath()
      g.fill()
      g.fillStyle = '#7a52b3'
      g.fillRect(102, 154, 52, 54)
      g.font = '900 44px Cairo, Arial, sans-serif'
      g.textAlign = 'center'
      g.textBaseline = 'middle'
      g.fillText('TH', 128, 100)
      const tex = new THREE.CanvasTexture(c)
      tex.colorSpace = THREE.SRGBColorSpace
      return tex
    })()

    const env = new THREE.Group()
    const deepMat = new THREE.MeshStandardMaterial({ color: 0x2a1454, roughness: 0.5, metalness: 0.1 })
    const frontMat = new THREE.MeshStandardMaterial({ color: 0x3c1e6b, roughness: 0.45, metalness: 0.15 })
    const back = new THREE.Mesh(new THREE.BoxGeometry(3.4, 2.3, 0.1), deepMat)
    back.position.z = -0.06
    env.add(back)
    const front = new THREE.Mesh(new THREE.BoxGeometry(3.4, 2.3, 0.08), frontMat)
    front.position.z = 0.05
    env.add(front)

    // letter peeking inside, revealed during the open animation
    const letter = new THREE.Mesh(
      new THREE.PlaneGeometry(2.9, 1.9),
      new THREE.MeshStandardMaterial({ color: 0xd8cce8, roughness: 0.6 }),
    )
    letter.position.set(0, -0.35, 0)
    env.add(letter)

    // top flap, pivoted at its top edge so it can fold back
    const flapShape = new THREE.Shape()
    flapShape.moveTo(-1.72, 0)
    flapShape.lineTo(1.72, 0)
    flapShape.lineTo(0, -1.2)
    flapShape.closePath()
    const flap = new THREE.Group()
    flap.position.set(0, 1.15, 0.11)
    const flapMesh = new THREE.Mesh(
      new THREE.ShapeGeometry(flapShape),
      new THREE.MeshStandardMaterial({ color: 0x4e2a84, roughness: 0.45, metalness: 0.15, side: THREE.DoubleSide }),
    )
    flap.add(flapMesh)
    env.add(flap)

    // wax seal carrying the TecHouse logo
    const seal = new THREE.Mesh(
      new THREE.CircleGeometry(0.5, 48),
      new THREE.MeshBasicMaterial({ map: logoTexture, transparent: true }),
    )
    seal.position.set(0, 0.08, 0.16)
    env.add(seal)

    env.rotation.set(0.1, 0, -0.04)
    scene.add(env)

    // --- drifting particles ----------------------------------------------------
    const COUNT = 320
    const positions = new Float32Array(COUNT * 3)
    for (let i = 0; i < COUNT; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 14
      positions[i * 3 + 1] = (Math.random() - 0.5) * 8
      positions[i * 3 + 2] = (Math.random() - 0.5) * 7 - 1
    }
    const particleGeo = new THREE.BufferGeometry()
    particleGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3))
    const particleMat = new THREE.PointsMaterial({
      color: 0xd8cce8,
      size: 0.055,
      transparent: true,
      opacity: 0.75,
      depthWrite: false,
      sizeAttenuation: true,
    })
    const particles = new THREE.Points(particleGeo, particleMat)
    scene.add(particles)

    // --- sizing ----------------------------------------------------------------
    const resize = () => {
      const w = el.clientWidth || 1
      const h = el.clientHeight || 1
      renderer.setSize(w, h, false)
      camera.aspect = w / h
      camera.updateProjectionMatrix()
    }
    resize()
    const ro = new ResizeObserver(resize)
    ro.observe(el)

    // --- pointer parallax (hover-capable devices only) --------------------------
    const target = { x: 0, y: 0 }
    const onPointer = (e: PointerEvent) => {
      if (!window.matchMedia('(hover: hover)').matches) return
      target.x = (e.clientX / window.innerWidth) * 2 - 1
      target.y = (e.clientY / window.innerHeight) * 2 - 1
    }
    window.addEventListener('pointermove', onPointer, { passive: true })

    // --- render loop -------------------------------------------------------------
    const timer = new THREE.Timer()
    timer.connect(document)
    renderer.setAnimationLoop(() => {
      timer.update()
      const elapsed = timer.getElapsed()
      env.position.y = Math.sin(elapsed * 0.9) * 0.14
      env.rotation.y = elapsed * 0.28
      camera.position.x += (target.x * 0.7 - camera.position.x) * 0.04
      camera.position.y += (0.4 - target.y * 0.45 - camera.position.y) * 0.04
      camera.lookAt(0, 0, 0)
      particles.rotation.y = elapsed * 0.05
      renderer.render(scene, camera)
    })

    teardown = () => {
      renderer.setAnimationLoop(null)
      ro.disconnect()
      window.removeEventListener('pointermove', onPointer)
      scene.traverse((obj) => {
        const drawable = obj as { geometry?: { dispose(): void }; material?: unknown }
        if (drawable.geometry) drawable.geometry.dispose()
        const mats = Array.isArray(drawable.material) ? drawable.material : [drawable.material]
        for (const m of mats) {
          const mat = m as { dispose?(): void }
          mat?.dispose?.()
        }
      })
      renderer.dispose()
      renderer.forceContextLoss()
      renderer.domElement.remove()
    }

    playOpen = () => {
      // The loop keeps rendering while GSAP animates the scene objects:
      // flap folds back, letter slides out, envelope rises and fades.
      const tl = gsap.timeline({ onComplete: () => emit('opened') })
      tl.to(flap.rotation, { x: -2.0, duration: 0.7, ease: 'power2.inOut' }, 0)
        .to(letter.position, { y: 2.1, duration: 1.0, ease: 'power2.out' }, 0.25)
        .to(env.rotation, { y: env.rotation.y + Math.PI * 2, duration: 0.9, ease: 'power2.inOut' }, 0)
        .to(env.position, { y: 1.4, duration: 0.9, ease: 'power2.out' }, 0)
        .to(env.scale, { x: 1.25, y: 1.25, z: 1.25, duration: 0.9, ease: 'power2.out' }, 0)
        .to(particles.rotation, { y: particles.rotation.y + 1.5, duration: 1.2, ease: 'power2.out' }, 0)
        .to(particleMat, { size: 0.09, duration: 0.5, ease: 'power2.out' }, 0)
        .to(el, { autoAlpha: 0, duration: 0.45, ease: 'power1.in' }, 0.85)
    }

    mode.value = '3d'
  } catch {
    mode.value = 'fallback'
  }
}

function open() {
  if (opening.value || mode.value !== '3d' || !playOpen) return
  opening.value = true
  playOpen()
}

onUnmounted(() => teardown?.())
</script>

<template>
  <InvitationEnvelopeIntro v-if="mode === 'fallback'" @opened="emit('opened')" />

  <div v-else class="grid min-h-dvh place-items-center px-6">
    <div class="text-center">
      <template v-if="firstName">
        <p class="text-sm tracking-widest text-mist">{{ t('invite.dear') }}</p>
        <h1 class="mt-3 font-heading text-3xl text-white sm:text-4xl">{{ firstName }} {{ lastName }}</h1>
      </template>

      <div ref="stage" class="mx-auto mt-2 h-64 w-72 sm:h-80 sm:w-96" aria-hidden="true" />

      <button
        class="rounded-full bg-lavender px-8 py-3 font-medium text-white shadow-lg transition-all hover:scale-[1.03] hover:shadow-xl active:scale-95 disabled:cursor-wait disabled:opacity-60"
        :disabled="mode !== '3d' || opening"
        @click="open"
      >
        {{ t('invite.open') }}
      </button>
      <p class="mt-3 text-xs text-mist/70">{{ t('invite.gateHint') }}</p>
    </div>
  </div>
</template>
