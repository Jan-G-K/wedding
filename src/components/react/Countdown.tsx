import { useEffect, useState } from 'react'
import { motion, useReducedMotion } from 'motion/react'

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
  const reduceMotion = useReducedMotion()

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
    <div className="countdown text-center">
      <p className="text-kicker mb-6 text-sage-dark sm:mb-8">{labels.label}</p>
      <div className="countdown__grid mx-auto grid max-w-2xl grid-cols-4 gap-1 sm:gap-3">
        {items.map((item, index) => (
          <motion.div
            key={item.label}
            initial={reduceMotion ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
              delay: reduceMotion ? 0 : index * 0.07,
              duration: reduceMotion ? 0 : 0.5,
            }}
            className="countdown__cell relative px-1 py-3 sm:px-2 sm:py-4"
          >
            <div className="font-display text-[clamp(1.85rem,7vw,3.25rem)] leading-none tracking-tight text-ink">
              {String(item.value).padStart(2, '0')}
            </div>
            <div className="mt-2 text-[0.7rem] uppercase tracking-[0.16em] text-ink-muted sm:mt-2.5 sm:text-[0.78rem]">
              {item.label}
            </div>
            {index < items.length - 1 && (
              <span className="countdown__sep" aria-hidden>
                ·
              </span>
            )}
          </motion.div>
        ))}
      </div>

      <style>{`
        .countdown__sep {
          display: none;
          position: absolute;
          right: -0.35rem;
          top: 0.85rem;
          color: color-mix(in srgb, var(--color-gold-soft) 70%, transparent);
          font-size: 1.1rem;
          line-height: 1;
        }

        @media (min-width: 640px) {
          .countdown__sep {
            display: block;
            right: -0.2rem;
            top: 1.15rem;
          }
        }
      `}</style>
    </div>
  )
}
