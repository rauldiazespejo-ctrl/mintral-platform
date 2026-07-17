import { useState, useEffect, useRef } from 'react'

interface UseCountUpOptions {
  start?: number
  end: number
  duration?: number
  decimals?: number
  prefix?: string
  suffix?: string
  separator?: string
  enabled?: boolean
}

export function useCountUp({
  start = 0,
  end,
  duration = 1000,
  decimals = 0,
  prefix = '',
  suffix = '',
  separator = '.',
  enabled = true,
}: UseCountUpOptions) {
  const [value, setValue] = useState(enabled ? start : end)
  const startTimeRef = useRef<number | null>(null)
  const rafRef = useRef<number | null>(null)

  useEffect(() => {
    if (!enabled) return

    const animate = (timestamp: number) => {
      if (!startTimeRef.current) startTimeRef.current = timestamp
      const progress = Math.min((timestamp - startTimeRef.current) / duration, 1)
      const eased = 1 - Math.pow(1 - progress, 4)
      const current = start + (end - start) * eased
      setValue(current)
      if (progress < 1) {
        rafRef.current = requestAnimationFrame(animate)
      }
    }

    startTimeRef.current = null
    rafRef.current = requestAnimationFrame(animate)

    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current)
    }
  }, [start, end, duration, enabled])

  const formatNumber = (num: number): string => {
    const fixed = num.toFixed(decimals)
    const parts = fixed.split('.')
    const integerPart = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, separator)
    const decimalPart = decimals > 0 ? `,${parts[1]}` : ''
    return `${prefix}${integerPart}${decimalPart}${suffix}`
  }

  return formatNumber(enabled ? value : end)
}

export function useInView(options?: IntersectionObserverInit) {
  const ref = useRef<HTMLDivElement>(null)
  const [isInView, setIsInView] = useState(false)

  const root = options?.root
  const rootMargin = options?.rootMargin
  const threshold = options?.threshold
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsInView(true)
          observer.disconnect()
        }
      },
      { root, rootMargin, threshold: threshold ?? 0.1 }
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [root, rootMargin, threshold])

  return { ref, isInView }
}
