import { http, HttpResponse } from 'msw'
import { account, portfolio, profile, summary } from '../fixtures/portfolio'

export const portfolioHandlers = [
  http.get('/api/users/me', () => HttpResponse.json(profile)),
  http.get('/api/portfolios', () => HttpResponse.json([portfolio])),
  http.get('/api/portfolios/p1', () => HttpResponse.json(portfolio)),
  http.get('/api/portfolios/p1/accounts', () => HttpResponse.json([account])),
  http.get('/api/portfolios/p1/summary', () => HttpResponse.json(summary)),
  http.get('/api/portfolios/p1/cash', () => HttpResponse.json([])),
  http.get('/api/portfolios/p1/positions', () => HttpResponse.json([])),
]
