import type { NitroConfig } from 'nitropack'

const sitesBuild = process.env.RIVERWATCH_SITES_BUILD === '1'
const nitro = {
  experimental: { websocket: true, envExpansion: false },
  ...(sitesBuild ? { output: { dir: '.output-sites' } } : {})
} satisfies NitroConfig

export default defineNuxtConfig({
  compatibilityDate: '2025-08-01',
  ...(sitesBuild ? { buildDir: '.nuxt-sites' } : {}),
  modules: ['@pinia/nuxt'],
  nitro,
  css: ['~/assets/dashboard.css'],
  runtimeConfig: { public: { cameraUrl: '' } },
  app: {
    head: {
      title: '智慧河川監控平台 | RiverWatch',
      htmlAttrs: { lang: 'zh-Hant' },
      meta: [{ name: 'description', content: '臺灣河川水位與集水區雨量監測' }]
    }
  }
})
