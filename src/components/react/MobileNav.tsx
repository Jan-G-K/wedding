import { useEffect, useState } from 'react'
import { Menu, X } from 'lucide-react'
import { motion, AnimatePresence } from 'motion/react'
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

  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : ''
    return () => {
      document.body.style.overflow = ''
    }
  }, [open])

  return (
    <div className="lg:hidden">
      <button
        type="button"
        className={
          light
            ? 'inline-flex items-center gap-2 rounded-md border border-white/25 px-3 py-2 text-sm text-[#f7f1e8]'
            : 'inline-flex items-center gap-2 rounded-md border border-line px-3 py-2 text-sm'
        }
        aria-expanded={open}
        aria-controls="mobile-nav-drawer"
        onClick={() => setOpen(true)}
      >
        <Menu className="size-4" aria-hidden />
        {menuLabel}
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            id="mobile-nav-drawer"
            className="fixed inset-0 z-50 flex flex-col bg-paper"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
          >
            <div className="flex h-16 items-center justify-between border-b border-line px-4">
              <span className="font-display text-lg">{monogram}</span>
              <button
                type="button"
                className="inline-flex items-center gap-2 rounded-md border border-line px-3 py-2 text-sm"
                onClick={() => setOpen(false)}
              >
                <X className="size-4" aria-hidden />
                {closeLabel}
              </button>
            </div>
            <nav className="flex flex-1 flex-col justify-center gap-2 px-6 pb-16">
              {items.map((item, index) => (
                <motion.a
                  key={item.href}
                  href={item.href}
                  className={
                    item.active
                      ? 'font-display text-3xl text-sage'
                      : 'font-display text-3xl text-ink hover:text-sage'
                  }
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.05 * index }}
                  onClick={() => setOpen(false)}
                  aria-current={item.active ? 'page' : undefined}
                >
                  {item.label}
                </motion.a>
              ))}
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
