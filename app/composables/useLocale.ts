import {
  DEFAULT_LOCALE,
  LOCALE_STORAGE_KEY,
  translations,
  type Locale,
  type MessageKey,
} from '~/utils/i18n'

const stateKey = 'locale'
const hydratedKey = 'locale-hydrated'

export function useLocale() {
  const locale = useState<Locale>(stateKey, () => DEFAULT_LOCALE)

  // Restore the persisted choice once per app (client only, after hydration
  // so the server-rendered markup stays in sync with the default locale).
  if (import.meta.client) {
    const hydrated = useState(hydratedKey, () => false)
    if (!hydrated.value) {
      hydrated.value = true
      const saved = localStorage.getItem(LOCALE_STORAGE_KEY)
      if (saved === 'ar' || saved === 'fr') locale.value = saved
    }
  }

  const isRtl = computed(() => locale.value === 'ar')

  useHead({
    htmlAttrs: {
      lang: locale,
      dir: computed(() => (isRtl.value ? 'rtl' : 'ltr')),
    },
  })

  function setLocale(next: Locale) {
    locale.value = next
    if (import.meta.client) {
      localStorage.setItem(LOCALE_STORAGE_KEY, next)
    }
  }

  function t(key: MessageKey): string {
    return translations[locale.value][key]
  }

  return { locale, isRtl, setLocale, t }
}
