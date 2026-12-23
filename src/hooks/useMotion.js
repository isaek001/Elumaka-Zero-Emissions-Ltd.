import { useEffect, useLayoutEffect, useRef, useState } from 'react'

export function prefersReducedMotion() {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

/**
 * Plays the entrance of every `[data-reveal]` element inside the container the
 * first time it is scrolled into view, including ones that mount after data
 * loads. Elements are only hidden once this hook is running, so the page stays
 * readable without it.
 */
export function useScrollReveal(containerRef) {
  useLayoutEffect(() => {
    const container = containerRef.current
    if (!container || prefersReducedMotion() || !('IntersectionObserver' in window)) return undefined
    container.classList.add('reveal-ready')

    const seen = new WeakSet()
    const visible = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return
          entry.target.classList.add('is-revealed')
          visible.unobserve(entry.target)
        })
      },
      { threshold: 0.12, rootMargin: '0px 0px -8% 0px' },
    )
    const scan = () => {
      container.querySelectorAll('[data-reveal]').forEach((element) => {
        if (seen.has(element)) return
        seen.add(element)
        visible.observe(element)
      })
    }
    scan()
    const mounted = new MutationObserver(scan)
    mounted.observe(container, { childList: true, subtree: true })
    return () => {
      visible.disconnect()
      mounted.disconnect()
      container.classList.remove('reveal-ready')
    }
  }, [containerRef])
}

/** Eases from the previously shown number to the new one. */
export function useTweenedNumber(target, duration = 500, from = target) {
  const [value, setValue] = useState(from)
  const current = useRef(from)

  useEffect(() => {
    const start = current.current
    if (start === target) return undefined
    if (prefersReducedMotion() || document.hidden) {
      current.current = target
      setValue(target)
      return undefined
    }
    let frame
    const startedAt = performance.now()
    const step = (now) => {
      const progress = Math.min((now - startedAt) / duration, 1)
      const next = progress === 1 ? target : start + (target - start) * (1 - (1 - progress) ** 3)
      current.current = next
      setValue(next)
      if (progress < 1) frame = requestAnimationFrame(step)
    }
    frame = requestAnimationFrame(step)
    return () => cancelAnimationFrame(frame)
  }, [target, duration])

  return value
}
