import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { GripVertical, Plus, X } from 'lucide-react'
import { holdingsQuery, tree, useSave } from '@/entities/portfolio/api'
import type { Position } from '@/entities/portfolio/model'
import { InstrumentLabel, InstrumentName } from '@/entities/instrument/Instrument'
import { Search } from '@/entities/instrument/Search'
import { Button } from '@/shared/ui/button'
import { Field, Status, Submit } from '@/shared/ui/common'
import { draft, moveInstrument, treeSchema, type Draft } from './tree'

const dragType = 'application/x-investo-instrument'
type Props = { id: string; category: string; positions: Position[]; close: () => void }
export function TreeForm({ id, category, positions, close }: Props) {
  const save = useSave(tree(id, category), close)
  const holdings = useQuery(holdingsQuery(id, ''))
  const [picked, setPicked] = useState<number | null>(null)
  const [over, setOver] = useState<string | null>(null)
  const [search, setSearch] = useState<string | null>(null)
  const {
    control,
    setValue,
    handleSubmit,
    formState: { errors },
  } = useForm({
    defaultValues: { positions: positions.map(draft) },
    resolver: zodResolver(treeSchema),
  })
  const rows = useWatch({ control, name: 'positions' })
  const instruments = new Map(holdings.data?.map((h) => [h.instrumentId, h]))
  const assigned = new Set(rows.flatMap((row) => row.instruments.map((i) => i.instrumentId)))
  const available = [...instruments.keys()].filter((key) => !assigned.has(key))

  function resetPick() {
    setPicked(null)
    setOver(null)
  }

  function place(instrumentId: number, row: Draft) {
    update(moveInstrument(rows, instrumentId, row.id))
    resetPick()
    setSearch(null)
  }

  function chip(key: number) {
    const instrument = instruments.get(key)
    return (
      <Button
        key={key}
        type="button"
        size="sm"
        draggable
        variant={picked === key ? 'default' : 'outline'}
        aria-pressed={picked === key}
        className="max-w-full cursor-grab select-none active:cursor-grabbing"
        onClick={() => setPicked(picked === key ? null : key)}
        onDragStart={(e) => {
          e.dataTransfer.effectAllowed = 'move'
          e.dataTransfer.setData(dragType, String(key))
          setPicked(key)
        }}
        onDragEnd={resetPick}
      >
        <GripVertical aria-hidden="true" />
        <span className="line-clamp-2 text-left">
          {instrument ? (
            <InstrumentLabel instrument={instrument} />
          ) : holdings.isPending ? (
            '…'
          ) : (
            <InstrumentName id={key} />
          )}
        </span>
      </Button>
    )
  }

  function update(next: Draft[]) {
    setValue('positions', next, { shouldDirty: true })
  }
  function change(row: Draft, patch: Partial<Draft>) {
    update(rows.map((p) => (p.id === row.id ? { ...p, ...patch } : p)))
  }
  function add(parentId: string | null) {
    update([
      ...rows,
      {
        id: crypto.randomUUID(),
        parentId,
        name: '',
        targetShare: rows.some((p) => p.parentId === parentId) ? '' : '100',
        tolerance: '5',
        instruments: [],
      },
    ])
  }
  function branch(parent: string | null, depth = 0): React.ReactNode {
    return rows.map((row, index) => {
      if (row.parentId !== parent) return null
      const folder = rows.some((p) => p.parentId === row.id)
      const error = errors.positions?.[index]
      return (
        <div key={row.id} className="stack">
          <section
            className={
              'stack rounded-xl border p-4 ' +
              (over === row.id ? 'border-accent bg-muted' : 'border-line')
            }
            style={{ marginLeft: Math.min(depth, 4) * 10 }}
            onDragOver={(e) => {
              if (folder || picked === null || !e.dataTransfer.types.includes(dragType)) return
              e.preventDefault()
              e.dataTransfer.dropEffect = 'move'
              setOver(row.id)
            }}
            onDragLeave={(e) => {
              if (!(e.relatedTarget instanceof Node && e.currentTarget.contains(e.relatedTarget)))
                setOver(null)
            }}
            onDrop={(e) => {
              if (folder || picked === null || e.dataTransfer.getData(dragType) !== String(picked))
                return
              e.preventDefault()
              place(picked, row)
            }}
          >
            <div className="row">
              <b>{depth ? 'Уровень ' + (depth + 1) : 'Верхний уровень'}</b>
              {!folder && (
                <Button
                  variant="danger"
                  size="sm"
                  type="button"
                  onClick={() => {
                    resetPick()
                    update(rows.filter((p) => p.id !== row.id))
                  }}
                >
                  Убрать позицию
                </Button>
              )}
            </div>
            <Field
              label="Название позиции"
              value={row.name}
              onChange={(e) => change(row, { name: e.target.value })}
              error={error?.name?.message}
            />
            <div className="columns">
              <Field
                label="Цель, %"
                inputMode="decimal"
                value={row.targetShare}
                onChange={(e) => change(row, { targetShare: e.target.value })}
                error={error?.targetShare?.message}
              />
              <Field
                label="Порог, п. п."
                inputMode="decimal"
                value={row.tolerance}
                onChange={(e) => change(row, { tolerance: e.target.value })}
                error={error?.tolerance?.message}
              />
            </div>
            {row.instruments.map((target, j) => (
              <div key={target.instrumentId} className="flex flex-wrap items-center gap-2">
                <div className="flex-1">{chip(target.instrumentId)}</div>
                <div className="w-28">
                  <Field
                    label="Цель, %"
                    inputMode="decimal"
                    placeholder="Без цели"
                    value={target.targetShare}
                    error={error?.instruments?.[j]?.targetShare?.message}
                    onChange={(e) =>
                      change(row, {
                        instruments: row.instruments.map((i, k) =>
                          k === j ? { ...i, targetShare: e.target.value } : i,
                        ),
                      })
                    }
                  />
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label="Убрать инструмент"
                  onClick={() => {
                    resetPick()
                    change(row, { instruments: row.instruments.filter((_, k) => k !== j) })
                  }}
                >
                  <X />
                </Button>
              </div>
            ))}
            {!folder && (
              <div className="grid gap-3">
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    className="flex-1 border-dashed text-accent aria-disabled:cursor-default"
                    aria-disabled={picked === null}
                    onClick={() => picked !== null && place(picked, row)}
                  >
                    {picked === null ? (
                      'Перетащите инструмент сюда'
                    ) : (
                      <>
                        Поместить {instruments.get(picked)?.ticker || <InstrumentName id={picked} />}{' '}
                        сюда
                      </>
                    )}
                  </Button>
                  <Button
                    type="button"
                    size="icon"
                    aria-label="Добавить из справочника"
                    title="Добавить из справочника"
                    aria-expanded={search === row.id}
                    onClick={() => {
                      resetPick()
                      setSearch(search === row.id ? null : row.id)
                    }}
                  >
                    {search === row.id ? <X /> : <Plus />}
                  </Button>
                </div>
                {search === row.id && (
                  <Search
                    disabledReason={(i) =>
                      assigned.has(i.id)
                        ? 'Уже в категории'
                        : instruments.has(i.id)
                          ? 'Выберите из портфеля'
                          : undefined
                    }
                    select={(i) => place(i.id, row)}
                  />
                )}
              </div>
            )}
            {!row.instruments.length && (
              <Button type="button" variant="outline" onClick={() => add(row.id)}>
                <Plus />
                Вложенная позиция
              </Button>
            )}
          </section>
          {branch(row.id, depth + 1)}
        </div>
      )
    })
  }
  return (
    <form
      className="stack"
      onSubmit={handleSubmit((data) => {
        if (!positions.length || data.positions.length || confirm('Очистить все позиции категории?'))
          save.mutate(data)
      })}
    >
      <p>
        На каждом уровне сумма целей должна быть 100%. В позиции могут быть вложенные позиции или
        инструменты.
      </p>
      <p>Цели инструментов необязательны. Оставшуюся долю разделят инструменты без цели.</p>
      <aside className="sticky -top-5 z-10 grid gap-2 border-b border-line bg-panel py-3 sm:-top-7">
        <div className="row">
          <b>Инструменты портфеля</b>
          {picked !== null && (
            <button className="link" type="button" onClick={resetPick}>
              Снять выбор
            </button>
          )}
        </div>
        <Status state={holdings} />
        {holdings.data &&
          (available.length ? (
            <div className="flex max-h-[16dvh] flex-wrap gap-2 overflow-y-auto p-1">
              {available.map(chip)}
            </div>
          ) : (
            <p className="text-sm">
              {instruments.size ? 'Все бумаги распределены' : 'В портфеле пока нет бумаг'}
            </p>
          ))}
        <p className="text-sm">
          Перетащите бумагу в позицию или нажмите на неё и выберите позицию. Для других бумаг нажмите
          «+».
        </p>
      </aside>
      {branch(null)}
      <Button type="button" variant="outline" onClick={() => add(null)}>
        <Plus />
        Позиция верхнего уровня
      </Button>
      {errors.root?.message && <div role="alert">{errors.root.message}</div>}
      {errors.positions && <div role="alert">Проверьте выделенные поля</div>}
      <Submit state={save}>Сохранить структуру</Submit>
    </form>
  )
}
