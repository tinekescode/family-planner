import { SLOT_LABEL, SLOTS, type Dish, type Entry } from './api'
import { addDays, mondayOf, shortDate, today, weekDays, weekdayName, weekNumber } from './dates'
import { EntryDialog, type EntryTarget } from './EntryDialog'
import { useState } from 'react'

interface Props {
  monday: string
  entries: Entry[]
  dishes: Dish[]
  loading: boolean
  onWeekChange: (monday: string) => void
}

export function WeekPlanner({ monday, entries, dishes, loading, onWeekChange }: Props) {
  const [target, setTarget] = useState<EntryTarget | null>(null)
  const days = weekDays(monday)
  const now = today()
  const isThisWeek = monday === mondayOf(now)

  return (
    <section className="planner">
      <div className="week-nav">
        <button className="button" onClick={() => onWeekChange(addDays(monday, -7))} aria-label="Previous week">
          ‹
        </button>
        <div className="week-title">
          <strong>Week {weekNumber(monday)}</strong>
          <span>
            {shortDate(days[0])} – {shortDate(days[6])}
          </span>
        </div>
        <button className="button" onClick={() => onWeekChange(addDays(monday, 7))} aria-label="Next week">
          ›
        </button>
        {!isThisWeek && (
          <button className="button" onClick={() => onWeekChange(mondayOf(now))}>
            This week
          </button>
        )}
      </div>

      <div className={`week ${loading ? 'loading' : ''}`}>
        {days.map((day) => (
          <article key={day} className={`day ${day === now ? 'today' : ''} ${day < now ? 'past' : ''}`}>
            <header className="day-header">
              <span className="weekday">{weekdayName(day)}</span>
              <span className="date">{shortDate(day)}</span>
            </header>
            {SLOTS.map((slot) => {
              const planned = entries.filter((e) => e.date === day && e.slot === slot)
              return (
                <div key={slot} className={`slot slot-${slot.toLowerCase()}`}>
                  <span className="slot-label">{SLOT_LABEL[slot]}</span>
                  {planned.map((entry) => (
                    <button
                      key={entry.id}
                      className="meal"
                      onClick={() => setTarget({ mode: 'edit', entry })}
                    >
                      <span className="meal-name">{entry.dishName}</span>
                      {entry.note && <span className="meal-note">{entry.note}</span>}
                    </button>
                  ))}
                  <button
                    className="add-meal"
                    onClick={() => setTarget({ mode: 'add', date: day, slot })}
                    aria-label={`Add ${SLOT_LABEL[slot].toLowerCase()} on ${weekdayName(day)}`}
                  >
                    +
                  </button>
                </div>
              )
            })}
          </article>
        ))}
      </div>

      {target && (
        <EntryDialog
          key={target.mode === 'edit' ? `e${target.entry.id}` : `a${target.date}${target.slot}`}
          target={target}
          dishes={dishes}
          days={days}
          onClose={() => setTarget(null)}
        />
      )}
    </section>
  )
}
