import { NavLink, Outlet } from 'react-router-dom'

const NAV_ITEMS = [
  { to: '/', label: 'Panel', icon: '▦', end: true },
  { to: '/pacientes', label: 'Pacientes', icon: '👤', end: false },
  { to: '/citas', label: 'Citas', icon: '📅', end: false },
  { to: '/notificaciones', label: 'Notificaciones', icon: '🔔', end: false },
  { to: '/servicios', label: 'Servicios', icon: '⚙️', end: false },
]

export function Layout() {
  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[15rem_1fr]">
      <aside className="flex flex-col bg-teal-950 text-teal-50 lg:min-h-screen">
        <div className="flex items-center gap-3 px-5 py-5">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-teal-500/20 text-lg">✚</span>
          <div>
            <p className="text-sm font-bold leading-tight">Sistema de Citas</p>
            <p className="text-[11px] text-teal-300">Microservicios</p>
          </div>
        </div>

        <nav className="flex gap-1 overflow-x-auto px-3 pb-3 lg:flex-col lg:overflow-visible">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                [
                  'flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-sm transition-colors',
                  isActive
                    ? 'bg-white/10 font-semibold text-white'
                    : 'text-teal-200 hover:bg-white/5 hover:text-white',
                ].join(' ')
              }
            >
              <span aria-hidden="true">{item.icon}</span>
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="mt-auto hidden px-5 py-4 text-[11px] leading-relaxed text-teal-400 lg:block">
          Programación de Servicios Web
          <br />
          Spring Boot · Eureka · React
        </div>
      </aside>

      <main className="min-w-0 px-4 py-6 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-6xl">
          <Outlet />
        </div>
      </main>
    </div>
  )
}
