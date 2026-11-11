// Turns whatever an admin typed into a clean international number (digits only).
export function cleanNumber(raw?: string): string | null {
  if (!raw) return null
  let d = String(raw).replace(/\D/g, '')
  if (d.startsWith('00')) d = d.slice(2)
  else if (d.startsWith('0')) d = '970' + d.slice(1)          // local number -> Palestine
  else if (d.length === 9 && d.startsWith('5')) d = '970' + d // spreadsheet dropped the leading 0
  return d.length >= 10 && d.length <= 15 ? d : null
}

export function displayNumber(raw?: string): string {
  const n = cleanNumber(raw)
  return n ? '+' + n : ''
}

export function whatsappLink(raw: string, lang: 'en' | 'ar', name: string): string | null {
  const n = cleanNumber(raw)
  if (!n) return null
  const text =
    lang === 'ar'
      ? `مرحباً عائلة ${name}، تعرّفت عليكم من الموقع وأحببت أن أسلّم عليكم.`
      : `Hello ${name} family, I met you through the website and wanted to say hello.`
  return `https://wa.me/${n}?text=${encodeURIComponent(text)}`
}

export function telLink(raw?: string): string | null {
  const n = cleanNumber(raw)
  return n ? `tel:+${n}` : null
}
