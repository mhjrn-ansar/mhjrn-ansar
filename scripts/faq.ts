// Turns the FAQ rows (from the sheet tab "FAQ" or data/faq-default.csv) into the data the chat bot uses.
export type FaqItem = {
  id: number | string
  popular: boolean
  q: { en: string; ar: string }
  kw: { en: string; ar: string }
  a: { en: string; ar: string }
  link: { url: string; label: { en: string; ar: string } } | null
}

export function rowsToFaq(rows: Record<string, string>[]): FaqItem[] {
  const out: FaqItem[] = []
  for (const r of rows) {
    const id = (r.id || '').trim()
    if (!id || (r.status || 'Published').trim().toLowerCase() === 'draft') continue
    if (!r.question_en && !r.question_ar) continue
    if (!r.answer_en && !r.answer_ar) continue
    const url = (r.link_url || '').trim()
    out.push({
      id: /^\d+$/.test(id) ? Number(id) : id,
      popular: (r.popular || '').trim().toLowerCase() === 'yes',
      q: { en: r.question_en || '', ar: r.question_ar || '' },
      kw: { en: r.keywords_en || '', ar: r.keywords_ar || '' },
      a: { en: r.answer_en || '', ar: r.answer_ar || '' },
      link: /^https?:\/\//.test(url) ? { url, label: { en: r.link_label_en || '', ar: r.link_label_ar || '' } } : null,
    })
  }
  return out
}
