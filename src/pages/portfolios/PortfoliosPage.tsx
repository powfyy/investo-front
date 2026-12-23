import { Link } from 'react-router'
import { useQuery } from '@tanstack/react-query'
import { ArrowUpRight, Wallet } from 'lucide-react'
import { portfoliosQuery, summaryQuery } from '@/entities/portfolio/api'
import type { Portfolio } from '@/entities/portfolio/model'
import { PortfolioEditor } from '@/features/manage-portfolio/Editors'
import { amount } from '@/shared/lib/fields'
import { Status } from '@/shared/ui/common'

function Card({ item }: { item: Portfolio }) {
  const { data, isPending, error } = useQuery(summaryQuery(item.id))
  return (
    <Link to={'/portfolios/' + item.id} className="panel stack transition-shadow hover:shadow-md">
      <div className="row">
        <h2 className="flex items-center gap-3">
          <span
            className="size-3 shrink-0 rounded-full bg-primary"
            style={{ background: item.color ?? undefined }}
          />
          {item.name}
        </h2>
        <ArrowUpRight />
      </div>
      <strong className="text-2xl">
        {isPending ? 'Загрузка…' : data ? amount(data.totalValue, data.currency) : '—'}
      </strong>
      <p>
        {error
          ? 'Оценка недоступна'
          : data?.totalValue === null
            ? 'Не хватает рыночных данных'
            : item.description}
      </p>
      {item.targetAmount != null && <p>Цель · {amount(item.targetAmount, item.mainCurrency)}</p>}
      {item.archived && <span className="badge">В архиве</span>}
    </Link>
  )
}

export default function PortfoliosPage() {
  const list = useQuery(portfoliosQuery)
  return (
    <>
      <div className="row">
        <h1>Мои портфели</h1>
        <PortfolioEditor />
      </div>
      <Status state={list} />
      {list.data?.length === 0 && (
        <section className="panel flex flex-col items-center gap-3 py-20 text-center">
          <span className="rounded-2xl bg-muted p-5 text-accent">
            <Wallet size={36} />
          </span>
          <h2>Создайте первый портфель</h2>
          <p>Вместе с ним появится счёт «Основной». Добавьте пополнение или начальный остаток.</p>
        </section>
      )}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {list.data?.map((item) => (
          <Card key={item.id} item={item} />
        ))}
      </div>
    </>
  )
}
