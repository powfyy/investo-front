import { Modal } from '@/shared/ui/Modal'
import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { categories, categoriesQuery, treeQuery } from '@/entities/portfolio/api'
import type { Account, Portfolio } from '@/entities/portfolio/model'
import { Delete, Editor } from '@/features/manage-portfolio/Editors'
import { TreeForm } from '@/features/strategy/TreeForm'
import { Button } from '@/shared/ui/button'
import { Status } from '@/shared/ui/common'
import { Analysis } from './Analysis'
import { Rebalancing } from './Rebalancing'

export function Strategy({
  portfolio,
  accounts,
  plan,
}: {
  portfolio: Portfolio
  accounts: Account[]
  plan: boolean
}) {
  const { id } = portfolio
  const list = useQuery(categoriesQuery(id))
  const [selected, setSelected] = useState('')
  const category = list.data?.find((c) => c.id === selected) ?? list.data?.[0]
  return (
    <>
      <section className="panel stack">
        <div className="row">
          <h2>{plan ? 'Ребалансировка' : 'Категории стратегии'}</h2>
          <Editor kind="category" id={id} />
        </div>
        <Status state={list} />
        {list.data?.length === 0 && (
          <p>
            Создайте категорию, чтобы задать цели для портфеля. Например, сгруппируйте бумаги по
            отраслям.
          </p>
        )}
        {category && (
          <>
            <div className="flex items-center gap-2">
              <select
                aria-label="Категория"
                value={category.id}
                onChange={(e) => setSelected(e.target.value)}
              >
                {list.data?.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
              {!plan && (
                <>
                  <Editor kind="category" id={id} item={category} />
                  <Delete
                    resource={categories(id)}
                    id={category.id}
                    title={'категорию «' + category.name + '» и её структуру'}
                  />
                </>
              )}
            </div>
            {category.description && <p>{category.description}</p>}
          </>
        )}
      </section>
      {category &&
        list.data &&
        (plan ? (
          <Rebalancing
            key={category.id}
            portfolio={portfolio}
            accounts={accounts}
            category={category.id}
            categories={list.data}
          />
        ) : (
          <Structure key={category.id} id={id} category={category.id} />
        ))}
    </>
  )
}

function Structure({ id, category }: { id: string; category: string }) {
  const tree = useQuery(treeQuery(id, category))
  if (!tree.data) return <Status state={tree} />
  const { positions } = tree.data
  return (
    <>
      <div className="row">
        <h2>Структура категории</h2>
        <Modal
          title="Структура категории"
          trigger={
            <Button variant="outline">
              {positions.length ? 'Изменить структуру' : 'Добавить позиции'}
            </Button>
          }
        >
          {(close) => <TreeForm id={id} category={category} positions={positions} close={close} />}
        </Modal>
      </div>
      {positions.length ? (
        <Analysis id={id} category={category} />
      ) : (
        <p>Пока нет позиций. Добавьте их и распределите целевые доли.</p>
      )}
    </>
  )
}
