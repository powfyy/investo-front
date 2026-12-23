import { Link } from 'react-router'
import { lazy, Suspense } from 'react'
import { Brand } from '@/shared/ui/common'

const AuthForm = lazy(() => import('@/features/auth/AuthForm'))

export function LoginPage({ signup = false }: { signup?: boolean }) {
  return (
    <main className="auth">
      <section className="flex flex-col p-6 sm:p-12">
        <Brand />
        <div className="mx-auto my-auto w-full max-w-[390px] py-12">
          <h1>{signup ? 'Регистрация' : 'Вход в Investo'}</h1>
          <p className="mt-2 mb-8">
            {signup
              ? 'Создайте аккаунт для управления портфелями.'
              : 'Войдите, чтобы открыть свои портфели.'}
          </p>
          <Suspense fallback={<p role="status">Загрузка…</p>}>
            <AuthForm key={String(signup)} signup={signup} />
          </Suspense>
          <p className="mt-7 text-center text-sm">
            {signup ? 'Уже есть аккаунт?' : 'Нет аккаунта?'}{' '}
            <Link className="link" to={signup ? '/login' : '/register'}>
              {signup ? 'Войти' : 'Зарегистрироваться'}
            </Link>
          </p>
        </div>
      </section>
      <aside className="art" aria-hidden="true">
        <div className="relative z-1 p-[10%]">
          <div className="mb-5 text-xs font-bold tracking-[.2em] text-lime-200">INVESTO</div>
          <div className="text-[clamp(2rem,3.8vw,4rem)] leading-[1.08] font-semibold tracking-tight">
            Ваши активы.
            <br />
            Ваша стратегия.
          </div>
        </div>
        <svg viewBox="0 0 600 530" className="absolute bottom-0 w-full" fill="none">
          <defs>
            <linearGradient id="column" x2="0" y2="1">
              <stop stopColor="#80e7ad" />
              <stop offset="1" stopColor="#006553" stopOpacity=".1" />
            </linearGradient>
          </defs>
          {[310, 245, 275, 176, 213, 122, 60].map((y, i) => (
            <g key={y} transform={'translate(' + (i * 88 - 8) + ' ' + y + ')'}>
              <path d="M0 16 36 0 72 16 36 32Z" fill="#bffb9c" />
              <path d="M0 16 36 32 72 16V520H0Z" fill="url(#column)" />
              <path d="M36 32 72 16V520H36Z" fill="#004538" opacity=".38" />
            </g>
          ))}
          <path
            d="M-15 263 116 171 204 201 292 102 380 139 468 48 570 -21"
            stroke="#d4ffa2"
            strokeWidth="3"
            strokeLinejoin="round"
          />
          <circle cx="468" cy="48" r="13" fill="#d4ffa2" opacity=".3" />
          <circle cx="468" cy="48" r="6" fill="#d4ffa2" />
        </svg>
      </aside>
    </main>
  )
}
