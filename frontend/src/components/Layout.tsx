import {
  Activity,
  Bell,
  CalendarDays,
  LayoutDashboard,
  Moon,
  Sun,
  Users,
} from 'lucide-react'
import { useEffect } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { useTheme } from '../lib/theme'

const NAV_ITEMS = [
  { to: '/', label: 'Panel', icon: LayoutDashboard, end: true },
  { to: '/pacientes', label: 'Pacientes', icon: Users, end: false },
  { to: '/citas', label: 'Citas', icon: CalendarDays, end: false },
  { to: '/notificaciones', label: 'Notificaciones', icon: Bell, end: false },
  { to: '/servicios', label: 'Servicios', icon: Activity, end: false },
]

function BrandMark() {
  return (
    <span     className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand text-white [data-theme=dark]:bg-[#17473f]">
      <CalendarDays className="h-[18px] w-[18px]" strokeWidth={1.9} aria-hidden="true" />
    </span>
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

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior })
  }, [location.pathname])

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[16rem_1fr]">
      <aside className="sticky top-0 z-30 flex flex-col border-b border-line bg-surface lg:sticky lg:h-screen lg:border-b-0 lg:border-r">
        <div className="flex items-center justify-between gap-3 px-5 py-5">
          <div className="flex items-center gap-3">
            <BrandMark />
            <div>
              <p className="text-sm font-semibold leading-tight text-ink">Sistema de citas</p>
              <p className="mt-0.5 text-[11px] text-muted">Administración clínica</p>
            </div>
          </div>
          <span className="lg:hidden">
            <ThemeToggle compact />
          </span>
        </div>

        <nav
          aria-label="Navegación principal"
          tabIndex={0}
          className="flex gap-1 overflow-x-auto px-3 pb-3 focus-visible:outline-offset-[-2px] lg:flex-col lg:gap-1 lg:overflow-visible lg:px-3"
        >
          {NAV_ITEMS.map((item) => (
            <NavLink key={item.to} to={item.to} end={item.end} className="shrink-0">
              {({ isActive }) => (
                <span
                  className={`relative flex items-center gap-3 rounded-md px-3 py-2.5 text-[13px] transition-colors ${
                    isActive
                    ? 'bg-[#eee8dc] pl-4 font-semibold text-brand [data-theme=dark]:bg-[#263a32] [data-theme=dark]:text-brand'
                      : 'text-slate-600 hover:bg-elevated hover:text-ink [data-theme=dark]:text-muted'
                  }`}
                >
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-y-2 left-0 w-1 rounded-r-full bg-brand [data-theme=dark]:bg-[#6dc4b4]"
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
          <ThemeToggle />
          <p className="px-1 text-[11px] leading-relaxed text-muted">Gestión de pacientes y citas</p>
        </div>
      </aside>

      <div className="min-w-0">
        <header className="sticky top-0 z-20 border-b border-line bg-surface">
          <div className="mx-auto flex max-w-7xl items-center gap-4 px-4 py-3.5 sm:px-6 lg:px-8">
            <p className="truncate text-[13px] font-medium text-muted">Administración · Citas médicas</p>
          </div>
        </header>

        <main className="px-4 py-5 sm:px-6 lg:px-8 lg:py-7">
          <div className="mx-auto max-w-7xl">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  )
}
