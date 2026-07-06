// Детерминированный генератор большого списка криптоактивов.
// Цель — крупный payload (~6000 записей), чтобы клиентская фильтрация всего
// списка была ощутимо медленной, а серверная фильтрация давала выигрыш.
// Данные стабильны между перезапусками (seeded RNG), чтобы поведение
// песочницы было воспроизводимым.

const CATEGORIES = ['L1', 'DeFi', 'Stablecoin', 'GameFi', 'Meme', 'Oracle', 'L2']

// Немного «настоящих» активов сверху — чтобы поиск по знакомым именам работал.
const CURATED = [
  { name: 'Bitcoin', symbol: 'BTC', category: 'L1', price: 62340.5 },
  { name: 'Ethereum', symbol: 'ETH', category: 'L1', price: 3412.8 },
  { name: 'Solana', symbol: 'SOL', category: 'L1', price: 148.25 },
  { name: 'Cardano', symbol: 'ADA', category: 'L1', price: 0.45 },
  { name: 'Avalanche', symbol: 'AVAX', category: 'L1', price: 27.6 },
  { name: 'Uniswap', symbol: 'UNI', category: 'DeFi', price: 7.3 },
  { name: 'Aave', symbol: 'AAVE', category: 'DeFi', price: 95.5 },
  { name: 'Maker', symbol: 'MKR', category: 'DeFi', price: 1620 },
  { name: 'Tether', symbol: 'USDT', category: 'Stablecoin', price: 1.0 },
  { name: 'USD Coin', symbol: 'USDC', category: 'Stablecoin', price: 1.0 },
  { name: 'Dai', symbol: 'DAI', category: 'Stablecoin', price: 1.0 },
  { name: 'Arbitrum', symbol: 'ARB', category: 'L2', price: 1.15 },
  { name: 'Optimism', symbol: 'OP', category: 'L2', price: 2.35 },
  { name: 'Chainlink', symbol: 'LINK', category: 'Oracle', price: 14.2 },
]

const PREFIXES = [
  'Nova', 'Quantum', 'Hyper', 'Aero', 'Lumen', 'Vertex', 'Zenith', 'Cipher',
  'Astro', 'Pulse', 'Flux', 'Orbit', 'Nexus', 'Prism', 'Delta', 'Echo',
  'Titan', 'Helix', 'Vector', 'Nimbus', 'Cobalt', 'Aurora', 'Onyx', 'Solar',
]
const ROOTS = [
  'Chain', 'Swap', 'Net', 'Ledger', 'Node', 'Vault', 'Yield', 'Bridge',
  'Stake', 'Mint', 'Dao', 'Coin', 'Pay', 'Cash', 'Finance', 'Protocol',
  'Labs', 'Dex', 'Bank', 'Fund',
]

// Небольшой seeded PRNG (mulberry32) — детерминированный и достаточный.
function mulberry32(seed) {
  let a = seed >>> 0
  return function () {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function priceForCategory(category, rnd) {
  if (category === 'Stablecoin') {
    return Number((0.995 + rnd() * 0.01).toFixed(4)) // ~1.00
  }
  // Широкий разброс, включая копеечные и «дорогие» активы.
  const magnitude = Math.floor(rnd() * 6) // 0..5
  const base = rnd() * Math.pow(10, magnitude)
  return Number(Math.max(0.0001, base).toFixed(4))
}

function buildAssets(total) {
  const rnd = mulberry32(1337)
  const assets = []
  const seen = new Set()

  for (const item of CURATED) {
    const id = item.symbol.toLowerCase()
    seen.add(item.name)
    assets.push({ id, ...item })
  }

  let counter = 0
  while (assets.length < total) {
    const prefix = PREFIXES[Math.floor(rnd() * PREFIXES.length)]
    const root = ROOTS[Math.floor(rnd() * ROOTS.length)]
    const name = `${prefix} ${root}`
    // Гарантируем уникальность имени, добавляя порядковый индекс при коллизии.
    const uniqueName = seen.has(name) ? `${name} ${++counter}` : name
    seen.add(uniqueName)

    const category = CATEGORIES[Math.floor(rnd() * CATEGORIES.length)]
    const symbol =
      (prefix.slice(0, 2) + root.slice(0, 2)).toUpperCase() +
      String(assets.length % 100).padStart(2, '0')

    assets.push({
      id: `gen-${assets.length}`,
      name: uniqueName,
      symbol,
      category,
      price: priceForCategory(category, rnd),
    })
  }

  return assets
}

export const ASSET_COUNT = 6000
export const CATEGORY_LIST = CATEGORIES

// Единый источник данных на время жизни процесса.
export const assets = buildAssets(ASSET_COUNT)
