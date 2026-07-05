const categories = ['L1', 'DeFi', 'Stablecoin']
const FAKE_LATENCY_MS = 250

export const cryptoAssets = Array.from({ length: 900 }, (_, index) => ({
  id: index + 1,
  name: `Asset #${index + 1}`,
  price: Number((10 + (index % 500) * 3.37).toFixed(2)),
  category: categories[index % categories.length],
}))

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

export async function refreshCryptoPrices() {
  await wait(FAKE_LATENCY_MS)

  for (const asset of cryptoAssets) {
    const changePercent = (Math.random() - 0.5) * 0.06
    asset.price = Math.max(0.01, Number((asset.price * (1 + changePercent)).toFixed(2)))
  }
}
