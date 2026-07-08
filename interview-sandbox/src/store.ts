import { combineReducers, legacy_createStore as createStore } from 'redux'
import { useDispatch, useSelector, type TypedUseSelectorHook } from 'react-redux'

// В сторе живёт только client state — какие активы выбраны (id). Сами объекты
// активов (server state) лежат в кэше React Query по ключу ['asset', id]:
// при добавлении объект сидируется в кэш → карточка рисуется сразу с данными,
// а свежую цену докачивает refetchInterval. Поиск — локальный стейт.

type WatchlistState = {
  selectedIds: string[]
}

const initialWatchlistState: WatchlistState = {
  selectedIds: [],
}

// --- actions ---
const TOGGLE_SELECTION = 'watchlist/toggleSelection'

export function toggleSelection(id: string) {
  return { type: TOGGLE_SELECTION, payload: id } as const
}

type WatchlistAction = ReturnType<typeof toggleSelection>

// --- reducer: обновляемся иммутабельно, вручную (без Immer/RTK) ---
function watchlistReducer(
  state: WatchlistState = initialWatchlistState,
  action: WatchlistAction,
): WatchlistState {
  switch (action.type) {
    case TOGGLE_SELECTION: {
      const id = action.payload
      const selectedIds = state.selectedIds.includes(id)
        ? state.selectedIds.filter((selectedId) => selectedId !== id)
        : [...state.selectedIds, id]
      return { ...state, selectedIds }
    }
    default:
      return state
  }
}

const rootReducer = combineReducers({
  watchlist: watchlistReducer,
})

export const store = createStore(rootReducer)

export type RootState = ReturnType<typeof store.getState>
export type AppDispatch = typeof store.dispatch
export const useAppDispatch = () => useDispatch<AppDispatch>()
export const useAppSelector: TypedUseSelectorHook<RootState> = useSelector
