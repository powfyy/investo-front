import { useQuery } from '@tanstack/react-query'
import {
  flexRender,
  getCoreRowModel,
  getPaginationRowModel,
  useReactTable,
  type ColumnDef,
} from '@tanstack/react-table'
import { format } from 'date-fns'
import { transactions, transactionsQuery } from '@/entities/portfolio/api'
import {
  accountName,
  operations,
  type Account,
  type Portfolio,
  type Transaction,
} from '@/entities/portfolio/model'
import { InstrumentName } from '@/entities/instrument/Instrument'
import { Delete } from '@/features/manage-portfolio/Editors'
import { TransactionEditor } from '@/features/transaction/TransactionForm'
import { amount } from '@/shared/lib/fields'
import { Status } from '@/shared/ui/common'
import { Button } from '@/shared/ui/button'

type Props = { portfolio: Portfolio; accounts: Account[]; selected: string }
export function Journal(props: Props) {
  const query = useQuery(transactionsQuery(props.portfolio.id, props.selected))
  return (
    <section className="panel stack">
      <h2>Журнал операций</h2>
      <Status state={query} />
      {query.data?.length === 0 && <p>Операций пока нет</p>}
      {!!query.data?.length && <Rows {...props} data={query.data} />}
    </section>
  )
}

function Rows({ data, ...props }: Props & { data: Transaction[] }) {
  const { portfolio, accounts } = props
  const columns: ColumnDef<Transaction>[] = [
    {
      header: 'Дата',
      cell: ({ row }) => format(new Date(row.original.transactionDate), 'dd.MM.yyyy HH:mm'),
    },
    { header: 'Счёт', cell: ({ row }) => accountName(accounts, row.original.accountId) },
    {
      header: 'Тип',
      cell: ({ row: { original: t } }) => (
        <>
          {operations[t.type]} {t.instrumentId && <InstrumentName id={t.instrumentId} />}
          <p className="max-w-56 whitespace-normal">{t.description}</p>
        </>
      ),
    },
    {
      header: 'Шт. × цена',
      cell: ({ row: { original: t } }) =>
        t.quantity == null ? '—' : amount(t.quantity) + ' × ' + amount(t.price, t.currency),
    },
    { header: 'Сумма', cell: ({ row: { original: t } }) => amount(t.amount, t.currency) },
    {
      header: 'Комиссия',
      cell: ({ row: { original: t } }) => (
        <>
          {amount(t.commission, t.currency)}
          {t.appliedCommissionRate != null && <p>{amount(t.appliedCommissionRate, '%')}</p>}
        </>
      ),
    },
    { header: 'Налог', cell: ({ row: { original: t } }) => amount(t.tax, t.currency) },
    {
      id: 'actions',
      cell: ({ row: { original: t } }) =>
        !portfolio.archived &&
        !accounts.find((a) => a.id === t.accountId)?.archived && (
          <div className="flex">
            <TransactionEditor {...props} item={t} />
            <Delete
              resource={transactions(portfolio.id)}
              id={t.id}
              title={'операцию «' + operations[t.type] + '»'}
            />
          </div>
        ),
    },
  ]
  // oxlint-disable-next-line react/incompatible-library -- Table v8 использует изменяемый экземпляр только внутри Rows.
  const table = useReactTable({
    data,
    columns,
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
  })
  return (
    <>
      <div className="scroll">
        <table>
          <thead>
            <tr>
              {table.getFlatHeaders().map((h) => (
                <th key={h.id}>{flexRender(h.column.columnDef.header, h.getContext())}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {table.getRowModel().rows.map((row) => (
              <tr key={row.original.id}>
                {row.getVisibleCells().map((c) => (
                  <td key={c.id}>{flexRender(c.column.columnDef.cell, c.getContext())}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {table.getPageCount() > 1 && (
        <div className="row">
          <Button
            variant="outline"
            disabled={!table.getCanPreviousPage()}
            onClick={() => table.previousPage()}
          >
            Назад
          </Button>
          {table.getState().pagination.pageIndex + 1} из {table.getPageCount()}
          <Button variant="outline" disabled={!table.getCanNextPage()} onClick={() => table.nextPage()}>
            Далее
          </Button>
        </div>
      )}
    </>
  )
}
