import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterAll, afterEach, beforeAll, expect, test } from 'vitest'
import { http, HttpResponse, delay } from 'msw'
import { setupServer } from 'msw/node'
import { portfolioHandlers } from '@/mocks/handlers/portfolio'
import { portfolio, summary } from '@/mocks/fixtures/portfolio'
import { changeSession, request } from '@/shared/api/client'
import { App } from './App'

const api = setupServer(...portfolioHandlers)
const pair = { accessToken: 'first', refreshToken: 'old' }
beforeAll(() => api.listen({ onUnhandledFrame: 'error' }))
afterEach(() => {
  cleanup()
  changeSession(null)
  api.resetHandlers()
})
afterAll(() => api.close())

function open(path = '/') {
  changeSession(pair)
  render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  )
}

test('регистрация открывает портфели, выход с ответом 204 удаляет сессию', async () => {
  let token: unknown
  api.use(
    http.post('/api/auth/register', () => HttpResponse.json(pair, { status: 201 })),
    http.post('/api/auth/logout', async ({ request }) => {
      token = await request.json()
      return new HttpResponse(null, { status: 204 })
    }),
  )
  render(
    <MemoryRouter initialEntries={['/register']}>
      <App />
    </MemoryRouter>,
  )
  fireEvent.change(await screen.findByLabelText('Электронная почта'), {
    target: { value: 'user@example.org' },
  })
  fireEvent.change(screen.getByLabelText('Пароль'), { target: { value: 'example-pass-123' } })
  fireEvent.click(screen.getByRole('button', { name: 'Создать аккаунт' }))
  await screen.findByText(portfolio.name)
  fireEvent.click(screen.getByRole('button', { name: 'Выйти' }))
  await screen.findByRole('heading', { name: 'Вход в Investo' })
  await waitFor(() => expect(token).toEqual({ refreshToken: 'old' }))
  expect(sessionStorage.getItem('investo.session')).toBeNull()
})

test('параллельные 401 обновляют пару один раз и повторяют запросы', async () => {
  let refreshes = 0
  api.use(
    http.post('/api/auth/refresh', async ({ request }) => {
      refreshes++
      expect(await request.json()).toEqual({ refreshToken: 'old' })
      await delay(20)
      return HttpResponse.json({ accessToken: 'second', refreshToken: 'new' })
    }),
    http.get('/api/portfolios', ({ request }) =>
      request.headers.get('authorization') === 'Bearer second'
        ? HttpResponse.json([portfolio])
        : new HttpResponse(null, { status: 401 }),
    ),
  )
  changeSession(pair)
  const results = await Promise.all([request('GET', '/portfolios'), request('GET', '/portfolios')])
  expect(results).toEqual([[portfolio], [portfolio]])
  expect(refreshes).toBe(1)
  expect(JSON.parse(sessionStorage.getItem('investo.session')!)).toEqual({
    accessToken: 'second',
    refreshToken: 'new',
  })
})

test('при смене пользователя старые портфели исчезают до загрузки новых', async () => {
  open()
  await screen.findByText(portfolio.name)
  api.use(
    http.get('/api/portfolios', async () => {
      await delay(60)
      return HttpResponse.json([])
    }),
  )
  act(() => changeSession({ accessToken: 'other', refreshToken: 'different' }))
  expect(screen.queryByText(portfolio.name)).toBeNull()
  expect(screen.getByRole('status')).toBeDefined()
  await screen.findByText('Создайте первый портфель')
})

test('ошибка ProblemDetail допускает повторную загрузку', async () => {
  api.use(
    http.get(
      '/api/portfolios',
      () => HttpResponse.json({ detail: 'Сервис временно недоступен' }, { status: 503 }),
      { once: true },
    ),
  )
  open()
  await screen.findByText('Сервис временно недоступен')
  fireEvent.click(screen.getByText('Повторить'))
  await screen.findByText(portfolio.name)
})

test('добавление пополнения обновляет сводку портфеля', async () => {
  let body: unknown
  api.use(
    http.post('/api/portfolios/p1/transactions', async ({ request }) => {
      body = await request.json()
      return HttpResponse.json({ id: 't1' }, { status: 201 })
    }),
    http.get('/api/portfolios/p1/summary', () =>
      HttpResponse.json(body ? { ...summary, totalValue: 1123, cashValue: 1123 } : summary),
    ),
  )
  open('/portfolios/p1')
  fireEvent.click(await screen.findByRole('button', { name: 'Добавить операцию' }))
  const dialog = within(await screen.findByRole('dialog'))
  fireEvent.change(dialog.getByLabelText('Сумма'), { target: { value: '123' } })
  fireEvent.click(dialog.getByRole('button', { name: 'Добавить операцию' }))
  await waitFor(() =>
    expect(body).toMatchObject({ accountId: 'a1', type: 'DEPOSIT', amount: '123', currency: 'RUB' }),
  )
  await screen.findAllByText(/1\s?123\sRUB/)
})

test('обзор группирует бумаги по данным позиций без запросов к справочнику', async () => {
  const holding = {
    accountId: 'a1',
    currency: 'RUB',
    quantity: 1,
    averagePurchasePrice: 100,
    costBasis: 100,
  }
  const stock = {
    ...holding,
    instrumentId: 1,
    ticker: 'SBER',
    name: 'Сбербанк',
    type: 'STOCK',
    isin: 'RU0009029540',
  }
  let cardRequests = 0
  api.use(
    http.get('/api/portfolios/p1/positions', () =>
      HttpResponse.json([
        stock,
        { ...stock, accountId: 'a2' },
        { ...holding, instrumentId: 2, ticker: 'SU123', name: 'ОФЗ 123', type: 'BOND', isin: null },
        { ...holding, instrumentId: 3, ticker: 'XYZ', name: 'Фонд XYZ', type: 'FUND', isin: null },
      ]),
    ),
    http.get('/api/portfolios/p1/summary', () =>
      HttpResponse.json({ ...summary, missingQuotes: [1], totalValue: null, assetsValue: null }),
    ),
    http.get('/api/instruments/:id', () => {
      cardRequests++
      return new HttpResponse(null, { status: 404 })
    }),
  )
  open('/portfolios/p1')
  const table = within(await screen.findByRole('table', { name: 'Бумаги по типам инструментов' }))
  const stocks = await table.findByRole('button', { name: 'Акции' })
  await table.findByRole('button', { name: 'Облигации' })
  await table.findByRole('button', { name: 'Фонды' })
  expect((await screen.findByText(/Нет котировок для/)).textContent).toContain('Сбербанк')
  expect(table.getAllByText('Сбербанк')).toHaveLength(2)
  expect(table.getAllByText('SBER · RU0009029540')).toHaveLength(2)
  fireEvent.click(stocks)
  expect(table.queryByText('Сбербанк')).toBeNull()
  expect(table.getByText('ОФЗ 123')).toBeDefined()
  expect(table.getByText('Фонд XYZ')).toBeDefined()
  expect(cardRequests).toBe(0)
})

test('покупка передаёт количество бумаг, цену и пустую комиссию для расчёта по тарифу', async () => {
  const instrument = {
    id: 1,
    ticker: 'ABCD',
    currency: 'USD',
    name: 'Образец',
    type: 'STOCK',
    isin: null,
  }
  let purchase: unknown
  api.use(
    http.get('/api/instruments', () => HttpResponse.json([instrument])),
    http.get('/api/instruments/1', () => HttpResponse.json(instrument)),
    http.get('/api/instruments/1/listings', () => HttpResponse.json([])),
    http.post('/api/portfolios/p1/transactions', async ({ request }) => {
      purchase = await request.json()
      return HttpResponse.json({ id: 't2' }, { status: 201 })
    }),
  )
  open('/portfolios/p1')
  fireEvent.click(await screen.findByRole('button', { name: 'Добавить операцию' }))
  const dialog = within(await screen.findByRole('dialog'))
  fireEvent.change(dialog.getByLabelText('Операция'), { target: { value: 'BUY' } })
  fireEvent.change(dialog.getByLabelText('Инструмент'), { target: { value: 'ABCD' } })
  fireEvent.click(await dialog.findByRole('button', { name: /ABCD/ }))
  fireEvent.change(dialog.getByLabelText('Количество, шт.'), { target: { value: '10' } })
  fireEvent.change(dialog.getByLabelText('Цена за единицу'), { target: { value: '20,01' } })
  fireEvent.click(dialog.getByRole('button', { name: 'Добавить операцию' }))
  await waitFor(() =>
    expect(purchase).toMatchObject({
      instrumentId: 1,
      type: 'BUY',
      currency: 'USD',
      price: '20.01',
      quantity: '10',
      amount: null,
      commission: null,
    }),
  )
})

test('редактор объединяет бумаги со счетов, принимает перенос и добавляет новые бумаги через поиск', async () => {
  let tree: unknown
  const holding = {
    instrumentId: 7,
    ticker: 'SBER',
    quantity: 10,
    name: 'Сбербанк',
    type: 'STOCK',
    isin: null,
  }
  const other = { id: 8, ticker: 'ABCD', name: 'Образец', currency: 'RUB' }
  api.use(
    http.get('/api/portfolios/p1/positions', () =>
      HttpResponse.json([
        { ...holding, accountId: 'a1' },
        { ...holding, accountId: 'a2' },
      ]),
    ),
    http.get('/api/instruments', () => HttpResponse.json([other])),
    http.get('/api/instruments/8', () => HttpResponse.json(other)),
    http.get('/api/portfolios/p1/categories', () => HttpResponse.json([{ id: 'c1', name: 'Отрасли' }])),
    http.get('/api/portfolios/p1/categories/c1/positions', () => HttpResponse.json({ positions: [] })),
    http.put('/api/portfolios/p1/categories/c1/positions', async ({ request }) => {
      tree = await request.json()
      return HttpResponse.json({ positions: [] })
    }),
  )
  open('/portfolios/p1/strategy')
  fireEvent.click(await screen.findByRole('button', { name: 'Добавить позиции' }))
  const dialog = within(await screen.findByRole('dialog'))
  fireEvent.click(dialog.getByRole('button', { name: 'Позиция верхнего уровня' }))
  fireEvent.change(dialog.getByLabelText('Название позиции'), { target: { value: 'Банки' } })
  expect(dialog.queryByRole('searchbox')).toBeNull()
  const chip = await dialog.findByRole('button', { name: /Сбербанк.*SBER/ })
  const transfer = new Map<string, string>()
  const dataTransfer = {
    setData: (key: string, value: string) => transfer.set(key, value),
    getData: (key: string) => transfer.get(key),
    get types() {
      return [...transfer.keys()]
    },
  }
  fireEvent.dragStart(chip, { dataTransfer })
  const destination = dialog.getByRole('button', { name: /Поместить SBER/ })
  expect(fireEvent.dragOver(destination, { dataTransfer })).toBe(false)
  fireEvent.drop(destination, { dataTransfer })
  expect(dialog.getByText('Все бумаги распределены')).toBeDefined()
  fireEvent.click(dialog.getByRole('button', { name: 'Убрать инструмент' }))
  fireEvent.click(dialog.getByRole('button', { name: /Сбербанк.*SBER/ }))
  fireEvent.click(dialog.getByRole('button', { name: /Поместить SBER/ }))
  fireEvent.click(dialog.getByRole('button', { name: 'Добавить из справочника' }))
  fireEvent.change(dialog.getByRole('searchbox'), { target: { value: 'ABCD' } })
  fireEvent.click(await dialog.findByRole('button', { name: /ABCD/ }))
  fireEvent.click(dialog.getByRole('button', { name: 'Сохранить структуру' }))
  await waitFor(() =>
    expect(tree).toEqual({
      positions: [
        {
          id: expect.stringMatching(/^[0-9a-f-]{36}$/),
          parentId: null,
          name: 'Банки',
          targetShare: 1,
          tolerance: 0.05,
          instruments: [
            { instrumentId: 7, targetShare: null },
            { instrumentId: 8, targetShare: null },
          ],
        },
      ],
    }),
  )
})

test('пополнение для прогноза требует счёт, продажи по умолчанию выключены', async () => {
  let body: unknown
  api.use(
    http.get('/api/portfolios/p1/categories', () => HttpResponse.json([{ id: 'c1', name: 'Отрасли' }])),
    http.post('/api/portfolios/p1/rebalancing', async ({ request }) => {
      body = await request.json()
      return HttpResponse.json({
        trades: [],
        remainingCash: [],
        categoryImpacts: {},
        emptyCategoryIds: [],
      })
    }),
  )
  open('/portfolios/p1/rebalancing')
  fireEvent.change(await screen.findByLabelText('Планируемое пополнение'), { target: { value: '100' } })
  fireEvent.click(screen.getByText('Рассчитать план'))
  await screen.findByText('Выберите счёт для пополнения')
  expect(body).toBeUndefined()
  fireEvent.change(screen.getByRole('combobox', { name: /Счёт/ }), { target: { value: 'a1' } })
  fireEvent.click(screen.getByText('Рассчитать план'))
  await screen.findByText('Сделок нет')
  expect(body).toEqual({
    accountId: 'a1',
    selectedCategoryId: 'c1',
    mode: 'ANNEALING',
    allowSelling: false,
    additionalFunds: '100',
    currency: 'RUB',
  })
})
