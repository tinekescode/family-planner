export type MealSlot = 'LUNCH' | 'DINNER'

export const SLOTS: MealSlot[] = ['LUNCH', 'DINNER']

export const SLOT_LABEL: Record<MealSlot, string> = {
  LUNCH: 'Lunch',
  DINNER: 'Dinner',
}

export interface Dish {
  id: number
  name: string
  ingredients: string[]
  notes: string
  timesPlanned: number
}

export interface DishInput {
  name: string
  ingredients: string[]
  notes: string
}

export interface Entry {
  id: number
  date: string // yyyy-mm-dd
  slot: MealSlot
  dishId: number
  dishName: string
  note: string
}

export interface EntryInput {
  date: string
  slot: MealSlot
  dishId?: number
  dishName?: string
  note?: string
}

/** An error whose message can be shown to the user as-is. */
export class ApiError extends Error {}

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  let res: Response
  try {
    res = await fetch(`/api${path}`, {
      method,
      headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  } catch {
    throw new ApiError('Cannot reach the home server. Check the connection.')
  }
  if (!res.ok) {
    let message = `Something went wrong (${res.status}).`
    try {
      const data = await res.json()
      if (typeof data?.message === 'string') message = data.message
    } catch {
      // No JSON body; keep the generic message.
    }
    throw new ApiError(message)
  }
  if (res.status === 204) return undefined as T
  return res.json() as Promise<T>
}

export const api = {
  mealPlan: (from: string, to: string) =>
    request<Entry[]>('GET', `/meal-plan?from=${from}&to=${to}`),
  addEntry: (input: EntryInput) => request<Entry>('POST', '/meal-plan', input),
  updateEntry: (id: number, input: EntryInput) => request<Entry>('PUT', `/meal-plan/${id}`, input),
  deleteEntry: (id: number) => request<void>('DELETE', `/meal-plan/${id}`),

  dishes: () => request<Dish[]>('GET', '/dishes'),
  addDish: (input: DishInput) => request<Dish>('POST', '/dishes', input),
  updateDish: (id: number, input: DishInput) => request<Dish>('PUT', `/dishes/${id}`, input),
  deleteDish: (id: number) => request<void>('DELETE', `/dishes/${id}`),
}
