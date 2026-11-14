import { onMounted, onBeforeUnmount, watch, nextTick } from 'vue'
import { useRoute } from 'vitepress'

// Things that fade up when they scroll into view, and fade back down when they leave.
const TARGETS = '.hero, .page-box, .intro-split, .band, .p-head, .card, .stats, details, .video'

export function useScrollReveal() {
  const route = useRoute()
  let io: IntersectionObserver | null = null
  let mo: MutationObserver | null = null
  let raf = 0

  // Finds new elements (after page changes or filtering) and starts watching them.
  function scan() {
    if (!io) return
    document.querySelectorAll(TARGETS).forEach((el) => {
      if (el.classList.contains('reveal')) return
      if (el.classList.contains('page-box') && el.closest('.hero')) return // the hero moves as one piece
      el.classList.add('reveal')
      io!.observe(el)
    })
  }

  onMounted(() => {
    const root = document.documentElement
    if (!('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      root.classList.remove('reveal-pre')
      return
    }
    io = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.target.classList.toggle('is-visible', e.isIntersecting)),
      { threshold: 0.08, rootMargin: '0px 0px -6% 0px' },
    )
    scan()
    root.classList.remove('reveal-pre')
    mo = new MutationObserver(() => {
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(scan)
    })
    mo.observe(document.querySelector('.VPContent') || document.body, { childList: true, subtree: true })
  })
  watch(() => route.path, () => nextTick(scan))
  onBeforeUnmount(() => { io?.disconnect(); mo?.disconnect() })
}
