import { lazy, Suspense, useState } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { Navigate, Route, Routes, Outlet } from 'react-router'
import { LoginPage } from '@/pages/login/LoginPage'
import { NotFoundPage } from '@/pages/not-found/NotFoundPage'
import { Header } from '@/widgets/header/Header'
import { useSession } from '@/shared/api/client'

const PortfolioPage = lazy(() => import('@/pages/portfolio/PortfolioPage'))
const PortfoliosPage = lazy(() => import('@/pages/portfolios/PortfoliosPage'))
const ProfilePage = lazy(() => import('@/pages/profile/ProfilePage'))

export function App() {
  const { id, signedIn } = useSession()
  return <SessionRoutes key={id} signedIn={signedIn} />
}

function SessionRoutes({ signedIn }: { signedIn: boolean }) {
  const [client] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: { retry: false, staleTime: 30000 },
          mutations: { networkMode: 'always' },
        },
      }),
  )
  return (
    <QueryClientProvider client={client}>
      <Routes>
        <Route path="/login" element={signedIn ? <Navigate to="/" replace /> : <LoginPage />} />
        <Route
          path="/register"
          element={signedIn ? <Navigate to="/" replace /> : <LoginPage signup />}
        />
        <Route
          element={
            signedIn ? (
              <>
                <Header />
                <main className="container stack">
                  <Suspense fallback={<p role="status">Загрузка…</p>}>
                    <Outlet />
                  </Suspense>
                </main>
              </>
            ) : (
              <Navigate to="/login" replace />
            )
          }
        >
          <Route index element={<PortfoliosPage />} />
          <Route path="portfolios/:id/:tab?" element={<PortfolioPage />} />
          <Route path="profile" element={<ProfilePage />} />
        </Route>
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </QueryClientProvider>
  )
}
