// https://nuxt.com/docs/api/configuration/nuxt-config
import tailwindcss from '@tailwindcss/vite'

export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  devtools: { enabled: true },
  runtimeConfig: {
    public: {
      apiEnvironment: process.env.NUXT_PUBLIC_API_ENVIRONMENT || 'dev',
      backendBase: process.env.NUXT_PUBLIC_BACKEND_BASE || '',
    },
  },
  vite: {
    plugins: [tailwindcss()],
  },
  css: ['./assets/main.css'],
})
