import { combineReducers, legacy_createStore as createStore } from 'redux'
import { useDispatch, useSelector, type TypedUseSelectorHook } from 'react-redux'
import { type CryptoAsset } from './api'

// В сторе живёт только client state — какие активы выбраны (id). Сами объекты
// активов (server state) лежат в кэше React Query по ключу ['asset', id]:
// при добавлении объект сидируется в кэш → карточка рисуется сразу с данными,
// а свежую цену докачивает refetchInterval. Поиск — локальный стейт.

type WatchlistState = {
  selectedItems: Record<string, any>;
}

const initialWatchlistState: WatchlistState = {
  selectedItems: {},
}

// --- actions ---
const TOGGLE_SELECTION = 'watchlist/toggleSelection'

export function toggleSelection(id: string, asset: CryptoAsset) {
  return { type: TOGGLE_SELECTION, payload: { id, asset } } as const
}

type WatchlistAction = ReturnType<typeof toggleSelection>

// --- reducer: обновляемся иммутабельно, вручную (без Immer/RTK) ---
function watchlistReducer(
  state: WatchlistState = initialWatchlistState,
  action: WatchlistAction,
): WatchlistState {
  switch (action.type) {
    case TOGGLE_SELECTION: {
      const { id, asset } = action.payload
      const selectedItems = { ...state.selectedItems }
      if (selectedItems[id]) {
        delete selectedItems[id]
      } else {
        selectedItems[id] = asset
      }
      return { ...state, selectedItems }
    }
    default:
      return state
  }
}

const SET_ITEMS = 'assets/setItems'
const ADD_ITEMS = 'assets/addItems'

export function setItems(items: CryptoAsset[]) {
  return { type: SET_ITEMS, payload: items } as const
}

export function addItems(items: CryptoAsset[]) {
  return { type: ADD_ITEMS, payload: items } as const
}

const initialAssetsState: { items: CryptoAsset[] } = {
  items: []
}

function assetsReducer(state = initialAssetsState, action: ReturnType<typeof setItems | typeof addItems>) {
  switch (action.type) {
    case SET_ITEMS:
      return { ...state, items: action.payload }
    case ADD_ITEMS:
      return { ...state, items: [...state.items, ...action.payload] }
    default:
      return state
  }
}

const rootReducer = combineReducers({
  watchlist: watchlistReducer,
  assets: assetsReducer,
})

export const store = createStore(rootReducer)

export type RootState = ReturnType<typeof store.getState>
export type AppDispatch = typeof store.dispatch
export const useAppDispatch = () => useDispatch<AppDispatch>()
export const useAppSelector: TypedUseSelectorHook<RootState> = useSelector
