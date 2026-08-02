import { useEffect, useState } from 'react'
import { motion } from 'motion/react'

type Labels = {
  days: string
  hours: string
  minutes: string
  seconds: string
  label: string
}

function getParts(target: number) {
  const diff = Math.max(0, target - Date.now())
  const days = Math.floor(diff / 86_400_000)
  const hours = Math.floor((diff % 86_400_000) / 3_600_000)
  const minutes = Math.floor((diff % 3_600_000) / 60_000)
  const seconds = Math.floor((diff % 60_000) / 1000)
  return { days, hours, minutes, seconds }
}

export function Countdown({
  targetIso,
  labels,
}: {
  targetIso: string
  labels: Labels
}) {
  const target = new Date(targetIso).getTime()
  const [parts, setParts] = useState(() => getParts(target))

  useEffect(() => {
    const id = window.setInterval(() => setParts(getParts(target)), 1000)
    return () => window.clearInterval(id)
  }, [target])

  const items = [
    { value: parts.days, label: labels.days },
    { value: parts.hours, label: labels.hours },
    { value: parts.minutes, label: labels.minutes },
    { value: parts.seconds, label: labels.seconds },
  ]

  return (
    <div className="text-center">
      <p className="mb-8 text-xs uppercase tracking-[0.28em] text-sage">
        {labels.label}
      </p>
      <div className="mx-auto grid max-w-xl grid-cols-4 gap-2 sm:gap-4">
        {items.map((item, index) => (
          <motion.div
            key={item.label}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.06, duration: 0.45 }}
            className="relative px-1 py-2"
          >
            <div className="font-display text-4xl tracking-tight text-ink sm:text-5xl">
              {String(item.value).padStart(2, '0')}
            </div>
            <div className="mt-2 text-[0.65rem] uppercase tracking-[0.18em] text-ink-muted sm:text-xs">
              {item.label}
            </div>
            {index < items.length - 1 && (
              <span
                className="absolute -right-1 top-3 hidden text-gold-soft/70 sm:block"
                aria-hidden
              >
                ·
              </span>
            )}
          </motion.div>
        ))}
      </div>
    </div>
  )
}
