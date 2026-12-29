import { RULES } from '@/data/economy'
import type { Auction } from '@/net/types'

/** Menor lance aceito. A conta do banco é a que vale; esta só ajuda a preencher. */
export function minimumBid({ price, startPrice }: Pick<Auction, 'price' | 'startPrice'>): number {
  if (price === null) return startPrice
  return price + Math.max(1, Math.ceil((price * RULES.auctionStepPercent) / 100))
}
