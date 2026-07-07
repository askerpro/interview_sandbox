import { memo, useCallback, useEffect, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { fetchAssets, fetchCategories, type CryptoAsset } from './api'
import { useAppDispatch, useAppSelector, toggleSelection } from './store'

const MAX_RENDERED = 100

export function formatPrice(price: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: price < 1 ? 4 : 2,
  }).format(price)
}

// Локальный дебаунс: в queryKey уходит уже устоявшееся значение, а не каждый
// набранный символ — иначе на каждый keystroke летит медленный запрос.
function useDebouncedValue<T>(value: T, delayMs: number): T {
  const [debounced, setDebounced] = useState(value)
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delayMs)
    return () => clearTimeout(timer)
  }, [value, delayMs])
  return debounced
}

// Вкладка Market (Арка A): фильтр + список. Живых цен и панели тут нет.
export function CryptoListView() {
  const dispatch = useAppDispatch()
  const queryClient = useQueryClient()
  const selectedIds = useAppSelector((state) => state.watchlist.selectedIds)

  // Состояние фильтра — локальное (client state). Список — server state в кэше RQ.
  const [category, setCategory] = useState('All')
  const [search, setSearch] = useState('')
  const debouncedSearch = useDebouncedValue(search, 300)

  // При добавлении сидируем объект в кэш ['asset', id] → на вкладке Watchlist
  // карточка сразу с данными. В стор кладём только id.
  const onToggle = useCallback(
    (asset: CryptoAsset) => {
      queryClient.setQueryData(['asset', asset.id], asset)
      dispatch(toggleSelection(asset.id))
    },
    [dispatch, queryClient],
  )

  const categoriesQuery = useQuery({ queryKey: ['categories'], queryFn: fetchCategories })

  // Динамический queryKey: фильтрация на сервере, RQ кэширует по ключу и сам
  // гасит гонку ответов (устаревший ключ не перетирает актуальный).
  const assetsQuery = useQuery({
    queryKey: ['assets', category, debouncedSearch],
    queryFn: () => fetchAssets({ category, search: debouncedSearch }),
    placeholderData: (previous) => previous,
  })

  const assets = assetsQuery.data ?? []
  const categories = ['All', ...(categoriesQuery.data ?? [])]

  // «Занят» = ввод обогнал запрос (идёт дебаунс) ИЛИ запрос уже летит.
  const isSearchPending = search !== debouncedSearch
  const isBusy = (isSearchPending || assetsQuery.isFetching) && !assetsQuery.isLoading

  return (
    <>
      <FilterBar
        categories={categories}
        category={category}
        onCategory={setCategory}
        search={search}
        onSearch={setSearch}
        busy={isBusy}
      />

      <AssetList
        assets={assets}
        selectedIds={selectedIds}
        isError={assetsQuery.isError}
        isLoading={assetsQuery.isLoading}
        busy={isBusy}
        onToggle={onToggle}
      />
    </>
  )
}

// Фильтры: чипы категорий + поиск. Состояние живёт в родителе, сюда — пропсами.
function FilterBar({
  categories,
  category,
  onCategory,
  search,
  onSearch,
  busy,
}: {
  categories: string[]
  category: string
  onCategory: (name: string) => void
  search: string
  onSearch: (value: string) => void
  busy: boolean
}) {
  return (
    <section className="panel filters">
      <div className="chips">
        {categories.map((name) => (
          <button
            key={name}
            className={name === category ? 'chip chip--active' : 'chip'}
            onClick={() => onCategory(name)}
          >
            {name}
          </button>
        ))}
      </div>
      <div className="search-row">
        <input
          value={search}
          onChange={(event) => onSearch(event.target.value)}
          placeholder="Search by name or symbol…"
        />
        {/* Спиннер у инпута зажигается сразу с началом дебаунса */}
        {busy ? <span className="spinner" role="status" aria-label="Updating" /> : null}
      </div>
    </section>
  )
}

// Список: error / холодный старт (скелетон) / данные. Данные приходят готовыми.
function AssetList({
  assets,
  selectedIds,
  isError,
  isLoading,
  busy,
  onToggle,
}: {
  assets: CryptoAsset[]
  selectedIds: string[]
  isError: boolean
  isLoading: boolean
  busy: boolean
  onToggle: (asset: CryptoAsset) => void
}) {
  return (
    <section className="panel">
      {isError ? (
        <p className="error">Failed to load assets. Is the API running?</p>
      ) : isLoading ? (
        <ul className="list">
          {Array.from({ length: 6 }).map((_, index) => (
            <li key={index} className="card card--skeleton">
              <span className="skeleton skeleton-bar" />
            </li>
          ))}
        </ul>
      ) : (
        <>
          <div className={busy ? 'progress progress--on' : 'progress'} aria-hidden="true">
            <span className="progress-bar" />
          </div>
          <p className="muted">
            {assets.length} assets
            {assets.length > MAX_RENDERED ? ` (showing ${MAX_RENDERED})` : ''}
          </p>
          <ul className={busy ? 'list list--updating' : 'list'}>
            {assets.slice(0, MAX_RENDERED).map((asset) => (
              <CryptoCard
                key={asset.id}
                asset={asset}
                isSelected={selectedIds.includes(asset.id)}
                onToggle={onToggle}
              />
            ))}
          </ul>
        </>
      )}
    </section>
  )
}

// Карточка списка: презентационная, мемоизирована. Живого обновления и анимаций
// тут нет — это забота LiveCard на вкладке Watchlist.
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
    <li className={isSelected ? 'card card--selected' : 'card'}>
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
    </li>
  )
}

const CryptoCard = memo(CardView)
