import { RULES } from '@/data/economy'
import type { Auction } from '@/net/types'

/** Menor lance aceito. A conta do banco é a que vale; esta só ajuda a preencher. */
export function minimumBid({ price, startPrice }: Pick<Auction, 'price' | 'startPrice'>): number {
  if (price === null) return startPrice
  return price + Math.max(1, Math.ceil((price * RULES.auctionStepPercent) / 100))
}

export type BidSize = 'low' | 'normal' | 'high'

const GROWTH: Readonly<Record<BidSize, number>> = { low: 1, normal: 1.15, high: 1.4 }

/** Três lances prontos: o menor aceito, um pouco acima e um para assustar. Sem repetidos nem acima do limite. */
export function readyBids(auction: Pick<Auction, 'price' | 'startPrice'>): { size: BidSize; amount: number }[] {
  const minimum = minimumBid(auction)
  const bids: { size: BidSize; amount: number }[] = []
  for (const size of ['low', 'normal', 'high'] as const) {
    const amount = Math.ceil(minimum * GROWTH[size])
    if (amount <= RULES.auctionMaxPrice && !bids.some((bid) => bid.amount === amount)) bids.push({ size, amount })
  }
  return bids
}
