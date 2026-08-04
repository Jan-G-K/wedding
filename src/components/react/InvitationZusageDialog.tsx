import { useEffect, useId, useRef, useState, type FormEvent } from 'react'
import { Button } from './ui/button'
import { Input } from './ui/input'
import { Textarea } from './ui/textarea'
import { Label } from './ui/label'
import type { Lang } from '@/lib/site'

export type AttendanceChoice = 'ceremony' | 'party' | 'both'

type Labels = {
  open: string
  openUpdate: string
  close: string
  statusDone: string
  title: string
  intro: string
  attendanceLegend: string
  ceremony: string
  party: string
  both: string
  guests: string
  guestsHint: string
  dietary: string
  message: string
  submit: string
  update: string
  success: string
  successUpdate: string
  error: string
  unavailable: string
  tooManyGuests: string
}

type InitialValues = {
  attendingCeremony: boolean
  attendingReception: boolean
  guestCount: number
  dietaryNotes: string
  message: string
  alreadySubmitted: boolean
}

function attendanceFromFlags(
  ceremony: boolean,
  party: boolean,
): AttendanceChoice {
  if (ceremony && party) return 'both'
  if (party && !ceremony) return 'party'
  return 'ceremony'
}

function flagsFromAttendance(choice: AttendanceChoice) {
  if (choice === 'both') return { attending_ceremony: true, attending_reception: true }
  if (choice === 'party') return { attending_ceremony: false, attending_reception: true }
  return { attending_ceremony: true, attending_reception: false }
}

export function InvitationZusageDialog({
  invitationId,
  maxGuests,
  lang,
  labels,
  initial,
}: {
  invitationId: string
  maxGuests: number
  lang: Lang
  labels: Labels
  initial: InitialValues
}) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  const [open, setOpen] = useState(false)
  const [status, setStatus] = useState<
    'idle' | 'loading' | 'success' | 'error' | 'unavailable' | 'too_many'
  >('idle')
  const [submitted, setSubmitted] = useState(initial.alreadySubmitted)
  const [wasUpdate, setWasUpdate] = useState(false)
  const [attendance, setAttendance] = useState<AttendanceChoice>(() =>
    attendanceFromFlags(initial.attendingCeremony, initial.attendingReception),
  )

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])

  function close() {
    setOpen(false)
    if (status !== 'success') setStatus('idle')
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const guestCount = Number(form.get('guests') || 1)

    if (!Number.isFinite(guestCount) || guestCount < 1 || guestCount > maxGuests) {
      setStatus('too_many')
      return
    }

    setStatus('loading')
    const attendanceFlags = flagsFromAttendance(attendance)

    try {
      const res = await fetch(`/api/invitation/${invitationId}/zusage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...attendanceFlags,
          guest_count: guestCount,
          dietary_notes: String(form.get('dietary') || ''),
          message: String(form.get('message') || ''),
          language: lang,
        }),
      })

      if (res.status === 503) {
        setStatus('unavailable')
        return
      }
      if (res.status === 400) {
        setStatus('too_many')
        return
      }
      if (!res.ok) {
        setStatus('error')
        return
      }
      setWasUpdate(submitted)
      setSubmitted(true)
      setStatus('success')
    } catch {
      setStatus('error')
    }
  }

  return (
    <div className="invitation-rsvp no-print">
      {submitted && (
        <p className="invitation-rsvp__done" role="status">
          {labels.statusDone}
        </p>
      )}
      <button type="button" className="invitation-seal" onClick={() => setOpen(true)}>
        <span className="invitation-seal__ring" aria-hidden="true" />
        <span className="invitation-seal__label">
          {submitted ? labels.openUpdate : labels.open}
        </span>
      </button>

      <dialog
        ref={dialogRef}
        className="invitation-dialog"
        aria-labelledby={titleId}
        onClose={close}
        onClick={(event) => {
          if (event.target === dialogRef.current) close()
        }}
      >
        <div className="invitation-dialog__panel">
          <div className="invitation-dialog__ornament" aria-hidden="true" />
          <form className="invitation-dialog__form" onSubmit={onSubmit} noValidate>
            <header className="space-y-2 text-center">
              <h2 id={titleId} className="font-display text-3xl text-ink">
                {labels.title}
              </h2>
              <p className="text-base leading-relaxed text-ink-muted">{labels.intro}</p>
            </header>

            <fieldset className="space-y-3">
              <legend className="text-base font-medium text-[#3d2c2e]">
                {labels.attendanceLegend}
              </legend>
              {(
                [
                  ['ceremony', labels.ceremony],
                  ['party', labels.party],
                  ['both', labels.both],
                ] as const
              ).map(([value, label]) => (
                <label key={value} className="invitation-check">
                  <input
                    type="radio"
                    name="attendance"
                    value={value}
                    className="size-5 accent-[var(--inv-blush-deep)]"
                    checked={attendance === value}
                    onChange={() => setAttendance(value)}
                    required
                  />
                  {label}
                </label>
              ))}
            </fieldset>

            <div className="space-y-2">
              <Label htmlFor="inv-guests">{labels.guests}</Label>
              <Input
                id="inv-guests"
                name="guests"
                type="number"
                min={1}
                max={maxGuests}
                defaultValue={Math.min(Math.max(initial.guestCount, 1), maxGuests)}
                required
                className="min-h-12 text-base"
              />
              <p className="text-sm text-ink-muted">{labels.guestsHint}</p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="inv-dietary">{labels.dietary}</Label>
              <Input
                id="inv-dietary"
                name="dietary"
                defaultValue={initial.dietaryNotes}
                className="min-h-12 text-base"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="inv-message">{labels.message}</Label>
              <Textarea
                id="inv-message"
                name="message"
                rows={3}
                defaultValue={initial.message}
                className="text-base"
              />
            </div>

            {status === 'success' && (
              <p className="invitation-dialog__success" role="status" aria-live="polite">
                {wasUpdate ? labels.successUpdate : labels.success}
              </p>
            )}

            {(status === 'error' || status === 'unavailable' || status === 'too_many') && (
              <p className="text-base text-red-700" role="alert" aria-live="assertive">
                {status === 'unavailable'
                  ? labels.unavailable
                  : status === 'too_many'
                    ? labels.tooManyGuests
                    : labels.error}
              </p>
            )}

            <div className="invitation-dialog__actions">
              <Button type="button" variant="ghost" className="min-h-12" onClick={close}>
                {labels.close}
              </Button>
              <Button type="submit" disabled={status === 'loading'} className="min-h-12">
                {submitted ? labels.update : labels.submit}
              </Button>
            </div>
          </form>
        </div>
      </dialog>
    </div>
  )
}
