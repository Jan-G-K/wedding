import * as DialogPrimitive from '@radix-ui/react-dialog'
import { X } from 'lucide-react'
import type { ReactNode } from 'react'

export function Dialog({
  open,
  onOpenChange,
  title,
  children,
  actions,
  className,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  children: ReactNode
  actions?: ReactNode
  className?: string
}) {
  const close = (
    <DialogPrimitive.Close
      className="inline-flex size-11 shrink-0 items-center justify-center rounded-md hover:bg-paper-warm"
      aria-label="Close"
    >
      <X className="size-6" />
    </DialogPrimitive.Close>
  )
  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-ink/60 backdrop-blur-sm" />
        <DialogPrimitive.Content className={`fixed left-1/2 top-1/2 z-50 w-[min(900px,92vw)] -translate-x-1/2 -translate-y-1/2 rounded-xl bg-paper p-4 shadow-xl focus:outline-none${className ? ` ${className}` : ''}`}>
          <div className="mb-3 flex items-center justify-between gap-4">
            <DialogPrimitive.Title className="font-display text-xl">
              {title}
            </DialogPrimitive.Title>
            {actions ? (
              <div className="flex shrink-0 items-center gap-1">
                {actions}
                {close}
              </div>
            ) : (
              close
            )}
          </div>
          {children}
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  )
}
