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
      <p className="mb-4 text-sm uppercase tracking-[0.2em] text-ink-muted">
        {labels.label}
      </p>
      <div className="grid grid-cols-4 gap-3 sm:gap-6">
        {items.map((item) => (
          <motion.div
            key={item.label}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className="rounded-lg border border-line bg-white/70 px-2 py-4 backdrop-blur"
          >
            <div className="font-display text-3xl text-ink sm:text-4xl">
              {String(item.value).padStart(2, '0')}
            </div>
            <div className="mt-1 text-xs uppercase tracking-wide text-ink-muted">
              {item.label}
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  )
}
