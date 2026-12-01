import { useLayoutEffect } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)

/**
 * Page-wide entrance and scroll animations. Elements opt in with data attributes:
 *   data-hero            hero entrance, in DOM order
 *   data-reveal          fade and slide up when scrolled into view (staggered)
 *   data-timeline        container whose data-timeline-fill line draws on scroll
 *   data-timeline-step   badge that lights up when the line reaches it
 * Nothing runs when the visitor prefers reduced motion, so content stays visible.
 */
export function useScrollAnimations() {
  useLayoutEffect(() => {
    const mm = gsap.matchMedia()

    mm.add('(prefers-reduced-motion: no-preference)', () => {
      // CSS transitions are switched off while GSAP drives an element, then
      // restored by clearProps so that hover effects keep working.
      const clearProps = 'transform,opacity,visibility,transition'

      // Hero entrance
      gsap.set('[data-hero]', { transition: 'none' })
      gsap.from('[data-hero]', {
        autoAlpha: 0,
        y: 28,
        duration: 0.8,
        ease: 'power3.out',
        stagger: 0.12,
        delay: 0.1,
        clearProps,
      })

      // Scroll reveals
      gsap.set('[data-reveal]', { autoAlpha: 0, y: 40, transition: 'none' })
      ScrollTrigger.batch('[data-reveal]', {
        start: 'top 88%',
        once: true,
        onEnter: (elements) => {
          gsap.to(elements, {
            autoAlpha: 1,
            y: 0,
            duration: 0.7,
            ease: 'power3.out',
            stagger: 0.1,
            overwrite: true,
            clearProps,
          })
        },
      })

      // Process timeline: draw the line and light up each step
      const timeline = document.querySelector('[data-timeline]')
      if (!timeline) return

      gsap.fromTo(
        '[data-timeline-fill]',
        { scaleY: 0 },
        {
          scaleY: 1,
          ease: 'none',
          scrollTrigger: {
            trigger: timeline,
            start: 'top 60%',
            end: 'bottom 60%',
            scrub: 0.5,
          },
        }
      )

      const steps = gsap.utils.toArray<HTMLElement>('[data-timeline-step]')
      steps.forEach((step) => {
        step.dataset.active = 'false'
        ScrollTrigger.create({
          trigger: step,
          start: 'center 60%',
          onEnter: () => (step.dataset.active = 'true'),
          onLeaveBack: () => (step.dataset.active = 'false'),
        })
      })

      return () => steps.forEach((step) => delete step.dataset.active)
    })

    // Web fonts can shift the layout, so recalculate trigger positions
    document.fonts?.ready.then(() => ScrollTrigger.refresh())

    return () => mm.revert()
  }, [])
}
