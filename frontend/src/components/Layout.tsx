import {
  Activity,
  Bell,
  CalendarDays,
  LayoutDashboard,
  Moon,
  Sun,
  Users,
} from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { useEffect } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { formatLongDate } from '../lib/format'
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
    <span className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-brand to-brand-strong shadow-[0_10px_30px_-12px_var(--brand)]">
      <svg viewBox="0 0 32 32" className="h-5 w-5" aria-hidden="true">
        <path
          d="M6 16h5l2.5-5 3 10 2.5-5H26"
          fill="none"
          stroke="#04211d"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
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
      className={`inline-flex items-center gap-2 rounded-xl border border-line bg-elevated/50 px-2.5 py-2 text-xs font-medium text-muted transition-colors hover:border-brand/30 hover:text-ink ${
        compact ? '' : 'w-full justify-between px-3'
      }`}
    >
      <span className="inline-flex items-center gap-2">
        <Icon className="h-4 w-4" strokeWidth={1.8} />
        {!compact && (theme === 'dark' ? 'Tema oscuro' : 'Tema claro')}
      </span>
      {!compact && <span className="text-[10px] uppercase tracking-wider text-muted/60">cambiar</span>}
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
      <aside className="sticky top-0 z-30 flex flex-col border-b border-line bg-surface/70 backdrop-blur-xl lg:h-screen lg:border-b-0 lg:border-r">
        <div className="flex items-center justify-between gap-3 px-5 py-4">
          <div className="flex items-center gap-3">
            <BrandMark />
            <div>
              <p className="font-display text-sm font-bold leading-tight text-ink">sistema-citas</p>
              <p className="text-[10px] uppercase tracking-[0.16em] text-muted/70">microservicios</p>
            </div>
          </div>
          <span className="lg:hidden">
            <ThemeToggle compact />
          </span>
        </div>

        <nav className="flex gap-1 overflow-x-auto px-3 pb-3 lg:flex-col lg:gap-1.5 lg:overflow-visible lg:px-3">
          {NAV_ITEMS.map((item) => (
            <NavLink key={item.to} to={item.to} end={item.end} className="shrink-0">
              {({ isActive }) => (
                <span
                  className={`relative flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm transition-colors ${
                    isActive
                      ? 'bg-brand/10 font-semibold text-brand'
                      : 'text-muted hover:bg-elevated/60 hover:text-ink'
                  }`}
                >
                  {isActive && (
                    <span className="absolute -left-3 top-1/2 hidden h-6 w-[3px] -translate-y-1/2 rounded-r-full bg-brand lg:block" />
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
          <p className="px-1 text-[10px] leading-relaxed text-muted/60">
            Programación de Servicios Web
            <br />
            Spring Boot · Eureka · React
          </p>
        </div>
      </aside>

      <div className="min-w-0">
        <header className="sticky top-0 z-20 border-b border-line bg-canvas/85 backdrop-blur-xl">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
            <p className="truncate text-xs text-muted">
              <span className="hidden sm:inline">Sistema distribuido de reservas y notificación de citas · </span>
              {formatLongDate()}
            </p>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/25 bg-emerald-500/[0.07] px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-emerald-300">
              <span className="relative flex h-1.5 w-1.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-70" />
                <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-400" />
              </span>
              API local
            </span>
          </div>
        </header>

        <main className="px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          <div className="mx-auto max-w-6xl">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={location.pathname}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
              >
                <Outlet />
              </motion.div>
            </AnimatePresence>
          </div>
        </main>
      </div>
    </div>
  )
}
