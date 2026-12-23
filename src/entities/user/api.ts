import { queryOptions } from '@tanstack/react-query'
import { request, type Tokens } from '@/shared/api/client'

export type Profile = {
  id: string
  email: string
  firstName: string | null
  lastName: string | null
  defaultCurrency: string
  timezone: string
}

export const profileQuery = queryOptions({
  queryKey: ['profile'],
  queryFn: () => request<Profile>('GET', '/users/me'),
})
export const login = (register: boolean, data: { email: string; password: string }) =>
  request<Tokens>('POST', register ? '/auth/register' : '/auth/login', data)
export const updateProfile = (data: Partial<Profile>) => request<Profile>('PATCH', '/users/me', data)
export const changePassword = (data: { currentPassword: string; newPassword: string }) =>
  request('PUT', '/users/me/password', data)
