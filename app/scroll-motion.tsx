'use client'

import { useEffect } from 'react'

export function ScrollMotion() {
  useEffect(() => {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const targets = document.querySelectorAll<HTMLElement>('[data-scroll-reveal]')
    let observer: IntersectionObserver | undefined

    if (!reducedMotion && 'IntersectionObserver' in window) {
      observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (!entry.isIntersecting) return
            entry.target.classList.add('is-visible')
            observer?.unobserve(entry.target)
          })
        },
        { threshold: 0.12, rootMargin: '0px 0px -48px 0px' },
      )

      targets.forEach((target) => {
        if (target.getBoundingClientRect().top < window.innerHeight * 0.92) {
          target.classList.add('is-visible')
        } else {
          observer?.observe(target)
        }
      })
      document.documentElement.classList.add('scroll-reveal-ready')
    }

    let animationFrame = 0
    const updateProgress = () => {
      if (animationFrame) return
      animationFrame = window.requestAnimationFrame(() => {
        animationFrame = 0
        const maxScroll = document.documentElement.scrollHeight - window.innerHeight
        const progress = maxScroll > 0 ? Math.min(1, Math.max(0, window.scrollY / maxScroll)) : 0
        document.documentElement.style.setProperty('--scroll-progress', String(progress))
      })
    }

    updateProgress()
    window.addEventListener('scroll', updateProgress, { passive: true })
    window.addEventListener('resize', updateProgress, { passive: true })

    return () => {
      observer?.disconnect()
      document.documentElement.classList.remove('scroll-reveal-ready')
      document.documentElement.style.removeProperty('--scroll-progress')
      if (animationFrame) window.cancelAnimationFrame(animationFrame)
      window.removeEventListener('scroll', updateProgress)
      window.removeEventListener('resize', updateProgress)
    }
  }, [])

  return <div className="scroll-progress" aria-hidden="true" />
}
