import { useState, type ComponentProps, type ReactNode } from 'react'
import { Eye, EyeOff } from 'lucide-react'
import { Button } from './button'

export function Field({
  label,
  error,
  ...props
}: ComponentProps<'input'> & { label: string; error?: string }) {
  return (
    <label>
      {label}
      <input aria-invalid={!!error} {...props} />
      {error && <small role="alert">{error}</small>}
    </label>
  )
}

export function PasswordField(props: ComponentProps<typeof Field>) {
  const [visible, toggle] = useState(false)
  return (
    <div className="relative">
      <Field {...props} className="pr-12" type={visible ? 'text' : 'password'} />
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="absolute top-[29px] right-1 text-subtle"
        aria-label={visible ? 'Скрыть пароль' : 'Показать пароль'}
        onClick={() => toggle(!visible)}
      >
        {visible ? <EyeOff /> : <Eye />}
      </Button>
    </div>
  )
}

export function Status({
  state,
}: {
  state: { error: Error | null; isPending?: boolean; refetch?: () => unknown }
}) {
  if (state.error)
    return (
      <div role="alert">
        {state.error.message}{' '}
        {state.refetch && (
          <button type="button" className="underline" onClick={() => state.refetch?.()}>
            Повторить
          </button>
        )}
      </div>
    )
  if (state.isPending) return <p role="status">Загрузка…</p>
  return null
}

export function Submit({
  state,
  children = 'Сохранить',
}: {
  state: { error: Error | null; isPending: boolean }
  children?: ReactNode
}) {
  return (
    <>
      {state.error && <div role="alert">{state.error.message}</div>}
      <Button type="submit" disabled={state.isPending}>
        {state.isPending ? 'Подождите…' : children}
      </Button>
    </>
  )
}

export function Brand() {
  return (
    <span className="inline-flex items-center gap-2.5 text-2xl font-bold tracking-tight">
      <svg width="35" height="35" viewBox="0 0 36 36" aria-hidden="true">
        <rect width="36" height="36" rx="11" fill="#087861" />
        <path d="M9 24v-6m8 6V13m8 11V8" stroke="#cdffab" strokeWidth="4" strokeLinecap="round" />
      </svg>
      Investo
    </span>
  )
}
