import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import Lenis from 'lenis'

const NO_SMOOTH_SCROLL_ROUTES = [
  '/login',
  '/signup',
  '/forgot-password',
  '/reset-password',
]

/**
 * SmoothScroll
 * Industry-standard Lenis smooth scrolling engine for desktop wheel smoothing.
 * Completely disables on auth pages to guarantee 100% native mobile touch scrolling.
 */
export default function SmoothScroll() {
  const location = useLocation()
  const isAuthPage = NO_SMOOTH_SCROLL_ROUTES.includes(location.pathname)

  useEffect(() => {
    // Disable Lenis completely on auth pages so mobile forms scroll 100% natively without touch event interception
    if (isAuthPage) {
      if (window.lenis) {
        window.lenis.destroy()
        delete window.lenis
      }
      document.documentElement.classList.remove('lenis', 'lenis-smooth', 'lenis-stopped', 'lenis-scrolling')
      return
    }

    // Instantiate Lenis for luxury desktop mouse wheel smoothing
    const lenis = new Lenis({
      duration: 1.25,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      orientation: 'vertical',
      gestureOrientation: 'vertical',
      smoothWheel: true,
      wheelMultiplier: 0.95,
      touchMultiplier: 0, // Never hijack native touch gestures on mobile/tablets
      syncTouch: false,
      infinite: false,
      prevent: (node) => node?.closest?.('.wm-voice-panel, [data-lenis-prevent]') !== null,
      allowNestedScroll: true,
    })

    window.lenis = lenis

    function raf(time) {
      lenis.raf(time)
      requestAnimationFrame(raf)
    }

    const rafId = requestAnimationFrame(raf)

    return () => {
      cancelAnimationFrame(rafId)
      lenis.destroy()
      delete window.lenis
      document.documentElement.classList.remove('lenis', 'lenis-smooth', 'lenis-stopped', 'lenis-scrolling')
    }
  }, [isAuthPage])

  // Instantly scroll to top on page navigation without lag
  useEffect(() => {
    if (window.lenis) {
      window.lenis.scrollTo(0, { immediate: true })
    } else {
      window.scrollTo(0, 0)
    }
  }, [location.pathname])

  return null
}
