import tailwindcss from '@tailwindcss/vite'

export default defineNuxtConfig({
  compatibilityDate: '2026-06-01',
  devtools: { enabled: true },
  modules: ['@vueuse/nuxt'],
  css: [
    '@fontsource-variable/cairo',
    '@fontsource-variable/playfair-display',
    '@fontsource-variable/inter',
    '~/assets/css/main.css',
  ],
  vite: { plugins: [tailwindcss()] },
  runtimeConfig: {
    public: {
      // Overridden by NUXT_PUBLIC_SITE_URL
      siteUrl: '',
      // Overridden by NUXT_PUBLIC_SUPABASE_URL / NUXT_PUBLIC_SUPABASE_ANON_KEY
      supabaseUrl: '',
      supabaseAnonKey: '',
    },
  },
  app: {
    head: {
      htmlAttrs: { lang: 'ar', dir: 'rtl' },
      title: 'GradInvite — A Celebration of Excellence',
      meta: [
        { name: 'viewport', content: 'width=device-width, initial-scale=1' },
        { name: 'theme-color', content: '#4E2A84' },
      ],
    },
  },
  typescript: { strict: true },
})
