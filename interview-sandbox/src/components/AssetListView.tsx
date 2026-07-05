import { useEffect, useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { fetchAssets, refreshPrices } from '../api/assetsApi'
import { useAppDispatch, useAppSelector } from '../store/hooks'
import { setSearch, toggleAutoRefresh, toggleSelection } from '../store/watchlistSlice'
import { AssetRow } from './AssetRow'

export function AssetListView() {
  const dispatch = useAppDispatch()
  const queryClient = useQueryClient()

  const selectedIds = useAppSelector((state) => state.watchlist.selectedIds)
  const search = useAppSelector((state) => state.watchlist.search)
  const isAutoRefreshOn = useAppSelector((state) => state.watchlist.isAutoRefreshOn)

  const [logs, setLogs] = useState<string[]>([])
  const [activeTab, setActiveTab] = useState<'all' | 'selected'>('all')

  const assetsQuery = useQuery({
    queryKey: ['assets', search],
    queryFn: () => fetchAssets(search),
  })

  const refreshMutation = useMutation({
    mutationFn: refreshPrices,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['assets'] })
    },
  })

  // Синхронизирует цены с сервером при изменении поискового запроса.
  useEffect(() => {
    const timeout = setTimeout(() => {
      refreshMutation.mutate(undefined, {
        onSuccess: () => setLogs((prev) => [`Refreshed for "${search}"`, ...prev].slice(0, 8)),
      })
    }, 500)

    return () => clearTimeout(timeout)
  }, [search])

  // Пока включён Auto refresh, периодически подтягивает свежие цены с сервера.
  useEffect(() => {
    if (!isAutoRefreshOn) {
      return
    }

    const id = setInterval(() => {
      refreshMutation.mutate()
    }, 3000)

    return () => clearInterval(id)
  }, [isAutoRefreshOn])

  const assets = assetsQuery.data ?? []
  const filteredAssets = assets.filter((asset) =>
    asset.name.toLowerCase().includes(search.toLowerCase()),
  )

  const selectedAssets = useMemo(
    () => assets.filter((asset) => selectedIds.includes(asset.id)),
    [assets, selectedIds],
  )

  const total = selectedAssets.reduce((sum, asset) => sum + asset.price, 0)
  const visibleAssets = activeTab === 'all' ? filteredAssets : selectedAssets

  return (
    <>
      <section className="panel">
        <label>
          <span>Search assets</span>
          <input
            value={search}
            onChange={(event) => dispatch(setSearch(event.target.value))}
            placeholder="Type to search..."
          />
        </label>
        <button onClick={() => dispatch(toggleAutoRefresh())}>
          Auto refresh: {isAutoRefreshOn ? 'ON' : 'OFF'}
        </button>
        <div className="tabs">
          <button onClick={() => setActiveTab('all')}>All</button>
          <button onClick={() => setActiveTab('selected')}>Selected ({selectedIds.length})</button>
        </div>
        {assetsQuery.isError ? (
          <p className="error">API error. Проверь соединение с сервером и CORS.</p>
        ) : null}
      </section>

      <section className="panel">
        <h2>{activeTab === 'all' ? 'All assets' : 'Selected assets'}</h2>
        <ul className="list">
          {visibleAssets.map((asset) => (
            <AssetRow
              key={asset.id}
              asset={asset}
              search={search}
              isSelected={selectedIds.includes(asset.id)}
              onToggle={(id) => dispatch(toggleSelection(id))}
            />
          ))}
        </ul>
      </section>

      <section className="panel">
        <h2>Selected total: ${total.toFixed(2)}</h2>
        <p>Recent logs:</p>
        <ul>
          {logs.map((log, index) => (
            <li key={`${log}-${index}`}>{log}</li>
          ))}
        </ul>
      </section>
    </>
  )
}
