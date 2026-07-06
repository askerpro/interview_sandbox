import { configureStore, createSlice, type PayloadAction } from '@reduxjs/toolkit'
import { useDispatch, useSelector, type TypedUseSelectorHook } from 'react-redux'

// В глобальном сторе живёт только то, что нужно нескольким несвязанным
// местам и должно переживать перерисовки — набор выбранных активов.
// Состояние фильтра (категория/поиск) — локальное в CryptoListView.
const watchlistSlice = createSlice({
  name: 'watchlist',
  initialState: { selectedIds: [] as string[] },
  reducers: {
    toggleSelection: (state, action: PayloadAction<string>) => {
      const id = action.payload
      const index = state.selectedIds.indexOf(id)
      if (index >= 0) {
        state.selectedIds.splice(index, 1)
      } else {
        state.selectedIds.push(id)
      }
    },
  },
})

export const { toggleSelection } = watchlistSlice.actions

export const store = configureStore({
  reducer: { watchlist: watchlistSlice.reducer },
})

export type RootState = ReturnType<typeof store.getState>
export type AppDispatch = typeof store.dispatch
export const useAppDispatch = () => useDispatch<AppDispatch>()
export const useAppSelector: TypedUseSelectorHook<RootState> = useSelector
