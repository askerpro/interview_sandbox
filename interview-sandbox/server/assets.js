const categories = ['L1', 'DeFi', 'Stablecoin']
const FAKE_LATENCY_MS = 250

export const assets = Array.from({ length: 900 }, (_, index) => ({
  id: index + 1,
  name: `Asset #${index + 1}`,
  price: Number((10 + (index % 500) * 3.37).toFixed(2)),
  category: categories[index % categories.length],
}))

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

export async function findAssets(search) {
  await wait(FAKE_LATENCY_MS)

  const query = search.toLowerCase()
  return assets.filter((asset) => asset.name.toLowerCase().includes(query))
}

export async function refreshPrices() {
  await wait(FAKE_LATENCY_MS)

  for (const asset of assets) {
    const changePercent = (Math.random() - 0.5) * 0.06
    asset.price = Math.max(0.01, Number((asset.price * (1 + changePercent)).toFixed(2)))
  }
}
