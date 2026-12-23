import { queryOptions } from '@tanstack/react-query'
import { request } from '@/shared/api/client'

export type Instrument = {
  id: number
  ticker: string
  isin: string | null
  name: string
  type: string
  currency: string
}
type Listing = {
  id: number
  exchange: string
  boardId: string
  secId: string
  tradingCurrency: string
  lotSize: number
  primary: boolean
}

export const searchQuery = (query: string, page: number) =>
  queryOptions({
    queryKey: ['instruments', query, page],
    queryFn: () => request<Instrument[]>('GET', '/instruments', undefined, { query, page }),
    enabled: !!query,
  })
export const instrumentQuery = (id: number) =>
  queryOptions({
    queryKey: ['instrument', id],
    queryFn: () => request<Instrument>('GET', '/instruments/' + id),
    staleTime: 300000,
  })
export const listingsQuery = (id: number) =>
  queryOptions({
    queryKey: ['instrument', id, 'listings'],
    queryFn: () => request<Listing[]>('GET', '/instruments/' + id + '/listings'),
  })
