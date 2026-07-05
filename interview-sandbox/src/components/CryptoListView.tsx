import { useEffect, useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { fetchCryptoAssets, refreshCryptoPrices } from '../api/cryptoApi'
import { useAppDispatch, useAppSelector } from '../store/hooks'
import { setSearch, toggleAutoRefresh, toggleSelection } from '../store/watchlistSlice'
import { CryptoRow } from './CryptoRow'

export function CryptoListView() {
  const dispatch = useAppDispatch()
  const queryClient = useQueryClient()

  const selectedIds = useAppSelector((state) => state.watchlist.selectedIds)
  const search = useAppSelector((state) => state.watchlist.search)
  const isAutoRefreshOn = useAppSelector((state) => state.watchlist.isAutoRefreshOn)

  const [logs, setLogs] = useState<string[]>([])
  const [activeTab, setActiveTab] = useState<'all' | 'selected'>('all')

  const cryptoQuery = useQuery({
    queryKey: ['crypto', search],
    queryFn: () => fetchCryptoAssets(search),
  })

  const refreshMutation = useMutation({
    mutationFn: refreshCryptoPrices,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['crypto'] })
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

  const assets = cryptoQuery.data ?? []
  const filteredAssets = assets.filter((asset) =>
    asset.name.toLowerCase().includes(search.toLowerCase()),
  )

  // Выбранные активы поднимаются наверх списка — так за ними удобнее следить,
  // пока их цена тикает своим отдельным опросом (см. CryptoRow).
  const sortedAssets = [...filteredAssets].sort(
    (a, b) => Number(selectedIds.includes(b.id)) - Number(selectedIds.includes(a.id)),
  )

  const selectedAssets = useMemo(
    () => assets.filter((asset) => selectedIds.includes(asset.id)),
    [assets, selectedIds],
  )

  const total = selectedAssets.reduce((sum, asset) => sum + asset.price, 0)
  const visibleAssets = activeTab === 'all' ? sortedAssets : selectedAssets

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
        {cryptoQuery.isError ? (
          <p className="error">API error. Проверь соединение с сервером и CORS.</p>
        ) : null}
      </section>

      <section className="panel">
        <h2>{activeTab === 'all' ? 'All assets' : 'Selected assets'}</h2>
        <ul className="list">
          {visibleAssets.map((asset) => (
            <CryptoRow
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
