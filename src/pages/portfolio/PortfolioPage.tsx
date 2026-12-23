import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link, NavLink, useNavigate, useParams } from 'react-router'
import { format, parseISO } from 'date-fns'
import {
  accounts as accountResource,
  accountsQuery,
  portfolioQuery,
  portfolios,
} from '@/entities/portfolio/api'
import type { Account, Portfolio } from '@/entities/portfolio/model'
import { Delete, Editor, PortfolioEditor } from '@/features/manage-portfolio/Editors'
import { TransactionEditor } from '@/features/transaction/TransactionForm'
import { Journal } from '@/widgets/portfolio/Journal'
import { Overview } from '@/widgets/portfolio/Overview'
import { Strategy } from '@/widgets/strategy/Strategy'
import { Status } from '@/shared/ui/common'
import { amount } from '@/shared/lib/fields'

const tabs = {
  '': 'Обзор',
  transactions: 'Операции',
  accounts: 'Счета',
  strategy: 'Стратегия',
  rebalancing: 'Ребалансировка',
}

export default function PortfolioPage() {
  const { id = '', tab = '' } = useParams()
  const portfolio = useQuery(portfolioQuery(id))
  const accounts = useQuery(accountsQuery(id))
  return (
    <>
      <Link className="link" to="/">
        Все портфели
      </Link>
      <Status state={portfolio} />
      <Status state={accounts} />
      {portfolio.data && accounts.data && (
        <Content key={id} portfolio={portfolio.data} accounts={accounts.data} tab={tab} />
      )}
    </>
  )
}

function Content({
  portfolio,
  accounts,
  tab,
}: {
  portfolio: Portfolio
  accounts: Account[]
  tab: string
}) {
  const navigate = useNavigate()
  const [filter, setFilter] = useState('')
  const selected = accounts.some((a) => a.id === filter) ? filter : ''
  const { id, name, description, targetAmount, targetDate, archived } = portfolio
  const props = { portfolio, accounts, selected }
  return (
    <>
      <div className="row">
        <h1>
          {name} {archived && <span className="badge">В архиве</span>}
        </h1>
        <div className="flex items-center gap-2">
          <PortfolioEditor item={portfolio} />
          <Delete
            resource={portfolios}
            id={id}
            title={'портфель «' + name + '» со всеми счетами и операциями'}
            after={() => void navigate('/', { replace: true })}
          />
        </div>
      </div>
      {description && <p>{description}</p>}
      {(targetAmount != null || targetDate) && (
        <p>
          Цель · {amount(targetAmount, portfolio.mainCurrency)}{' '}
          {targetDate && 'к ' + format(parseISO(targetDate), 'dd.MM.yyyy')}
        </p>
      )}
      <nav className="tabs" aria-label="Разделы портфеля">
        {Object.entries(tabs).map(([key, title]) => (
          <NavLink key={key} end to={'/portfolios/' + id + (key ? '/' + key : '')}>
            {title}
          </NavLink>
        ))}
      </nav>
      {(tab === '' || tab === 'transactions') && (
        <>
          <div className="row">
            <select
              className="sm:max-w-72"
              aria-label="Фильтр по счёту"
              value={selected}
              onChange={(e) => setFilter(e.target.value)}
            >
              <option value="">Все счета</option>
              {accounts.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                  {a.archived ? ' · архив' : ''}
                </option>
              ))}
            </select>
            {!archived &&
              (accounts.some((a) => !a.archived) ? (
                <TransactionEditor {...props} />
              ) : (
                <Editor kind="account" id={id} />
              ))}
          </div>
          {tab === '' ? (
            <Overview id={id} accounts={accounts} selected={selected} />
          ) : (
            <Journal {...props} />
          )}
        </>
      )}
      {tab === 'accounts' && (
        <section className="panel stack">
          <div className="row">
            <h2>Счета</h2>
            <Editor kind="account" id={id} />
          </div>
          {!accounts.length && <p>Добавьте счёт для учёта операций.</p>}
          {accounts.map((a) => (
            <div key={a.id} className="row border-t border-line pt-4">
              <div>
                <b>{a.name}</b> {a.archived && <span className="badge">В архиве</span>}
                <p>
                  {a.broker && a.broker + ' · '}Комиссия {amount(a.commissionRate, '%')}
                </p>
              </div>
              <div className="flex">
                <Editor kind="account" id={id} item={a} />
                <Delete resource={accountResource(id)} id={a.id} title={'счёт «' + a.name + '»'} />
              </div>
            </div>
          ))}
        </section>
      )}
      {(tab === 'strategy' || tab === 'rebalancing') && (
        <Strategy portfolio={portfolio} accounts={accounts} plan={tab === 'rebalancing'} />
      )}
      {!Object.hasOwn(tabs, tab) && <p>Раздел не найден</p>}
    </>
  )
}
