import { useEffect, useRef, useState } from 'react'
import { api, ApiError, type Dish } from './api'

/** All the dishes we've had, with ingredients (for the grocery list later) and notes. */
export function DishList({ dishes }: { dishes: Dish[] }) {
  const [editing, setEditing] = useState<Dish | 'new' | null>(null)
  const [filter, setFilter] = useState('')
  const q = filter.trim().toLowerCase()
  const shown = dishes.filter((d) => !q || d.name.toLowerCase().includes(q))

  return (
    <section className="dishes">
      <div className="dishes-toolbar">
        <input
          className="search"
          type="search"
          placeholder="Search dishes"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
        />
        <button className="button primary" onClick={() => setEditing('new')}>
          New dish
        </button>
      </div>

      {dishes.length === 0 ? (
        <p className="empty">No dishes yet. Plan a meal in the week view and it shows up here.</p>
      ) : (
        <ul className="dish-list">
          {shown.map((d) => (
            <li key={d.id}>
              <button className="dish-row" onClick={() => setEditing(d)}>
                <span className="dish-name">{d.name}</span>
                <span className="dish-meta">
                  {d.ingredients.length > 0 ? `${d.ingredients.length} ingredients` : 'No ingredients yet'}
                  {' · '}
                  {d.timesPlanned === 1 ? 'planned once' : `planned ${d.timesPlanned}×`}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}

      {editing && (
        <DishDialog
          key={editing === 'new' ? 'new' : editing.id}
          dish={editing === 'new' ? undefined : editing}
          onClose={() => setEditing(null)}
        />
      )}
    </section>
  )
}

function DishDialog({ dish, onClose }: { dish?: Dish; onClose: () => void }) {
  const [name, setName] = useState(dish?.name ?? '')
  const [ingredients, setIngredients] = useState(dish?.ingredients.join('\n') ?? '')
  const [notes, setNotes] = useState(dish?.notes ?? '')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const dialog = useRef<HTMLDialogElement>(null)
  const nameInput = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!dialog.current?.open) dialog.current?.showModal()
    // showModal() focuses the first button (close); start in the name field for a new dish.
    if (!dish) nameInput.current?.focus()
  }, [dish])

  const run = async (action: () => Promise<unknown>) => {
    setBusy(true)
    setError('')
    try {
      await action()
      onClose()
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Something went wrong.')
      setBusy(false)
    }
  }

  const save = () => {
    if (!name.trim()) {
      setError('Give the dish a name.')
      return
    }
    const input = { name: name.trim(), ingredients: ingredients.split('\n'), notes }
    void run(() => (dish ? api.updateDish(dish.id, input) : api.addDish(input)))
  }

  return (
    <dialog ref={dialog} className="dialog" onClose={onClose} onCancel={onClose}>
      <form
        method="dialog"
        onSubmit={(e) => {
          e.preventDefault()
          save()
        }}
      >
        <header className="dialog-header">
          <h2>{dish ? dish.name : 'New dish'}</h2>
          <button type="button" className="icon-button" onClick={onClose} aria-label="Close">
            ✕
          </button>
        </header>
        <label className="field">
          <span>Name</span>
          <input ref={nameInput} value={name} onChange={(e) => setName(e.target.value)} maxLength={200} />
        </label>
        <label className="field">
          <span>Ingredients (one per line)</span>
          <textarea
            rows={7}
            value={ingredients}
            onChange={(e) => setIngredients(e.target.value)}
            placeholder={'500 g pasta\n1 jar pesto\nrocket'}
          />
        </label>
        <label className="field">
          <span>Notes</span>
          <textarea
            rows={3}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Recipe link, cooking time, who likes it…"
          />
        </label>
        {error && <p className="error">{error}</p>}
        <footer className="dialog-actions">
          {dish && (
            <button
              type="button"
              className="button danger"
              disabled={busy}
              onClick={() => {
                if (confirm(`Delete "${dish.name}"?`)) void run(() => api.deleteDish(dish.id))
              }}
            >
              Delete
            </button>
          )}
          <span className="spacer" />
          <button type="button" className="button" onClick={onClose} disabled={busy}>
            Cancel
          </button>
          <button type="submit" className="button primary" disabled={busy}>
            Save
          </button>
        </footer>
      </form>
    </dialog>
  )
}
