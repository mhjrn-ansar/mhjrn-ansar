import { defineConfig } from 'vitepress'

const nav = (p: string, t: string[]) => [
  { text: t[0], link: p + '/' },
  { text: t[1], link: p + '/families/' },
  { text: t[2], link: p + '/about' },
  { text: t[3], link: p + '/faq' },
]

export default defineConfig({
  title: 'Muhajirin and Ansar',
  cleanUrls: true,
  appearance: false, // no dark-mode switch: simpler for everyone
  head: [
    ['link', { rel: 'icon', href: '/logo.png' }],
    // hides the fade-in items before the first paint; removed again after 2.5s even if scripts fail
    ['script', {}, "document.documentElement.classList.add('reveal-pre');setTimeout(function(){document.documentElement.classList.remove('reveal-pre')},2500)"],
  ],
  themeConfig: { logo: { src: '/logo.png', alt: '' }, outline: false, nav: nav('', ['Home', 'Meet the Families', 'About', 'Questions']) },
  locales: {
    root: { label: 'English', lang: 'en' },
    ar: {
      label: 'العربية', lang: 'ar', dir: 'rtl', link: '/ar/', title: 'المهاجرين والأنصار',
      themeConfig: { nav: nav('/ar', ['الرئيسية', 'تعرّف على العائلات', 'من نحن', 'أسئلة شائعة']) },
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
