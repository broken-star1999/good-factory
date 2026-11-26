import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { Maximize2, Minimize2 } from 'lucide-react'
import './display.css'

type WebKitDocument = Document & {
  webkitFullscreenElement?: Element | null
  webkitExitFullscreen?: () => Promise<void> | void
}

type WebKitElement = HTMLElement & {
  webkitRequestFullscreen?: () => Promise<void> | void
}

function isNativeFullscreen() {
  const page = document as WebKitDocument
  return Boolean(page.fullscreenElement ?? page.webkitFullscreenElement)
}

type ScrollAxis = 'vertical' | 'horizontal'

function touchScroller(from: Element, shell: HTMLElement, axis: ScrollAxis) {
  for (let element: Element | null = from; element; element = element.parentElement) {
    const style = getComputedStyle(element)
    const overflow = axis === 'vertical' ? style.overflowY : style.overflowX
    const canScroll = axis === 'vertical'
      ? element.scrollHeight > element.clientHeight
      : element.scrollWidth > element.clientWidth
    if (canScroll && (overflow === 'auto' || overflow === 'scroll')) return element
    if (element === shell || element.matches('dialog[open]')) break
  }
  return null
}

export function DisplayShell({ children }: { children: ReactNode }) {
  const scrollRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const shell = scrollRef.current
    if (!shell) return
    let touch: {
      from: Element
      x: number
      y: number
      axis?: ScrollAxis
      scroller?: Element | null
    } | undefined

    const start = (event: TouchEvent) => {
      touch = undefined
      if (event.touches.length !== 1 || !(event.target instanceof Element)) return
      if (getComputedStyle(shell).getPropertyValue('--display-rotated').trim() !== '1') return
      const finger = event.touches[0]
      touch = { from: event.target, x: finger.clientX, y: finger.clientY }
    }
    const move = (event: TouchEvent) => {
      if (!touch || event.touches.length !== 1) return
      const finger = event.touches[0]
      const dx = finger.clientX - touch.x
      const dy = finger.clientY - touch.y
      if (!touch.axis) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) < 7) return
        touch.axis = Math.abs(dx) >= Math.abs(dy) ? 'vertical' : 'horizontal'
        touch.scroller = touchScroller(touch.from, shell, touch.axis)
      }
      if (!touch.scroller) return
      // The clockwise transform maps screen x to -local y, and screen y to local x.
      if (touch.axis === 'vertical') touch.scroller.scrollTop += dx
      else touch.scroller.scrollLeft -= dy
      touch.x = finger.clientX
      touch.y = finger.clientY
      if (event.cancelable) event.preventDefault()
    }
    const end = () => { touch = undefined }

    shell.addEventListener('touchstart', start, { passive: true })
    shell.addEventListener('touchmove', move, { passive: false })
    shell.addEventListener('touchend', end)
    shell.addEventListener('touchcancel', end)
    return () => {
      shell.removeEventListener('touchstart', start)
      shell.removeEventListener('touchmove', move)
      shell.removeEventListener('touchend', end)
      shell.removeEventListener('touchcancel', end)
    }
  }, [])

  return <div className="display-shell">
    <div className="display-scroll" ref={scrollRef}>{children}</div>
  </div>
}

export function scrollDisplayToTop(behavior: ScrollBehavior = 'auto') {
  const options = { top: 0, left: 0, behavior }
  document.querySelector('.display-scroll')?.scrollTo(options)
  window.scrollTo(options)
}

export function FullscreenButton() {
  const [nativeFullscreen, setNativeFullscreen] = useState(isNativeFullscreen)
  const [pageFullscreen, setPageFullscreen] = useState(false)
  const fullscreen = nativeFullscreen || pageFullscreen

  useEffect(() => {
    const sync = () => {
      const active = isNativeFullscreen()
      setNativeFullscreen(active)
      if (active) setPageFullscreen(false)
    }
    document.addEventListener('fullscreenchange', sync)
    document.addEventListener('webkitfullscreenchange', sync)
    return () => {
      document.removeEventListener('fullscreenchange', sync)
      document.removeEventListener('webkitfullscreenchange', sync)
    }
  }, [])

  useEffect(() => {
    if (!pageFullscreen) return
    const root = document.documentElement
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !document.querySelector('dialog[open]')) {
        setPageFullscreen(false)
      }
    }
    root.classList.add('display-page-fullscreen')
    document.addEventListener('keydown', onKey)
    return () => {
      root.classList.remove('display-page-fullscreen')
      document.removeEventListener('keydown', onKey)
    }
  }, [pageFullscreen])

  const toggleFullscreen = async () => {
    const page = document as WebKitDocument
    if (isNativeFullscreen()) {
      const exit = page.exitFullscreen ?? page.webkitExitFullscreen
      try {
        await exit?.call(page)
      } catch {
        setNativeFullscreen(isNativeFullscreen())
      }
      return
    }
    if (pageFullscreen) {
      setPageFullscreen(false)
      return
    }
    const root = document.documentElement as WebKitElement
    const enter = root.requestFullscreen ?? root.webkitRequestFullscreen
    try {
      if (enter) {
        await enter.call(root)
        return
      }
    } catch {
      // Embedded browsers may provide the API while declining permission.
    }
    setPageFullscreen(true)
  }

  const label = fullscreen ? '退出全屏' : '全屏'
  const Icon = fullscreen ? Minimize2 : Maximize2
  return <button className="icon-button fullscreen-button" type="button" aria-label={label}
    aria-pressed={fullscreen} title={label} onClick={toggleFullscreen}>
    <Icon size={18} aria-hidden="true" />
  </button>
}
