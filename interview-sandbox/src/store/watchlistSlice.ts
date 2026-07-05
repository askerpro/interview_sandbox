import { createSlice, type PayloadAction } from '@reduxjs/toolkit'

export type WatchlistUiState = {
  selectedIds: number[]
  search: string
  isAutoRefreshOn: boolean
}

const initialState: WatchlistUiState = {
  selectedIds: [],
  search: '',
  isAutoRefreshOn: true,
}

const watchlistSlice = createSlice({
  name: 'watchlist',
  initialState,
  reducers: {
    setSearch: (state, action: PayloadAction<string>) => {
      state.search = action.payload
    },
    toggleSelection: (state, action: PayloadAction<number>) => {
      const id = action.payload
      const index = state.selectedIds.indexOf(id)

      if (index >= 0) {
        state.selectedIds.splice(index, 1)
      } else {
        state.selectedIds.push(id)
      }
    },
    toggleAutoRefresh: (state) => {
      state.isAutoRefreshOn = !state.isAutoRefreshOn
    },
  },
})

export const { setSearch, toggleSelection, toggleAutoRefresh } = watchlistSlice.actions
export const watchlistReducer = watchlistSlice.reducer
