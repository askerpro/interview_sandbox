import { createSlice, type PayloadAction } from '@reduxjs/toolkit'

export type WatchlistUiState = {
  selectedIds: string[]
  search: string
}

const initialState: WatchlistUiState = {
  selectedIds: [],
  search: '',
}

const watchlistSlice = createSlice({
  name: 'watchlist',
  initialState,
  reducers: {
    setSearch: (state, action: PayloadAction<string>) => {
      state.search = action.payload
    },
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

export const { setSearch, toggleSelection } = watchlistSlice.actions
export const watchlistReducer = watchlistSlice.reducer
