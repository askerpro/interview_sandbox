import { useCallback, useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import type { CryptoAsset } from '../data/mockCryptoAssets'
import { fetchCryptoAssets } from '../api/cryptoApi'
import { useAppDispatch, useAppSelector } from '../store/hooks'
import { setSearch, toggleAutoRefresh, toggleSelection } from '../store/watchlistSlice'
import { CryptoCard } from './CryptoCard'

export function CryptoListView() {
  const dispatch = useAppDispatch()

  const selectedIds = useAppSelector((state) => state.watchlist.selectedIds)
  const search = useAppSelector((state) => state.watchlist.search)
  const isAutoRefreshOn = useAppSelector((state) => state.watchlist.isAutoRefreshOn)

  const [activeTab, setActiveTab] = useState<'all' | 'selected'>('all')

  // Список запрашивается один раз на каждое значение search, без
  // периодического опроса. Актуальную цену дальше держат только карточки
  // выбранных активов (см. CryptoCard) — Auto refresh управляет именно ими.
  const cryptoQuery = useQuery({
    queryKey: ['crypto', search],
    queryFn: () => fetchCryptoAssets(search),
  })

  // Живые цены, которые прислали строки выбранных активов. Держим их здесь,
  // а не внутри строки, чтобы "Selected total" не расходился с тем, что
  // нарисовано в самих строках.
  const [liveOverrides, setLiveOverrides] = useState<Record<number, CryptoAsset>>({})

  const handleLiveUpdate = useCallback((updated: CryptoAsset) => {
    setLiveOverrides((prev) => ({ ...prev, [updated.id]: updated }))
  }, [])

  // Стабильная ссылка на колбэк: CryptoCard мемоизирован и сравнивает пропсы
  // поверхностно — если onToggle пересоздавать инлайн на каждый рендер,
  // memo() никогда не сработает.
  const handleToggle = useCallback(
    (id: number) => dispatch(toggleSelection(id)),
    [dispatch],
  )

  const assets = (cryptoQuery.data ?? []).map((asset) => liveOverrides[asset.id] ?? asset)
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
      <section className="panel filters">
        <label className="search-field">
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
        <p className="total">Selected total: ${total.toFixed(2)}</p>
        {cryptoQuery.isError ? (
          <p className="error">API error. Проверь соединение с сервером и CORS.</p>
        ) : null}
      </section>

      <section className="panel">
        <h2>{activeTab === 'all' ? 'All assets' : 'Selected assets'}</h2>
        <ul className="list">
          {visibleAssets.map((asset) => (
            <CryptoCard
              key={asset.id}
              asset={asset}
              isSelected={selectedIds.includes(asset.id)}
              isLiveUpdatesOn={isAutoRefreshOn}
              onToggle={handleToggle}
              onLiveUpdate={handleLiveUpdate}
            />
          ))}
        </ul>
      </section>
    </>
  )
}
