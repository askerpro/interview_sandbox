import { useState } from 'react'
import { CryptoListView } from './CryptoListView'
import { WatchlistView } from './WatchlistView'
import { useAppSelector } from './store'

type Tab = 'market' | 'watchlist'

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

      {tab === 'market' ? <CryptoListView /> : <WatchlistView />}
    </main>
  )
}
