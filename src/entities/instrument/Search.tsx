import { useEffect, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { searchQuery, type Instrument } from '@/entities/instrument/api'
import { Field, Status } from '@/shared/ui/common'
import { Button } from '@/shared/ui/button'

export function Search({
  select,
  disabledReason,
}: {
  select: (item: Instrument) => void
  disabledReason?: (item: Instrument) => string | undefined
}) {
  const [text, setText] = useState('')
  const [query, setQuery] = useState('')
  const [page, setPage] = useState(0)
  useEffect(() => {
    const timer = setTimeout(() => {
      setQuery(text.trim())
      setPage(0)
    }, 300)
    return () => clearTimeout(timer)
  }, [text])
  const result = useQuery(searchQuery(query, page))
  return (
    <div className="grid gap-2">
      <Field
        type="search"
        label="Инструмент"
        maxLength={500}
        placeholder="Название, тикер или ISIN"
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') e.preventDefault()
        }}
      />
      {query && query === text.trim() && (
        <>
          <Status state={result} />
          {result.data?.length === 0 && <p>Ничего не найдено</p>}
          <div className="max-h-52 overflow-auto">
            {result.data?.map((item) => {
              const reason = disabledReason?.(item)
              return (
                <button
                  type="button"
                  disabled={!!reason}
                  className="block w-full rounded-lg p-2 text-left text-sm enabled:hover:bg-muted disabled:cursor-not-allowed"
                  key={item.id}
                  onClick={() => {
                    select(item)
                    setText('')
                  }}
                >
                  <b>{item.ticker}</b> · {item.name} · {item.currency} {item.isin}
                  {reason && <span className="block text-xs">{reason}</span>}
                </button>
              )
            })}
          </div>
          <div className="flex gap-2">
            {page > 0 && (
              <Button variant="outline" type="button" onClick={() => setPage(page - 1)}>
                Назад
              </Button>
            )}
            {result.data?.length === 20 && (
              <Button variant="outline" type="button" onClick={() => setPage(page + 1)}>
                Далее
              </Button>
            )}
          </div>
        </>
      )}
    </div>
  )
}
