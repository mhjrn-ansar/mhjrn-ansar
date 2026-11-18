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

// total number of letters in the blocks (used to time the typing effect)
export function blocksLength(bs: Block[]): number {
  let n = 0
  for (const b of bs) {
    if (b.type === 'p') n += b.parts.reduce((a, x) => a + x.t.length, 0)
    else for (const it of b.items) n += it.reduce((a, x) => a + x.t.length, 0)
  }
  return n
}

// the first k letters of the blocks: what the typing effect has typed so far
export function reveal(bs: Block[], k: number): Block[] {
  const out: Block[] = []
  let left = k
  const cut = (parts: Part[]): Part[] => {
    const r: Part[] = []
    for (const x of parts) {
      if (left <= 0) break
      r.push(x.t.length <= left ? x : { ...x, t: x.t.slice(0, left) })
      left -= x.t.length
    }
    return r
  }
  for (const b of bs) {
    if (left <= 0) break
    if (b.type === 'p') out.push({ type: 'p', parts: cut(b.parts) })
    else {
      const items: Part[][] = []
      for (const it of b.items) { if (left <= 0) break; items.push(cut(it)) }
      out.push({ type: 'ul', items })
    }
  }
  return out
}

export function plain(bs: Block[]): string {
  const j = (parts: Part[]) => parts.map((x) => x.t).join('')
  return bs.map((b) => (b.type === 'p' ? j(b.parts) : b.items.map(j).join('. '))).join(' ')
}
