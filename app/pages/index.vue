<script setup lang="ts">
const { locale, setLocale, t } = useLocale()
</script>

<template>
  <main class="grid min-h-dvh place-items-center px-6 text-center">
    <div>
      <nav
        class="absolute top-6 left-1/2 flex -translate-x-1/2 items-center gap-1 rounded-full border border-white/15 bg-white/5 px-2 py-1 text-sm backdrop-blur-sm"
        :aria-label="t('lang.aria')"
      >
        <button
          class="rounded-full px-3 py-1 transition-colors"
          :class="locale === 'ar' ? 'bg-lavender text-white' : 'text-mist hover:text-white'"
          :aria-pressed="locale === 'ar'"
          @click="setLocale('ar')"
        >
          {{ t('lang.ar') }}
        </button>
        <button
          class="rounded-full px-3 py-1 transition-colors"
          :class="locale === 'fr' ? 'bg-lavender text-white' : 'text-mist hover:text-white'"
          :aria-pressed="locale === 'fr'"
          @click="setLocale('fr')"
        >
          {{ t('lang.fr') }}
        </button>
      </nav>

      <h1 class="font-heading text-5xl tracking-[0.3em] md:text-7xl">GRADINVITE</h1>
      <p class="mt-4 text-lg text-mist">{{ t('site.tagline') }}</p>
    </div>
  </main>
</template>
