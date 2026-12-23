import { queryOptions, useMutation, useQueryClient } from '@tanstack/react-query'
import { request } from '@/shared/api/client'
import type {
  Account,
  Analysis,
  Cash,
  Category,
  Holding,
  Plan,
  Portfolio,
  Position,
  Summary,
  Transaction,
} from '../model'

const root = '/portfolios'
const path = (id: string) => root + '/' + encodeURIComponent(id)

function list<T>(id: string, resource: string, accountId?: string) {
  return queryOptions({
    queryKey: ['portfolios', id, resource, accountId],
    queryFn: () =>
      request<T>('GET', path(id) + '/' + resource, undefined, { accountId: accountId || undefined }),
  })
}

export const portfoliosQuery = queryOptions({
  queryKey: ['portfolios', 'list'],
  queryFn: () => request<Portfolio[]>('GET', root),
})
export const portfolioQuery = (id: string) =>
  queryOptions({
    queryKey: ['portfolios', id],
    queryFn: () => request<Portfolio>('GET', path(id)),
  })
export const accountsQuery = (id: string) => list<Account[]>(id, 'accounts')
export const holdingsQuery = (id: string, account?: string) => list<Holding[]>(id, 'positions', account)
export const cashQuery = (id: string, account?: string) => list<Cash[]>(id, 'cash', account)
export const summaryQuery = (id: string, account?: string) => list<Summary>(id, 'summary', account)
export const transactionsQuery = (id: string, account?: string) =>
  list<Transaction[]>(id, 'transactions', account)
export const categoriesQuery = (id: string) => list<Category[]>(id, 'categories')
const categoryPath = (category: string) => 'categories/' + encodeURIComponent(category)
export const treeQuery = (id: string, category: string) =>
  list<{ positions: Position[] }>(id, categoryPath(category) + '/positions')
export const analysisQuery = (id: string, category: string) =>
  list<Analysis>(id, categoryPath(category) + '/analysis')
export const recommend = (id: string, data: object) =>
  request<Plan>('POST', path(id) + '/rebalancing', data)

export const portfolios = { url: root }
export const accounts = (id: string) => ({ url: path(id) + '/accounts', id })
export const transactions = (id: string) => ({ url: path(id) + '/transactions', id })
export const categories = (id: string) => ({ url: path(id) + '/categories', id })
export const tree = (id: string, category: string) => ({
  url: path(id) + '/' + categoryPath(category) + '/positions',
  id,
  replace: true,
})

export type Resource = { url: string; id?: string; replace?: boolean }
export function useSave(resource: Resource, close: (createdId?: string) => void, itemId?: string) {
  const cache = useQueryClient()
  return useMutation({
    mutationFn: async (data: object | 'delete') => {
      const url = resource.url + (itemId ? '/' + itemId : '')
      if (data === 'delete') return request('DELETE', url)
      return request<{ id?: string }>(itemId ? 'PATCH' : resource.replace ? 'PUT' : 'POST', url, data)
    },
    onSuccess: async (result) => {
      close(result && !itemId ? result.id : undefined)
      if (!resource.id) await cache.invalidateQueries({ queryKey: portfoliosQuery.queryKey })
      const id = resource.id ?? itemId
      if (id) await cache.invalidateQueries({ queryKey: ['portfolios', id] })
    },
  })
}
