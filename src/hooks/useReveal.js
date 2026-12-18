import { useEffect, useRef, useState } from 'react'

/**
 * Adds IntersectionObserver-based reveal animation to an element.
 * Returns a ref to attach to the target element.
 * When the element enters the viewport, the `in-view` class is added.
 */
export function useReveal(options = {}) {
  const ref = useRef(null)
  const [inView, setInView] = useState(false)

  useEffect(() => {
    const el = ref.current
    if (!el) return undefined

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true)
          observer.unobserve(entry.target)
        }
      },
      { threshold: 0.15, rootMargin: '0px 0px -40px 0px', ...options },
    )

    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  return { ref, inView }
}

/**
 * Applies reveal animation to all matching elements within a container.
 * Usage: attach the returned ref to a container, and add `reveal` class to children.
 * Re-runs whenever any value in `deps` changes (e.g. after async data loads).
 */
export function useRevealAll(containerRef, deps = []) {
  useEffect(() => {
    const container = containerRef.current
    if (!container) return undefined

    const elements = container.querySelectorAll('.reveal, .reveal-left, .reveal-right, .reveal-scale')
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('in-view')
            observer.unobserve(entry.target)
          }
        })
      },
      { threshold: 0.1, rootMargin: '0px 0px -30px 0px' },
    )

    elements.forEach((el) => {
      // Already visible on mount: reveal immediately
      const rect = el.getBoundingClientRect()
      if (rect.top < window.innerHeight && rect.bottom > 0) {
        el.classList.add('in-view')
      } else {
        observer.observe(el)
      }
    })
    return () => observer.disconnect()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [containerRef, ...deps])
}

/**
 * Animates a number counting up from 0 to the target value.
 */
export function useCountUp(target, duration = 1200, start = true) {
  const [value, setValue] = useState(0)

  useEffect(() => {
    if (!start || typeof target !== 'number') {
      setValue(target)
      return undefined
    }

    let raf
    const startTime = performance.now()
    const step = (now) => {
      const progress = Math.min((now - startTime) / duration, 1)
      const eased = 1 - Math.pow(1 - progress, 3) // ease-out cubic
      setValue(Math.round(target * eased))
      if (progress < 1) raf = requestAnimationFrame(step)
    }
    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
  }, [target, duration, start])

  return value
}
