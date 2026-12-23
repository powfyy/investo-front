import { Link } from 'react-router'

export function NotFoundPage() {
  return (
    <main className="container stack">
      <h1>404 — Страница не найдена</h1>
      <Link className="link" to="/">
        На главную
      </Link>
    </main>
  )
}
