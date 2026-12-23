import { z } from 'zod'
import { blank, decimal, name } from '@/shared/lib/fields'
import type { Position } from '@/entities/portfolio/model'

// API хранит доли единицы с восемью знаками, форма показывает проценты.
const share = decimal(true, 3, 6)
  .refine((v) => Number(v) <= 100, 'Максимум 100%')
  .transform((v) => Number((Number(v) / 100).toFixed(8)))
const position = z.object({
  id: z.string(),
  parentId: z.string().nullable(),
  name,
  targetShare: share,
  tolerance: share,
  instruments: z.array(z.object({ instrumentId: z.number(), targetShare: blank.or(share) })),
})

export const treeSchema = z
  .object({ positions: z.array(position) })
  .superRefine(({ positions }, ctx) => {
    const sums = new Map<string | null, number>()
    const used = new Set<number>()
    const units = (value: number) => Math.round(value * 100000000)
    function error(message: string) {
      ctx.addIssue({ code: 'custom', path: ['root'], message })
    }
    for (const p of positions) {
      sums.set(p.parentId, (sums.get(p.parentId) ?? 0) + units(p.targetShare))
      let assigned = 0
      let partial = false
      for (const i of p.instruments) {
        if (used.has(i.instrumentId))
          return error('Инструмент может входить только в одну позицию категории.')
        used.add(i.instrumentId)
        if (i.targetShare == null) partial = true
        else assigned += units(i.targetShare)
      }
      if (assigned > 100000000 || (p.instruments.length && !partial && assigned !== 100000000))
        return error('Проверьте доли инструментов в позиции «' + p.name + '».')
    }
    for (const [parent, sum] of sums) {
      if (sum !== 100000000) {
        const label = parent
          ? 'в «' + positions.find((p) => p.id === parent)?.name + '»'
          : 'на верхнем уровне'
        return error('Сумма целей ' + label + ' должна составлять 100%. Сейчас ' + sum / 1000000 + '%.')
      }
    }
  })

export type Draft = z.input<typeof position>

export function moveInstrument(rows: Draft[], instrumentId: number, destination: string) {
  if (!rows.some((p) => p.id === destination) || rows.some((p) => p.parentId === destination))
    return rows
  const source = rows.find((p) => p.instruments.some((i) => i.instrumentId === instrumentId))
  if (source?.id === destination) return rows
  const target = source?.instruments.find((i) => i.instrumentId === instrumentId) ?? {
    instrumentId,
    targetShare: '',
  }
  return rows.map((row) => {
    if (row === source) return { ...row, instruments: row.instruments.filter((i) => i !== target) }
    if (row.id === destination) return { ...row, instruments: [...row.instruments, target] }
    return row
  })
}

export function draft(position: Position): Draft {
  const format = (n: number | null) => (n == null ? '' : String(Number((n * 100).toFixed(6))))
  return {
    ...position,
    targetShare: format(position.targetShare),
    tolerance: format(position.tolerance),
    instruments: position.instruments.map((i) => ({ ...i, targetShare: format(i.targetShare) })),
  }
}
