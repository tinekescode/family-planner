import { useEffect, useMemo, useRef, useState } from 'react'
import { api, ApiError, SLOT_LABEL, SLOTS, type Dish, type Entry, type MealSlot } from './api'
import { shortDate, weekdayName } from './dates'

export type EntryTarget =
  | { mode: 'add'; date: string; slot: MealSlot }
  | { mode: 'edit'; entry: Entry }

interface Props {
  target: EntryTarget
  dishes: Dish[]
  days: string[]
  onClose: () => void
}

/** Add a dish to a day, or change / remove a planned one. */
export function EntryDialog({ target, dishes, days, onClose }: Props) {
  const editing = target.mode === 'edit' ? target.entry : undefined
  const [name, setName] = useState(editing?.dishName ?? '')
  const [note, setNote] = useState(editing?.note ?? '')
  const [date, setDate] = useState(editing?.date ?? (target.mode === 'add' ? target.date : ''))
  const [slot, setSlot] = useState<MealSlot>(editing?.slot ?? (target.mode === 'add' ? target.slot : 'DINNER'))
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const dialog = useRef<HTMLDialogElement>(null)
  const nameInput = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!dialog.current?.open) dialog.current?.showModal()
    // showModal() focuses the first button (close); start in the dish field instead.
    nameInput.current?.focus()
  }, [])

  // Favourites first, then alphabetical; filtered by what has been typed.
  const suggestions = useMemo(() => {
    const q = name.trim().toLowerCase()
    return [...dishes]
      .filter((d) => !q || d.name.toLowerCase().includes(q))
      .filter((d) => d.name.toLowerCase() !== q)
      .sort((a, b) => b.timesPlanned - a.timesPlanned || a.name.localeCompare(b.name))
      .slice(0, 8)
  }, [dishes, name])

  const save = async (dishName: string) => {
    if (!dishName.trim()) {
      setError('Type a dish or pick one from the list.')
      return
    }
    setBusy(true)
    setError('')
    try {
      const input = { date, slot, dishName: dishName.trim(), note }
      if (editing) await api.updateEntry(editing.id, input)
      else await api.addEntry(input)
      onClose()
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Saving failed.')
      setBusy(false)
    }
  }

  const remove = async () => {
    if (!editing) return
    setBusy(true)
    try {
      await api.deleteEntry(editing.id)
      onClose()
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Removing failed.')
      setBusy(false)
    }
  }

  // Quick-pick: tapping a suggestion when adding saves straight away (one tap on the iPad).
  const pick = (dish: Dish) => {
    if (editing) setName(dish.name)
    else void save(dish.name)
  }

  return (
    <dialog ref={dialog} className="dialog" onClose={onClose} onCancel={onClose}>
      <form
        method="dialog"
        onSubmit={(e) => {
          e.preventDefault()
          void save(name)
        }}
      >
        <header className="dialog-header">
          <h2>{editing ? 'Change meal' : `${SLOT_LABEL[slot]} on ${weekdayName(date)}`}</h2>
          <button type="button" className="icon-button" onClick={onClose} aria-label="Close">
            ✕
          </button>
        </header>

        <label className="field">
          <span>What are we eating?</span>
          <input
            ref={nameInput}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Pasta pesto"
            maxLength={200}
            autoComplete="off"
            enterKeyHint="done"
          />
        </label>

        {suggestions.length > 0 && (
          <div className="suggestions" aria-label="Dishes we have had before">
            {suggestions.map((d) => (
              <button key={d.id} type="button" className="chip" disabled={busy} onClick={() => pick(d)}>
                {d.name}
              </button>
            ))}
          </div>
        )}

        <label className="field">
          <span>Note (optional)</span>
          <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. with salad, eat early" />
        </label>

        {editing && (
          <div className="field-row">
            <label className="field">
              <span>Day</span>
              <select value={date} onChange={(e) => setDate(e.target.value)}>
                {!days.includes(date) && <option value={date}>{shortDate(date)}</option>}
                {days.map((d) => (
                  <option key={d} value={d}>
                    {weekdayName(d)} {shortDate(d)}
                  </option>
                ))}
              </select>
            </label>
            <label className="field">
              <span>Meal</span>
              <select value={slot} onChange={(e) => setSlot(e.target.value as MealSlot)}>
                {SLOTS.map((s) => (
                  <option key={s} value={s}>
                    {SLOT_LABEL[s]}
                  </option>
                ))}
              </select>
            </label>
          </div>
        )}

        {error && <p className="error">{error}</p>}

        <footer className="dialog-actions">
          {editing && (
            <button type="button" className="button danger" onClick={remove} disabled={busy}>
              Remove
            </button>
          )}
          <span className="spacer" />
          <button type="button" className="button" onClick={onClose} disabled={busy}>
            Cancel
          </button>
          <button type="submit" className="button primary" disabled={busy}>
            {editing ? 'Save' : 'Add'}
          </button>
        </footer>
      </form>
    </dialog>
  )
}
