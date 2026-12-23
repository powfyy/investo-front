import { useQuery } from '@tanstack/react-query'
import { instrumentQuery, listingsQuery, type Instrument } from './api'
import { Status } from '@/shared/ui/common'
import { amount } from '@/shared/lib/fields'

export function InstrumentName({ id }: { id: number }) {
  const { data } = useQuery(instrumentQuery(id))
  return data ? <InstrumentLabel instrument={data} /> : <span>#{id}</span>
}

export function InstrumentLabel({
  instrument,
}: {
  instrument: Pick<Instrument, 'name' | 'ticker' | 'isin'>
}) {
  const code = instrument.ticker || instrument.isin
  const name = instrument.name || code || 'Без названия'
  return (
    <span className="whitespace-normal" title={name}>
      {name}
      {code && code !== name && <span className="font-normal"> ({code})</span>}
    </span>
  )
}

export function Listings({ id, listingId }: { id: number; listingId?: number }) {
  const list = useQuery(listingsQuery(id))
  if (!list.data) return <Status state={list} />
  const rows = list.data.filter((l) => !listingId || listingId === l.id)
  return rows.length ? (
    rows.map((l) => (
      <p key={l.id} className="text-sm">
        {l.exchange} · {l.boardId} · {l.secId} · {l.tradingCurrency} · лот {amount(l.lotSize, 'шт.')}{' '}
        {l.primary ? ' · основной' : ''}
      </p>
    ))
  ) : (
    <p>Режим торгов недоступен</p>
  )
}
