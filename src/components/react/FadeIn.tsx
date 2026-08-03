import { motion } from 'motion/react'
import { useEffect, useState, type ReactNode } from 'react'

export function FadeIn({
  children,
  className = '',
  delay = 0,
}: {
  children: ReactNode
  className?: string
  delay?: number
}) {
  const [canAnimate, setCanAnimate] = useState(false)

  useEffect(() => {
    setCanAnimate(true)
  }, [])

  // SSR + failed hydration: stay visible. Only fade after React mounts.
  if (!canAnimate) {
    return <div className={className}>{children}</div>
  }

  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ duration: 0.55, delay, ease: 'easeOut' }}
    >
      {children}
    </motion.div>
  )
}
