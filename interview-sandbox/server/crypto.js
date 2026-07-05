const FAKE_LATENCY_MS = 250

export const cryptoAssets = [
  { id: 1, name: 'Bitcoin', price: 62340.5, category: 'L1' },
  { id: 2, name: 'Ethereum', price: 3412.8, category: 'L1' },
  { id: 3, name: 'Solana', price: 148.25, category: 'L1' },
  { id: 4, name: 'Cardano', price: 0.45, category: 'L1' },
  { id: 5, name: 'Avalanche', price: 27.6, category: 'L1' },
  { id: 6, name: 'Polkadot', price: 6.85, category: 'L1' },
  { id: 7, name: 'Cosmos', price: 8.2, category: 'L1' },
  { id: 8, name: 'Near Protocol', price: 5.1, category: 'L1' },
  { id: 9, name: 'Aptos', price: 8.75, category: 'L1' },
  { id: 10, name: 'Sui', price: 1.95, category: 'L1' },
  { id: 11, name: 'Tron', price: 0.12, category: 'L1' },
  { id: 12, name: 'Toncoin', price: 5.4, category: 'L1' },
  { id: 13, name: 'Algorand', price: 0.18, category: 'L1' },
  { id: 14, name: 'Tezos', price: 0.85, category: 'L1' },
  { id: 15, name: 'Uniswap', price: 7.3, category: 'DeFi' },
  { id: 16, name: 'Aave', price: 95.5, category: 'DeFi' },
  { id: 17, name: 'Maker', price: 1620, category: 'DeFi' },
  { id: 18, name: 'Curve DAO', price: 0.42, category: 'DeFi' },
  { id: 19, name: 'Compound', price: 52.1, category: 'DeFi' },
  { id: 20, name: 'PancakeSwap', price: 2.15, category: 'DeFi' },
  { id: 21, name: 'Lido DAO', price: 1.85, category: 'DeFi' },
  { id: 22, name: 'Synthetix', price: 2.6, category: 'DeFi' },
  { id: 23, name: 'Yearn Finance', price: 6100, category: 'DeFi' },
  { id: 24, name: 'dYdX', price: 1.55, category: 'DeFi' },
  { id: 25, name: '1inch', price: 0.38, category: 'DeFi' },
  { id: 26, name: 'Balancer', price: 3.2, category: 'DeFi' },
  { id: 27, name: 'Convex Finance', price: 2.95, category: 'DeFi' },
  { id: 28, name: 'Tether', price: 1.0, category: 'Stablecoin' },
  { id: 29, name: 'USD Coin', price: 1.0, category: 'Stablecoin' },
  { id: 30, name: 'Dai', price: 1.0, category: 'Stablecoin' },
  { id: 31, name: 'TrueUSD', price: 0.999, category: 'Stablecoin' },
  { id: 32, name: 'Frax', price: 0.998, category: 'Stablecoin' },
  { id: 33, name: 'Pax Dollar', price: 1.001, category: 'Stablecoin' },
  { id: 34, name: 'Gemini Dollar', price: 1.0, category: 'Stablecoin' },
  { id: 35, name: 'sUSD', price: 0.997, category: 'Stablecoin' },
]

const CATEGORY_BASE_RISK = {
  Stablecoin: 15,
  L1: 45,
  DeFi: 60,
}

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

export async function findCryptoAssets(search) {
  await wait(FAKE_LATENCY_MS)

  const query = search.toLowerCase()
  return cryptoAssets.filter((asset) => asset.name.toLowerCase().includes(query))
}

export async function findCryptoAssetById(id) {
  await wait(FAKE_LATENCY_MS)

  const asset = cryptoAssets.find((item) => item.id === id)
  if (!asset) {
    return null
  }

  const changePercent = (Math.random() - 0.5) * 0.06
  asset.price = Math.max(0.01, Number((asset.price * (1 + changePercent)).toFixed(2)))
  return asset
}

// Имитация вызова аналитического сервиса: реальный risk score считался бы
// по истории волатильности, здесь — базовый уровень по категории плюс шум,
// как будто рынок только что чуть-чуть шевельнулся.
export async function calculateRiskScore(id) {
  await wait(FAKE_LATENCY_MS)

  const asset = cryptoAssets.find((item) => item.id === id)
  if (!asset) {
    return null
  }

  const base = CATEGORY_BASE_RISK[asset.category] ?? 50
  const jitter = (Math.random() - 0.5) * 20
  return Math.round(Math.max(1, Math.min(99, base + jitter)))
}
