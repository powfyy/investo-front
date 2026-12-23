import { accountName, type Account, type Cash } from './model'
import { amount } from '@/shared/lib/fields'

export function CashList({ rows, accounts }: { rows: Cash[]; accounts: Account[] }) {
  if (!rows.length) return <p>Денежных остатков нет</p>
  return (
    <div className="divide-y divide-line">
      {rows.map((c) => (
        <div className="row py-3" key={c.accountId + c.currency}>
          {accountName(accounts, c.accountId)}
          <strong>{amount(c.balance, c.currency)}</strong>
        </div>
      ))}
    </div>
  )
}
