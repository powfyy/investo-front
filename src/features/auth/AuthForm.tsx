import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useMutation } from '@tanstack/react-query'
import { ArrowRight } from 'lucide-react'
import { login } from '@/entities/user/api'
import { changeSession } from '@/shared/api/client'
import { password } from '@/shared/lib/fields'
import { Field, PasswordField, Submit } from '@/shared/ui/common'

const credentials = z.object({
  email: z.string().trim().max(255, 'До 255 символов').email('Укажите корректную почту'),
  password,
})
export default function AuthForm({ signup }: { signup: boolean }) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({ resolver: zodResolver(credentials) })
  const auth = useMutation({
    mutationFn: (data: z.infer<typeof credentials>) => login(signup, data),
    onSuccess: changeSession,
    gcTime: 0,
  })
  return (
    <form className="stack" noValidate onSubmit={handleSubmit((data) => auth.mutate(data))}>
      <Field
        label="Электронная почта"
        type="email"
        placeholder="name@example.com"
        autoComplete="email"
        {...register('email')}
        error={errors.email?.message}
      />
      <PasswordField
        label="Пароль"
        placeholder={signup ? 'Минимум 12 символов' : 'Введите пароль'}
        autoComplete={signup ? 'new-password' : 'current-password'}
        {...register('password')}
        error={errors.password?.message}
      />
      <Submit state={auth}>
        {signup ? 'Создать аккаунт' : 'Войти'} <ArrowRight />
      </Submit>
    </form>
  )
}
