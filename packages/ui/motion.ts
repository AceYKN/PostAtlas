import { useLayoutEffect, useRef } from 'react'
import { flushSync } from 'react-dom'

const motionAllowed = () => window.matchMedia('(prefers-reduced-motion: no-preference)').matches
const easing = 'cubic-bezier(.18,.8,.2,1)'

// Keep the marker anchored to a real button, even when translated labels resize or scroll.
export function useMarker(active: string) {
  const marker = useRef<HTMLSpanElement>(null)
  const previous = useRef<HTMLElement | null>(null)
  useLayoutEffect(() => {
    const bar = marker.current
    const before = previous.current
    const after = bar?.parentElement
    previous.current = after ?? null
    if (!bar || !before?.isConnected || !after || before === after || !motionAllowed() || !bar.animate)
      return
    const a = before.getBoundingClientRect(),
      b = after.getBoundingClientRect()
    if (!b.width) return
    bar.animate(
      [
        { transform: 'translateX(' + (a.left - b.left) + 'px) scaleX(' + a.width / b.width + ')' },
        { transform: 'none' },
      ],
      { duration: 290, easing },
    )
  }, [active])
  return marker
}

export function swapMotion(button: HTMLButtonElement) {
  if (!motionAllowed() || !button.animate) return
  const slots = button.parentElement?.querySelectorAll('.country .selected')
  if (!slots || slots.length !== 2) return
  slots.forEach((slot, i) => {
    slot.getAnimations().forEach((a) => a.cancel())
    const offset = Math.min(slot.clientWidth * 0.45, 68) * (i === 0 ? 1 : -1)
    slot.animate(
      [
        { transform: 'translateX(' + offset + 'px)', opacity: 0.1 },
        { transform: 'translateX(' + -offset * 0.04 + 'px)', opacity: 1, offset: 0.7 },
        { transform: 'none' },
      ],
      { duration: 340, easing },
    )
  })
  const arrows = button.querySelector('svg')
  arrows?.getAnimations().forEach((a) => a.cancel())
  arrows?.animate([{ transform: 'rotate(0)' }, { transform: 'rotate(180deg)' }], {
    duration: 320,
    easing,
  })
}

export function revealTheme(button: HTMLButtonElement, apply: () => void) {
  if (!motionAllowed() || !document.startViewTransition) return apply()
  const { left, top, width, height } = button.getBoundingClientRect()
  const x = left + width / 2,
    y = top + height / 2
  const style = document.documentElement.style
  style.setProperty('--origin', x + 'px ' + y + 'px')
  style.setProperty(
    '--radius',
    Math.ceil(Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))) + 'px',
  )
  document.startViewTransition(() => flushSync(apply))
}
