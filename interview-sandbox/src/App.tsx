import { lazy, Suspense, useState } from 'react'
import { CryptoListView } from './CryptoListView'
import { useAppSelector } from './store'

type Tab = 'market' | 'watchlist'

// Watchlist грузится отдельным чанком по требованию — первый заход на вкладку.
// Так код живых цен не попадает в initial bundle, пока его не открыли.
const WatchlistView = lazy(() =>
  import('./WatchlistView').then((module) => ({ default: module.WatchlistView })),
)

export function App() {
  const [tab, setTab] = useState<Tab>('market')
  const watchlistCount = useAppSelector((state) => state.watchlist.selectedIds.length)

  return (
    <main className="container">
      <nav className="tabs">
        <button
          className={tab === 'market' ? 'tab tab--active' : 'tab'}
          onClick={() => setTab('market')}
        >
          Market
        </button>
        <button
          className={tab === 'watchlist' ? 'tab tab--active' : 'tab'}
          onClick={() => setTab('watchlist')}
        >
          Watchlist ({watchlistCount})
        </button>
      </nav>

      {tab === 'market' ? (
        <CryptoListView />
      ) : (
        <Suspense
          fallback={
            <section className="panel">
              <p className="muted">Loading watchlist…</p>
            </section>
          }
        >
          <WatchlistView />
        </Suspense>
      )}
    </main>
  )
}
