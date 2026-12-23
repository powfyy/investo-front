import { useMutation } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { recommend } from '@/entities/portfolio/api'
import {
  accountName,
  operations,
  type Account,
  type Category,
  type Plan,
  type Portfolio,
} from '@/entities/portfolio/model'
import { InstrumentName, Listings } from '@/entities/instrument/Instrument'
import { amount, blank, currency, decimal, percent } from '@/shared/lib/fields'
import { Field, Submit } from '@/shared/ui/common'
import { CashList } from '@/entities/portfolio/CashList'

const schema = z
  .object({
    accountId: blank.or(z.string().min(1)),
    mode: z.enum(['ANNEALING', 'EXACT']),
    allowSelling: z.boolean(),
    additionalFunds: blank.or(decimal(true)),
    currency,
  })
  .refine((v) => !Number(v.additionalFunds) || !!v.accountId, {
    path: ['accountId'],
    message: 'Выберите счёт для пополнения',
  })

type Props = { portfolio: Portfolio; accounts: Account[]; category: string; categories: Category[] }

export function Rebalancing({ portfolio, accounts, category, categories }: Props) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<z.input<typeof schema>, unknown, z.output<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: {
      currency: portfolio.mainCurrency,
      mode: 'ANNEALING',
      allowSelling: false,
      accountId: '',
      additionalFunds: '',
    },
  })
  const plan = useMutation({
    mutationFn: (data: z.infer<typeof schema>) =>
      recommend(portfolio.id, { ...data, selectedCategoryId: category }),
  })
  return (
    <>
      <form
        className="panel stack"
        onChange={() => plan.reset()}
        onSubmit={handleSubmit((data) => plan.mutate(data))}
      >
        <p>
          Расчёт учитывает весь портфель. Укажите, на каких счетах планировать сделки. Для расчёта нужны
          котировки и все бумаги портфеля в выбранной категории.
        </p>
        <fieldset disabled={plan.isPending} className="columns">
          <label>
            Счёт
            <select {...register('accountId')}>
              <option value="">Все активные счета</option>
              {accounts
                .filter((a) => !a.archived)
                .map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
            </select>
            {errors.accountId && <small role="alert">{errors.accountId.message}</small>}
          </label>
          <label>
            Метод расчёта
            <select {...register('mode')}>
              <option value="ANNEALING">Отжиг</option>
              <option value="EXACT">Точный поиск</option>
            </select>
          </label>
          <Field
            label="Планируемое пополнение"
            placeholder="0"
            inputMode="decimal"
            {...register('additionalFunds')}
            error={errors.additionalFunds?.message}
          />
          <Field label="Валюта пополнения" {...register('currency')} error={errors.currency?.message} />
          <label>
            <input type="checkbox" {...register('allowSelling')} /> Разрешить продажи
          </label>
        </fieldset>
        <Submit state={plan}>Рассчитать план</Submit>
      </form>
      {plan.data && <Results plan={plan.data} accounts={accounts} categories={categories} />}
    </>
  )
}

function Results({
  plan,
  accounts,
  categories,
}: {
  plan: Plan
  accounts: Account[]
  categories: Category[]
}) {
  const name = (id: string) => categories.find((c) => c.id === id)?.name ?? id
  return (
    <section className="panel stack">
      <h2>План сделок</h2>
      <p>Прогноз без налогов и комиссий. Операции на счетах не создаются.</p>
      {!plan.trades.length ? (
        <p>Сделок нет</p>
      ) : (
        <div className="scroll">
          <table>
            <thead>
              <tr>
                <th>Направление</th>
                <th>Инструмент</th>
                <th>Счёт</th>
                <th>Лоты</th>
                <th>Цена за шт.</th>
                <th>Сумма</th>
              </tr>
            </thead>
            <tbody>
              {plan.trades.map((t) => (
                <tr key={t.accountId + '-' + t.listingId}>
                  <td>
                    <b>{operations[t.direction]}</b>
                  </td>
                  <td>
                    <InstrumentName id={t.instrumentId} />
                    <Listings id={t.instrumentId} listingId={t.listingId} />
                  </td>
                  <td>{accountName(accounts, t.accountId)}</td>
                  <td>
                    {amount(t.lots)} × {amount(t.lotSize, 'шт.')}
                  </td>
                  <td>{amount(t.price, t.currency)}</td>
                  <td>{amount(t.amount, t.currency)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <h2>Отклонения по категориям</h2>
      <div className="scroll">
        <table>
          <thead>
            <tr>
              <th>Категория</th>
              <th>До</th>
              <th>После</th>
              <th>Изменение</th>
            </tr>
          </thead>
          <tbody>
            {Object.entries(plan.categoryImpacts).map(([id, i]) => (
              <tr key={id}>
                <td>
                  {name(id)}
                  {!!i.missingInstrumentIds.length && (
                    <p>
                      Не распределены{' '}
                      {i.missingInstrumentIds.map((k) => (
                        <b className="mr-2" key={k}>
                          <InstrumentName id={k} />
                        </b>
                      ))}
                    </p>
                  )}
                </td>
                <td>{percent(i.deviationBefore)}</td>
                <td>{percent(i.deviationAfter)}</td>
                <td className={i.change != null && i.change > 0 ? 'text-danger' : ''}>
                  {percent(i.change, true)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!!plan.emptyCategoryIds.length && (
        <p>Пустые категории исключены · {plan.emptyCategoryIds.map(name).join(', ')}</p>
      )}
      <h2>Остатки после сделок</h2>
      <CashList rows={plan.remainingCash} accounts={accounts} />
    </section>
  )
}
