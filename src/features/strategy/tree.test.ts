import { expect, test } from 'vitest'
import { treeSchema } from './tree'

test('суммы проверяются у каждого родителя, цели 0 и без цели различаются', () => {
  const root = {
    id: 'a',
    parentId: null,
    name: 'Акции',
    targetShare: '100',
    tolerance: '5',
    instruments: [],
  }
  const child = {
    ...root,
    id: 'b',
    parentId: 'a',
    targetShare: '99',
    instruments: [
      { instrumentId: 1, targetShare: '0' },
      { instrumentId: 2, targetShare: '' },
    ],
  }
  expect(treeSchema.safeParse({ positions: [root, child] }).success).toBe(false)
  const { positions } = treeSchema.parse({ positions: [root, { ...child, targetShare: '100' }] })
  expect(positions[1].instruments.map((i) => i.targetShare)).toEqual([0, null])
  expect(positions[0].tolerance).toBe(0.05)
})
