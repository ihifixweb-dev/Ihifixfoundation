'use client'

import { usePathname } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { cn } from '@/lib/utils'

/** Selectors the runtime reveals (adds `.in`) once, as their top reaches 92% of the screen. */
const REVEAL = [
  '.reveal:not(.in)',
  '.reveal-scale:not(.in)',
  '.reveal-left:not(.in)',
  'main section h2:not(.in)',
  '.logo-strip:not(.in)',
  '.motif:not(.in)',
].join(', ')
const REVEAL_BLOCK = ['reveal', 'reveal-scale', 'reveal-left']

/**
 * Motion runtime for the Ihifix design flow (load → scroll → interact → rest). One pass per frame:
 * - adds `.in` to reveals, section h2s, the partner strip and report charts once they arrive (elements already
 *   passed during a fast scroll or a jump link are revealed straight away, so nothing is ever left hidden);
 * - gives sibling reveals a stagger index (`--i`);
 * - drives parallax (`data-parallax`, capped at 6% of the photo's height; hero photo at 18% of scroll);
 * - fills timelines (`data-timeline`, steps `data-step`) and lights each step as the line reaches it;
 * - moves the light inside `.spotlight` panels with the pointer.
 * Reduced motion: reveals are simple fades, timelines start complete, parallax is off.
 */
export function MotionRuntime() {
  const pathname = usePathname()

  useEffect(() => {
    const root = document.documentElement
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
    let queued = false

    const index = () => {
      document
        .querySelectorAll<HTMLElement>(REVEAL_BLOCK.map((c) => `.${c}:not([data-i])`).join(', '))
        .forEach((el) => {
          const sibs = el.parentElement
            ? Array.from(el.parentElement.children).filter((c) => REVEAL_BLOCK.some((k) => c.classList.contains(k)))
            : []
          el.dataset.i = String(Math.max(sibs.indexOf(el), 0))
          el.style.setProperty('--i', el.dataset.i)
        })
    }

    const frame = () => {
      queued = false
      const y = window.scrollY
      const vh = window.innerHeight
      if (y > 24) root.setAttribute('data-scrolled', '')
      else root.removeAttribute('data-scrolled')

      const limit = vh * 0.92
      document.querySelectorAll<HTMLElement>(REVEAL).forEach((el) => {
        const r = el.getBoundingClientRect()
        if ((r.width || r.height) && r.top < limit) el.classList.add('in')
      })

      if (reduced) return

      const bg = document.querySelector<HTMLElement>('.hero-bg')
      if (bg && y < vh * 1.2) bg.style.setProperty('--hero-shift', `${Math.round(y * 0.18)}px`)

      document.querySelectorAll<HTMLElement>('[data-parallax]').forEach((el) => {
        const r = el.getBoundingClientRect()
        if (r.bottom < -200 || r.top > vh + 200) return
        const speed = Number(el.dataset.parallax) || 0.1
        const cap = r.height * 0.06
        const shift = Math.max(-cap, Math.min(cap, -(r.top + r.height / 2 - vh / 2) * speed))
        el.style.setProperty('--shift', `${shift.toFixed(1)}px`)
      })

      document.querySelectorAll<HTMLElement>('[data-timeline]').forEach((el) => {
        const r = el.getBoundingClientRect()
        const steps = Array.from(el.querySelectorAll<HTMLElement>(':scope > [data-step]'))
        const row = el.classList.contains('timeline-row') && window.innerWidth >= 1100
        if (row) {
          // Horizontal: the line sweeps across as the list scrolls up through the screen.
          const p = Math.max(0, Math.min(1, (vh * 0.85 - r.top) / (vh * 0.45)))
          el.style.setProperty('--p', p.toFixed(3))
          steps.forEach((s, i) => s.classList.toggle('lit', p >= i / Math.max(steps.length - 1, 1) - 0.02))
        } else {
          // The reading line sits at 62% of the screen, then slides to the bottom edge as the page runs out of
          // scroll, so a timeline near the end of a page can always finish.
          const left = document.documentElement.scrollHeight - (y + vh)
          const line = Math.max(vh * 0.62, vh - Math.max(left, 0) - 24)
          const p = Math.max(0, Math.min(1, (line - (r.top + 30)) / Math.max(r.height - 60, 1)))
          el.style.setProperty('--p', p.toFixed(3))
          steps.forEach((s) => s.classList.toggle('lit', s.getBoundingClientRect().top + 28 <= line))
        }
      })
    }

    const queue = () => {
      if (!queued) {
        queued = true
        requestAnimationFrame(frame)
      }
    }
    const onPointer = (e: PointerEvent) => {
      const el = (e.target as Element | null)?.closest<HTMLElement>('.spotlight')
      if (!el) return
      const r = el.getBoundingClientRect()
      el.style.setProperty('--mx', `${e.clientX - r.left}px`)
      el.style.setProperty('--my', `${e.clientY - r.top}px`)
    }

    index()
    frame()
    addEventListener('scroll', queue, { passive: true })
    addEventListener('resize', queue)
    addEventListener('hashchange', queue)
    if (!reduced) addEventListener('pointermove', onPointer, { passive: true })
    const late = [setTimeout(() => (index(), queue()), 120), setTimeout(queue, 600)]
    return () => {
      removeEventListener('scroll', queue)
      removeEventListener('resize', queue)
      removeEventListener('hashchange', queue)
      removeEventListener('pointermove', onPointer)
      late.forEach(clearTimeout)
    }
  }, [pathname])

  return null
}

type RevealProps = {
  children: React.ReactNode
  className?: string
  /** up: fade up 36px (default) · scale: fade up 28px from 97% (images, panels, forms) · left: from 32px left (rows) */
  variant?: 'up' | 'scale' | 'left'
  as?: 'div' | 'li' | 'article' | 'figure' | 'aside'
}

/** A block that plays its entrance once as it enters the screen (driven by MotionRuntime). */
export function Reveal({ children, className, variant = 'up', as: Tag = 'div' }: RevealProps) {
  const cls = variant === 'scale' ? 'reveal-scale' : variant === 'left' ? 'reveal-left' : 'reveal'
  return <Tag className={cn(cls, className)}>{children}</Tag>
}

function useInView<T extends Element>(threshold = 0.15) {
  const ref = useRef<T>(null)
  const [inView, setInView] = useState(false)

  useEffect(() => {
    const node = ref.current
    if (!node) return
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true)
          observer.disconnect()
        }
      },
      { threshold, rootMargin: '0px 0px -8% 0px' },
    )
    observer.observe(node)
    return () => observer.disconnect()
  }, [threshold])

  return { ref, inView }
}

function parseValue(value: string) {
  const match = value.match(/^([^\d]*)([\d,.]+)(.*)$/)
  if (!match) return null
  const [, prefix, num, suffix] = match
  const target = Number(num.replace(/,/g, ''))
  if (Number.isNaN(target)) return null
  return { prefix, target, suffix, decimals: num.includes('.') ? num.split('.')[1].length : 0 }
}

export function CountUp({ value, className }: { value: string; className?: string }) {
  const parsed = parseValue(value)
  const { ref, inView } = useInView<HTMLSpanElement>(0.4)
  const [current, setCurrent] = useState<number | null>(null)

  useEffect(() => {
    if (!inView || !parsed) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setCurrent(parsed.target)
      return
    }
    const duration = 1800
    const start = performance.now()
    let frame = 0
    const tick = (now: number) => {
      const t = Math.min((now - start) / duration, 1)
      // Exponential ease-out: quick start, long settle.
      const eased = t === 1 ? 1 : 1 - Math.pow(2, -10 * t)
      setCurrent(parsed.target * eased)
      if (t < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
    // parsed is derived from value; depending on value keeps the effect stable
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inView, value])

  if (!parsed) return <span className={className}>{value}</span>

  // Before it scrolls into view (and without JS) show the real figure, never a zero.
  const display =
    current === null
      ? value.slice(parsed.prefix.length, value.length - parsed.suffix.length)
      : current.toLocaleString('en-US', {
          minimumFractionDigits: parsed.decimals,
          maximumFractionDigits: parsed.decimals,
        })

  return (
    <span ref={ref} className={cn('tabular-nums', className)}>
      <span className="sr-only">{value}</span>
      <span aria-hidden="true">
        {parsed.prefix}
        {display}
        {parsed.suffix}
      </span>
    </span>
  )
}
