import { memo, useCallback, useEffect, useState, useMemo } from 'react'
import { useInfiniteQuery, useQueryClient } from '@tanstack/react-query'
import { fetchAssets, type CryptoAsset } from './api'
import { useAppDispatch, useAppSelector, toggleSelection } from './store'

// Форматтеры создаём один раз на модуль — Intl.NumberFormat дорогой в конструировании,
// пересоздавать его на каждый рендер строки не нужно. Мелкие цены (< $1) требуют
// больше знаков после запятой, крупные — разделители тысяч.
const largePriceFormatter = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 2,
})
const smallPriceFormatter = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 6,
})

export function formatPrice(price: number): string {
  return (price < 1 ? smallPriceFormatter : largePriceFormatter).format(price)
}

function useDebouncedValue<T>(value: T, delayMs: number): T {
  const [debounced, setDebounced] = useState(value)
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delayMs)
    return () => clearTimeout(timer)
  }, [value, delayMs])
  return debounced
}

export function CryptoListView() {
  const dispatch = useAppDispatch()
  const queryClient = useQueryClient()
  const selectedIds = useAppSelector((state) => state.watchlist.selectedIds)

  const [search, setSearch] = useState('')
  const debouncedSearch = useDebouncedValue(search, 300)

  const onToggle = useCallback(
    (asset: CryptoAsset) => {
      queryClient.setQueryData(['asset', asset.id], asset)
      dispatch(toggleSelection(asset.id))
    },
    [dispatch, queryClient],
  )

  const assetsQuery = useInfiniteQuery({
    queryKey: ['assets', debouncedSearch],
    queryFn: ({ pageParam }) => fetchAssets({ search: debouncedSearch, offset: pageParam as number, limit: 50 }),
    initialPageParam: 0,
    getNextPageParam: (lastPage) => lastPage.hasMore ? lastPage.nextOffset : undefined,
    placeholderData: (previous) => previous,
  })

  const assets = useMemo(() => {
    const raw = assetsQuery.data?.pages.flatMap(page => page.items) ?? []
    if (raw.length === 0) return raw

    const selectedSet = new Set(selectedIds)
    return [...raw].sort((a, b) => {
      const aSelected = selectedSet.has(a.id)
      const bSelected = selectedSet.has(b.id)
      if (aSelected === bSelected) return 0
      return aSelected ? -1 : 1
    })
  }, [assetsQuery.data, selectedIds])

  const isSearchPending = search !== debouncedSearch
  const isBusy = (isSearchPending || assetsQuery.isFetching) && !assetsQuery.isLoading

  return (
    <>
      <section className="panel filters">
        <div className="search-row">
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search by name or symbol…"
          />
          {/* Спиннер у инпута зажигается сразу с началом дебаунса */}
          {isBusy ? <span className="spinner" role="status" aria-label="Updating" /> : null}
        </div>
      </section>

      <section className="panel">
        {assetsQuery.isError ? (
          <p className="error">Failed to load assets. Is the API running?</p>
        ) : assetsQuery.isLoading ? (
          <ul className="list">
            {Array.from({ length: 6 }).map((_, index) => (
              <li key={index} className="card card--skeleton">
                <span className="skeleton skeleton-bar" />
              </li>
            ))}
          </ul>
        ) : (
          <>
            <div className={isBusy ? 'progress progress--on' : 'progress'} aria-hidden="true">
              <span className="progress-bar" />
            </div>
            <p className="muted">
              {assets.length} assets loaded
            </p>
            <ul className={isBusy ? 'list list--updating' : 'list'}>
              {assets.map((asset) => (
                <CryptoCard
                  key={asset.id}
                  asset={asset}
                  isSelected={selectedIds.includes(asset.id)}
                  onToggle={onToggle}
                />
              ))}
            </ul>
            {assetsQuery.hasNextPage && (
              <button
                onClick={() => assetsQuery.fetchNextPage()}
                disabled={assetsQuery.isFetchingNextPage}
                style={{
                  width: '100%',
                  padding: '12px',
                  marginTop: '16px',
                  borderRadius: '8px',
                  border: '1px solid #d1d5db',
                  background: '#fff',
                  cursor: 'pointer'
                }}
              >
                {assetsQuery.isFetchingNextPage ? 'Loading more...' : 'Load More'}
              </button>
            )}
          </>
        )}
      </section>
    </>
  )
}



function CardView({
  asset,
  isSelected,
  onToggle,
}: {
  asset: CryptoAsset
  isSelected: boolean
  onToggle: (asset: CryptoAsset) => void
}) {
  return (
    <li className={isSelected ? 'card card--selected' : 'card'} style={{ display: 'block' }}>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr auto auto', alignItems: 'center', gap: '12px' }}>
        <div className="card-title">
          <span className="card-name">{asset.name}</span>
          <span className="card-symbol">{asset.symbol}</span>
        </div>
        <div className="card-meta">
          <span className="card-price">{formatPrice(asset.price)}</span>
          <span className="card-category">{asset.category}</span>
        </div>
        <button
          className={isSelected ? 'star star--active' : 'star'}
          onClick={() => onToggle(asset)}
          aria-label={isSelected ? 'Remove from watchlist' : 'Add to watchlist'}
          aria-pressed={isSelected}
        >
          {isSelected ? '★' : '☆'}
        </button>
      </div>
      <details className="card-details" onClick={(e) => e.stopPropagation()} style={{ marginTop: '8px', borderTop: '1px solid #eef0f4', paddingTop: '8px' }}>
        <summary style={{ cursor: 'pointer', fontSize: '13px', color: '#6b7280', userSelect: 'none' }}>Market data</summary>
        <div style={{ marginTop: '8px', fontSize: '12px', color: '#6b7280' }}>
          <p style={{ margin: '0 0 4px 0' }}>Asset ID: {asset.id}</p>
          <p style={{ margin: 0 }}>Classified as {asset.category} token.</p>
        </div>
      </details>
    </li>
  )
}

const CryptoCard = memo(CardView)
