import { Modal } from '@/shared/ui/Modal'
import { z } from 'zod'
import { useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm, useWatch } from 'react-hook-form'
import { format } from 'date-fns'
import { Pencil, Plus } from 'lucide-react'
import { operations, type Account, type Portfolio, type Transaction } from '@/entities/portfolio/model'
import { transactions, useSave } from '@/entities/portfolio/api'
import { InstrumentName, Listings } from '@/entities/instrument/Instrument'
import { Field, Submit } from '@/shared/ui/common'
import { Button } from '@/shared/ui/button'
import { blank, changes, currency, decimal, inputNumber, optionalText } from '@/shared/lib/fields'
import { Search } from '@/entities/instrument/Search'

const securities = ['BUY', 'SELL', 'TRANSFER_IN', 'TRANSFER_OUT', 'REDEMPTION']
const requiresInstrument = [...securities, 'DIVIDEND', 'COUPON', 'AMORTIZATION']
const moneyOnly = ['DEPOSIT', 'WITHDRAWAL', 'INTEREST']
const schema = z
  .object({
    accountId: z.string().min(1, 'Выберите счёт'),
    type: z.enum(Object.keys(operations)),
    currency,
    transactionDate: z
      .string()
      .refine((v) => Date.parse(v) <= Date.now(), 'Укажите дату не позднее текущего момента'),
    instrumentId: z.number().nullable(),
    quantity: blank.or(decimal()),
    price: blank.or(decimal(false, 14, 10)),
    amount: blank.or(decimal()),
    commission: blank.or(decimal(true)),
    tax: blank.or(decimal(true)),
    description: optionalText,
  })
  .superRefine((v, ctx) => {
    const required = (key: keyof typeof v) => {
      if (v[key] == null) ctx.addIssue({ code: 'custom', path: [key], message: 'Заполните поле' })
    }
    if (requiresInstrument.includes(v.type)) required('instrumentId')
    if (securities.includes(v.type) || (v.type === 'OPENING_BALANCE' && v.instrumentId)) {
      required('quantity')
      required('price')
    } else required('amount')
  })

type Props = { portfolio: Portfolio; accounts: Account[]; selected: string; item?: Transaction }

function Form({ portfolio, accounts, selected, item, close }: Props & { close: () => void }) {
  const active = accounts.filter((a) => !a.archived)
  const [initial] = useState(() => ({
    type: item?.type ?? 'DEPOSIT',
    accountId: item?.accountId ?? (active.find((a) => a.id === selected) ?? active[0])?.id ?? '',
    currency: item?.currency ?? portfolio.mainCurrency,
    instrumentId: item?.instrumentId ?? null,
    quantity: inputNumber(item?.quantity),
    price: inputNumber(item?.price),
    amount: inputNumber(item?.price == null ? item?.amount : null),
    commission: item?.appliedCommissionRate != null ? '' : inputNumber(item?.commission),
    tax: inputNumber(item?.tax),
    description: item?.description ?? '',
    transactionDate: format(item ? new Date(item.transactionDate) : new Date(), "yyyy-MM-dd'T'HH:mm:ss"),
  }))
  const {
    register,
    control,
    setValue,
    handleSubmit,
    formState: { errors },
  } = useForm({ resolver: zodResolver(schema), defaultValues: initial })
  const save = useSave(transactions(portfolio.id), close, item?.id)
  const [type, instrumentId] = useWatch({ control, name: ['type', 'instrumentId'] })
  const units = securities.includes(type) || (type === 'OPENING_BALANCE' && !!instrumentId)

  function clearInstrument() {
    setValue('instrumentId', null)
    setValue('quantity', '')
    setValue('price', '')
  }

  return (
    <form
      className="stack"
      onSubmit={handleSubmit(({ type, accountId, transactionDate, ...fields }) => {
        const data = { ...fields, transactionDate: new Date(transactionDate).toISOString() }
        if (!item) return save.mutate({ ...data, type, accountId })
        const before = {
          ...schema.parse(initial),
          transactionDate: new Date(initial.transactionDate).toISOString(),
        }
        save.mutate(changes(data, before))
      })}
    >
      <div className="columns">
        <label>
          Счёт
          <select {...register('accountId')} disabled={!!item}>
            {active.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Операция
          <select
            {...register('type', {
              onChange: () => {
                clearInstrument()
                setValue('amount', '')
                setValue('commission', '')
                setValue('tax', '')
              },
            })}
            disabled={!!item}
          >
            {Object.entries(operations).map(([id, title]) => (
              <option key={id} value={id}>
                {title}
              </option>
            ))}
          </select>
        </label>
      </div>
      {!moneyOnly.includes(type) && (
        <div>
          {instrumentId ? (
            <>
              <div className="row">
                <b>
                  <InstrumentName id={instrumentId} />
                </b>
                <Button type="button" variant="outline" size="sm" onClick={clearInstrument}>
                  Убрать
                </Button>
              </div>
              <Listings id={instrumentId} />
            </>
          ) : (
            <>
              <Search
                select={(i) => {
                  setValue('instrumentId', i.id, { shouldValidate: true })
                  if (securities.includes(type) || type === 'OPENING_BALANCE') {
                    setValue('currency', i.currency)
                    setValue('amount', '')
                  }
                }}
              />
              {type === 'OPENING_BALANCE' && <p>Для денежного остатка оставьте поиск пустым.</p>}
              {errors.instrumentId && <small role="alert">Выберите инструмент из списка</small>}
            </>
          )}
        </div>
      )}
      <Field
        label="Дата и время на устройстве"
        type="datetime-local"
        step="1"
        {...register('transactionDate')}
        error={errors.transactionDate?.message}
      />
      <div className="columns">
        <Field
          label="Валюта"
          readOnly={!!units && !!instrumentId}
          {...register('currency')}
          error={errors.currency?.message}
        />
        {units ? (
          <>
            <Field
              label="Количество, шт."
              inputMode="decimal"
              {...register('quantity')}
              error={errors.quantity?.message}
            />
            <Field
              label="Цена за единицу"
              inputMode="decimal"
              {...register('price')}
              error={errors.price?.message}
            />
          </>
        ) : (
          <Field
            label="Сумма"
            inputMode="decimal"
            {...register('amount')}
            error={errors.amount?.message}
          />
        )}
        {type !== 'COMMISSION' && (
          <Field
            label="Комиссия"
            placeholder={['BUY', 'SELL'].includes(type) ? 'По тарифу счёта' : '0'}
            inputMode="decimal"
            {...register('commission')}
            error={errors.commission?.message}
          />
        )}
        {type !== 'TAX' && (
          <Field
            label="Налог"
            placeholder="0"
            inputMode="decimal"
            {...register('tax')}
            error={errors.tax?.message}
          />
        )}
      </div>
      <Field label="Комментарий" {...register('description')} />
      <Submit state={save}>{item ? 'Сохранить' : 'Добавить операцию'}</Submit>
    </form>
  )
}

export function TransactionEditor(props: Props) {
  const edit = !!props.item
  return (
    <Modal
      title={edit ? 'Изменить операцию' : 'Новая операция'}
      trigger={
        edit ? (
          <Button size="icon" variant="ghost" aria-label="Изменить операцию">
            <Pencil />
          </Button>
        ) : (
          <Button>
            <Plus />
            Добавить операцию
          </Button>
        )
      }
    >
      {(close) => <Form {...props} close={close} />}
    </Modal>
  )
}
