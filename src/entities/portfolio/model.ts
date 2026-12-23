export type Category = { id: string; name: string; description: string | null }
export type Portfolio = Category & {
  mainCurrency: string
  targetAmount: number | null
  targetDate: string | null
  color: string | null
  archived: boolean
}
export type Account = {
  id: string
  name: string
  broker: string | null
  commissionRate: number | null
  archived: boolean
}
export type Cash = { accountId: string; currency: string; balance: number }
export type Holding = {
  accountId: string
  instrumentId: number
  ticker: string
  isin: string | null
  name: string
  type: string
  currency: string
  quantity: number
  averagePurchasePrice: number
  costBasis: number
}
export type Summary = {
  currency: string
  cashValue: number | null
  assetsValue: number | null
  totalValue: number | null
  missingRates: string[]
  missingQuotes: number[]
}
export const operations = {
  DEPOSIT: 'Пополнение',
  BUY: 'Покупка',
  SELL: 'Продажа',
  WITHDRAWAL: 'Вывод средств',
  DIVIDEND: 'Дивиденды',
  COUPON: 'Купон',
  INTEREST: 'Проценты',
  COMMISSION: 'Комиссия',
  TAX: 'Налог',
  REDEMPTION: 'Погашение',
  AMORTIZATION: 'Амортизация',
  TRANSFER_IN: 'Входящий перевод',
  TRANSFER_OUT: 'Исходящий перевод',
  OPENING_BALANCE: 'Начальный остаток',
}
export type Transaction = {
  id: string
  accountId: string
  type: keyof typeof operations
  currency: string
  instrumentId: number | null
  quantity: number | null
  price: number | null
  amount: number
  commission: number
  appliedCommissionRate: number | null
  tax: number
  transactionDate: string
  description: string | null
}
export type Target = { instrumentId: number; targetShare: number | null }
export type Position = {
  id: string
  parentId: string | null
  name: string
  targetShare: number
  tolerance: number
  instruments: Target[]
}
type Metrics = { valueRub: number; actualShare: number | null; deviation: number | null }
export type Analysis = {
  portfolioValueRub: number
  cashValueRub: number
  unassignedInstrumentIds: number[]
  positions: (Omit<Position, 'instruments'> &
    Metrics & {
      outsideTolerance: boolean | null
      instruments: (Target & Metrics)[]
    })[]
}
export type Plan = {
  trades: {
    accountId: string
    instrumentId: number
    listingId: number
    direction: 'BUY' | 'SELL'
    lots: number
    lotSize: number
    price: number
    amount: number
    currency: string
  }[]
  remainingCash: Cash[]
  categoryImpacts: Record<
    string,
    {
      deviationBefore: number | null
      deviationAfter: number | null
      change: number | null
      missingInstrumentIds: number[]
    }
  >
  emptyCategoryIds: string[]
}

export function accountName(accounts: Account[], id: string) {
  return accounts.find((a) => a.id === id)?.name ?? id
}
