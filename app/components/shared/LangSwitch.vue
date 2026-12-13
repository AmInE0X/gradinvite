<script setup lang="ts">
// Two-way language switch for dark surfaces (landing, login, admin sidebar).
const { locale, setLocale, t } = useLocale()
const options = [
  { code: 'ar', label: 'العربية' },
  { code: 'fr', label: 'Français' },
] as const
</script>

<template>
  <div class="inline-flex rounded-full border border-white/20 p-0.5 text-sm" role="group" :aria-label="t('lang.aria')">
    <button
      v-for="option in options"
      :key="option.code"
      type="button"
      class="rounded-full px-3 py-1 font-medium transition-colors"
      :class="locale === option.code ? 'bg-white text-royal-900' : 'text-mist hover:text-white'"
      :aria-pressed="locale === option.code"
      @click="setLocale(option.code)"
    >
      {{ option.label }}
    </button>
  </div>
</template>
