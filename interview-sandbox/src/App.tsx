import { StrictMode, memo, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import ReactDOM from 'react-dom/client'
import {
  keepPreviousData,
  QueryClient,
  QueryClientProvider,
  useInfiniteQuery,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import { Provider } from 'react-redux'
import { fetchAssets, fetchAssetsByIds, type CryptoAsset } from './api'
import { store, useAppDispatch, useAppSelector, toggleSelection } from './store'
import { useDebouncedValue } from './hooks'
import './style.css'

const LIVE_POLL_MS = 4000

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
function formatPrice(price: number): string {
  return (price < 1 ? smallPriceFormatter : largePriceFormatter).format(price)
}

function App() {
  const dispatch = useAppDispatch()
  const queryClient = useQueryClient()
  const selectedIds = useAppSelector((state) => state.watchlist.selectedIds)
  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds])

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
    queryFn: ({ pageParam }) =>
      fetchAssets({ search: debouncedSearch, offset: pageParam as number, limit: 50 }),
    initialPageParam: 0,
    getNextPageParam: (lastPage) => (lastPage.hasMore ? lastPage.nextOffset : undefined),
    placeholderData: (previous) => previous,
  })

  // Живые цены — только для звёздованных активов, одним батч-запросом, обновляется по интервалу.
  // Лежат в отдельном кэше RQ, а не в стейте списка → тик не трогает нетронутые строки.
  const livePricesQuery = useQuery({
    queryKey: ['livePrices', selectedIds],
    queryFn: () => fetchAssetsByIds(selectedIds),
    enabled: selectedIds.length > 0,
    refetchInterval: LIVE_POLL_MS,
    placeholderData: keepPreviousData,
    select: (data) => new Map(data.items.map((asset) => [asset.id, asset.price])),
  })
  const livePrices = livePricesQuery.data

  const assets = useMemo(() => {
    const raw = assetsQuery.data?.pages.flatMap((page) => page.items) ?? []
    if (raw.length === 0) return raw
    // Звёздованные — наверх (иммутабельно), чтобы живые строки были на виду.
    return [...raw].sort((a, b) => {
      const aSelected = selectedSet.has(a.id)
      const bSelected = selectedSet.has(b.id)
      if (aSelected === bSelected) return 0
      return aSelected ? -1 : 1
    })
  }, [assetsQuery.data, selectedSet])

  // Total портфеля — производное, считаем на лету (живая цена, иначе засиженный снапшот).
  const total = selectedIds.reduce((sum, id) => {
    const live = livePrices?.get(id)
    const seeded = queryClient.getQueryData<CryptoAsset>(['asset', id])?.price
    return sum + (live ?? seeded ?? 0)
  }, 0)

  const isSearchPending = search !== debouncedSearch
  const isBusy = (isSearchPending || assetsQuery.isFetching) && !assetsQuery.isLoading

  return (
    <main className="container">
      <header className="header">
        <h1>Crypto Tracker</h1>
      </header>

      <section className="panel selected">
        <div className="selected-header">
          <h2>Watchlist ({selectedIds.length})</h2>
          {selectedIds.length > 0 ? (
            <span className="total">Total: {formatPrice(total)}</span>
          ) : (
            <span className="muted">Star assets with ☆ to track live prices</span>
          )}
        </div>
      </section>

      <section className="panel filters">
        <div className="search-row">
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search by name or symbol…"
          />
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
            <p className="muted">{assets.length} assets loaded</p>
            <ul className={isBusy ? 'list list--updating' : 'list'}>
              {assets.map((asset) => (
                <CryptoRow
                  key={asset.id}
                  asset={asset}
                  isSelected={selectedSet.has(asset.id)}
                  livePrice={livePrices?.get(asset.id)}
                  onToggle={onToggle}
                />
              ))}
            </ul>
            {assetsQuery.hasNextPage && (
              <button
                className="load-more"
                onClick={() => assetsQuery.fetchNextPage()}
                disabled={assetsQuery.isFetchingNextPage}
              >
                {assetsQuery.isFetchingNextPage ? 'Loading more…' : 'Load More'}
              </button>
            )}
          </>
        )}
      </section>
    </main>
  )
}

type Direction = 'up' | 'down' | null
const ARROW = { up: '▲', down: '▼' } as const

function CryptoRowView({
  asset,
  isSelected,
  livePrice,
  onToggle,
}: {
  asset: CryptoAsset
  isSelected: boolean
  livePrice: number | undefined
  onToggle: (asset: CryptoAsset) => void
}) {
  // Звёздованные показывают живую цену; остальные — статичную из списка.
  const price = livePrice ?? asset.price

  const [direction, setDirection] = useState<Direction>(null)
  const [delta, setDelta] = useState(0)
  const lastPrice = useRef<number | null>(null)

  useEffect(() => {
    const prev = lastPrice.current
    if (prev != null && prev !== price) {
      setDirection(price >= prev ? 'up' : 'down')
      setDelta(price - prev)
    }
    lastPrice.current = price
  }, [price])

  return (
    <li className={isSelected ? 'card card--selected' : 'card'} style={{ display: 'block' }}>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr auto auto', alignItems: 'center', gap: '12px' }}>
        <div className="card-title">
          <span className="card-name">{asset.name}</span>
          <span className="card-symbol">{asset.symbol}</span>
        </div>
        <div className="card-meta">
          <span className="card-price">
            {formatPrice(price)}
            {isSelected && direction ? (
              <>
                <span style={{ marginLeft: 8 }} className={`arrow--${delta > 0 ? 'up' : 'down'}`}>
                  {delta > 0 ? '+' : ''}{delta.toFixed(2)}
                </span>
                <span style={{ marginLeft: 4 }} className={`arrow arrow--${direction}`}>
                  {ARROW[direction]}
                </span>
              </>
            ) : null}
          </span>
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

const CryptoRow = memo(CryptoRowView)

const rootElement = document.getElementById('app')
if (!rootElement) {
  throw new Error('Root element #app was not found')
}

const queryClient = new QueryClient()

ReactDOM.createRoot(rootElement).render(
  <StrictMode>
    <Provider store={store}>
      <QueryClientProvider client={queryClient}>
        <App />
      </QueryClientProvider>
    </Provider>
  </StrictMode>,
)
