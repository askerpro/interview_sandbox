import { useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { fetchCryptoAssets } from '../api/cryptoApi'
import { useAppDispatch, useAppSelector } from '../store/hooks'
import { setSearch, toggleAutoRefresh, toggleSelection } from '../store/watchlistSlice'
import { CryptoRow } from './CryptoRow'

export function CryptoListView() {
  const dispatch = useAppDispatch()

  const selectedIds = useAppSelector((state) => state.watchlist.selectedIds)
  const search = useAppSelector((state) => state.watchlist.search)
  const isAutoRefreshOn = useAppSelector((state) => state.watchlist.isAutoRefreshOn)

  const [activeTab, setActiveTab] = useState<'all' | 'selected'>('all')

  // Список запрашивается один раз на каждое значение search, без
  // периодического опроса. Актуальную цену дальше держат только строки
  // выбранных активов (см. CryptoRow) — Auto refresh управляет именно ими.
  const cryptoQuery = useQuery({
    queryKey: ['crypto', search],
    queryFn: () => fetchCryptoAssets(search),
  })

  const assets = cryptoQuery.data ?? []
  const filteredAssets = assets.filter((asset) =>
    asset.name.toLowerCase().includes(search.toLowerCase()),
  )

  // Выбранные активы поднимаются наверх списка — так за ними удобнее следить.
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
              isLiveUpdatesOn={isAutoRefreshOn}
              onToggle={(id) => dispatch(toggleSelection(id))}
            />
          ))}
        </ul>
      </section>

      <section className="panel">
        <h2>Selected total: ${total.toFixed(2)}</h2>
      </section>
    </>
  )
}
