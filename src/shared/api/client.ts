import axios from 'axios'
import { useSyncExternalStore } from 'react'
import { apiBaseUrl } from '@/shared/config/api'

export type Tokens = { accessToken: string; refreshToken: string }
const key = 'investo.session'
const client = axios.create({ baseURL: apiBaseUrl, timeout: 30000 })
const listeners = new Set<() => void>()

function restore(): Tokens | null {
  try {
    const pair = JSON.parse(sessionStorage.getItem(key) ?? 'null')
    return pair?.accessToken && pair.refreshToken ? pair : null
  } catch {
    return null
  }
}

let tokens = restore()
let version = 0
let refreshing: Promise<void> | undefined

function store(pair: Tokens | null) {
  tokens = pair
  if (pair) sessionStorage.setItem(key, JSON.stringify(pair))
  else sessionStorage.removeItem(key)
}

export function changeSession(pair: Tokens | null) {
  version++
  refreshing = undefined
  store(pair)
  listeners.forEach((listener) => listener())
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function useSession() {
  const id = useSyncExternalStore(subscribe, () => version)
  return { id, signedIn: !!tokens }
}

function problem(error: unknown) {
  if (!axios.isAxiosError(error)) return new Error('Не удалось выполнить запрос')
  if (!error.response) return new Error('Сервер недоступен. Проверьте подключение и повторите попытку.')
  const { status, data } = error.response
  const messages: Record<number, string> = {
    400: 'Проверьте введённые данные',
    401: 'Неверная почта или пароль',
    403: 'Доступ запрещён. Проверьте текущий пароль.',
    404: 'Запись не найдена',
    409: error.config?.url === '/auth/register' ? 'Почта уже зарегистрирована' : 'Изменение невозможно',
    422: 'Недостаточно данных для расчёта',
  }
  return new Error(
    typeof data?.detail === 'string'
      ? data.detail
      : (messages[status] ?? 'Ошибка сервера (' + status + ')'),
  )
}

async function refresh(pair: Tokens) {
  const session = version
  try {
    const { data } = await client.post<Tokens>('/auth/refresh', { refreshToken: pair.refreshToken })
    if (tokens === pair) store(data)
  } catch (error) {
    if (
      tokens === pair &&
      axios.isAxiosError(error) &&
      [400, 401, 403].includes(error.response?.status ?? 0)
    )
      changeSession(null)
    throw problem(error)
  } finally {
    if (version === session) refreshing = undefined
  }
}

export async function request<T = void>(
  method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE',
  url: string,
  data?: unknown,
  params?: object,
): Promise<T> {
  const session = version
  const pair = url.startsWith('/auth/') ? null : tokens
  const send = async (auth: Tokens | null) => {
    const response = await client.request<T>({
      method,
      url,
      data,
      params,
      headers: auth ? { Authorization: 'Bearer ' + auth.accessToken } : {},
    })
    if (session !== version) throw new Error('Сессия завершена')
    return response.status === 204 ? (undefined as T) : response.data
  }
  try {
    return await send(pair)
  } catch (error) {
    if (!pair || session !== version || !axios.isAxiosError(error) || error.response?.status !== 401)
      throw problem(error)
    // Запоздалый 401 может прийти уже после ротации пары.
    if (tokens === pair) {
      refreshing ??= refresh(pair)
      await refreshing
    }
    if (!tokens || session !== version) throw new Error('Сессия завершена')
    try {
      return await send(tokens)
    } catch (retryError) {
      if (session === version && axios.isAxiosError(retryError) && retryError.response?.status === 401)
        changeSession(null)
      throw problem(retryError)
    }
  }
}

export async function logout() {
  const session = version
  await refreshing?.catch(() => {})
  if (!tokens || version !== session) return
  const { refreshToken } = tokens
  changeSession(null)
  await request('POST', '/auth/logout', { refreshToken })
}
