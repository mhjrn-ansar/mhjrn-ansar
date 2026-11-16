// Turns an answer written in the sheet into simple blocks (paragraphs, bullet lists, **bold**) without using v-html.
export type Part = { t: string; b?: boolean }
export type Block = { type: 'p'; parts: Part[] } | { type: 'ul'; items: Part[][] }

export function inline(s: string): Part[] {
  return s.split(/(\*\*[^*]+\*\*)/).filter(Boolean).map((x) => (x.length > 4 && x.startsWith('**') && x.endsWith('**') ? { t: x.slice(2, -2), b: true } : { t: x }))
}

export function blocks(text: string): Block[] {
  const out: Block[] = []
  for (const chunk of text.split(/\n{2,}/)) {
    let list: Part[][] = []
    const flush = () => { if (list.length) { out.push({ type: 'ul', items: list }); list = [] } }
    for (const raw of chunk.split('\n')) {
      const line = raw.trim()
      if (!line) continue
      if (line.startsWith('- ')) list.push(inline(line.slice(2)))
      else { flush(); out.push({ type: 'p', parts: inline(line) }) }
    }
    flush()
  }
  return out
}
