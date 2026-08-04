import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { Menu, X } from 'lucide-react'
import { motion, AnimatePresence, useReducedMotion } from 'motion/react'
import type { Lang } from '@/lib/site'

type NavItem = { href: string; label: string; active?: boolean }

export function MobileNav({
  items,
  menuLabel,
  closeLabel,
  monogram,
  light = false,
}: {
  lang: Lang
  items: NavItem[]
  menuLabel: string
  closeLabel: string
  monogram: string
  light?: boolean
}) {
  const [open, setOpen] = useState(false)
  const [mounted, setMounted] = useState(false)
  const reduceMotion = useReducedMotion()

  useEffect(() => {
    setMounted(true)
  }, [])

  useEffect(() => {
    if (!open) return
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  const drawer =
    mounted &&
    createPortal(
      <AnimatePresence>
        {open && (
          <motion.div
            id="mobile-nav-drawer"
            role="dialog"
            aria-modal="true"
            aria-label={menuLabel}
            className="fixed inset-0 z-[100] flex flex-col"
            initial={reduceMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={reduceMotion ? undefined : { opacity: 0 }}
            transition={{ duration: reduceMotion ? 0 : 0.2 }}
          >
            <div
              className="absolute inset-0 bg-[#f7f1e8]"
              style={{
                backgroundImage:
                  'radial-gradient(ellipse 80% 50% at 10% 0%, rgba(95,111,82,0.12), transparent 55%), radial-gradient(ellipse 70% 45% at 100% 100%, rgba(166,124,82,0.1), transparent 50%)',
              }}
              aria-hidden
            />

            <div className="relative flex h-16 shrink-0 items-center justify-between border-b border-[#e7e2d9] bg-[#faf8f5]/95 px-4 shadow-sm backdrop-blur-sm">
              <span className="font-display text-lg tracking-wide text-[#1c1917]">{monogram}</span>
              <button
                type="button"
                className="inline-flex min-h-11 items-center gap-2 rounded-full border border-[#e7e2d9] bg-white px-4 py-2.5 text-base font-medium text-[#1c1917] shadow-sm"
                onClick={() => setOpen(false)}
              >
                <X className="size-5" aria-hidden />
                {closeLabel}
              </button>
            </div>

            <nav className="relative flex flex-1 flex-col gap-1 overflow-y-auto px-5 py-8">
              {items.map((item, index) => (
                <motion.a
                  key={item.href}
                  href={item.href}
                  className={
                    item.active
                      ? 'rounded-2xl bg-[#5f6f52]/12 px-4 py-3.5 font-display text-2xl text-[#4a5740] sm:text-3xl'
                      : 'rounded-2xl px-4 py-3.5 font-display text-2xl text-[#1c1917] transition-colors hover:bg-[#5f6f52]/8 hover:text-[#4a5740] sm:text-3xl'
                  }
                  initial={reduceMotion ? false : { opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    delay: reduceMotion ? 0 : 0.04 * index,
                    duration: reduceMotion ? 0 : 0.22,
                  }}
                  onClick={() => setOpen(false)}
                  aria-current={item.active ? 'page' : undefined}
                >
                  {item.label}
                </motion.a>
              ))}
            </nav>
          </motion.div>
        )}
      </AnimatePresence>,
      document.body,
    )

  return (
    <div className="xl:hidden">
      <button
        type="button"
        className={
          light
            ? 'inline-flex min-h-11 items-center gap-2 rounded-full border border-white/30 bg-white/10 px-4 py-2.5 text-base text-[#f7f1e8] backdrop-blur-sm'
            : 'inline-flex min-h-11 items-center gap-2 rounded-full border border-line bg-white/80 px-4 py-2.5 text-base text-ink shadow-sm'
        }
        aria-expanded={open}
        aria-controls="mobile-nav-drawer"
        onClick={() => setOpen(true)}
      >
        <Menu className="size-5" aria-hidden />
        {menuLabel}
      </button>
      {drawer}
    </div>
  )
}
