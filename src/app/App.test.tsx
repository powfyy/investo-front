import { cleanup, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, expect, test } from 'vitest'
import { App } from '@/app/App'

afterEach(cleanup)

test('с главной открывается страница входа', async () => {
  render(
    <MemoryRouter>
      <App />
    </MemoryRouter>,
  )
  expect(await screen.findByRole('heading', { name: 'Вход в Investo' })).toBeDefined()
})

test('с неизвестного адреса можно вернуться на главную', () => {
  render(
    <MemoryRouter initialEntries={['/unknown']}>
      <App />
    </MemoryRouter>,
  )
  expect(screen.getByRole('heading', { name: /404/ })).toBeDefined()
  expect(screen.getByRole('link', { name: 'На главную' }).getAttribute('href')).toBe('/')
})
