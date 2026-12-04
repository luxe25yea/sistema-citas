import {
  Activity,
  Bell,
  CalendarDays,
  CalendarPlus,
  LayoutDashboard,
  LogOut,
  Moon,
  Plus,
  Sun,
  Users,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { useEffect } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { DEMO_ACCOUNTS, ROLE_META, useAuth } from '../lib/auth'
import { useDemoFallbackStatus } from '../lib/demoData'
import { useTheme } from '../lib/theme'
import type { UserRole } from '../types'
import { Avatar } from './Avatar'
import { Badge } from './Badge'
import { buttonClass } from './Button'
import { InlineAlert } from './Feedback'

interface NavItem {
  to: string
  label: string
  icon: LucideIcon
  end: boolean
  roles: UserRole[]
}

const NAV_ITEMS: NavItem[] = [
  { to: '/', label: 'Panel', icon: LayoutDashboard, end: true, roles: ['ADMIN'] },
  { to: '/', label: 'Mi consulta', icon: LayoutDashboard, end: true, roles: ['DOCTOR'] },
  { to: '/', label: 'Mi panel', icon: LayoutDashboard, end: true, roles: ['PATIENT'] },
  { to: '/pacientes', label: 'Pacientes', icon: Users, end: false, roles: ['DOCTOR', 'ADMIN'] },
  { to: '/citas', label: 'Citas', icon: CalendarDays, end: true, roles: ['ADMIN'] },
  { to: '/citas', label: 'Mi agenda', icon: CalendarDays, end: true, roles: ['DOCTOR'] },
  { to: '/citas', label: 'Mis citas', icon: CalendarDays, end: true, roles: ['PATIENT'] },
  { to: '/citas/nueva', label: 'Reservar cita', icon: CalendarPlus, end: false, roles: ['PATIENT'] },
  { to: '/notificaciones', label: 'Mis avisos', icon: Bell, end: false, roles: ['PATIENT'] },
  { to: '/notificaciones', label: 'Notificaciones', icon: Bell, end: false, roles: ['ADMIN'] },
  { to: '/servicios', label: 'Servicios', icon: Activity, end: false, roles: ['ADMIN'] },
]

const ROUTE_TITLES: Array<{ match: (pathname: string) => boolean; title: string }> = [
  { match: (p) => p === '/', title: 'Inicio' },
  { match: (p) => p === '/pacientes/nuevo', title: 'Nuevo paciente' },
  { match: (p) => p.startsWith('/pacientes'), title: 'Pacientes' },
  { match: (p) => p === '/citas/nueva', title: 'Reservar cita' },
  { match: (p) => p.startsWith('/citas'), title: 'Citas' },
  { match: (p) => p.startsWith('/notificaciones'), title: 'Notificaciones' },
  { match: (p) => p.startsWith('/servicios'), title: 'Servicios' },
]

function BrandMark() {
  return (
    <img src="/favicon.svg" alt="" aria-hidden="true" className="h-9 w-9 shrink-0" />
  )
}

function ThemeToggle({ compact = false }: { compact?: boolean }) {
  const { theme, toggleTheme } = useTheme()
  const Icon = theme === 'dark' ? Sun : Moon

  return (
    <button
      type="button"
      onClick={toggleTheme}
      title={theme === 'dark' ? 'Cambiar a tema claro' : 'Cambiar a tema oscuro'}
      aria-label={theme === 'dark' ? 'Cambiar a tema claro' : 'Cambiar a tema oscuro'}
      className={`inline-flex items-center gap-2 rounded-md border border-line bg-surface px-2.5 py-2 text-xs font-medium text-muted transition-colors hover:bg-elevated hover:text-ink ${
        compact ? '' : 'w-full justify-between px-3'
      }`}
    >
      <span className="inline-flex items-center gap-2">
        <Icon className="h-4 w-4" strokeWidth={1.8} />
        {!compact && (theme === 'dark' ? 'Tema oscuro' : 'Tema claro')}
      </span>
    </button>
  )
}

export function Layout() {
  const location = useLocation()
  const navigate = useNavigate()
  const { user, logout, loginAsDemo } = useAuth()
  const demoFallback = useDemoFallbackStatus()

  const sectionTitle = ROUTE_TITLES.find((route) => route.match(location.pathname))?.title ?? 'Portal'
  const visibleNavItems = user ? NAV_ITEMS.filter((item) => item.roles.includes(user.role)) : []
  const roleInfo = user ? ROLE_META[user.role] : null
  const isDemoAccount = user ? DEMO_ACCOUNTS.some((account) => account.user.id === user.id) : false

  useEffect(() => {
    document.title = `${sectionTitle} · Sistema de Citas`
  }, [sectionTitle])

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior })
  }, [location.pathname])

  function handleLogout() {
    logout()
    navigate('/login', { replace: true })
  }

  function handleDemoProfileChange(accountId: string) {
    loginAsDemo(accountId)
    navigate('/', { replace: true })
  }

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[16rem_1fr]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-surface focus:px-3 focus:py-2 focus:text-xs focus:font-semibold focus:text-ink focus:shadow-md focus:ring-2 focus:ring-brand"
      >
        Saltar al contenido principal
      </a>

      <aside className="sticky top-0 z-30 flex flex-col border-b border-line bg-surface lg:sticky lg:h-screen lg:border-b-0 lg:border-r">
        <div className="flex items-center justify-between gap-3 px-5 py-5">
          <div className="flex items-center gap-3">
            <BrandMark />
            <div>
              <p className="font-display text-sm font-semibold leading-tight text-ink">Sistema de citas</p>
              <p className="mt-0.5 text-[11px] text-muted">{roleInfo?.label ?? 'Portal clínico'}</p>
            </div>
          </div>
          <div className="flex items-center gap-1.5 lg:hidden">
            <ThemeToggle compact />
            <button
              type="button"
              onClick={handleLogout}
              title="Cerrar sesión"
              aria-label="Cerrar sesión"
              className="rounded-md border border-line bg-surface p-2 text-muted transition-colors hover:bg-elevated hover:text-ink"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>

        <nav
          aria-label="Navegación principal"
          className="flex gap-1 overflow-x-auto px-3 pb-3 lg:flex-col lg:gap-1 lg:overflow-visible lg:px-3"
        >
          {visibleNavItems.map((item) => (
            <NavLink key={`${item.to}-${item.label}`} to={item.to} end={item.end} className="shrink-0">
              {({ isActive }) => (
                <span
                  className={`relative flex items-center gap-3 rounded-md px-3 py-2.5 text-[13px] transition-colors ${
                    isActive
                      ? 'bg-elevated pl-4 font-semibold text-brand'
                      : 'text-muted hover:bg-elevated/60 hover:text-ink'
                  }`}
                >
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-y-2 left-0 w-1 rounded-r-full bg-brand"
                    />
                  )}
                  <item.icon className="h-[17px] w-[17px]" strokeWidth={isActive ? 2.1 : 1.8} />
                  {item.label}
                </span>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="mt-auto hidden space-y-3 border-t border-line px-4 py-4 lg:block">
          {user && roleInfo && (
            <div className="rounded-lg border border-line bg-elevated/45 p-3">
              <div className="flex items-center gap-2.5">
                <Avatar name={user.name} size="sm" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-semibold text-ink">{user.name}</p>
                  <p className="truncate text-[11px] text-muted">{user.specialty ?? user.email}</p>
                </div>
              </div>
              <div className="mt-2.5 flex items-center justify-between gap-2">
                <Badge tone={roleInfo.tone} dot={false}>
                  {roleInfo.label}
                </Badge>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex items-center gap-1 rounded px-2 py-1 text-[11px] font-medium text-muted transition-colors hover:bg-surface hover:text-ink"
                >
                  <LogOut className="h-3 w-3" />
                  Salir
                </button>
              </div>
              {isDemoAccount && (
                <label className="mt-3 block">
                  <span className="mb-1.5 block text-[10px] font-semibold uppercase tracking-wide text-muted">
                    Cambiar perfil de prueba
                  </span>
                  <select
                    aria-label="Cambiar perfil de demostración"
                    value={user.id}
                    onChange={(event) => handleDemoProfileChange(event.target.value)}
                    className="w-full rounded-md border border-line bg-surface px-2.5 py-2 text-xs text-ink outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/15"
                  >
                    {DEMO_ACCOUNTS.map(({ user: demoUser }) => (
                      <option key={demoUser.id} value={demoUser.id}>
                        {ROLE_META[demoUser.role].label} · {demoUser.name}
                      </option>
                    ))}
                  </select>
                </label>
              )}
            </div>
          )}
          <ThemeToggle />
        </div>
      </aside>

      <div className="min-w-0">
        <header className="sticky top-0 z-20 border-b border-line bg-surface">
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
            <div className="flex min-w-0 items-center gap-2.5">
              <p className="truncate text-[13px] font-medium text-muted">
                {roleInfo?.label ?? 'Portal'} <span aria-hidden="true">·</span>{' '}
                <span className="text-ink">{sectionTitle}</span>
              </p>
              {user && roleInfo && (
                <span className="hidden sm:inline-flex">
                  <Badge tone={roleInfo.tone} dot={false}>
                    {user.name}
                  </Badge>
                </span>
              )}
            </div>
            {location.pathname !== '/citas/nueva' && location.pathname !== '/' && (
              <Link to="/citas/nueva" className={buttonClass('secondary', 'sm')}>
                <Plus className="h-3.5 w-3.5" />
                Reservar cita
              </Link>
            )}
          </div>
        </header>

        <main id="main-content" className="px-4 py-5 sm:px-6 lg:px-8 lg:py-7">
          <div className="mx-auto max-w-7xl">
            {demoFallback && (
              <div className="mb-4">
                <InlineAlert tone="info" title="Modo demostración local">
                  Los microservicios no responden en este momento; estás navegando con datos de ejemplo guardados en tu navegador.
                </InlineAlert>
              </div>
            )}
            <Outlet key={user?.id ?? 'anonymous'} />
          </div>
        </main>
      </div>
    </div>
  )
}
