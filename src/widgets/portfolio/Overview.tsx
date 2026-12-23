import { useEffect } from 'react'
import { useQuery } from '@tanstack/react-query'
import { cashQuery, holdingsQuery, summaryQuery } from '@/entities/portfolio/api'
import type { Account } from '@/entities/portfolio/model'
import { InstrumentLabel } from '@/entities/instrument/Instrument'
import { CashList } from '@/entities/portfolio/CashList'
import { amount } from '@/shared/lib/fields'
import { Status } from '@/shared/ui/common'
import { HoldingsTable } from './HoldingsTable'

export function Overview({
  id,
  accounts,
  selected,
}: {
  id: string
  accounts: Account[]
  selected: string
}) {
  const summary = useQuery(summaryQuery(id, selected))
  const holdings = useQuery(holdingsQuery(id, selected))
  const cash = useQuery(cashQuery(id, selected))
  const s = summary.data
  const missing = s?.missingQuotes.join(',')
  const { refetch } = summary
  useEffect(() => {
    if (!missing) return
    // Загрузка первой цены может завершиться уже после ответа на добавление бумаги.
    const timers = [3000, 12000].map((delay) =>
      window.setTimeout(() => void refetch({ cancelRefetch: false }), delay),
    )
    return () => timers.forEach((timer) => window.clearTimeout(timer))
  }, [id, selected, missing, refetch])
  const instruments = new Map(holdings.data?.map((row) => [row.instrumentId, row]))
  return (
    <>
      <Status state={summary} />
      {s && (
        <div className="panel stack">
          <div className="grid gap-5 sm:grid-cols-3">
            <div>
              <p>{selected ? 'Стоимость счёта' : 'Стоимость портфеля'}</p>
              <strong className="text-2xl text-accent">{amount(s.totalValue, s.currency)}</strong>
            </div>
            <div>
              <p>Бумаги</p>
              <strong className="text-xl">{amount(s.assetsValue, s.currency)}</strong>
            </div>
            <div>
              <p>Деньги</p>
              <strong className="text-xl">{amount(s.cashValue, s.currency)}</strong>
            </div>
          </div>
          {!!s.missingQuotes.length && (
            <p>
              Нет котировок для{' '}
              {s.missingQuotes.map((id) => {
                const instrument = instruments.get(id)
                return (
                  <b className="mr-2" key={id}>
                    {instrument ? <InstrumentLabel instrument={instrument} /> : '#' + id}
                  </b>
                )
              })}
            </p>
          )}
          {!!s.missingRates.length && <p>Нет курсов валют · {s.missingRates.join(', ')}</p>}
        </div>
      )}
      <section className="panel stack">
        <h2>Бумаги на счетах</h2>
        <Status state={holdings} />
        {holdings.data?.length === 0 && (
          <p>Бумаги появятся после покупки, перевода или ввода начального остатка.</p>
        )}
        {!!holdings.data?.length && <HoldingsTable holdings={holdings.data} accounts={accounts} />}
      </section>
      <section className="panel stack">
        <h2>Денежные остатки</h2>
        <Status state={cash} />
        {cash.data && <CashList accounts={accounts} rows={cash.data} />}
      </section>
    </>
  )
}
