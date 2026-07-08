import { StrictMode, memo, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import ReactDOM from 'react-dom/client'
import { Provider } from 'react-redux'
import * as CryptoJS from 'crypto-js'
import { fetchAssets, fetchAssetsByIds, type CryptoAsset } from './api'
import { store, useAppDispatch, useAppSelector, toggleSelection, setItems, addItems } from './store'
import './style.css'

const LIVE_POLL_MS = 4000
const PAGE_SIZE = 50
const HASH_ITERATIONS = 150

function formatPrice(price: number): string {
  return `$${price}`;
}

// Контрольная сумма актива (PBKDF2). Считается один раз на карточку через useMemo,
// поэтому на странице из PAGE_SIZE строк её стоимость незаметна.
function calcCheckSum(asset: CryptoAsset): string {
  return CryptoJS.PBKDF2(`${asset.id}:${asset.name}`, 'crypto-tracker', {
    keySize: 4,
    iterations: HASH_ITERATIONS,
  }).toString()
}

export function useDebouncedValue<T>(value: T, delayMs: number): T {
  const [debounced, setDebounced] = useState(value)
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delayMs)
    return () => clearTimeout(timer)
  }, [value, delayMs])
  return debounced
}

type LoadStatus = 'loading' | 'success' | 'error'

// Загрузка списка: первая страница по search + догрузка следующих. Прошлый запрос
// отменяется через AbortController, поэтому устаревший ответ не перетирает свежий.
function useAssets(search: string, onSuccess?: (search: string) => void) {
  const dispatch = useAppDispatch()
  const items = useAppSelector((state) => state.assets.items)
  const [status, setStatus] = useState<LoadStatus>('loading')
  const [nextOffset, setNextOffset] = useState(0)
  const [hasMore, setHasMore] = useState(false)
  const [isLoadingMore, setIsLoadingMore] = useState(false)

  useEffect(() => {
    const controller = new AbortController()
    setStatus('loading')
    fetchAssets({ search, offset: 0, limit: PAGE_SIZE }, controller.signal)
      .then((page) => {
        dispatch(setItems(page.items))
        setNextOffset(page.nextOffset)
        setHasMore(page.hasMore)
        onSuccess?.(search)
        setStatus('success')
      })
      .catch(() => {
        if (controller.signal.aborted) return
        setStatus('error')
      })
    return () => controller.abort()
  }, [search, onSuccess])

  const loadMore = useCallback(() => {
    if (!hasMore || isLoadingMore) return
    setIsLoadingMore(true)
    fetchAssets({ search, offset: nextOffset, limit: PAGE_SIZE })
      .then((page) => {
        dispatch(addItems(page.items))
        setNextOffset(page.nextOffset)
        setHasMore(page.hasMore)
        onSuccess?.(search)
      })
      .catch(() => {})
      .finally(() => setIsLoadingMore(false))
  }, [search, nextOffset, hasMore, isLoadingMore, onSuccess])

  return { items, status, hasMore, isLoadingMore, loadMore }
}

// Живые цены только для звёздованных активов: один батч-запрос по интервалу.
// Интервал чистится в cleanup, поэтому таймер не течёт при смене набора/размонтировании.
function useLivePrices(selectedIds: string[]): Map<string, number> {
  const [prices, setPrices] = useState<Map<string, number>>(() => new Map())

  useEffect(() => {
    if (selectedIds.length === 0) {
      setPrices(new Map())
      return
    }
    let cancelled = false
    const load = async () => {
      try {
        const { items } = await fetchAssetsByIds(selectedIds)
        if (cancelled) return
        setPrices(new Map(items.map((asset) => [asset.id, asset.price])))
      } catch {
        // не страшно — мигнёт на следующем тике
      }
    }
    load()
    const timer = setInterval(load, LIVE_POLL_MS)
    return () => {
      cancelled = true
      clearInterval(timer)
    }
  }, [selectedIds])

  return prices
}

function LiveUpdateList({
  onToggle,
  onToggleLiveUpdateList,
}: {
  onToggle: (asset: CryptoAsset) => void
  onToggleLiveUpdateList: () => void
}) {
  const selectedItems = useAppSelector((state) => state.watchlist.selectedItems)
  const selectedIds = useMemo(() => Object.keys(selectedItems), [selectedItems])

  const livePrices = useLivePrices(selectedIds)

  if (selectedIds.length === 0) {
    return null
  }

  const total = selectedIds.reduce((sum, id) => {
    return sum + (livePrices.get(id) ?? selectedItems[id].price ?? 0)
  }, 0)

  return (
    <div className="selected-header">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
        <span className="total">Total: {formatPrice(total)}</span>
        <button onClick={onToggleLiveUpdateList}>Показать/Скрыть</button>
      </div>
      <ul className="list">
        {selectedIds.map((id) => {
          const asset = selectedItems[id]
          return (
            <CryptoRow
              key={id}
              asset={asset}
              isSelected={true}
              livePrice={livePrices.get(id)}
              onToggle={onToggle}
            />
          )
        })}
      </ul>
    </div>
  )
}

function App() {
  const dispatch = useAppDispatch()
  const selectedItems = useAppSelector((state) => state.watchlist.selectedItems)
  const [isWatchlistOpen, setIsWatchlistOpen] = useState(true)

  const [search, setSearch] = useState('')
  const debouncedSearch = useDebouncedValue(search, 300)

  const onToggle = useCallback(
    (asset: CryptoAsset) => {
      dispatch(toggleSelection(asset.id, asset))
    },
    [dispatch],
  )

  const [appliedSearch, setAppliedSearch] = useState('')
  const handleSuccess = useCallback((completedSearch: string) => {
    setAppliedSearch(completedSearch)
  }, [])

  const { items, status, hasMore, isLoadingMore, loadMore } = useAssets(debouncedSearch, handleSuccess)

  const assets = useMemo(() => {
    if (items.length === 0) return items
    // Отфильтровываем выбранные элементы, так как они отображаются в отдельном списке сверху.
    return items.filter(({ id }) => !selectedItems[id])
  }, [items, selectedItems])

  const isSearchPending = search !== debouncedSearch
  const showSkeletons = status === 'loading' && items.length === 0
  const isBusy = isSearchPending || status === 'loading'

  return (
    <main className="container">
      <header className="header">
        <h1>Crypto Tracker</h1>
      </header>
      {Object.keys(selectedItems).length > 0 && <section className="panel selected">
        {isWatchlistOpen ? (
          <LiveUpdateList
            onToggleLiveUpdateList={() => setIsWatchlistOpen((prev) => !prev)}
            onToggle={onToggle}
          />
        ) : (
          <button onClick={() => setIsWatchlistOpen(true)} className="accordion-button">
            Показать Watchlist
          </button>
        )}
      </section>}

      <section className="panel">
        <div className="search-row">
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search by name or symbol…"
          />
          {isBusy ? <span className="spinner" role="status" aria-label="Updating" /> : null}
        </div>
        {status === 'error' ? (
          <p className="error">Failed to load assets. Is the API running?</p>
        ) : showSkeletons ? (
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
              {assets.length} assets loaded{appliedSearch ? ` for "${appliedSearch}"` : ''}
            </p>
            <ul className={isBusy ? 'list list--updating' : 'list'}>
                  {assets.map((asset, index) => (
                <CryptoRow
                      key={index}
                  asset={asset}
                      isSelected={!!selectedItems[asset.id]}
                      livePrice={undefined}
                  onToggle={onToggle}
                />
              ))}
            </ul>
            {hasMore && (
              <button className="load-more" onClick={loadMore} disabled={isLoadingMore}>
                {isLoadingMore ? 'Loading more…' : 'Load More'}
              </button>
            )}
          </>
        )}
      </section>
    </main>
  )
}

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
  const checksum = useMemo(() => calcCheckSum(asset), [asset])

  // Держим только дельту последнего изменения; direction — производная от неё.
  const [delta, setDelta] = useState(0)
  const lastPrice = useRef<number | null>(null)

  useEffect(() => {
    const prev = lastPrice.current
    if (prev != null && prev !== price) {
      setDelta(price - prev)
    }
    lastPrice.current = price
  }, [price])

  const direction = delta > 0 ? 'up' : delta < 0 ? 'down' : null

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
          <p style={{ margin: '0 0 4px 0', fontFamily: 'monospace' }}>Checksum: {checksum}</p>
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

ReactDOM.createRoot(rootElement).render(
  <StrictMode>
    <Provider store={store}>
      <App />
    </Provider>
  </StrictMode>,
)
