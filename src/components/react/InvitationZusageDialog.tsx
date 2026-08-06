import { useEffect, useId, useRef, useState, type FormEvent } from 'react'
import { Button } from './ui/button'
import { Input } from './ui/input'
import { Textarea } from './ui/textarea'
import { Label } from './ui/label'
import type { Lang } from '@/lib/site'

export type AttendanceChoice = 'ceremony' | 'party' | 'both' | 'none'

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
  notAttending: string
  guests: string
  guestsHint: string
  message: string
  submit: string
  update: string
  success: string
  successUpdate: string
  successPopupTitle: string
  successPopupReminder: string
  successPopupWebsite: string
  error: string
  unavailable: string
  tooManyGuests: string
  tooManyGuestsContact: string
  contactLink: string
}

type InitialValues = {
  notAttending: boolean
  attendingCeremony: boolean
  attendingReception: boolean
  guestCount: number
  message: string
  alreadySubmitted: boolean
}

function attendanceFromInitial(initial: InitialValues): AttendanceChoice {
  if (initial.notAttending) return 'none'
  if (initial.attendingCeremony && initial.attendingReception) return 'both'
  if (initial.attendingReception && !initial.attendingCeremony) return 'party'
  return 'ceremony'
}

function flagsFromAttendance(choice: AttendanceChoice) {
  if (choice === 'none') {
    return { attending_ceremony: false, attending_reception: false, not_attending: true }
  }
  if (choice === 'both') {
    return { attending_ceremony: true, attending_reception: true, not_attending: false }
  }
  if (choice === 'party') {
    return { attending_ceremony: false, attending_reception: true, not_attending: false }
  }
  return { attending_ceremony: true, attending_reception: false, not_attending: false }
}

function parseGuestCount(value: string) {
  const n = Number(value)
  return Number.isFinite(n) ? Math.floor(n) : NaN
}

function isGuestCountTooHigh(count: number, maxGuests: number) {
  return Number.isFinite(count) && count > maxGuests
}

function clampGuestCount(count: number, maxGuests: number) {
  return Math.min(Math.max(count, 1), maxGuests)
}

export function InvitationZusageDialog({
  invitationId,
  maxGuests,
  invitedGuestCount,
  lang,
  contactHref,
  homepageHref,
  labels,
  initial,
  hideStatusDone = false,
  alwaysOpenLabel = false,
  openOnMount = false,
}: {
  invitationId: string
  maxGuests: number
  /** Names on the invitation — default person count for a new RSVP. */
  invitedGuestCount: number
  lang: Lang
  contactHref: string
  homepageHref: string
  labels: Labels
  initial: InitialValues
  /** Hide the “RSVP received” status line above the seal. */
  hideStatusDone?: boolean
  /** Always show the open label (never “Change RSVP”). */
  alwaysOpenLabel?: boolean
  /** Open the dialog immediately (e.g. from ?zusage=1). */
  openOnMount?: boolean
}) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  const thankTitleId = useId()
  const [open, setOpen] = useState(openOnMount)
  const [status, setStatus] = useState<
    'idle' | 'loading' | 'success' | 'error' | 'unavailable' | 'too_many'
  >('idle')
  const [submitted, setSubmitted] = useState(initial.alreadySubmitted)
  const [wasUpdate, setWasUpdate] = useState(false)
  const [attendance, setAttendance] = useState<AttendanceChoice>(() =>
    attendanceFromInitial(initial),
  )
  const suggestedGuestCount = () =>
    initial.alreadySubmitted
      ? clampGuestCount(initial.guestCount, maxGuests)
      : clampGuestCount(invitedGuestCount, maxGuests)
  const [guestCountInput, setGuestCountInput] = useState(String(suggestedGuestCount()))

  function openRsvp() {
    if (!submitted) setGuestCountInput(String(suggestedGuestCount()))
    setOpen(true)
  }

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])

  function close() {
    setOpen(false)
    if (status === 'success') setStatus('idle')
  }

  const showThankPopup = status === 'success'

  const attending = attendance !== 'none'
  const guestCount = parseGuestCount(guestCountInput)
  const guestCountTooHigh = attending && isGuestCountTooHigh(guestCount, maxGuests)

  function validateGuestCount(count: number) {
    if (!Number.isFinite(count) || count < 1) {
      setStatus('too_many')
      return false
    }
    if (count > maxGuests) {
      setStatus('too_many')
      return false
    }
    return true
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const attendanceFlags = flagsFromAttendance(attendance)
    let guestCountValue = 1

    if (attending) {
      guestCountValue = parseGuestCount(String(form.get('guests') || guestCountInput))
      if (!validateGuestCount(guestCountValue)) return
    } else {
      setStatus('idle')
    }

    setStatus('loading')

    try {
      const res = await fetch(`/api/invitation/${invitationId}/zusage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...attendanceFlags,
          guest_count: guestCountValue,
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
      {submitted && !hideStatusDone && labels.statusDone ? (
        <p className="invitation-rsvp__done" role="status">
          {labels.statusDone}
        </p>
      ) : null}
      <button type="button" className="invitation-seal" onClick={openRsvp}>
        <span className="invitation-seal__ring" aria-hidden="true" />
        <span className="invitation-seal__label">
          {submitted && !alwaysOpenLabel ? labels.openUpdate : labels.open}
        </span>
      </button>

      <dialog
        ref={dialogRef}
        className="invitation-dialog"
        aria-labelledby={showThankPopup ? thankTitleId : titleId}
        onClose={close}
        onCancel={(event) => event.preventDefault()}
      >
        <div className="invitation-dialog__panel">
          <div className="invitation-dialog__ornament" aria-hidden="true" />
          {showThankPopup ? (
            <div className="invitation-dialog__thank">
              <p className="invitation-dialog__thank-icon" aria-hidden="true">♥</p>
              <h2 id={thankTitleId} className="font-display text-3xl text-ink">
                {labels.successPopupTitle}
              </h2>
              <p className="invitation-dialog__thank-message" role="status" aria-live="polite">
                {wasUpdate ? labels.successUpdate : labels.success}
              </p>
              <p className="invitation-dialog__thank-reminder">{labels.successPopupReminder}</p>
              <div className="invitation-dialog__actions invitation-dialog__actions--thank">
                <Button type="button" variant="ghost" className="min-h-12" onClick={close}>
                  {labels.close}
                </Button>
                <Button asChild className="min-h-12">
                  <a href={homepageHref}>{labels.successPopupWebsite}</a>
                </Button>
              </div>
            </div>
          ) : (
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
                  ['none', labels.notAttending],
                ] as const
              ).map(([value, label]) => (
                <label key={value} className="invitation-check">
                  <input
                    type="radio"
                    name="attendance"
                    value={value}
                    className="size-5 accent-[var(--inv-blush-deep)]"
                    checked={attendance === value}
                    onChange={() => {
                      setAttendance(value)
                      if (value === 'none') setStatus('idle')
                      else if (!submitted) setGuestCountInput(String(suggestedGuestCount()))
                    }}
                    required
                  />
                  {label}
                </label>
              ))}
            </fieldset>

            {attending && (
              <>
                <div className="space-y-2">
                  <Label htmlFor="inv-guests">{labels.guests}</Label>
                  <Input
                    id="inv-guests"
                    name="guests"
                    type="number"
                    min={1}
                    value={guestCountInput}
                    onChange={(event) => {
                      const value = event.target.value
                      setGuestCountInput(value)
                      const count = parseGuestCount(value)
                      if (isGuestCountTooHigh(count, maxGuests)) {
                        setStatus('too_many')
                      } else if (status === 'too_many') {
                        setStatus('idle')
                      }
                    }}
                    required
                    className="min-h-12 text-base"
                    aria-invalid={guestCountTooHigh}
                  />
                  {!guestCountTooHigh && (
                    <p className="text-sm text-ink-muted">{labels.guestsHint}</p>
                  )}
                  {guestCountTooHigh && (
                    <div className="text-base text-red-700" role="alert" aria-live="polite">
                      <p>{labels.tooManyGuests}</p>
                      <p>
                        {labels.tooManyGuestsContact}{' '}
                        <a href={contactHref} className="font-medium underline hover:opacity-90">
                          {labels.contactLink}
                        </a>
                      </p>
                    </div>
                  )}
                </div>
              </>
            )}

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

            {status === 'error' && (
              <p className="text-base text-red-700" role="alert" aria-live="assertive">
                {labels.error}
              </p>
            )}

            {status === 'unavailable' && (
              <p className="text-base text-red-700" role="alert" aria-live="assertive">
                {labels.unavailable}
              </p>
            )}

            {status === 'too_many' && !guestCountTooHigh && (
              <div className="text-base text-red-700" role="alert" aria-live="assertive">
                <p>{labels.tooManyGuests}</p>
                <p>
                  {labels.tooManyGuestsContact}{' '}
                  <a href={contactHref} className="font-medium underline hover:opacity-90">
                    {labels.contactLink}
                  </a>
                </p>
              </div>
            )}

            <div className="invitation-dialog__actions">
              <Button type="button" variant="ghost" className="min-h-12" onClick={close}>
                {labels.close}
              </Button>
              <Button
                type="submit"
                disabled={status === 'loading' || guestCountTooHigh}
                className="min-h-12"
              >
                {submitted ? labels.update : labels.submit}
              </Button>
            </div>
          </form>
          )}
        </div>
      </dialog>
    </div>
  )
}
