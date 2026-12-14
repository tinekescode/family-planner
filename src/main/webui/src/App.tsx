import { useCallback, useEffect, useState } from 'react'
import { api, ApiError, type Dish, type Entry } from './api'
import { addDays, mondayOf, today } from './dates'
import { DishList } from './DishList'
import { useLiveUpdates, type Topic } from './live'
import { WeekPlanner } from './WeekPlanner'

type View = 'week' | 'dishes'

export default function App() {
  const [view, setView] = useState<View>('week')
  const [monday, setMonday] = useState(() => mondayOf(today()))
  const [entries, setEntries] = useState<Entry[]>([])
  const [dishes, setDishes] = useState<Dish[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const loadWeek = useCallback(async (week: string) => {
    try {
      setEntries(await api.mealPlan(week, addDays(week, 6)))
      setError('')
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Loading the week failed.')
    } finally {
      setLoading(false)
    }
  }, [])

  const loadDishes = useCallback(async () => {
    try {
      setDishes(await api.dishes())
    } catch {
      // The week view shows the connection error; dishes just stay as they were.
    }
  }, [])

  useEffect(() => {
    setLoading(true)
    void loadWeek(monday)
  }, [monday, loadWeek])

  useEffect(() => {
    void loadDishes()
  }, [loadDishes])

  const connected = useLiveUpdates((topics: Topic[]) => {
    if (topics.includes('meal-plan')) void loadWeek(monday)
    if (topics.includes('dishes')) void loadDishes()
  })

  // The kitchen screen stays on for days: jump to the new week on Monday morning if showing the old one.
  useEffect(() => {
    const timer = window.setInterval(() => {
      const current = mondayOf(today())
      setMonday((shown) => (shown === addDays(current, -7) ? current : shown))
    }, 60_000)
    return () => window.clearInterval(timer)
  }, [])

  return (
    <div className="app">
      <header className="topbar">
        <h1>Home</h1>
        <nav className="tabs">
          <button className={view === 'week' ? 'active' : ''} onClick={() => setView('week')}>
            Meal plan
          </button>
          <button className={view === 'dishes' ? 'active' : ''} onClick={() => setView('dishes')}>
            Dishes
          </button>
        </nav>
        <span
          className={`status ${connected ? 'online' : 'offline'}`}
          title={connected ? 'Live: changes from other screens appear right away' : 'Not connected to the home server'}
        />
      </header>

      {error && <p className="banner">{error}</p>}

      <main>
        {view === 'week' ? (
          <WeekPlanner monday={monday} entries={entries} dishes={dishes} loading={loading} onWeekChange={setMonday} />
        ) : (
          <DishList dishes={dishes} />
        )}
      </main>
    </div>
  )
}
