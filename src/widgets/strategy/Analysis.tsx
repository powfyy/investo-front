import { Fragment } from 'react'
import { useQuery } from '@tanstack/react-query'
import { analysisQuery } from '@/entities/portfolio/api'
import { InstrumentName } from '@/entities/instrument/Instrument'
import { amount, percent } from '@/shared/lib/fields'
import { Status } from '@/shared/ui/common'

export function Analysis({ id, category }: { id: string; category: string }) {
  const result = useQuery(analysisQuery(id, category))
  const data = result.data
  if (!data) return <Status state={result} />
  return (
    <section className="panel stack">
      <h2>Отклонения от цели</h2>
      <p>
        Стоимость портфеля {amount(data.portfolioValueRub, 'RUB')} · деньги{' '}
        {amount(data.cashValueRub, 'RUB')}
      </p>
      <p>Доли рассчитаны внутри родительской позиции. Для верхнего уровня база — весь портфель.</p>
      {!!data.unassignedInstrumentIds.length && (
        <p>
          Вне категории{' '}
          {data.unassignedInstrumentIds.map((i) => (
            <b className="mr-2" key={i}>
              <InstrumentName id={i} />
            </b>
          ))}
        </p>
      )}
      <div className="scroll">
        <table>
          <thead>
            <tr>
              <th>Позиция</th>
              <th>Стоимость, RUB</th>
              <th>Факт</th>
              <th>Цель</th>
              <th>Отклонение</th>
              <th>Порог</th>
              <th>Статус</th>
            </tr>
          </thead>
          <tbody>
            {data.positions.map((p) => (
              <Fragment key={p.id}>
                <tr className={p.outsideTolerance ? 'text-danger' : ''}>
                  <td>
                    {p.parentId &&
                      data.positions.find((parent) => parent.id === p.parentId)?.name + ' / '}
                    <b>{p.name}</b>
                  </td>
                  <td>{amount(p.valueRub)}</td>
                  <td>{percent(p.actualShare)}</td>
                  <td>{percent(p.targetShare)}</td>
                  <td>{percent(p.deviation, true)}</td>
                  <td>{percent(p.tolerance, true)}</td>
                  <td>
                    {p.outsideTolerance == null
                      ? 'Нет оценки'
                      : p.outsideTolerance
                        ? 'За порогом'
                        : p.deviation != null && Math.abs(p.deviation) === p.tolerance
                          ? 'На границе'
                          : 'В пределах'}
                  </td>
                </tr>
                {p.instruments.map((i) => (
                  <tr key={i.instrumentId} className="text-subtle">
                    <td>
                      ↳ <InstrumentName id={i.instrumentId} />
                    </td>
                    <td>{amount(i.valueRub)}</td>
                    <td>{percent(i.actualShare)}</td>
                    <td>{percent(i.targetShare)}</td>
                    <td>{percent(i.deviation, true)}</td>
                    <td colSpan={2} />
                  </tr>
                ))}
              </Fragment>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}
