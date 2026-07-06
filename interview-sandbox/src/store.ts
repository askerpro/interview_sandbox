import { configureStore, createSlice, type PayloadAction } from '@reduxjs/toolkit'
import { useDispatch, useSelector, type TypedUseSelectorHook } from 'react-redux'

// В сторе живёт только client state — какие активы выбраны (id). Сами объекты
// активов (server state) лежат в кэше React Query по ключу ['asset', id]:
// при добавлении объект сидируется в кэш → карточка рисуется сразу с данными,
// а свежую цену докачивает refetchInterval. Фильтр (категория/поиск) — локально.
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
