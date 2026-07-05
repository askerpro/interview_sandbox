export type CryptoAsset = {
  id: number
  name: string
  price: number
  category: 'L1' | 'DeFi' | 'Stablecoin'
}

const categories: Array<CryptoAsset['category']> = ['L1', 'DeFi', 'Stablecoin']

export const mockCryptoAssets: CryptoAsset[] = Array.from({ length: 900 }, (_, index) => ({
  id: index + 1,
  name: `Asset #${index + 1}`,
  price: Number((10 + (index % 500) * 3.37).toFixed(2)),
  category: categories[index % categories.length],
}))
