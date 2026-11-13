import { computed } from 'vue'
import { useData } from 'vitepress'

export type Lang = 'en' | 'ar'
type Text = { en?: string; ar?: string } | undefined | null

export function useLang() {
  const { lang } = useData()
  const L = computed<Lang>(() => (lang.value.startsWith('ar') ? 'ar' : 'en'))
  const prefix = computed(() => (L.value === 'ar' ? '/ar' : ''))
  return { L, prefix }
}

// Returns the text in the visitor's language, or the other language (marked as fallback).
export function pick(f: Text, lang: Lang) {
  if (!f) return null
  if (f[lang]) return { text: f[lang] as string, fallback: false, from: lang }
  const other: Lang = lang === 'en' ? 'ar' : 'en'
  return f[other] ? { text: f[other] as string, fallback: true, from: other } : null
}

// badge icon and word for each help status
export const STATUS: Record<string, { icon: string; key: string; legend: string }> = {
  new: { icon: '✅', key: 'statusNew', legend: 'legendNew' },
  helped: { icon: '🟢', key: 'statusHelped', legend: 'legendHelped' },
  adopted: { icon: '❌', key: 'statusAdopted', legend: 'legendAdopted' },
}

export const paragraphs = (t: string) => t.split(/\n+/).map((s) => s.trim()).filter(Boolean)

// All words used by the interface. Edit here to change any wording.
export const ui = {
  en: {
    switchTo: 'العربية', search: 'Search by family name', allAreas: 'All areas', area: 'Area', members: 'Number of family members', anyMembers: 'Any number', showing: (n: number) => `Showing ${n} ${n === 1 ? 'family' : 'families'}`,
    none: 'No families match your search. Try a different name or area.', people: (n: number) => `${n} people`,
    readStory: 'Read their story', featured: 'Meet some of the families', allFamilies: 'See all families',
    meet: 'Meet the family', story: 'Their story', now: 'Current situation', years: (n: number) => `${n} years old`, back: 'Back to all families',
    tagEn: 'Shown in English', tagAr: 'Shown in Arabic',
    hello: 'Say hello', wa: 'Message on WhatsApp', call: 'Call', number: 'Number',
    safety: 'Please be kind and respectful. We will never ask you to send money to a personal number. Only use support links listed on this page.',
    support: (n: string) => `If you would like to support the ${n} family`, openLink: 'Open the verified link',
    video: 'Watch', watchOn: 'Watch on YouTube',
    help: 'How to help', helloLead: 'A kind message can mean a lot to a family.',
    videosNote: 'Videos shared with this profile.',
    statusNew: 'Not yet assisted', statusHelped: 'Has been assisted before', statusAdopted: 'Already taken as a foster family', statusFilter: 'Help status', anyStatus: 'Any status',
    legendNew: 'Not yet assisted', legendHelped: 'Has been assisted before', legendAdopted: 'Already taken as a foster family',
    legendNote: '📝 Those who have been assisted can be helped again or taken as a foster family.', playVideo: 'Play video', videoOf: (n: number, m: number) => `Video ${n} of ${m}`,
    statFamilies: (n: number) => (n === 1 ? 'family introduced' : 'families introduced'), statPeople: 'people in total',
  },
  ar: {
    switchTo: 'English', search: 'ابحث باسم العائلة', allAreas: 'كل المناطق', area: 'المنطقة', members: 'عدد أفراد العائلة', anyMembers: 'أي عدد', showing: (n: number) => `عدد العائلات: ${n}`,
    none: 'لا توجد عائلات مطابقة. جرّب اسماً أو منطقة أخرى.', people: (n: number) => (n === 1 ? 'فرد واحد' : n === 2 ? 'فردان' : n <= 10 ? `${n} أفراد` : `${n} فرداً`),
    readStory: 'اقرأ قصتهم', featured: 'تعرّف على بعض العائلات', allFamilies: 'عرض كل العائلات',
    meet: 'تعرّف على العائلة', story: 'قصتهم', now: 'الوضع الحالي', years: (n: number) => `${n} سنة`, back: 'العودة إلى كل العائلات',
    tagEn: 'معروض بالإنجليزية', tagAr: 'معروض بالعربية',
    hello: 'قل مرحباً', wa: 'راسلهم عبر واتساب', call: 'اتصل', number: 'الرقم',
    safety: 'يرجى الالتزام باللطف والاحترام. لن نطلب منك أبداً إرسال أموال إلى رقم شخصي. استخدم فقط روابط الدعم المذكورة في هذه الصفحة.',
    support: (n: string) => `إذا أردت دعم عائلة ${n}`, openLink: 'افتح الرابط الموثّق',
    video: 'شاهد', watchOn: 'شاهد على يوتيوب',
    help: 'كيف تساعد', helloLead: 'رسالة لطيفة قد تعني الكثير لأي عائلة.',
    videosNote: 'مقاطع فيديو مرفقة بهذا الملف.',
    statusNew: 'لم تتلقَّ مساعدة بعد', statusHelped: 'سبقت مساعدتها', statusAdopted: 'تم تبنّيها', statusFilter: 'حالة المساعدة', anyStatus: 'أي حالة',
    legendNew: 'لم تتلقَّ مساعدة ولم تُتبنَّ بعد كأخٍ أو أخت', legendHelped: 'سبقت مساعدتها', legendAdopted: 'تم تبنّيها كأخٍ أو أخت',
    legendNote: 'يمكن مساعدة الأسر التي سبقت مساعدتها مرة أخرى، أو تبنّيها كأخٍ أو أخت.', playVideo: 'تشغيل الفيديو', videoOf: (n: number, m: number) => `الفيديو ${n} من ${m}`,
    statFamilies: (_n: number) => 'عائلة معرَّفة', statPeople: 'فرداً في المجموع',
  },
}
