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

  // Restore the persisted choice once per app (client only). This must happen
  // AFTER hydration — changing the locale during setup would make the client's
  // first render differ from the server-rendered markup (hydration mismatch).
  if (import.meta.client) {
    const hydrated = useState(hydratedKey, () => false)
    if (!hydrated.value) {
      hydrated.value = true
      onNuxtReady(() => {
        const saved = localStorage.getItem(LOCALE_STORAGE_KEY)
        if (saved === 'ar' || saved === 'fr') locale.value = saved
      })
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

  function t(key: MessageKey, params?: Record<string, string>): string {
    let str: string = translations[locale.value][key]
    if (params) {
      for (const [name, value] of Object.entries(params)) {
        str = str.replaceAll(`{${name}}`, value)
      }
    }
    return str
  }

  return { locale, isRtl, setLocale, t }
}
