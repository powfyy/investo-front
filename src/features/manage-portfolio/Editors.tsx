import { Modal } from '@/shared/ui/Modal'
import { useForm } from 'react-hook-form'
import { useNavigate } from 'react-router'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useQuery } from '@tanstack/react-query'
import { Pencil, Plus, Trash2 } from 'lucide-react'
import { profileQuery } from '@/entities/user/api'
import { accounts, categories, portfolios, useSave, type Resource } from '@/entities/portfolio/api'
import type { Account, Portfolio, Category } from '@/entities/portfolio/model'
import { blank, changes, currency, decimal, inputNumber, name, optionalText } from '@/shared/lib/fields'
import { Field, Submit } from '@/shared/ui/common'
import { Button } from '@/shared/ui/button'

export function Delete({
  resource,
  id,
  title,
  after,
}: {
  resource: Resource
  id: string
  title: string
  after?: () => void
}) {
  const remove = useSave(resource, () => after?.(), id)
  return (
    <div>
      <Button
        size="icon"
        variant="danger"
        aria-label={'Удалить ' + title}
        title="Удалить"
        disabled={remove.isPending}
        onClick={() => {
          if (confirm('Удалить ' + title + '? Действие необратимо.')) remove.mutate('delete')
        }}
      >
        <Trash2 />
      </Button>
      {remove.error && <div role="alert">{remove.error.message}</div>}
    </div>
  )
}

const base = z.object({ name, description: optionalText })
const portfolioSchema = base.extend({
  mainCurrency: currency,
  targetAmount: blank.or(decimal()),
  targetDate: optionalText,
  color: blank.or(z.string().regex(/^#[0-9a-f]{6}$/i, 'Формат #008866')),
  archived: z.boolean(),
})
const accountSchema = z.object({
  name,
  broker: z.string().max(255, 'До 255 символов').pipe(optionalText),
  commissionRate: blank.or(decimal(true, 3).refine((v) => Number(v) <= 100, 'Максимум 100%')),
  archived: z.boolean(),
})

function PortfolioForm({
  item,
  close,
  defaultCurrency,
}: {
  item?: Portfolio
  close: () => void
  defaultCurrency: string
}) {
  const initial = {
    name: item?.name ?? '',
    description: item?.description ?? '',
    mainCurrency: item?.mainCurrency ?? defaultCurrency,
    targetAmount: inputNumber(item?.targetAmount),
    targetDate: item?.targetDate ?? '',
    color: item?.color ?? '',
    archived: item?.archived ?? false,
  }
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({ resolver: zodResolver(portfolioSchema), defaultValues: initial })
  const navigate = useNavigate()
  const save = useSave(
    portfolios,
    (id) => {
      close()
      if (id) void navigate('/portfolios/' + id)
    },
    item?.id,
  )
  return (
    <form
      className="stack"
      onSubmit={handleSubmit(({ archived, ...data }) =>
        save.mutate(item ? changes({ ...data, archived }, portfolioSchema.parse(initial)) : data),
      )}
    >
      <Field label="Название" {...register('name')} error={errors.name?.message} />
      <Field label="Описание" {...register('description')} />
      <div className="columns">
        <Field label="Валюта" {...register('mainCurrency')} error={errors.mainCurrency?.message} />
        <Field label="Цвет" placeholder="#008866" {...register('color')} error={errors.color?.message} />
        <Field
          label="Целевая сумма"
          inputMode="decimal"
          {...register('targetAmount')}
          error={errors.targetAmount?.message}
        />
        <Field label="Дата цели" type="date" {...register('targetDate')} />
      </div>
      {item && (
        <label>
          <input type="checkbox" {...register('archived')} /> В архиве
        </label>
      )}
      <Submit state={save}>{item ? 'Сохранить' : 'Создать портфель'}</Submit>
    </form>
  )
}

export function PortfolioEditor({ item }: { item?: Portfolio }) {
  const user = useQuery({ ...profileQuery, enabled: !item })
  return (
    <Modal
      title={item ? 'Настройки портфеля' : 'Новый портфель'}
      trigger={
        item ? (
          <Button variant="outline">
            <Pencil />
            Изменить
          </Button>
        ) : (
          <Button>
            <Plus />
            Создать портфель
          </Button>
        )
      }
    >
      {(close) => (
        <PortfolioForm close={close} item={item} defaultCurrency={user.data?.defaultCurrency ?? 'RUB'} />
      )}
    </Modal>
  )
}

function AccountForm({ id, item, close }: { id: string; item?: Account; close: () => void }) {
  const initial = {
    name: item?.name ?? '',
    broker: item?.broker ?? '',
    commissionRate: inputNumber(item?.commissionRate),
    archived: item?.archived ?? false,
  }
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({ resolver: zodResolver(accountSchema), defaultValues: initial })
  const save = useSave(accounts(id), close, item?.id)
  return (
    <form
      className="stack"
      onSubmit={handleSubmit(({ archived, ...data }) =>
        save.mutate(item ? changes({ ...data, archived }, accountSchema.parse(initial)) : data),
      )}
    >
      <Field label="Название" {...register('name')} error={errors.name?.message} />
      <Field label="Брокер" {...register('broker')} error={errors.broker?.message} />
      <Field
        label="Комиссия за сделку, %"
        inputMode="decimal"
        {...register('commissionRate')}
        error={errors.commissionRate?.message}
      />
      {item && (
        <label>
          <input type="checkbox" {...register('archived')} /> В архиве
        </label>
      )}
      <Submit state={save} />
    </form>
  )
}

function CategoryForm({ id, item, close }: { id: string; item?: Category; close: () => void }) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(base),
    defaultValues: {
      name: item?.name ?? '',
      description: item?.description ?? '',
    },
  })
  const save = useSave(categories(id), close, item?.id)
  return (
    <form
      className="stack"
      onSubmit={handleSubmit((data) => save.mutate(item ? changes(data, item) : data))}
    >
      <Field
        label="Название"
        placeholder="Например, по отраслям"
        {...register('name')}
        error={errors.name?.message}
      />
      <Field label="Описание" {...register('description')} />
      <Submit state={save} />
    </form>
  )
}

export function Editor(
  props: { id: string } & ({ kind: 'account'; item?: Account } | { kind: 'category'; item?: Category }),
) {
  const title =
    props.kind === 'category'
      ? props.item
        ? 'Изменить категорию'
        : 'Новая категория'
      : props.item
        ? 'Изменить счёт'
        : 'Новый счёт'
  return (
    <Modal
      title={title}
      trigger={
        props.item ? (
          <Button variant="ghost" size="icon" aria-label={title}>
            <Pencil />
          </Button>
        ) : (
          <Button>
            <Plus />
            {title}
          </Button>
        )
      }
    >
      {(close) =>
        props.kind === 'category' ? (
          <CategoryForm {...props} close={close} />
        ) : (
          <AccountForm {...props} close={close} />
        )
      }
    </Modal>
  )
}
