const FAKE_LATENCY_MS = 250

export const cryptoAssets = [
  { name: 'Bitcoin', price: 62340.5, category: 'L1' },
  { name: 'Ethereum', price: 3412.8, category: 'L1' },
  { name: 'Solana', price: 148.25, category: 'L1' },
  { name: 'Cardano', price: 0.45, category: 'L1' },
  { name: 'Avalanche', price: 27.6, category: 'L1' },
  { name: 'Polkadot', price: 6.85, category: 'L1' },
  { name: 'Cosmos', price: 8.2, category: 'L1' },
  { name: 'Near Protocol', price: 5.1, category: 'L1' },
  { name: 'Aptos', price: 8.75, category: 'L1' },
  { name: 'Sui', price: 1.95, category: 'L1' },
  { name: 'Tron', price: 0.12, category: 'L1' },
  { name: 'Toncoin', price: 5.4, category: 'L1' },
  { name: 'Algorand', price: 0.18, category: 'L1' },
  { name: 'Tezos', price: 0.85, category: 'L1' },
  { name: 'Uniswap', price: 7.3, category: 'DeFi' },
  { name: 'Aave', price: 95.5, category: 'DeFi' },
  { name: 'Maker', price: 1620, category: 'DeFi' },
  { name: 'Curve DAO', price: 0.42, category: 'DeFi' },
  { name: 'Compound', price: 52.1, category: 'DeFi' },
  { name: 'PancakeSwap', price: 2.15, category: 'DeFi' },
  { name: 'Lido DAO', price: 1.85, category: 'DeFi' },
  { name: 'Synthetix', price: 2.6, category: 'DeFi' },
  { name: 'Yearn Finance', price: 6100, category: 'DeFi' },
  { name: 'dYdX', price: 1.55, category: 'DeFi' },
  { name: '1inch', price: 0.38, category: 'DeFi' },
  { name: 'Balancer', price: 3.2, category: 'DeFi' },
  { name: 'Convex Finance', price: 2.95, category: 'DeFi' },
  { name: 'Tether', price: 1.0, category: 'Stablecoin' },
  { name: 'USD Coin', price: 1.0, category: 'Stablecoin' },
  { name: 'Dai', price: 1.0, category: 'Stablecoin' },
  { name: 'TrueUSD', price: 0.999, category: 'Stablecoin' },
  { name: 'Frax', price: 0.998, category: 'Stablecoin' },
  { name: 'Pax Dollar', price: 1.001, category: 'Stablecoin' },
  { name: 'Gemini Dollar', price: 1.0, category: 'Stablecoin' },
  { name: 'sUSD', price: 0.997, category: 'Stablecoin' },
]

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

export async function findCryptoAssets() {
  await wait(FAKE_LATENCY_MS)

  return cryptoAssets
}

export async function findCryptoAssetByName(name) {
  await wait(FAKE_LATENCY_MS)

  const asset = cryptoAssets.find((item) => item.name === name)
  if (!asset) {
    return null
  }

  const changePercent = (Math.random() - 0.5) * 0.06
  asset.price = Math.max(0.01, Number((asset.price * (1 + changePercent)).toFixed(2)))
  return asset
}
