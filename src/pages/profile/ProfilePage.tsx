import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { changePassword, profileQuery, updateProfile, type Profile } from '@/entities/user/api'
import { changeSession } from '@/shared/api/client'
import { changes, currency, optionalText, password } from '@/shared/lib/fields'
import { Field, PasswordField, Status, Submit } from '@/shared/ui/common'
import { Link } from 'react-router'

const person = z.string().max(100, 'До 100 символов').pipe(optionalText)
const profileSchema = z.object({
  firstName: person,
  lastName: person,
  defaultCurrency: currency,
  timezone: z.string().trim().min(1, 'Введите часовой пояс').max(50, 'До 50 символов'),
})
const passwords = z
  .object({ currentPassword: password, newPassword: password })
  .refine((v) => v.currentPassword !== v.newPassword, {
    path: ['newPassword'],
    message: 'Новый пароль совпадает с текущим',
  })

function ProfileForm({ user }: { user: Profile }) {
  const client = useQueryClient()
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isDirty },
  } = useForm({
    resolver: zodResolver(profileSchema),
    defaultValues: { ...user, firstName: user.firstName ?? '', lastName: user.lastName ?? '' },
  })
  const save = useMutation({
    mutationFn: updateProfile,
    onSuccess: (data) => {
      client.setQueryData(profileQuery.queryKey, data)
      reset({ ...data, firstName: data.firstName ?? '', lastName: data.lastName ?? '' })
    },
  })
  return (
    <form className="panel stack" onSubmit={handleSubmit((data) => save.mutate(changes(data, user)))}>
      <h2>Личные данные</h2>
      <p>{user.email}</p>
      <Field label="Имя" {...register('firstName')} error={errors.firstName?.message} />
      <Field label="Фамилия" {...register('lastName')} error={errors.lastName?.message} />
      <Field
        label="Валюта по умолчанию"
        {...register('defaultCurrency')}
        error={errors.defaultCurrency?.message}
      />
      <Field
        label="Часовой пояс"
        placeholder="Europe/Moscow"
        {...register('timezone')}
        error={errors.timezone?.message}
      />
      <Submit state={save} />
      {save.isSuccess && !isDirty && <p role="status">Изменения сохранены</p>}
    </form>
  )
}

function PasswordForm() {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({ resolver: zodResolver(passwords) })
  const save = useMutation({
    mutationFn: changePassword,
    onSuccess: () => changeSession(null),
    gcTime: 0,
  })
  return (
    <form className="panel stack" onSubmit={handleSubmit((data) => save.mutate(data))}>
      <h2>Смена пароля</h2>
      <p>После смены пароля войдите заново на всех устройствах.</p>
      <PasswordField
        label="Текущий пароль"
        autoComplete="current-password"
        {...register('currentPassword')}
        error={errors.currentPassword?.message}
      />
      <PasswordField
        label="Новый пароль"
        autoComplete="new-password"
        {...register('newPassword')}
        error={errors.newPassword?.message}
      />
      <Submit state={save}>Сменить пароль</Submit>
    </form>
  )
}

export default function ProfilePage() {
  const user = useQuery(profileQuery)
  return (
    <>
      <Link className="link" to="/">
        Все портфели
      </Link>
      <h1>Профиль</h1>
      <Status state={user} />
      <div className="columns items-start">
        {user.data && <ProfileForm user={user.data} />}
        <PasswordForm />
      </div>
    </>
  )
}
