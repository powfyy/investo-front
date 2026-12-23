import { useState } from 'react'
import { ChevronDown } from 'lucide-react'
import { accountName, type Account, type Holding } from '@/entities/portfolio/model'
import { amount } from '@/shared/lib/fields'

const groups = [
  ['STOCK', 'Акции'],
  ['BOND', 'Облигации'],
  ['FUND', 'Фонды'],
  ['OTHER', 'Другие инструменты'],
] as const

export function HoldingsTable({ holdings, accounts }: { holdings: Holding[]; accounts: Account[] }) {
  const byType = new Map<string, Holding[]>()
  for (const holding of holdings) {
    const key = groups.some(([code]) => code === holding.type) ? holding.type : 'OTHER'
    const rows = byType.get(key) ?? []
    rows.push(holding)
    byType.set(key, rows)
  }

  return (
    <div className="scroll">
      <table aria-label="Бумаги по типам инструментов">
        <thead>
          <tr>
            <th>Инструмент</th>
            <th>Счёт</th>
            <th className="text-right">Количество, шт.</th>
            <th className="text-right">Средняя цена</th>
            <th className="text-right">Себестоимость</th>
          </tr>
        </thead>
        {groups.map(([type, title]) => {
          const rows = byType.get(type)
          return rows && <HoldingGroup key={type} title={title} rows={rows} accounts={accounts} />
        })}
      </table>
    </div>
  )
}

function HoldingGroup({
  title,
  rows,
  accounts,
}: {
  title: string
  rows: Holding[]
  accounts: Account[]
}) {
  const [expanded, setExpanded] = useState(true)
  const sorted = rows.toSorted((a, b) => (a.name || a.ticker).localeCompare(b.name || b.ticker, 'ru'))
  return (
    <tbody>
      <tr>
        <th scope="rowgroup" colSpan={5} className="bg-muted p-0 text-sm font-semibold text-ink">
          <button
            type="button"
            className="flex w-full items-center gap-2 px-3 py-2.5 focus-visible:-outline-offset-3"
            aria-expanded={expanded}
            onClick={() => setExpanded(!expanded)}
          >
            <ChevronDown size={16} aria-hidden="true" className={expanded ? '' : '-rotate-90'} />
            {title}
          </button>
        </th>
      </tr>
      {expanded &&
        sorted.map((row) => {
          const name = row.name || row.ticker
          const codes = [row.ticker, row.isin].filter((code) => code && code !== name)
          return (
            <tr key={row.accountId + ':' + row.instrumentId}>
              <td className="min-w-52 max-w-80 whitespace-normal">
                <b>{name}</b>
                {!!codes.length && <div className="mt-1 text-xs text-subtle">{codes.join(' · ')}</div>}
              </td>
              <td>{accountName(accounts, row.accountId)}</td>
              <td className="text-right">{amount(row.quantity)}</td>
              <td className="text-right">{amount(row.averagePurchasePrice, row.currency)}</td>
              <td className="text-right">{amount(row.costBasis, row.currency)}</td>
            </tr>
          )
        })}
    </tbody>
  )
}
