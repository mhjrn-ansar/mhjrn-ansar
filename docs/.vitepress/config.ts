import { defineConfig } from 'vitepress'

const nav = (p: string, t: string[]) => [
  { text: t[0], link: p + '/' },
  { text: t[1], link: p + '/families/' },
  { text: t[2], link: p + '/register' },
  { text: t[3], link: p + '/faq' },
]

export default defineConfig({
  title: 'Muhajirin and Ansar',
  cleanUrls: true,
  appearance: false, // no dark-mode switch: simpler for everyone
  head: [['link', { rel: 'icon', href: '/logo.png' }]],
  themeConfig: { logo: { src: '/logo.png', alt: '' }, outline: false, nav: nav('', ['Home', 'Meet the Families', 'Register', 'Questions']) },
  locales: {
    root: { label: 'English', lang: 'en' },
    ar: {
      label: 'العربية', lang: 'ar', dir: 'rtl', link: '/ar/', title: 'المهاجرين والأنصار',
      themeConfig: { nav: nav('/ar', ['الرئيسية', 'تعرّف على العائلات', 'تسجيل أسرة', 'أسئلة شائعة']) },
    },
    // Malay is listed in the language menu but locked until it is translated (see Layout.vue). To open it later, translate docs/ms/ and remove the lock.
    ms: {
      label: 'Bahasa Melayu (coming soon)', lang: 'ms', link: '/ms/',
      themeConfig: { nav: nav('', ['Home', 'Meet the Families', 'Register', 'Questions']) },
    },
  },
  // Gives every family page its own browser-tab title.
  transformPageData(pageData) {
    const f = (pageData as any).params?.family
    if (f) {
      const ar = pageData.relativePath.startsWith('ar/')
      pageData.title = (ar ? f.name.ar || f.name.en : f.name.en || f.name.ar) as string
    }
  },
})
