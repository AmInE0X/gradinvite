<script setup lang="ts">
import type { Locale } from '~/utils/i18n'

definePageMeta({ layout: 'admin' })

// Server endpoints are protected by requireAdmin — this guard only improves the UX.
const { error: sessionError } = await useFetch('/api/auth/session', { redirect: 'follow' })
if (sessionError.value) {
  await navigateTo('/login', { replace: true })
}

const { t } = useLocale()

interface SettingsRow {
  event_name_ar: string | null
  event_name_fr: string | null
  description_ar: string | null
  description_fr: string | null
  event_date: string | null
  venue_ar: string | null
  venue_fr: string | null
  venue_address: string | null
}

const settings = ref<SettingsRow | null>(null)
const loading = ref(false)
const loadError = ref(false)

async function load() {
  loading.value = true
  loadError.value = false
  try {
    const res = await $fetch<{ settings: SettingsRow | null }>('/api/admin/settings')
    settings.value = res.settings
  } catch {
    loadError.value = true
  } finally {
    loading.value = false
  }
}

onMounted(load)

const previewLang = ref<Locale>('ar')
const device = ref<'mobile' | 'desktop'>('mobile')

// Sample name, editable — rendered only in this preview, never sent anywhere.
const firstName = ref('Ahmed')
const lastName = ref('Benali')
</script>

<template>
  <div class="mx-auto max-w-5xl">
    <h1 class="font-heading text-3xl">{{ t('preview.title') }}</h1>
    <p class="mt-1 text-sm text-mist">{{ t('preview.subtitle') }}</p>

    <!-- controls -->
    <div class="mt-6 flex flex-wrap items-end gap-4">
      <div>
        <p class="mb-1 text-sm text-mist">{{ t('lang.aria') }}</p>
        <div class="flex gap-1" role="group">
          <button
            class="rounded-md px-3 py-1.5 text-sm transition-colors"
            :class="previewLang === 'ar' ? 'bg-lavender text-white' : 'border border-white/15 text-mist hover:text-white'"
            :aria-pressed="previewLang === 'ar'"
            @click="previewLang = 'ar'"
          >
            العربية
          </button>
          <button
            class="rounded-md px-3 py-1.5 text-sm transition-colors"
            :class="previewLang === 'fr' ? 'bg-lavender text-white' : 'border border-white/15 text-mist hover:text-white'"
            :aria-pressed="previewLang === 'fr'"
            @click="previewLang = 'fr'"
          >
            Français
          </button>
        </div>
      </div>

      <div>
        <p class="mb-1 text-sm text-mist">{{ t('preview.device') }}</p>
        <div class="flex gap-1" role="group">
          <button
            class="rounded-md px-3 py-1.5 text-sm transition-colors"
            :class="device === 'mobile' ? 'bg-lavender text-white' : 'border border-white/15 text-mist hover:text-white'"
            :aria-pressed="device === 'mobile'"
            @click="device = 'mobile'"
          >
            {{ t('preview.deviceMobile') }}
          </button>
          <button
            class="rounded-md px-3 py-1.5 text-sm transition-colors"
            :class="device === 'desktop' ? 'bg-lavender text-white' : 'border border-white/15 text-mist hover:text-white'"
            :aria-pressed="device === 'desktop'"
            @click="device = 'desktop'"
          >
            {{ t('preview.deviceDesktop') }}
          </button>
        </div>
      </div>

      <div>
        <label class="mb-1 block text-sm text-mist" for="preview-first">{{ t('preview.firstName') }}</label>
        <input
          id="preview-first"
          v-model="firstName"
          type="text"
          maxlength="80"
          class="w-44 rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-sm text-white outline-none focus:border-lavender"
        >
      </div>

      <div>
        <label class="mb-1 block text-sm text-mist" for="preview-last">{{ t('preview.lastName') }}</label>
        <input
          id="preview-last"
          v-model="lastName"
          type="text"
          maxlength="80"
          class="w-44 rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-sm text-white outline-none focus:border-lavender"
        >
      </div>
    </div>

    <!-- loading / error / empty -->
    <div v-if="loading" class="mt-8 h-96 animate-pulse rounded-2xl border border-white/10 bg-white/5" aria-hidden="true" />
    <div v-else-if="loadError" class="mt-8 rounded-xl border border-white/15 bg-white/5 p-8 text-center text-mist">
      {{ t('dashboard.error') }}
    </div>
    <div v-else-if="!settings" class="mt-8 rounded-xl border border-white/15 bg-white/5 p-8 text-center text-mist">
      <p>{{ t('preview.noSettings') }}</p>
      <NuxtLink to="/admin/settings" class="mt-4 inline-block rounded-lg bg-lavender px-4 py-2 text-sm text-white">
        {{ t('nav.settings') }}
      </NuxtLink>
    </div>

    <!-- preview frame -->
    <template v-else>
      <div
        class="mt-8 rounded-2xl border border-white/10 p-4 sm:p-6"
        :class="device === 'desktop' ? 'mx-auto max-w-2xl' : 'mx-auto w-full max-w-[430px]'"
      >
        <div
          class="overflow-hidden rounded-xl"
          :style="{ background: 'linear-gradient(160deg, #3c1e6b, #5d3598)' }"
        >
          <div class="px-5 py-10">
            <InvitationInviteContent
              :first-name="firstName || '—'"
              :last-name="lastName || ''"
              :event="settings"
              :lang="previewLang"
            />
          </div>
        </div>
      </div>
      <p class="mt-4 text-center text-xs text-mist/70">{{ t('preview.rsvpNote') }}</p>
    </template>
  </div>
</template>
