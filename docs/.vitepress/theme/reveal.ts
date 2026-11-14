import { onMounted, onBeforeUnmount, watch, nextTick } from 'vue'
import { useRoute } from 'vitepress'

// Things that fade up when they scroll into view, and fade back down when they leave.
// We use data-attributes (not CSS classes) because Vue rewrites class names when it re-renders.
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
      if (el.hasAttribute('data-reveal')) return
      if (el.classList.contains('page-box') && el.closest('.hero')) return // the hero moves as one piece
      el.setAttribute('data-reveal', '')
      io!.observe(el)
    })
  }

  onMounted(() => {
    const root = document.documentElement
    if (!('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      root.classList.remove('reveal-pre')
      return
    }
    // threshold 0: an element counts as "in view" as soon as its top edge enters, however tall it is
    io = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.target.toggleAttribute('data-in', e.isIntersecting)),
      { threshold: 0, rootMargin: '0px 0px -8% 0px' },
    )
    scan()
    root.classList.remove('reveal-pre')
    mo = new MutationObserver(() => {
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(scan)
    })
    mo.observe(document.querySelector('.VPContent') || document.body, { childList: true, subtree: true })
    // safety net: if nothing became visible after 2s, show everything instead of a blank page
    setTimeout(() => {
      if (!document.querySelector('[data-in]')) document.querySelectorAll('[data-reveal]').forEach((el) => el.setAttribute('data-in', ''))
    }, 2000)
  })
  watch(() => route.path, () => nextTick(scan))
  onBeforeUnmount(() => { io?.disconnect(); mo?.disconnect() })
}
