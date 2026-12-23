import { Link } from 'react-router'
import { LogOut, UserRound } from 'lucide-react'
import { logout } from '@/shared/api/client'
import { Button } from '@/shared/ui/button'
import { Brand } from '@/shared/ui/common'

export function Header() {
  return (
    <header className="border-b border-line bg-panel">
      <div className="container row py-4">
        <Link to="/" className="flex">
          <Brand />
        </Link>
        <nav className="flex items-center gap-1">
          <Button asChild variant="ghost">
            <Link to="/profile" aria-label="Профиль">
              <UserRound />
              <span className="hidden sm:inline">Профиль</span>
            </Link>
          </Button>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Выйти"
            title="Выйти"
            onClick={() =>
              void logout().catch(() =>
                alert('Вы вышли на этом устройстве. Сервер не подтвердил завершение сессии.'),
              )
            }
          >
            <LogOut />
          </Button>
        </nav>
      </div>
    </header>
  )
}
