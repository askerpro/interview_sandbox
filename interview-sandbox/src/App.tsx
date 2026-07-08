import { StrictMode, useEffect, useMemo, useRef, useState } from 'react'
import ReactDOM from 'react-dom/client'
import { Provider } from 'react-redux'
import * as CryptoJS from 'crypto-js'
import { fetchAssets, fetchAssetById, type CryptoAsset } from './api'
import { store, useAppDispatch, useAppSelector, toggleSelection, setItems } from './store'
import './style.css'

const LIVE_POLL_MS = 4000
const HASH_ITERATIONS = 30

function formatPrice(price: number): string {
  return `$${price}`;
}

// Контрольная сумма актива (PBKDF2).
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

// Грузим список активов при изменении строки поиска.
function useAssets(search: string, onSuccess?: (search: string) => void) {
  const dispatch = useAppDispatch()
  const items = useAppSelector((state) => state.assets.items)
  const [status, setStatus] = useState<LoadStatus>('loading')

  useEffect(() => {
    setStatus('loading')
    // Тянем всю базу разом, чтобы поиск работал мгновенно
    fetchAssets({ search, limit: 10000 })
      .then((page) => {
        dispatch(setItems(page.items))
        onSuccess?.(search)
        setStatus('success')
      })
      .catch(() => {
        setStatus('error')
      })
  }, [search, onSuccess])

  return { items, status }
}

function LiveUpdateList({
  onToggle,
  onToggleLiveUpdateList,
}: {
  onToggle: (asset: CryptoAsset) => void
  onToggleLiveUpdateList: () => void
}) {
  const selectedItems = useAppSelector((state) => ({ ...state.watchlist.selectedItems }))
  const selectedIds = useMemo(() => Object.keys(selectedItems), [selectedItems])

  if (selectedIds.length === 0) {
    return null
  }

  const total = selectedIds.reduce((sum, id) => {
    return sum + (selectedItems[id].price ?? 0)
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

  const onToggle = (asset: CryptoAsset) => {
    dispatch(toggleSelection(asset.id, asset))
  }

  const [appliedSearch, setAppliedSearch] = useState('')
  const handleSuccess = (completedSearch: string) => {
    setAppliedSearch(completedSearch)
  }

  const { items, status } = useAssets(search, handleSuccess)

  const assets = useMemo(() => {
    if (items.length === 0) return items
    // Отфильтровываем выбранные элементы, так как они отображаются в отдельном списке сверху.
    return items.filter(({ id }) => !selectedItems[id])
  }, [items, selectedItems])

  const showSkeletons = status === 'loading' && items.length === 0
  const isBusy = status === 'loading'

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
                  onToggle={onToggle}
                />
              ))}
            </ul>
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
  onToggle,
}: {
  asset: CryptoAsset
  isSelected: boolean
  onToggle: (asset: CryptoAsset) => void
}) {
  const checksum = calcCheckSum(asset);

  // Звёздованная карточка сама опрашивает свою цену по интервалу.
  const [price, setPrice] = useState(asset.price)
  const [delta, setDelta] = useState(0)
  const [direction, setDirection] = useState<Direction>(null)
  const lastPrice = useRef<number | null>(null)
  const priceRef = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    if (!isSelected) return
    const poll = async () => {
      const fresh = await fetchAssetById(asset.id)
      if (lastPrice.current != null) {
        setDelta(fresh.price - lastPrice.current)
        setDirection(fresh.price >= price ? 'up' : 'down')
        // подсвечиваем ячейку цвета изменения
        priceRef.current!.style.color = fresh.price >= lastPrice.current ? '#16a34a' : '#dc2626'
      }
      lastPrice.current = fresh.price
      setPrice(fresh.price)
    }
    poll()
    setInterval(poll, LIVE_POLL_MS)
  }, [asset.id, isSelected])

  return (
    <li className={isSelected ? 'card card--selected' : 'card'} style={{ display: 'block' }}>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr auto auto', alignItems: 'center', gap: '12px' }}>
        <div className="card-title">
          <span className="card-name">{asset.name}</span>
          <span className="card-symbol">{asset.symbol}</span>
        </div>
        <div className="card-meta">
          <span className="card-price" ref={priceRef}>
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

const CryptoRow = CryptoRowView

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
