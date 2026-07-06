import { CryptoListView } from './CryptoListView'

export function App() {
  return (
    <main className="container">
      <header className="panel header">
        <h1>Crypto Tracker</h1>
        <p className="muted">
          Filter the asset list and build a watchlist — selected assets show live prices.
        </p>
      </header>
      <CryptoListView />
    </main>
  )
}
