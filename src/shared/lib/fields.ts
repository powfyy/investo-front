import { z } from 'zod'

export const name = z.string().trim().min(1, 'Введите название').max(255, 'До 255 символов')
export const currency = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^[A-Z]{3}$/, 'Введите код валюты из трёх букв')
export const password = z
  .string()
  .min(12, 'Минимум 12 символов')
  .max(256, 'До 256 символов')
  .refine((v) => !!v.trim(), 'Введите пароль')
export const optionalText = z
  .string()
  .trim()
  .transform((v) => v || null)

export function decimal(zero = false, integer = 16, fraction = 8) {
  const pattern = new RegExp('^\\d{1,' + integer + '}(?:[.,]\\d{1,' + fraction + '})?$')
  return z
    .string()
    .trim()
    .regex(pattern, 'До ' + integer + ' цифр и ' + fraction + ' после запятой')
    .transform((v) => v.replace(',', '.'))
    .refine((v) => zero || Number(v) > 0, 'Укажите число больше нуля')
}

export const blank = z.literal('').transform(() => null)

export function inputNumber(value: number | null | undefined) {
  return value?.toLocaleString('en-US', { useGrouping: false, maximumFractionDigits: 10 }) ?? ''
}

export function changes<T extends object>(values: T, initial: object) {
  return Object.fromEntries(
    Object.entries(values).filter(([key, value]) => value !== Reflect.get(initial, key)),
  )
}

export function amount(n: number | null, unit = '') {
  return n == null
    ? '—'
    : n.toLocaleString('ru-RU', { maximumFractionDigits: 10 }) + (unit ? ' ' + unit : '')
}

export function percent(n: number | null, points = false) {
  return n == null ? '—' : amount(Number((n * 100).toFixed(8)), points ? 'п. п.' : '%')
}
