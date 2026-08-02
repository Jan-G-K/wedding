import { motion, useScroll, useTransform } from 'motion/react'
import { useRef, type ReactNode } from 'react'

export function ParallaxHero({
  imageSrc,
  imageAlt,
  children,
}: {
  imageSrc: string
  imageAlt: string
  children: ReactNode
}) {
  const ref = useRef<HTMLElement>(null)
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start start', 'end start'],
  })
  const y = useTransform(scrollYProgress, [0, 1], ['0%', '20%'])
  const opacity = useTransform(scrollYProgress, [0, 0.8], [1, 0.35])

  return (
    <section ref={ref} className="relative isolate min-h-[92svh] overflow-hidden">
      <motion.div className="absolute inset-0 -z-20" style={{ y }}>
        <img
          src={imageSrc}
          alt={imageAlt}
          className="h-[120%] w-full object-cover"
          fetchPriority="high"
        />
      </motion.div>
      <div className="absolute inset-0 -z-10 bg-gradient-to-b from-ink/45 via-ink/35 to-paper" />
      <motion.div
        className="container-page relative grid min-h-[92svh] place-items-center py-24 text-center text-white"
        style={{ opacity }}
      >
        {children}
      </motion.div>
    </section>
  )
}
